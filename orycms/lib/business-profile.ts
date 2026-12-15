import { withTenant } from "./tenant-db";
import { cacheDel, menuBrandCacheKey, publicMenuCacheKey } from "./cache";
import { generateAlphanumericId, RESTAURANT_ID_LENGTH } from "./identity-ids";
import type { BusinessProfile, BusinessProfileWithLogo } from "./business-profile-types";

// restaurant_cafe_management_os.business_profile — see scripts/migrations/001_business_profile.sql
// and 017_business_profile_details.sql, and AGENTS.md "Per-product schema + RLS (local Postgres)".
// One row per tenant — this is business-LEVEL data (name, legal identity, logo, tax IDs,
// currency/timezone); it deliberately has no outlet-specific fields, so a future outlets table
// can hang off the same tenant without this row needing to change shape.
//
// Server-only (imports tenant-db.ts -> `pg`, cache.ts -> `ioredis`) — never import this file from
// client code. Types and constants live in business-profile-types.ts specifically so client code
// (the Settings UI) can use them without pulling this file's server dependencies into the browser
// bundle; see that file's own comment.

export type { BusinessProfile, BusinessProfileWithLogo, BusinessType } from "./business-profile-types";
export { BUSINESS_TYPES, CURRENCIES, TIMEZONES, PAN_RE, BUSINESS_EMAIL_RE } from "./business-profile-types";

const EMPTY_PROFILE: BusinessProfile = {
  businessName: "",
  legalBusinessName: "",
  phone: "",
  businessEmail: null,
  website: null,
  address: "",
  city: "",
  state: "",
  pincode: "",
  gstin: null,
  fssaiNumber: null,
  pan: null,
  businessType: null,
  currency: "INR",
  timezone: "Asia/Kolkata",
  businessHours: "",
};

async function getLocalProfile(tenantId: string): Promise<(BusinessProfile & { restaurantId: string; businessLogo: string | null }) | null> {
  return withTenant(tenantId, async (client) => {
    const res = await client.query(
      `SELECT restaurant_id AS "restaurantId", business_name AS "businessName", legal_business_name AS "legalBusinessName",
              phone, business_email AS "businessEmail", website, address, city, state, pincode, gstin,
              fssai_number AS "fssaiNumber", pan, business_type AS "businessType", currency, timezone,
              business_hours AS "businessHours", business_logo_url AS "businessLogo"
         FROM restaurant_cafe_management_os.business_profile
        WHERE tenant_id = $1
        LIMIT 1`,
      [tenantId],
    );
    return res.rows[0] ?? null;
  });
}

/**
 * Every tenant needs a restaurant_id the moment they first open the account profile — the spec
 * is "a restaurant should first have the option to save its account profile", with the ID already
 * showing, not only after they've filled in business details. So this inserts an otherwise-empty
 * business_profile row (ON CONFLICT DO NOTHING — a no-op once the real row exists) before every
 * read, rather than only generating restaurant_id inside upsertBusinessProfile's own insert.
 * Retries on the vanishingly rare restaurant_id collision (33^8 ≈ 1.6 trillion possible values).
 */
async function ensureBusinessProfileRow(tenantId: string): Promise<void> {
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      const res = await withTenant(tenantId, (client) =>
        client.query(
          `INSERT INTO restaurant_cafe_management_os.business_profile (tenant_id, restaurant_id)
           VALUES ($1, $2)
           ON CONFLICT (tenant_id) DO NOTHING`,
          [tenantId, generateAlphanumericId(RESTAURANT_ID_LENGTH)],
        ),
      );
      if (res.rowCount && res.rowCount > 0) return; // inserted
      // rowCount === 0 means a row for this tenant already existed (the common case) — done either way.
      const existing = await withTenant(tenantId, (client) =>
        client.query(`SELECT 1 FROM restaurant_cafe_management_os.business_profile WHERE tenant_id = $1`, [tenantId]),
      );
      if (existing.rowCount && existing.rowCount > 0) return;
    } catch (err) {
      // Unique violation on restaurant_id (not tenant_id) — retry with a freshly generated id.
      if ((err as { code?: string }).code !== "23505") throw err;
    }
  }
  throw new Error(`Could not create a business_profile row for tenant ${tenantId} after 5 attempts.`);
}

export async function getBusinessProfile(tenantId: string): Promise<BusinessProfileWithLogo> {
  await ensureBusinessProfileRow(tenantId);
  const local = await getLocalProfile(tenantId);
  return local ?? { ...EMPTY_PROFILE, restaurantId: "", businessLogo: null };
}

export async function upsertBusinessProfile(tenantId: string, profile: BusinessProfile): Promise<BusinessProfileWithLogo> {
  // Guarantees a row (with a restaurant_id already assigned) exists before this plain UPDATE —
  // see ensureBusinessProfileRow's own comment for why restaurant_id can't just be generated
  // inline here the way the other fields are upserted.
  await ensureBusinessProfileRow(tenantId);
  await withTenant(tenantId, (client) =>
    client.query(
      `UPDATE restaurant_cafe_management_os.business_profile SET
         business_name = $2,
         legal_business_name = $3,
         phone = $4,
         business_email = $5,
         website = $6,
         address = $7,
         city = $8,
         state = $9,
         pincode = $10,
         gstin = $11,
         fssai_number = $12,
         pan = $13,
         business_type = $14,
         currency = $15,
         timezone = $16,
         business_hours = $17,
         updated_at = now()
       WHERE tenant_id = $1`,
      [
        tenantId,
        profile.businessName.trim(),
        profile.legalBusinessName.trim(),
        profile.phone.trim(),
        profile.businessEmail?.trim().toLowerCase() || null,
        profile.website?.trim() || null,
        profile.address.trim(),
        profile.city.trim(),
        profile.state.trim(),
        profile.pincode.trim(),
        profile.gstin?.trim() || null,
        profile.fssaiNumber?.trim() || null,
        profile.pan?.trim().toUpperCase() || null,
        profile.businessType ?? null,
        profile.currency,
        profile.timezone,
        profile.businessHours.trim(),
      ],
    ),
  );
  // Business name/hours/logo show on the public menu header too (app/menu/[tenantId]) and the
  // themed storefront — invalidate that cache on every save, not just orycms/lib/menu.ts's own writes.
  await cacheDel(publicMenuCacheKey(tenantId), menuBrandCacheKey(tenantId));
  return getBusinessProfile(tenantId);
}

/** Called by POST/DELETE /api/business-profile/logo after the ImageKit upload/delete succeeds —
 * the row always exists by then (every route goes through getBusinessProfile/ensureBusinessProfileRow
 * first), so this is a plain update, no upsert-row logic needed here. */
export async function setBusinessLogoUrl(tenantId: string, url: string | null): Promise<void> {
  await withTenant(tenantId, (client) =>
    client.query(`UPDATE restaurant_cafe_management_os.business_profile SET business_logo_url = $2, updated_at = now() WHERE tenant_id = $1`, [
      tenantId,
      url,
    ]),
  );
  await cacheDel(publicMenuCacheKey(tenantId), menuBrandCacheKey(tenantId));
}

import { withTenant } from "./tenant-db";
import { cacheDel, menuBrandCacheKey, publicMenuCacheKey } from "./cache";

// restaurant_cafe_management_os.business_profile — see scripts/migrations/001_business_profile.sql
// and AGENTS.md "Per-product schema + RLS (local Postgres)". One row per tenant.

export interface BusinessProfile {
  businessName: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  /** GST registration — optional, not every small café/cloud kitchen is GST-registered. */
  gstin: string | null;
  /** FSSAI food business license/registration number (India) — required to legally operate a
   * food business, surfaced as its own field so onboarding/compliance can't miss it. */
  fssaiNumber: string | null;
  businessHours: string;
}

/** What GET /api/business-profile returns. `businessLogo` has no upload feature built here yet,
 * so it's always null — kept as its own field so a future upload feature is a drop-in. */
export interface BusinessProfileWithLogo extends BusinessProfile {
  businessLogo: string | null;
}

const EMPTY_PROFILE: BusinessProfile = {
  businessName: "",
  phone: "",
  address: "",
  city: "",
  state: "",
  pincode: "",
  gstin: null,
  fssaiNumber: null,
  businessHours: "",
};

async function getLocalProfile(tenantId: string): Promise<BusinessProfile | null> {
  return withTenant(tenantId, async (client) => {
    const res = await client.query(
      `SELECT business_name AS "businessName", phone, address, city, state, pincode,
              gstin, fssai_number AS "fssaiNumber", business_hours AS "businessHours"
         FROM restaurant_cafe_management_os.business_profile
        WHERE tenant_id = $1
        LIMIT 1`,
      [tenantId],
    );
    return res.rows[0] ?? null;
  });
}

export async function getBusinessProfile(tenantId: string): Promise<BusinessProfileWithLogo> {
  const local = await getLocalProfile(tenantId);
  return { ...(local ?? EMPTY_PROFILE), businessLogo: null };
}

export async function upsertBusinessProfile(tenantId: string, profile: BusinessProfile): Promise<BusinessProfileWithLogo> {
  await withTenant(tenantId, (client) =>
    client.query(
      `INSERT INTO restaurant_cafe_management_os.business_profile
         (tenant_id, business_name, phone, address, city, state, pincode, gstin, fssai_number, business_hours)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
       ON CONFLICT (tenant_id) DO UPDATE SET
         business_name = EXCLUDED.business_name,
         phone = EXCLUDED.phone,
         address = EXCLUDED.address,
         city = EXCLUDED.city,
         state = EXCLUDED.state,
         pincode = EXCLUDED.pincode,
         gstin = EXCLUDED.gstin,
         fssai_number = EXCLUDED.fssai_number,
         business_hours = EXCLUDED.business_hours,
         updated_at = now()`,
      [
        tenantId,
        profile.businessName.trim(),
        profile.phone.trim(),
        profile.address.trim(),
        profile.city.trim(),
        profile.state.trim(),
        profile.pincode.trim(),
        profile.gstin?.trim() || null,
        profile.fssaiNumber?.trim() || null,
        profile.businessHours.trim(),
      ],
    ),
  );
  // Business name/hours show on the public menu header too (app/menu/[tenantId]) — invalidate
  // that cache on every save, not just orycms/lib/menu.ts's own writes.
  await cacheDel(publicMenuCacheKey(tenantId), menuBrandCacheKey(tenantId));
  return getBusinessProfile(tenantId);
}

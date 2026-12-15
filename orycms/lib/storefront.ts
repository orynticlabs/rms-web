import { getTenantPool } from "./tenant-db";
import { cacheDel, menuBrandCacheKey, publicMenuCacheKey } from "./cache";

// restaurant_cafe_management_os.storefront_sites — see scripts/migrations/004_storefront_sites.sql
// for why this table has no RLS (it's a public slug -> tenant_id routing table; see that file's
// header comment before changing this). Every write here filters by tenant_id explicitly instead.

export interface StorefrontSite {
  tenantId: string;
  slug: string;
  themeId: string | null;
  status: "pending" | "ready" | "error";
  errorMessage: string | null;
  provisionedAt: string | null;
}

const SELECT = `SELECT tenant_id AS "tenantId", slug, theme_id AS "themeId", status, error_message AS "errorMessage", provisioned_at AS "provisionedAt"
                   FROM restaurant_cafe_management_os.storefront_sites`;

export function slugify(name: string): string {
  return (
    name
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-+)|(-+$)/g, "")
      .slice(0, 60) || "my-cafe"
  );
}

export async function getSiteByTenant(tenantId: string): Promise<StorefrontSite | null> {
  const res = await getTenantPool().query(`${SELECT} WHERE tenant_id = $1`, [tenantId]);
  return res.rows[0] ?? null;
}

/** The public lookup /site/[slug] does — deliberately not scoped to a tenant, since the slug IS
 * how an anonymous visitor identifies the tenant. */
export async function getSiteBySlug(slug: string): Promise<StorefrontSite | null> {
  const res = await getTenantPool().query(`${SELECT} WHERE slug = $1`, [slug]);
  return res.rows[0] ?? null;
}

async function uniqueSlug(base: string, tenantId: string): Promise<string> {
  let candidate = base;
  for (let i = 2; i <= 50; i++) {
    const existing = await getTenantPool().query(`SELECT tenant_id FROM restaurant_cafe_management_os.storefront_sites WHERE slug = $1`, [candidate]);
    if (existing.rows.length === 0 || existing.rows[0].tenant_id === tenantId) return candidate;
    candidate = `${base}-${i}`;
  }
  return `${base}-${Date.now().toString(36)}`;
}

/**
 * Generates (or re-generates) this tenant's dedicated URL and marks it ready.
 *
 * `reservedSubdomain` is the label they already reserved in the catalog setup wizard
 * (orycms/lib/db.ts#getOnboardingSubdomain) — when present, it always wins, even over an
 * existing different local slug, so what catalog shows as "reserved" (e.g.
 * matrix-cafe.orynticlabs.com) is what actually goes live here, not a second slug generated
 * independently from the business name. Falls back to slugifying the business name only when
 * they haven't reached that catalog step yet.
 */
export async function provisionSite(
  tenantId: string,
  input: { businessName: string; themeId: string; reservedSubdomain?: string | null },
): Promise<StorefrontSite> {
  const existing = await getSiteByTenant(tenantId);
  const desiredBase = input.reservedSubdomain ? slugify(input.reservedSubdomain) : (existing?.slug ?? slugify(input.businessName));
  const slug = existing?.slug === desiredBase ? existing.slug : await uniqueSlug(desiredBase, tenantId);

  const res = await getTenantPool().query(
    `INSERT INTO restaurant_cafe_management_os.storefront_sites (tenant_id, slug, theme_id, status, error_message, provisioned_at, updated_at)
     VALUES ($1,$2,$3,'ready',NULL,now(),now())
     ON CONFLICT (tenant_id) DO UPDATE SET
       slug = EXCLUDED.slug, theme_id = EXCLUDED.theme_id, status = 'ready', error_message = NULL, provisioned_at = now(), updated_at = now()
     RETURNING tenant_id AS "tenantId", slug, theme_id AS "themeId", status, error_message AS "errorMessage", provisioned_at AS "provisionedAt"`,
    [tenantId, slug, input.themeId],
  );
  await cacheDel(menuBrandCacheKey(tenantId));
  await cacheDel(publicMenuCacheKey(tenantId));
  return res.rows[0];
}

/**
 * Picks (or changes) the tenant's theme — the admin "Website Themes" page's "Use this theme"
 * button. Theme selection used to happen in the catalog theme studio (removed along with the
 * Neon/catalog identity layer); this is its local replacement. Doesn't touch `slug`/`status` —
 * `provisionSite` still owns generating the public URL.
 */
export async function selectTheme(tenantId: string, themeId: string): Promise<void> {
  const existing = await getSiteByTenant(tenantId);
  if (existing) {
    await getTenantPool().query(`UPDATE restaurant_cafe_management_os.storefront_sites SET theme_id = $2, updated_at = now() WHERE tenant_id = $1`, [
      tenantId,
      themeId,
    ]);
  } else {
    await getTenantPool().query(
      `INSERT INTO restaurant_cafe_management_os.storefront_sites (tenant_id, slug, theme_id, status, updated_at)
       VALUES ($1, $2, $3, 'pending', now())`,
      [tenantId, `pending-${tenantId.slice(0, 8)}`, themeId],
    );
  }
  await cacheDel(menuBrandCacheKey(tenantId));
  await cacheDel(publicMenuCacheKey(tenantId));
}

export async function markSiteError(tenantId: string, message: string): Promise<void> {
  await getTenantPool().query(
    `INSERT INTO restaurant_cafe_management_os.storefront_sites (tenant_id, slug, status, error_message, updated_at)
     VALUES ($1, $2, 'error', $3, now())
     ON CONFLICT (tenant_id) DO UPDATE SET status = 'error', error_message = EXCLUDED.error_message, updated_at = now()`,
    [tenantId, `pending-${tenantId.slice(0, 8)}`, message],
  );
}

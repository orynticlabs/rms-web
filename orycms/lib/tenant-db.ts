import { Pool, type PoolClient } from "pg";

// Per-product schema + Row-Level Security, on LOCAL Postgres — not the shared Neon DB. Neon
// (orycms/lib/db.ts, DATABASE_URL) stays the identity/entitlement layer only: catalog_users,
// catalog_sessions, catalog_user_products (tenant_id, plan, login). This product's own feature
// data (menu, orders, kitchen tickets, outlets, ...) lives in the "restaurant_cafe_management_os"
// schema on the local server instead — see AGENTS.md "Per-product schema + RLS (local Postgres)".
//
// Queries here run as `restro_app`, a dedicated local role with NEITHER superuser NOR BYPASSRLS
// (see scripts/local-schema-setup.sql). That distinction matters: the Neon pool's role
// (neondb_owner) has BYPASSRLS, so RLS policies silently do nothing for it — confirmed by testing
// against Neon directly. TENANT_DATABASE_URL must keep pointing at a role without BYPASSRLS, or
// every RLS policy in this schema becomes a no-op again.

let tenantPool: Pool | null = null;

export function getTenantPool(): Pool {
  const connectionString = process.env.TENANT_DATABASE_URL;
  if (!connectionString) throw new Error("TENANT_DATABASE_URL is not configured.");

  if (!tenantPool) {
    tenantPool = new Pool({ connectionString, max: 10, idleTimeoutMillis: 30000, connectionTimeoutMillis: 5000 });
    tenantPool.on("error", (err) => console.error("Tenant PostgreSQL Pool Error:", err));
  }
  return tenantPool;
}

/**
 * Runs `fn` inside a transaction scoped to one tenant. Sets the `app.tenant_id` session value
 * that every RLS policy in the restaurant_cafe_management_os schema checks, so every query
 * inside `fn` is automatically restricted to that tenant's rows by Postgres itself — not by
 * remembering a `WHERE tenant_id = ...` on every query.
 *
 * `tenantId` is the STABLE identity to scope rows by: the catalog user's id (`SessionUser.id`
 * from orycms/lib/session.ts), not `catalog_user_products.tenant_id` — that string embeds the
 * plan name and changes on every plan upgrade/downgrade, which would silently orphan a tenant's
 * existing rows (RLS would stop matching them) the moment they changed plans.
 */
export async function withTenant<T>(tenantId: string, fn: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await getTenantPool().connect();
  try {
    await client.query("BEGIN");
    await client.query("SELECT set_config('app.tenant_id', $1, true)", [tenantId]);
    const result = await fn(client);
    await client.query("COMMIT");
    return result;
  } catch (err) {
    await client.query("ROLLBACK").catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}

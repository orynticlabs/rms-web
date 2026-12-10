import { randomBytes } from "node:crypto";
import type { PoolClient } from "pg";
import { withTenant } from "./tenant-db";

// restaurant_cafe_management_os.table_qr_codes — see scripts/migrations/008_table_qr_and_sessions.sql.
// A table can have several QR codes (one per seat/side of a long table, a spare at the counter);
// each carries a random token, so the printed URL (/menu/<tenantId>?qr=<token>) never depends on
// the table's label. Pausing a code stops it taking orders; regenerating invalidates the printed
// copy (e.g. one that was photographed and shared) without touching the table's other codes.

export const QR_TOKEN_RE = /^[A-Za-z0-9_-]{16,32}$/;
/** Per table — plenty for a long banquet table, small enough to keep printing sane. */
export const MAX_QR_PER_TABLE = 12;

export interface TableQrCode {
  id: string;
  tableId: string;
  token: string;
  label: string;
  isActive: boolean;
  scanCount: number;
  lastScannedAt: string | null;
  createdAt: string;
}

/** What a scanned QR resolves to. */
export interface ResolvedQr {
  qrId: string;
  tableId: string;
  tableLabel: string;
  qrLabel: string;
  isActive: boolean;
}

const newToken = () => randomBytes(12).toString("base64url"); // 16 chars, 96 bits

const SELECT = `SELECT id, table_id AS "tableId", token, label, is_active AS "isActive", scan_count AS "scanCount",
                       last_scanned_at AS "lastScannedAt", created_at AS "createdAt"
                  FROM restaurant_cafe_management_os.table_qr_codes`;

export async function listQrCodes(tenantId: string, tableId?: string): Promise<TableQrCode[]> {
  return withTenant(tenantId, async (c) => {
    const res = await c.query(
      `${SELECT} WHERE tenant_id = $1 AND ($2::uuid IS NULL OR table_id = $2::uuid) ORDER BY created_at`,
      [tenantId, tableId ?? null],
    );
    return res.rows;
  });
}

/** Inside an existing transaction — createTable uses it so every new table starts with one code. */
export async function insertQrCode(c: PoolClient, tenantId: string, tableId: string, label: string): Promise<void> {
  await c.query(`INSERT INTO restaurant_cafe_management_os.table_qr_codes (tenant_id, table_id, token, label) VALUES ($1, $2, $3, $4)`, [
    tenantId,
    tableId,
    newToken(),
    label,
  ]);
}

export async function createQrCode(tenantId: string, tableId: string, label: string): Promise<"ok" | "limit" | "no-table"> {
  return withTenant(tenantId, async (c) => {
    const table = await c.query(`SELECT 1 FROM restaurant_cafe_management_os.dining_tables WHERE id = $1 AND tenant_id = $2`, [tableId, tenantId]);
    if (!table.rowCount) return "no-table";
    const count = await c.query(`SELECT count(*)::int AS n FROM restaurant_cafe_management_os.table_qr_codes WHERE table_id = $1 AND tenant_id = $2`, [
      tableId,
      tenantId,
    ]);
    if (count.rows[0].n >= MAX_QR_PER_TABLE) return "limit";
    await insertQrCode(c, tenantId, tableId, label);
    return "ok";
  });
}

export async function updateQrCode(tenantId: string, id: string, patch: { label?: string; isActive?: boolean; regenerate?: boolean }): Promise<void> {
  await withTenant(tenantId, (c) =>
    c.query(
      `UPDATE restaurant_cafe_management_os.table_qr_codes
          SET label = COALESCE($3, label),
              is_active = COALESCE($4, is_active),
              token = CASE WHEN $5::boolean THEN $6 ELSE token END,
              scan_count = CASE WHEN $5::boolean THEN 0 ELSE scan_count END
        WHERE id = $1 AND tenant_id = $2`,
      [id, tenantId, patch.label ?? null, patch.isActive ?? null, !!patch.regenerate, newToken()],
    ),
  );
}

export async function deleteQrCode(tenantId: string, id: string): Promise<void> {
  await withTenant(tenantId, (c) => c.query(`DELETE FROM restaurant_cafe_management_os.table_qr_codes WHERE id = $1 AND tenant_id = $2`, [id, tenantId]));
}

/** Token → table, within the tenant. Inactive codes still resolve (to say "paused"), never to order. */
export async function resolveQrWith(c: PoolClient, tenantId: string, token: string): Promise<ResolvedQr | null> {
  if (!QR_TOKEN_RE.test(token)) return null;
  const res = await c.query(
    `SELECT q.id AS "qrId", q.table_id AS "tableId", t.label AS "tableLabel", q.label AS "qrLabel", q.is_active AS "isActive"
       FROM restaurant_cafe_management_os.table_qr_codes q
       JOIN restaurant_cafe_management_os.dining_tables t ON t.id = q.table_id
      WHERE q.tenant_id = $1 AND q.token = $2`,
    [tenantId, token],
  );
  return res.rows[0] ?? null;
}

export async function resolveQr(tenantId: string, token: string): Promise<ResolvedQr | null> {
  return withTenant(tenantId, (c) => resolveQrWith(c, tenantId, token));
}

/** Counted when the menu opens from a code — "which QR actually gets used" on the admin side. */
export async function recordScan(tenantId: string, qrId: string): Promise<void> {
  await withTenant(tenantId, (c) =>
    c.query(`UPDATE restaurant_cafe_management_os.table_qr_codes SET scan_count = scan_count + 1, last_scanned_at = now() WHERE id = $1 AND tenant_id = $2`, [
      qrId,
      tenantId,
    ]),
  );
}

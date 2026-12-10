import { withTenant } from "./tenant-db";
import { insertQrCode } from "./table-qr";

// restaurant_cafe_management_os.dining_tables — see scripts/migrations/007 + 008 and AGENTS.md
// "Dine-in: tables, QR codes and sessions". A table's live status is DERIVED, not stored:
// occupied = it has an open session (its running tab, orycms/lib/table-sessions.ts) — opened by
// the first QR order, staff seating guests, or a seated reservation; otherwise the staff-set
// status (free / reserved / cleaning). Closing the tab puts the table into "cleaning".

export type TableStatus = "free" | "occupied" | "reserved" | "cleaning";
export type StaffTableStatus = Exclude<TableStatus, "occupied">;

export interface DiningTable {
  id: string;
  label: string;
  seats: number;
  area: string;
  /** Live status — see header comment. */
  status: TableStatus;
  /** The table's open running tab, if occupied. */
  session: {
    id: string;
    openedAt: string;
    guestCount: number | null;
    orderCount: number;
    total: number;
    /** Tickets still in the kitchen. */
    activeOrders: number;
    billRequested: boolean;
    waiterCalled: boolean;
  } | null;
  qrCount: number;
  /** Next confirmed reservation assigned to this table today, if any. */
  nextReservation: { id: string; customerName: string; partySize: number; at: string } | null;
}

export interface TableInput {
  label: string;
  seats: number;
  area: string;
}

export const TABLE_LABEL_RE = /^[A-Za-z0-9][A-Za-z0-9 -]{0,19}$/;

export async function listTables(tenantId: string): Promise<DiningTable[]> {
  return withTenant(tenantId, async (client) => {
    const res = await client.query(
      `SELECT t.id, t.label, t.seats, t.area, t.status AS "staffStatus",
              s.id AS "sessionId", s.opened_at AS "openedAt", s.guest_count AS "guestCount",
              s.bill_requested_at IS NOT NULL AS "billRequested", s.waiter_called_at IS NOT NULL AS "waiterCalled",
              COALESCE(so.order_count, 0) AS "orderCount", COALESCE(so.total, 0) AS "total", COALESCE(so.active, 0) AS "activeOrders",
              (SELECT count(*)::int FROM restaurant_cafe_management_os.table_qr_codes q WHERE q.table_id = t.id) AS "qrCount",
              r.id AS "resId", r.customer_name AS "resCustomer", r.party_size AS "resParty", r.reserved_for AS "resAt"
         FROM restaurant_cafe_management_os.dining_tables t
         LEFT JOIN restaurant_cafe_management_os.table_sessions s ON s.table_id = t.id AND s.status = 'open'
         LEFT JOIN LATERAL (
           SELECT count(*) FILTER (WHERE status <> 'cancelled')::int AS order_count,
                  COALESCE(sum(total) FILTER (WHERE status <> 'cancelled'), 0)::float AS total,
                  count(*) FILTER (WHERE status IN ('new', 'preparing', 'ready'))::int AS active
             FROM restaurant_cafe_management_os.orders WHERE session_id = s.id
         ) so ON s.id IS NOT NULL
         LEFT JOIN LATERAL (
           SELECT id, customer_name, party_size, reserved_for FROM restaurant_cafe_management_os.reservations
            WHERE tenant_id = t.tenant_id AND table_id = t.id AND status = 'confirmed'
              AND reserved_for >= now() - interval '30 minutes' AND reserved_for < date_trunc('day', now()) + interval '1 day'
            ORDER BY reserved_for LIMIT 1
         ) r ON true
        WHERE t.tenant_id = $1
        ORDER BY t.area, t.sort_order, t.label`,
      [tenantId],
    );
    return res.rows.map(
      (r): DiningTable => ({
        id: r.id,
        label: r.label,
        seats: r.seats,
        area: r.area,
        status: r.sessionId ? "occupied" : r.staffStatus,
        session: r.sessionId
          ? {
              id: r.sessionId,
              openedAt: r.openedAt,
              guestCount: r.guestCount,
              orderCount: r.orderCount,
              total: r.total,
              activeOrders: r.activeOrders,
              billRequested: r.billRequested,
              waiterCalled: r.waiterCalled,
            }
          : null,
        qrCount: r.qrCount,
        nextReservation: r.resId ? { id: r.resId, customerName: r.resCustomer, partySize: r.resParty, at: r.resAt } : null,
      }),
    );
  });
}

export async function countTables(tenantId: string): Promise<number> {
  return withTenant(tenantId, async (client) => {
    const res = await client.query(`SELECT count(*)::int AS n FROM restaurant_cafe_management_os.dining_tables WHERE tenant_id = $1`, [tenantId]);
    return res.rows[0].n;
  });
}

/** Every new table starts with one QR code, so it's ready to print straight away. */
export async function createTable(tenantId: string, input: TableInput): Promise<void> {
  await withTenant(tenantId, async (client) => {
    const res = await client.query(
      `INSERT INTO restaurant_cafe_management_os.dining_tables (tenant_id, label, seats, area, sort_order)
       VALUES ($1, $2, $3, $4, (SELECT COALESCE(max(sort_order), 0) + 1 FROM restaurant_cafe_management_os.dining_tables WHERE tenant_id = $1))
       RETURNING id`,
      [tenantId, input.label, input.seats, input.area],
    );
    await insertQrCode(client, tenantId, res.rows[0].id, "");
  });
}

export async function updateTable(tenantId: string, id: string, input: Partial<TableInput> & { status?: StaffTableStatus }): Promise<void> {
  await withTenant(tenantId, (client) =>
    client.query(
      `UPDATE restaurant_cafe_management_os.dining_tables
          SET label = COALESCE($3, label), seats = COALESCE($4, seats), area = COALESCE($5, area),
              status = COALESCE($6, status), updated_at = now()
        WHERE id = $1 AND tenant_id = $2`,
      [id, tenantId, input.label ?? null, input.seats ?? null, input.area ?? null, input.status ?? null],
    ),
  );
}

export async function deleteTable(tenantId: string, id: string): Promise<void> {
  await withTenant(tenantId, (client) =>
    client.query(`DELETE FROM restaurant_cafe_management_os.dining_tables WHERE id = $1 AND tenant_id = $2`, [id, tenantId]),
  );
}

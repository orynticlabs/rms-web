import type { PoolClient } from "pg";
import { withTenant } from "./tenant-db";
import { ORDER_SELECT } from "./order-select";
import type { Order } from "./orders";

// restaurant_cafe_management_os.table_sessions — a table's running tab. Lifecycle:
//
//   open    first order from any of the table's QR codes (placeOrder), staff "Seat guests", or a
//           reservation marked seated on that table. A partial unique index guarantees one open
//           session per table, so two phones ordering at the same moment share one tab.
//   ...     every later order at that table joins it; guests can request the bill / call a
//           waiter (flags staff see on the Floor Plan); staff can clear those flags.
//   closed  staff "Close & settle": records payment mode + total, marks the tab's remaining
//           kitchen tickets served, and puts the table into "cleaning" for the next guests.

export type PaymentMode = "cash" | "upi" | "card" | "other";
export const PAYMENT_MODES: PaymentMode[] = ["cash", "upi", "card", "other"];

export interface TableSession {
  id: string;
  tableId: string;
  tableLabel: string;
  status: "open" | "closed";
  source: "qr" | "staff" | "reservation";
  guestCount: number | null;
  openedAt: string;
  billRequestedAt: string | null;
  waiterCalledAt: string | null;
  closedAt: string | null;
  paymentMode: PaymentMode | null;
  settledTotal: number | null;
}

export interface SessionDetail extends TableSession {
  orders: Order[];
  /** Sum of non-cancelled orders. */
  total: number;
}

/** Guest-facing view of the tab — no names or phone numbers of other diners at the table. */
export interface PublicTabSummary {
  orderCount: number;
  total: number;
  items: { name: string; quantity: number; amount: number }[];
  billRequested: boolean;
  waiterCalled: boolean;
}

const SESSION_SELECT = `
  SELECT s.id, s.table_id AS "tableId", t.label AS "tableLabel", s.status, s.source, s.guest_count AS "guestCount",
         s.opened_at AS "openedAt", s.bill_requested_at AS "billRequestedAt", s.waiter_called_at AS "waiterCalledAt",
         s.closed_at AS "closedAt", s.payment_mode AS "paymentMode", s.settled_total::float AS "settledTotal"
    FROM restaurant_cafe_management_os.table_sessions s
    JOIN restaurant_cafe_management_os.dining_tables t ON t.id = s.table_id
`;

/** Returns the table's open session id, opening one if needed. Race-safe via the partial unique index. */
export async function openSessionWith(
  c: PoolClient,
  tenantId: string,
  tableId: string,
  source: TableSession["source"],
  opts: { guestCount?: number | null; reservationId?: string | null } = {},
): Promise<string> {
  const ins = await c.query(
    `INSERT INTO restaurant_cafe_management_os.table_sessions (tenant_id, table_id, source, guest_count, reservation_id)
     VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (table_id) WHERE status = 'open' DO NOTHING
     RETURNING id`,
    [tenantId, tableId, source, opts.guestCount ?? null, opts.reservationId ?? null],
  );
  if (ins.rows[0]) {
    // Guests are at the table now — whatever staff had it marked as (reserved/cleaning) is over.
    await c.query(`UPDATE restaurant_cafe_management_os.dining_tables SET status = 'free', updated_at = now() WHERE id = $1 AND tenant_id = $2`, [
      tableId,
      tenantId,
    ]);
    return ins.rows[0].id;
  }
  const existing = await c.query(`SELECT id FROM restaurant_cafe_management_os.table_sessions WHERE table_id = $1 AND tenant_id = $2 AND status = 'open'`, [
    tableId,
    tenantId,
  ]);
  if (opts.guestCount) {
    await c.query(`UPDATE restaurant_cafe_management_os.table_sessions SET guest_count = $3 WHERE id = $1 AND tenant_id = $2`, [
      existing.rows[0].id,
      tenantId,
      opts.guestCount,
    ]);
  }
  return existing.rows[0].id;
}

/** Staff "Seat guests" / reservation seated. Checks the table is this tenant's (FKs bypass RLS). */
export async function openSession(
  tenantId: string,
  tableId: string,
  source: "staff" | "reservation",
  opts: { guestCount?: number | null; reservationId?: string | null } = {},
): Promise<string | null> {
  return withTenant(tenantId, async (c) => {
    const table = await c.query(`SELECT 1 FROM restaurant_cafe_management_os.dining_tables WHERE id = $1 AND tenant_id = $2`, [tableId, tenantId]);
    if (!table.rowCount) return null;
    return openSessionWith(c, tenantId, tableId, source, opts);
  });
}

async function detail(c: PoolClient, tenantId: string, where: string, param: string): Promise<SessionDetail | null> {
  const s = await c.query(`${SESSION_SELECT} WHERE s.tenant_id = $1 AND ${where} ORDER BY s.opened_at DESC LIMIT 1`, [tenantId, param]);
  const session = s.rows[0] as TableSession | undefined;
  if (!session) return null;
  const orders = await c.query(`${ORDER_SELECT} WHERE o.tenant_id = $1 AND o.session_id = $2 ORDER BY o.created_at`, [tenantId, session.id]);
  const total = (orders.rows as Order[]).filter((o) => o.status !== "cancelled").reduce((n, o) => n + o.total, 0);
  return { ...session, orders: orders.rows, total };
}

export async function getSessionDetail(tenantId: string, sessionId: string): Promise<SessionDetail | null> {
  return withTenant(tenantId, (c) => detail(c, tenantId, "s.id = $2", sessionId));
}

export async function getOpenSessionForTable(tenantId: string, tableId: string): Promise<SessionDetail | null> {
  return withTenant(tenantId, (c) => detail(c, tenantId, "s.table_id = $2 AND s.status = 'open'", tableId));
}

export async function getPublicTab(c: PoolClient, tenantId: string, tableId: string): Promise<PublicTabSummary | null> {
  const s = await c.query(
    `SELECT id, bill_requested_at, waiter_called_at FROM restaurant_cafe_management_os.table_sessions WHERE tenant_id = $1 AND table_id = $2 AND status = 'open'`,
    [tenantId, tableId],
  );
  const session = s.rows[0];
  if (!session) return null;
  const items = await c.query(
    `SELECT oi.name, sum(oi.quantity)::int AS quantity, sum(oi.quantity * oi.price)::float AS amount
       FROM restaurant_cafe_management_os.order_items oi
       JOIN restaurant_cafe_management_os.orders o ON o.id = oi.order_id
      WHERE o.tenant_id = $1 AND o.session_id = $2 AND o.status <> 'cancelled'
      GROUP BY oi.name ORDER BY min(o.created_at), oi.name`,
    [tenantId, session.id],
  );
  const count = await c.query(
    `SELECT count(*)::int AS n FROM restaurant_cafe_management_os.orders WHERE tenant_id = $1 AND session_id = $2 AND status <> 'cancelled'`,
    [tenantId, session.id],
  );
  return {
    orderCount: count.rows[0].n,
    total: items.rows.reduce((n: number, r: { amount: number }) => n + r.amount, 0),
    items: items.rows,
    billRequested: !!session.bill_requested_at,
    waiterCalled: !!session.waiter_called_at,
  };
}

/** Guest button on the menu. Only works while the table has an open tab. */
export async function flagTable(tenantId: string, tableId: string, kind: "bill" | "waiter"): Promise<boolean> {
  const column = kind === "bill" ? "bill_requested_at" : "waiter_called_at";
  return withTenant(tenantId, async (c) => {
    const res = await c.query(
      `UPDATE restaurant_cafe_management_os.table_sessions SET ${column} = COALESCE(${column}, now())
        WHERE tenant_id = $1 AND table_id = $2 AND status = 'open'`,
      [tenantId, tableId],
    );
    return (res.rowCount ?? 0) > 0;
  });
}

/** Staff acknowledged the waiter call / bill request. */
export async function clearFlag(tenantId: string, sessionId: string, kind: "bill" | "waiter"): Promise<void> {
  const column = kind === "bill" ? "bill_requested_at" : "waiter_called_at";
  await withTenant(tenantId, (c) =>
    c.query(`UPDATE restaurant_cafe_management_os.table_sessions SET ${column} = NULL WHERE id = $1 AND tenant_id = $2 AND status = 'open'`, [
      sessionId,
      tenantId,
    ]),
  );
}

/** Close & settle. Returns the settled total, or null if the session wasn't open. */
export async function closeSession(tenantId: string, sessionId: string, paymentMode: PaymentMode): Promise<number | null> {
  return withTenant(tenantId, async (c) => {
    const s = await c.query(
      `SELECT table_id FROM restaurant_cafe_management_os.table_sessions WHERE id = $1 AND tenant_id = $2 AND status = 'open' FOR UPDATE`,
      [sessionId, tenantId],
    );
    if (!s.rows[0]) return null;
    // Paid and leaving — anything still on the kitchen screens for this tab has been served.
    await c.query(
      `UPDATE restaurant_cafe_management_os.orders
          SET status = 'completed', updated_at = now(), ready_at = COALESCE(ready_at, now())
        WHERE tenant_id = $1 AND session_id = $2 AND status IN ('new', 'preparing', 'ready')`,
      [tenantId, sessionId],
    );
    const total = await c.query(
      `SELECT COALESCE(sum(total), 0)::float AS t FROM restaurant_cafe_management_os.orders WHERE tenant_id = $1 AND session_id = $2 AND status <> 'cancelled'`,
      [tenantId, sessionId],
    );
    await c.query(
      `UPDATE restaurant_cafe_management_os.table_sessions
          SET status = 'closed', closed_at = now(), payment_mode = $3, settled_total = $4
        WHERE id = $1 AND tenant_id = $2`,
      [sessionId, tenantId, paymentMode, total.rows[0].t],
    );
    await c.query(`UPDATE restaurant_cafe_management_os.dining_tables SET status = 'cleaning', updated_at = now() WHERE id = $1 AND tenant_id = $2`, [
      s.rows[0].table_id,
      tenantId,
    ]);
    return total.rows[0].t;
  });
}

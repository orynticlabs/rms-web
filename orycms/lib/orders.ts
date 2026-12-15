import { withTenant } from "./tenant-db";
import { ORDER_SELECT } from "./order-select";
import { resolveQrWith } from "./table-qr";
import { openSessionWith } from "./table-sessions";
import { deductStockWith, restockWith } from "./inventory";

// restaurant_cafe_management_os.{orders,order_items} — see scripts/migrations/005_orders.sql
// and AGENTS.md "Per-product schema + RLS". Orders are created from the PUBLIC storefront (no
// session — see app/api/public/orders/route.ts) and read/managed from the admin Orders page
// (app/admin/orders). `withTenant(tenantId, ...)` doesn't require an admin session, only a
// tenantId value, so the public create path works the same way listPublicMenuItems already does.

export type OrderStatus = "new" | "preparing" | "ready" | "completed" | "cancelled";
export const ORDER_STATUSES: OrderStatus[] = ["new", "preparing", "ready", "completed", "cancelled"];

export interface OrderItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
}

export interface Order {
  id: string;
  customerName: string;
  customerPhone: string;
  orderType: "takeaway" | "dine-in";
  /** Table label for dine-in orders placed at a table (snapshot — survives a table rename), else null. */
  tableLabel: string | null;
  tableId: string | null;
  /** The table's running tab this order belongs to (orycms/lib/table-sessions.ts). */
  sessionId: string | null;
  status: OrderStatus;
  notes: string;
  total: number;
  createdAt: string;
  /** When the kitchen started / finished it — prep timers on the Kitchen Display. */
  preparingAt: string | null;
  readyAt: string | null;
  items: OrderItem[];
}

export interface PlaceOrderInput {
  customerName: string;
  customerPhone: string;
  orderType: "takeaway" | "dine-in";
  /** Dine-in only: the scanned table QR's token. */
  qrToken: string | null;
  /** Dine-in only, legacy: ?table=<label> links printed before table QR codes existed. */
  tableLabel: string | null;
  notes: string;
  items: { menuItemId: string; quantity: number }[];
}


export async function listOrders(tenantId: string): Promise<Order[]> {
  return withTenant(tenantId, async (client) => {
    const res = await client.query(`${ORDER_SELECT} WHERE o.tenant_id = $1 ORDER BY o.created_at DESC`, [tenantId]);
    return res.rows;
  });
}

/**
 * Places an order from the public storefront. Looks up each menu item's current name/price
 * within the SAME tenant scope (never trusts a client-sent price), snapshots them onto the
 * order line so a later price edit doesn't rewrite past orders.
 */
/** A problem the customer should see as-is (paused QR, nothing orderable). */
export class OrderError extends Error {}

export async function placeOrder(tenantId: string, input: PlaceOrderInput): Promise<Order> {
  const order = await withTenant(tenantId, async (client) => {
    const menuItemIds = input.items.map((i) => i.menuItemId);
    const menuRes = menuItemIds.length
      ? await client.query(
          `SELECT id, name, price::float AS price FROM restaurant_cafe_management_os.menu_items WHERE tenant_id = $1 AND id = ANY($2::uuid[]) AND is_available = true`,
          [tenantId, menuItemIds],
        )
      : { rows: [] };
    const byId = new Map(menuRes.rows.map((r) => [r.id, r]));

    const lines = input.items
      .map((i) => ({ menuItem: byId.get(i.menuItemId), quantity: Math.max(1, Math.min(20, Math.round(i.quantity))) }))
      .filter((l): l is { menuItem: { id: string; name: string; price: number }; quantity: number } => !!l.menuItem);

    if (lines.length === 0) throw new OrderError("No valid items in this order.");

    const total = lines.reduce((sum, l) => sum + l.menuItem.price * l.quantity, 0);

    // Dine-in at a table: resolve the table, then open (or join) its running tab — in this same
    // transaction, so the order and its session can't disagree.
    let table: { id: string; label: string; qrId: string | null } | null = null;
    if (input.orderType === "dine-in") {
      if (input.qrToken) {
        const qr = await resolveQrWith(client, tenantId, input.qrToken);
        if (!qr) throw new OrderError("This table's QR code isn't valid any more. Please ask a staff member.");
        if (!qr.isActive) throw new OrderError("This table's QR code is paused. Please ask a staff member to take your order.");
        table = { id: qr.tableId, label: qr.tableLabel, qrId: qr.qrId };
      } else if (input.tableLabel) {
        const t = await client.query(`SELECT id, label FROM restaurant_cafe_management_os.dining_tables WHERE tenant_id = $1 AND label = $2`, [
          tenantId,
          input.tableLabel,
        ]);
        if (t.rows[0]) table = { id: t.rows[0].id, label: t.rows[0].label, qrId: null };
      }
    }
    const sessionId = table ? await openSessionWith(client, tenantId, table.id, "qr") : null;

    const orderRes = await client.query(
      `INSERT INTO restaurant_cafe_management_os.orders
         (tenant_id, customer_name, customer_phone, order_type, table_label, table_id, session_id, qr_code_id, notes, total)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING id`,
      [
        tenantId,
        input.customerName.trim(),
        input.customerPhone.trim(),
        input.orderType,
        table?.label ?? (input.orderType === "dine-in" ? input.tableLabel : null),
        table?.id ?? null,
        sessionId,
        table?.qrId ?? null,
        input.notes.trim(),
        total,
      ],
    );
    const orderId = orderRes.rows[0].id;

    for (const line of lines) {
      await client.query(
        `INSERT INTO restaurant_cafe_management_os.order_items (tenant_id, order_id, menu_item_id, name, price, quantity) VALUES ($1,$2,$3,$4,$5,$6)`,
        [tenantId, orderId, line.menuItem.id, line.menuItem.name, line.menuItem.price, line.quantity],
      );
    }

    // Real-time stock: take the recipe-linked ingredients out of stock the instant this order
    // is placed, in the SAME transaction, so a failed deduction rolls the whole order back too.
    await deductStockWith(
      client,
      tenantId,
      orderId,
      lines.map((l) => ({ menuItemId: l.menuItem.id, quantity: l.quantity })),
    );

    const res = await client.query(`${ORDER_SELECT} WHERE o.id = $1`, [orderId]);
    return res.rows[0];
  });
  return order;
}

export async function updateOrderStatus(tenantId: string, orderId: string, status: OrderStatus): Promise<void> {
  await withTenant(tenantId, async (client) => {
    await client.query(
      `UPDATE restaurant_cafe_management_os.orders
          SET status = $3, updated_at = now(),
              preparing_at = CASE WHEN $3 = 'preparing' THEN COALESCE(preparing_at, now()) ELSE preparing_at END,
              ready_at     = CASE WHEN $3 = 'ready' THEN COALESCE(ready_at, now()) ELSE ready_at END
        WHERE id = $1 AND tenant_id = $2`,
      [orderId, tenantId, status],
    );
    // Cancelling an order means the kitchen never actually used what was deducted for it —
    // give it back, same transaction, so stock stays real-time either direction.
    if (status === "cancelled") await restockWith(client, tenantId, orderId);
  });
}

/** Tickets still in the kitchen (new / preparing / ready), oldest first — the KDS queue. */
export async function listActiveOrders(tenantId: string): Promise<Order[]> {
  return withTenant(tenantId, async (client) => {
    const res = await client.query(`${ORDER_SELECT} WHERE o.tenant_id = $1 AND o.status IN ('new', 'preparing', 'ready') ORDER BY o.created_at`, [
      tenantId,
    ]);
    return res.rows;
  });
}

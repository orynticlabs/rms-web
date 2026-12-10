import { withTenant } from "./tenant-db";
import { listTables, type TableStatus } from "./tables";

// Read-only aggregates over orders / order_items / reservations / ingredients for the
// Overview, Customers and Reports pages. Every query is tenant-scoped twice — RLS via
// withTenant() and an explicit tenant_id filter — like the rest of this schema.
//
// Day boundaries are Asia/Kolkata: every tenant today is an Indian outlet (GST/FSSAI product).
// If outlets outside IST are ever onboarded, store a timezone on business_profile and pass it
// in here instead of this constant.
const TZ = "Asia/Kolkata";
/** SQL for "start of today" in the outlet's timezone, as timestamptz. */
const TODAY_START = `(date_trunc('day', now() AT TIME ZONE '${TZ}') AT TIME ZONE '${TZ}')`;
const ACTIVE = `('new', 'preparing', 'ready')`;

const pctDelta = (now: number, before: number) => (before > 0 ? Math.round(((now - before) / before) * 1000) / 10 : 0);
const shortId = (uuid: string) => uuid.slice(0, 6).toUpperCase();

// ── Overview ────────────────────────────────────────────────────────────────────────────────

export interface Point {
  d: string;
  v: number;
}

export interface RestaurantOverview {
  today: {
    sales: number;
    /** % vs yesterday up to the same time of day. */
    salesDelta: number;
    orders: number;
    activeOrders: number;
    aov: number;
    aovDelta: number;
    dineIn: number;
    dineInDelta: number;
    reservations: number;
    reservationsPending: number;
  };
  sales: Record<"Today" | "7D" | "30D", Point[]>;
  channels: { name: string; orders: number; sales: number }[];
  kitchen: {
    /** Average created→ready minutes for today's tickets, null if none finished yet. */
    avgPrepMinutes: number | null;
    tickets: { kot: string; table: string; items: string; minutes: number; status: string }[];
  };
  topItems: { name: string; qty: number }[];
  tables: { total: number; occupied: number; turnover: number; layout: { id: string; status: TableStatus }[] };
  lowStock: { name: string; left: string; par: string }[];
  recentOrders: { id: string; time: string; customer: string; items: number; channel: "Dine-in" | "Takeaway"; status: string; amount: number }[];
}

const CHANNEL = (t: string) => (t === "dine-in" ? "Dine-in" : "Takeaway") as "Dine-in" | "Takeaway";

export async function getOverview(tenantId: string): Promise<RestaurantOverview> {
  const [data, tables] = await Promise.all([
    withTenant(tenantId, async (c) => {
      const p = [tenantId];
      const [today, hourly, daily, channels, prep, tickets, top, low, recent, res] = await Promise.all([
        c.query(
          `SELECT
             COALESCE(sum(total) FILTER (WHERE created_at >= ${TODAY_START} AND status <> 'cancelled'), 0)::float AS sales,
             count(*) FILTER (WHERE created_at >= ${TODAY_START} AND status <> 'cancelled')::int AS orders,
             count(*) FILTER (WHERE status IN ${ACTIVE})::int AS active,
             count(*) FILTER (WHERE created_at >= ${TODAY_START} AND status <> 'cancelled' AND order_type = 'dine-in')::int AS dine_in,
             COALESCE(sum(total) FILTER (WHERE created_at >= ${TODAY_START} - interval '1 day' AND created_at < now() - interval '1 day' AND status <> 'cancelled'), 0)::float AS sales_y,
             count(*) FILTER (WHERE created_at >= ${TODAY_START} - interval '1 day' AND created_at < now() - interval '1 day' AND status <> 'cancelled')::int AS orders_y,
             count(*) FILTER (WHERE created_at >= ${TODAY_START} - interval '1 day' AND created_at < now() - interval '1 day' AND status <> 'cancelled' AND order_type = 'dine-in')::int AS dine_in_y
           FROM restaurant_cafe_management_os.orders
          WHERE tenant_id = $1 AND (created_at >= ${TODAY_START} - interval '1 day' OR status IN ${ACTIVE})`,
          p,
        ),
        c.query(
          `SELECT to_char(h, 'HH12 AM') AS d, COALESCE(sum(o.total), 0)::float AS v
             FROM generate_series(${TODAY_START}, date_trunc('hour', now()), interval '1 hour') h
             LEFT JOIN restaurant_cafe_management_os.orders o
               ON o.tenant_id = $1 AND o.status <> 'cancelled' AND o.created_at >= h AND o.created_at < h + interval '1 hour'
            GROUP BY h ORDER BY h`,
          p,
        ),
        c.query(
          `SELECT to_char(d AT TIME ZONE '${TZ}', 'DD Mon') AS d, COALESCE(sum(o.total), 0)::float AS v
             FROM generate_series(${TODAY_START} - interval '29 days', ${TODAY_START}, interval '1 day') d
             LEFT JOIN restaurant_cafe_management_os.orders o
               ON o.tenant_id = $1 AND o.status <> 'cancelled' AND o.created_at >= d AND o.created_at < d + interval '1 day'
            GROUP BY d ORDER BY d`,
          p,
        ),
        c.query(
          `SELECT order_type, count(*)::int AS orders, COALESCE(sum(total), 0)::float AS sales
             FROM restaurant_cafe_management_os.orders
            WHERE tenant_id = $1 AND created_at >= ${TODAY_START} AND status <> 'cancelled'
            GROUP BY order_type`,
          p,
        ),
        c.query(
          `SELECT round(avg(extract(epoch FROM ready_at - created_at) / 60))::int AS m
             FROM restaurant_cafe_management_os.orders
            WHERE tenant_id = $1 AND ready_at IS NOT NULL AND created_at >= ${TODAY_START}`,
          p,
        ),
        c.query(
          `SELECT o.id, o.table_label, o.order_type, o.status, floor(extract(epoch FROM now() - o.created_at) / 60)::int AS minutes,
                  (SELECT string_agg(oi.quantity || '× ' || oi.name, ', ') FROM restaurant_cafe_management_os.order_items oi WHERE oi.order_id = o.id) AS items
             FROM restaurant_cafe_management_os.orders o
            WHERE o.tenant_id = $1 AND o.status IN ('new', 'preparing')
            ORDER BY o.created_at LIMIT 5`,
          p,
        ),
        c.query(
          `SELECT oi.name, sum(oi.quantity)::int AS qty
             FROM restaurant_cafe_management_os.order_items oi
             JOIN restaurant_cafe_management_os.orders o ON o.id = oi.order_id
            WHERE o.tenant_id = $1 AND o.status <> 'cancelled' AND o.created_at >= ${TODAY_START} - interval '6 days'
            GROUP BY oi.name ORDER BY qty DESC LIMIT 6`,
          p,
        ),
        c.query(
          `SELECT name, unit, stock_quantity::float AS stock, min_stock_quantity::float AS min
             FROM restaurant_cafe_management_os.ingredients
            WHERE tenant_id = $1 AND stock_quantity <= min_stock_quantity AND min_stock_quantity > 0
            ORDER BY stock_quantity / NULLIF(min_stock_quantity, 0) LIMIT 5`,
          p,
        ),
        c.query(
          `SELECT o.id, o.created_at, o.customer_name, o.table_label, o.order_type, o.status, o.total::float AS total,
                  (SELECT COALESCE(sum(quantity), 0)::int FROM restaurant_cafe_management_os.order_items WHERE order_id = o.id) AS items
             FROM restaurant_cafe_management_os.orders o
            WHERE o.tenant_id = $1 ORDER BY o.created_at DESC LIMIT 8`,
          p,
        ),
        c.query(
          `SELECT count(*) FILTER (WHERE status NOT IN ('declined', 'cancelled'))::int AS total,
                  count(*) FILTER (WHERE status = 'new')::int AS pending
             FROM restaurant_cafe_management_os.reservations
            WHERE tenant_id = $1 AND reserved_for >= ${TODAY_START} AND reserved_for < ${TODAY_START} + interval '1 day'`,
          p,
        ),
      ]);

      const t = today.rows[0];
      const completedDineIn = channels.rows.find((r) => r.order_type === "dine-in")?.orders ?? 0;
      return {
        today: {
          sales: t.sales,
          salesDelta: pctDelta(t.sales, t.sales_y),
          orders: t.orders,
          activeOrders: t.active,
          aov: t.orders ? Math.round(t.sales / t.orders) : 0,
          aovDelta: pctDelta(t.orders ? t.sales / t.orders : 0, t.orders_y ? t.sales_y / t.orders_y : 0),
          dineIn: t.dine_in,
          dineInDelta: pctDelta(t.dine_in, t.dine_in_y),
          reservations: res.rows[0].total,
          reservationsPending: res.rows[0].pending,
        },
        sales: {
          Today: hourly.rows.map((r) => ({ d: r.d.replace(/^0/, ""), v: r.v })),
          "7D": daily.rows.slice(-7),
          "30D": daily.rows,
        },
        channels: channels.rows.map((r) => ({ name: CHANNEL(r.order_type), orders: r.orders, sales: r.sales })),
        kitchen: {
          avgPrepMinutes: prep.rows[0].m,
          tickets: tickets.rows.map((r) => ({
            kot: shortId(r.id),
            table: r.order_type === "dine-in" && r.table_label ? `Table ${r.table_label}` : "Takeaway",
            items: r.items ?? "",
            minutes: r.minutes,
            status: r.status,
          })),
        },
        topItems: top.rows,
        lowStock: low.rows.map((r) => ({ name: r.name, left: `${r.stock} ${r.unit}`, par: `${r.min} ${r.unit}` })),
        recentOrders: recent.rows.map((r) => ({
          id: shortId(r.id),
          time: new Date(r.created_at).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", timeZone: TZ }),
          customer: r.order_type === "dine-in" && r.table_label ? `${r.customer_name} · Table ${r.table_label}` : r.customer_name,
          items: r.items,
          channel: CHANNEL(r.order_type),
          status: r.status,
          amount: r.total,
        })),
        completedDineIn,
      };
    }),
    listTables(tenantId),
  ]);

  const { completedDineIn, ...overview } = data;
  return {
    ...overview,
    tables: {
      total: tables.length,
      occupied: tables.filter((t) => t.status === "occupied").length,
      turnover: tables.length ? Math.round((completedDineIn / tables.length) * 10) / 10 : 0,
      layout: tables.map((t) => ({ id: t.label, status: t.status })),
    },
  };
}

// ── Customers ───────────────────────────────────────────────────────────────────────────────
// No separate customer table yet: a customer is everyone who has ordered with the same phone
// number. That's exactly the "Customer profiles and order history" data the doc describes,
// derived from orders so it can never drift from them.

export interface CustomerSummary {
  phone: string;
  name: string;
  orders: number;
  spent: number;
  firstOrder: string;
  lastOrder: string;
  favourite: string | null;
}

export async function listCustomers(tenantId: string): Promise<CustomerSummary[]> {
  return withTenant(tenantId, async (c) => {
    const res = await c.query(
      `SELECT o.customer_phone AS phone,
              (array_agg(o.customer_name ORDER BY o.created_at DESC))[1] AS name,
              count(*)::int AS orders, sum(o.total)::float AS spent,
              min(o.created_at) AS "firstOrder", max(o.created_at) AS "lastOrder",
              (SELECT oi.name FROM restaurant_cafe_management_os.order_items oi
                 JOIN restaurant_cafe_management_os.orders o2 ON o2.id = oi.order_id
                WHERE o2.tenant_id = $1 AND o2.customer_phone = o.customer_phone AND o2.status <> 'cancelled'
                GROUP BY oi.name ORDER BY sum(oi.quantity) DESC LIMIT 1) AS favourite
         FROM restaurant_cafe_management_os.orders o
        WHERE o.tenant_id = $1 AND o.status <> 'cancelled'
        GROUP BY o.customer_phone
        ORDER BY max(o.created_at) DESC
        LIMIT 500`,
      [tenantId],
    );
    return res.rows;
  });
}

export interface CustomerOrder {
  id: string;
  createdAt: string;
  orderType: string;
  status: string;
  total: number;
  items: string;
}

export async function listCustomerOrders(tenantId: string, phone: string): Promise<CustomerOrder[]> {
  return withTenant(tenantId, async (c) => {
    const res = await c.query(
      `SELECT o.id, o.created_at AS "createdAt", o.order_type AS "orderType", o.status, o.total::float AS total,
              (SELECT string_agg(oi.quantity || '× ' || oi.name, ', ') FROM restaurant_cafe_management_os.order_items oi WHERE oi.order_id = o.id) AS items
         FROM restaurant_cafe_management_os.orders o
        WHERE o.tenant_id = $1 AND o.customer_phone = $2
        ORDER BY o.created_at DESC LIMIT 100`,
      [tenantId, phone],
    );
    return res.rows;
  });
}

// ── Reports ─────────────────────────────────────────────────────────────────────────────────

export interface SalesReport {
  from: string;
  to: string;
  totals: { orders: number; sales: number; aov: number; cancelled: number; dineIn: number; takeaway: number };
  days: { date: string; orders: number; sales: number; dineIn: number; takeaway: number; cancelled: number }[];
  items: { name: string; qty: number; sales: number }[];
}

/** `from`/`to` are inclusive YYYY-MM-DD dates in the outlet's timezone. */
export async function getSalesReport(tenantId: string, from: string, to: string): Promise<SalesReport> {
  return withTenant(tenantId, async (c) => {
    const range = `o.created_at >= ($2::date AT TIME ZONE '${TZ}') AND o.created_at < (($3::date + 1) AT TIME ZONE '${TZ}')`;
    const [days, items] = await Promise.all([
      c.query(
        `SELECT to_char(d, 'YYYY-MM-DD') AS date,
                count(o.id) FILTER (WHERE o.status <> 'cancelled')::int AS orders,
                COALESCE(sum(o.total) FILTER (WHERE o.status <> 'cancelled'), 0)::float AS sales,
                count(o.id) FILTER (WHERE o.status <> 'cancelled' AND o.order_type = 'dine-in')::int AS "dineIn",
                count(o.id) FILTER (WHERE o.status <> 'cancelled' AND o.order_type = 'takeaway')::int AS takeaway,
                count(o.id) FILTER (WHERE o.status = 'cancelled')::int AS cancelled
           FROM generate_series($2::date, $3::date, interval '1 day') d
           LEFT JOIN restaurant_cafe_management_os.orders o
             ON o.tenant_id = $1 AND (o.created_at AT TIME ZONE '${TZ}')::date = d::date
          GROUP BY d ORDER BY d`,
        [tenantId, from, to],
      ),
      c.query(
        `SELECT oi.name, sum(oi.quantity)::int AS qty, sum(oi.quantity * oi.price)::float AS sales
           FROM restaurant_cafe_management_os.order_items oi
           JOIN restaurant_cafe_management_os.orders o ON o.id = oi.order_id
          WHERE o.tenant_id = $1 AND o.status <> 'cancelled' AND ${range}
          GROUP BY oi.name ORDER BY sales DESC`,
        [tenantId, from, to],
      ),
    ]);
    const sum = (k: "orders" | "sales" | "cancelled" | "dineIn" | "takeaway") => days.rows.reduce((n, r) => n + r[k], 0);
    const orders = sum("orders");
    const sales = sum("sales");
    return {
      from,
      to,
      totals: { orders, sales, aov: orders ? Math.round(sales / orders) : 0, cancelled: sum("cancelled"), dineIn: sum("dineIn"), takeaway: sum("takeaway") },
      days: days.rows,
      items: items.rows,
    };
  });
}

"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  ArrowDownRight,
  Plus,
  ShoppingBag,
  ChefHat,
  CalendarCheck,
  Boxes,
  Armchair,
  Utensils,
  RefreshCw,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { cn, formatCompactCurrency, formatCurrency } from "@/lib/utils";
import { useOryCMSSession, useVoiceAnnouncer } from "@/hooks";
import { toast } from "sonner";
import { getOverview, listOrders, listOutlets, type Order, type OrderStatus, type RestaurantOverview } from "@/lib/pos-api";
import type { AnnounceableOrder } from "@/lib/voice-announcer";

/* ---------- primitives (same as OryCMS overview) ---------- */
function Card({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <div className={cn("rounded-xl border border-border bg-surface", className)}>{children}</div>
  );
}

function Delta({ v }: { v: number }) {
  const up = v >= 0;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-0.5 text-[11.5px] font-medium px-1.5 h-[20px] rounded-full num",
        up ? "text-success bg-success/10" : "text-destructive bg-destructive/10",
      )}
    >
      {up ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
      {up ? "+" : ""}
      {v.toFixed(1)}%
    </span>
  );
}

function Segmented({
  options,
  value,
  onChange,
}: {
  options: string[];
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className="inline-flex items-center p-0.5 rounded-md border border-border bg-surface-muted text-[12px]">
      {options.map((o) => (
        <button
          key={o}
          onClick={() => onChange(o)}
          className={cn(
            "px-2.5 h-6 rounded-[5px] transition-colors",
            value === o
              ? "bg-surface text-foreground shadow-xs font-medium"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          {o}
        </button>
      ))}
    </div>
  );
}

function StatusPill({ status }: { status: string }) {
  const map: Record<string, string> = {
    paid: "text-success bg-success/10",
    served: "text-success bg-success/10",
    ready: "text-info bg-info/10",
    preparing: "text-warning bg-warning/10",
    new: "text-warning bg-warning/10",
    cancelled: "text-destructive bg-destructive/10",
    occupied: "text-warning bg-warning/10",
    free: "text-success bg-success/10",
    reserved: "text-info bg-info/10",
    cleaning: "text-muted-foreground bg-muted",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 text-[11px] font-medium px-1.5 h-[20px] rounded-full capitalize",
        map[status] || "text-muted-foreground bg-muted",
      )}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {status.replace(/_/g, " ")}
    </span>
  );
}

const tooltipStyle = {
  background: "var(--color-surface)",
  border: "1px solid var(--color-border)",
  borderRadius: 8,
  fontSize: 12,
  boxShadow: "var(--shadow-elevated)",
};

/* ---------- sections ---------- */
function Hero({ data, onRefresh, loading }: { data: RestaurantOverview; onRefresh: () => void; loading: boolean }) {
  const { user } = useOryCMSSession();
  const firstName = user?.name?.trim().split(/\s+/)[0] || "there";
  const today = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  });

  return (
    <div className="flex flex-wrap items-end justify-between gap-4 pb-1">
      <div>
        <div className="text-[12px] text-muted-foreground" suppressHydrationWarning>
          {today}
        </div>
        <h1 className="mt-1 text-[26px] font-semibold tracking-tight leading-tight">
          Welcome back, {firstName} <span className="inline-block">👋</span>
        </h1>
        <p className="text-[13.5px] text-muted-foreground mt-1">
          Today&apos;s sales so far:{" "}
          <span className="text-success font-medium">{formatCurrency(data.today.sales)}</span>.{" "}
          {data.today.activeOrders} orders in progress
          {data.tables.total > 0 ? `, ${data.tables.occupied} of ${data.tables.total} tables occupied` : ""}.
        </p>
      </div>
      <div className="flex items-center gap-2">
        <button
          onClick={onRefresh}
          disabled={loading}
          className="h-9 px-3 rounded-lg border border-border bg-surface text-[12.5px] font-medium hover:border-border-strong transition-colors inline-flex items-center gap-1.5 disabled:opacity-50"
        >
          <RefreshCw className={cn("h-3.5 w-3.5", loading && "animate-spin")} />
          Refresh
        </button>
        <Link
          href="/admin/order-queue"
          className="h-9 px-3 rounded-lg bg-foreground text-background text-[12.5px] font-medium hover:opacity-90 transition-opacity inline-flex items-center gap-1.5"
        >
          <Plus className="h-3.5 w-3.5" strokeWidth={2.5} />
          New order
        </Link>
      </div>
    </div>
  );
}

function ExecMetrics({ data }: { data: RestaurantOverview }) {
  const metrics = [
    { label: "Today's Sales", value: formatCurrency(data.today.sales), delta: data.today.salesDelta, foot: `${data.today.orders} orders · vs yesterday this time`, href: "/admin/insights" },
    { label: "Avg. Order Value", value: formatCurrency(data.today.aov), delta: data.today.aovDelta, foot: "Across dine-in & takeaway", href: "/admin/insights" },
    { label: "Dine-in Orders", value: String(data.today.dineIn), delta: data.today.dineInDelta, foot: data.tables.total ? `Table turnover ${data.tables.turnover}x` : "Add tables to track turnover", href: "/admin/floor" },
    {
      label: "Reservations Today",
      value: String(data.today.reservations),
      delta: null,
      foot: data.today.reservationsPending ? `${data.today.reservationsPending} awaiting confirmation` : "All confirmed",
      href: "/admin/reservations",
    },
  ];

  return (
    <Card className="overflow-hidden">
      <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-border">
        {metrics.map((m) => (
          <Link key={m.label} href={m.href} className="p-5 block hover:bg-surface-muted/30 transition-colors">
            <div className="text-[12px] text-muted-foreground">{m.label}</div>
            <div className="mt-1.5 flex items-baseline gap-2">
              <div className="text-[24px] font-semibold tracking-tight num">{m.value}</div>
              {m.delta !== null && <Delta v={m.delta} />}
            </div>
            <div className="mt-1 text-[11.5px] text-muted-foreground truncate">{m.foot}</div>
          </Link>
        ))}
      </div>
    </Card>
  );
}

function SalesChart({ data }: { data: RestaurantOverview }) {
  const [range, setRange] = useState<"Today" | "7D" | "30D">("Today");
  const series = data.sales[range];
  const total = series.reduce((acc, p) => acc + p.v, 0);

  return (
    <Card className="p-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="text-[12px] text-muted-foreground">Sales Trend</div>
          <div className="mt-1 text-[22px] font-semibold tracking-tight num">{formatCurrency(total)}</div>
          <div className="text-[11.5px] text-muted-foreground mt-0.5">
            {range === "Today" ? "Hourly, since opening" : `Daily, last ${range}`}
          </div>
        </div>
        <Segmented options={["Today", "7D", "30D"]} value={range} onChange={(v) => setRange(v as typeof range)} />
      </div>

      <div className="mt-4 h-[240px] -mx-1">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={series} margin={{ top: 10, left: -12, right: 4, bottom: 0 }}>
            <defs>
              <linearGradient id="rev" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="oklch(0.22 0.02 265)" stopOpacity={0.18} />
                <stop offset="100%" stopColor="oklch(0.22 0.02 265)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke="var(--color-border)" strokeDasharray="3 4" vertical={false} />
            <XAxis dataKey="d" tickLine={false} axisLine={false} tick={{ fill: "var(--color-muted-foreground)", fontSize: 11 }} />
            <YAxis
              tickLine={false}
              axisLine={false}
              tick={{ fill: "var(--color-muted-foreground)", fontSize: 11 }}
              tickFormatter={(v) => formatCompactCurrency(v)}
            />
            <Tooltip
              cursor={{ stroke: "var(--color-border-strong)", strokeDasharray: "3 3" }}
              contentStyle={tooltipStyle}
              labelStyle={{ color: "var(--color-muted-foreground)", marginBottom: 2 }}
              formatter={(v: number) => [formatCurrency(v), "Sales"]}
            />
            <Area type="monotone" dataKey="v" stroke="var(--color-foreground)" strokeWidth={2} fill="url(#rev)" />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}

function OrderChannels({ data }: { data: RestaurantOverview }) {
  const icons = { "Dine-in": Utensils, Takeaway: ShoppingBag } as const;
  const total = data.channels.reduce((acc, c) => acc + c.orders, 0);

  return (
    <Card className="p-5">
      <div className="text-[13.5px] font-semibold">Order Channels</div>
      <div className="mt-0.5 text-[11.5px] text-muted-foreground">{total} orders today</div>
      <div className="mt-4 space-y-4">
        {data.channels.length === 0 && <p className="text-[12px] text-muted-foreground">No orders yet today.</p>}
        {data.channels.map((c) => {
          const Icon = icons[c.name as keyof typeof icons] ?? ShoppingBag;
          const pct = total ? Math.round((c.orders / total) * 100) : 0;
          return (
            <div key={c.name}>
              <div className="flex items-center gap-2.5">
                <div className="grid h-8 w-8 place-items-center rounded-md border border-border bg-surface-muted">
                  <Icon className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between text-[13px]">
                    <span className="font-medium">{c.name}</span>
                    <span className="num font-semibold">{formatCurrency(c.sales)}</span>
                  </div>
                  <div className="text-[11px] text-muted-foreground">
                    {c.orders} orders · {pct}%
                  </div>
                </div>
              </div>
              <div className="mt-2 h-1.5 rounded-full bg-surface-muted overflow-hidden">
                <div className="h-full rounded-full bg-foreground" style={{ width: `${pct}%` }} />
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}

function KitchenQueue({ data }: { data: RestaurantOverview }) {
  return (
    <Card>
      <div className="flex items-center justify-between p-5 pb-3">
        <div>
          <div className="text-[13.5px] font-semibold">Kitchen Queue</div>
          <div className="mt-0.5 text-[11.5px] text-muted-foreground">
            {data.kitchen.avgPrepMinutes !== null ? `Avg. prep time ${data.kitchen.avgPrepMinutes} min today` : "No tickets finished yet today"}
          </div>
        </div>
        <Link href="/admin/kds" className="text-[11.5px] text-muted-foreground hover:text-foreground">
          KDS →
        </Link>
      </div>
      <div className="space-y-2 px-3 pb-3">
        {data.kitchen.tickets.length === 0 && <p className="px-2 pb-2 text-[12px] text-muted-foreground">Kitchen is clear — no open tickets.</p>}
        {data.kitchen.tickets.map((t) => (
          <div key={t.kot} className="flex items-center gap-3 rounded-lg border border-border bg-surface-muted/35 p-3">
            <div className="grid h-8 min-w-8 shrink-0 place-items-center rounded-md border border-border bg-surface px-1 text-[10.5px] font-mono text-muted-foreground">
              {t.table.replace("Table ", "T")}
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-[13px] font-medium">{t.items}</div>
              <div className="text-[11px] text-muted-foreground">
                KOT #{t.kot} · {t.minutes} min
              </div>
            </div>
            <StatusPill status={t.status} />
          </div>
        ))}
      </div>
    </Card>
  );
}

function TopItems({ data }: { data: RestaurantOverview }) {
  return (
    <Card className="p-5">
      <div className="flex items-center justify-between">
        <div className="text-[13.5px] font-semibold">Top Selling Items</div>
        <Link href="/admin/catalog" className="text-[11.5px] text-muted-foreground hover:text-foreground">
          Menu →
        </Link>
      </div>
      <div className="mt-3 h-[220px] -mx-1">
        {data.topItems.length === 0 ? (
          <p className="px-1 text-[12px] text-muted-foreground">Best sellers from the last 7 days appear here once orders come in.</p>
        ) : (
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data.topItems} layout="vertical" margin={{ top: 0, left: 8, right: 8, bottom: 0 }}>
            <XAxis type="number" hide />
            <YAxis
              type="category"
              dataKey="name"
              width={110}
              tickLine={false}
              axisLine={false}
              tick={{ fill: "var(--color-muted-foreground)", fontSize: 11 }}
            />
            <Tooltip cursor={{ fill: "var(--color-accent)" }} contentStyle={tooltipStyle} formatter={(v: number) => [v, "Sold"]} />
            <Bar dataKey="qty" fill="var(--color-foreground)" radius={[0, 4, 4, 0]} barSize={14} />
          </BarChart>
        </ResponsiveContainer>
        )}
      </div>
    </Card>
  );
}

function TablesAndStock({ data }: { data: RestaurantOverview }) {
  return (
    <div className="space-y-5">
      <Card className="p-5">
        <div className="flex items-center justify-between">
          <div className="text-[13.5px] font-semibold">Floor Status</div>
          <span className="text-[11px] text-muted-foreground num">
            {data.tables.occupied}/{data.tables.total} occupied
          </span>
        </div>
        {data.tables.total === 0 && (
          <p className="mt-2 text-[12px] text-muted-foreground">
            No tables yet. <Link href="/admin/floor" className="font-medium text-foreground underline underline-offset-2">Add your tables</Link> to see live occupancy.
          </p>
        )}
        <div className="mt-3 grid grid-cols-6 gap-1.5">
          {data.tables.layout.map((t) => (
            <div
              key={t.id}
              title={`Table ${t.id} · ${t.status}`}
              className={cn(
                "grid h-9 place-items-center rounded-md border text-[11px] font-medium num",
                t.status === "occupied" && "border-warning/30 bg-warning/10 text-warning",
                t.status === "reserved" && "border-info/30 bg-info/10 text-info",
                t.status === "free" && "border-border bg-surface-muted text-muted-foreground",
                t.status === "cleaning" && "border-dashed border-border text-muted-foreground",
              )}
            >
              {t.id}
            </div>
          ))}
        </div>
      </Card>

      <Card className="p-5">
        <div className="flex items-center justify-between">
          <div className="text-[13.5px] font-semibold">Low Stock</div>
          <Link href="/admin/stock" className="text-[11.5px] text-muted-foreground hover:text-foreground">
            Inventory →
          </Link>
        </div>
        <div className="mt-2 divide-y divide-border">
          {data.lowStock.length === 0 && <p className="py-2 text-[12px] text-muted-foreground">Everything is above its minimum stock.</p>}
          {data.lowStock.map((s) => (
            <div key={s.name} className="flex items-center justify-between py-2 text-[12.5px]">
              <span className="truncate pr-2">{s.name}</span>
              <span className="num shrink-0 text-[11.5px] text-destructive font-medium">
                {s.left} / {s.par}
              </span>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

function QuickActions() {
  const actions = [
    { icon: ShoppingBag, label: "New Order", href: "/admin/pos" },
    { icon: CalendarCheck, label: "Reservation", href: "/admin/reservations" },
    { icon: ChefHat, label: "Kitchen", href: "/admin/kds" },
    { icon: Boxes, label: "Stock In", href: "/admin/stock" },
    { icon: Armchair, label: "Floor Plan", href: "/admin/floor" },
    { icon: Utensils, label: "Edit Menu", href: "/admin/catalog" },
  ];
  return (
    <Card className="p-5">
      <div className="text-[13.5px] font-semibold">Quick Actions</div>
      <div className="mt-3 grid grid-cols-2 gap-2">
        {actions.map((a) => {
          const I = a.icon;
          return (
            <Link
              key={a.label}
              href={a.href}
              className="group flex items-center gap-2 h-10 px-3 rounded-lg border border-border bg-surface hover:border-border-strong hover:bg-accent/60 text-[12.5px] font-medium transition-all"
            >
              <div className="h-6 w-6 rounded-md bg-surface-muted grid place-items-center group-hover:bg-foreground group-hover:text-background transition-colors shrink-0">
                <I className="h-3.5 w-3.5" />
              </div>
              <span className="truncate">{a.label}</span>
            </Link>
          );
        })}
      </div>
    </Card>
  );
}

function RecentOrdersTable({ data }: { data: RestaurantOverview }) {
  const [filter, setFilter] = useState("All");
  const rows = data.recentOrders.filter((o) => filter === "All" || o.channel === filter);

  return (
    <Card>
      <div className="p-5 pb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-[13.5px] font-semibold">Recent Orders</div>
          <div className="text-[11.5px] text-muted-foreground mt-0.5">Live across all channels</div>
        </div>
        <div className="flex items-center gap-2">
          <Segmented options={["All", "Dine-in", "Takeaway"]} value={filter} onChange={setFilter} />
          <Link
            href="/admin/order-queue"
            className="h-8 px-3 rounded-md border border-border bg-surface text-[12px] font-medium hover:border-border-strong transition-colors inline-flex items-center gap-1"
          >
            Orders →
          </Link>
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-[13px] min-w-[680px]">
          <thead className="border-y border-border bg-surface-muted/50">
            <tr className="text-[11px] text-muted-foreground">
              <th className="text-left font-medium px-5 h-9">Order</th>
              <th className="text-left font-medium px-3 h-9">Customer / Table</th>
              <th className="text-left font-medium px-3 h-9">Channel</th>
              <th className="text-left font-medium px-3 h-9">Status</th>
              <th className="text-right font-medium px-5 h-9">Amount</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <td colSpan={5} className="px-5 py-8 text-center text-[12px] text-muted-foreground">
                  No orders yet. Orders from your website and QR codes show up here.
                </td>
              </tr>
            )}
            {rows.map((o) => (
              <tr key={o.id} className="border-b border-border last:border-0 hover:bg-accent/40 transition-colors">
                <td className="px-5 py-3">
                  <div className="font-medium font-mono text-[12.5px]">#{o.id}</div>
                  <div className="text-[11px] text-muted-foreground">{o.time}</div>
                </td>
                <td className="px-3 py-3">
                  <div className="truncate font-medium">{o.customer}</div>
                  <div className="text-[11px] text-muted-foreground truncate">{o.items} items</div>
                </td>
                <td className="px-3 py-3 text-muted-foreground text-[12px]">{o.channel}</td>
                <td className="px-3 py-3">
                  <StatusPill status={o.status} />
                </td>
                <td className="px-5 py-3 text-right num tabular-nums font-semibold">{formatCurrency(o.amount)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

const toAnnounceable = (o: Order): AnnounceableOrder => ({
  shortId: o.id.slice(0, 6).toUpperCase(),
  tableLabel: null,
  orderType: o.orderType === "dine_in" ? "dine-in" : "takeaway",
  items: o.items.filter((i) => i.status !== "voided").map((i) => ({ name: i.productName, quantity: i.quantity })),
});

/* ---------- root ---------- */
export function Dashboard() {
  const [data, setData] = useState<RestaurantOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const outletIdRef = useRef<string | null>(null);

  // The default outlet (or first) — the Overview always describes one physical location.
  const resolveOutlet = async () => {
    if (!outletIdRef.current) {
      const outlets = await listOutlets();
      outletIdRef.current = (outlets.find((o) => o.isDefault) ?? outlets[0])?.id ?? null;
    }
    if (!outletIdRef.current) throw new Error("No outlet found for this restaurant.");
    return outletIdRef.current;
  };

  const refresh = async (quiet = false) => {
    setLoading(true);
    try {
      setData(await getOverview(await resolveOutlet()));
    } catch (err) {
      if (!quiet) toast.error(err instanceof Error ? err.message : "Couldn't load the overview.");
    } finally {
      setLoading(false);
    }
  };

  // Live figures from the backend's GET /outlets/:id/overview; refreshed every 30s.
  useEffect(() => {
    void refresh();
    const interval = setInterval(() => void refresh(true), 30_000);
    return () => clearInterval(interval);
  }, []);

  // The Overview is the screen an owner realistically leaves open all day, so it needs the same
  // voice announcer as Orders/Kitchen/POS (orycms/hooks/use-voice-announcer.ts) — without this,
  // a new order placed from the storefront/QR menu stays completely silent on this page even with
  // announcements enabled, since the hook simply wasn't mounted here before. Its own 8s poll of
  // the outlet's orders, independent of the 30s overview refresh above, matches Orders page's cadence.
  const { announceNewOrder, announceCancellation } = useVoiceAnnouncer();
  const prevOrderStatusById = useRef<Map<string, OrderStatus> | null>(null);
  useEffect(() => {
    const pollOrders = async () => {
      let orders: Order[];
      try {
        orders = await listOrders(await resolveOutlet());
      } catch {
        return;
      }
      const prev = prevOrderStatusById.current;
      if (prev) {
        const newlyPlaced = orders.filter((o) => o.status === "placed" && !prev.has(o.id));
        const newlyCancelled = orders.filter((o) => o.status === "cancelled" && prev.get(o.id) && prev.get(o.id) !== "cancelled");
        newlyPlaced.forEach((o) => announceNewOrder(toAnnounceable(o), "storefront"));
        newlyCancelled.forEach((o) => announceCancellation(toAnnounceable(o), "storefront"));
      }
      prevOrderStatusById.current = new Map(orders.map((o) => [o.id, o.status as OrderStatus]));
    };
    void pollOrders();
    const interval = setInterval(() => void pollOrders(), 8_000);
    return () => clearInterval(interval);
  }, [announceNewOrder, announceCancellation]);

  if (!data) {
    return (
      <div className="p-6 lg:p-8 space-y-6 max-w-[1400px] mx-auto">
        <div className="h-16 w-80 animate-pulse rounded-lg bg-surface-muted" />
        <div className="h-28 animate-pulse rounded-xl border border-border bg-surface-muted" />
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          <div className="h-80 animate-pulse rounded-xl border border-border bg-surface-muted lg:col-span-2" />
          <div className="h-80 animate-pulse rounded-xl border border-border bg-surface-muted" />
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 lg:p-8 space-y-6 max-w-[1400px] mx-auto">
      <Hero data={data} onRefresh={() => refresh()} loading={loading} />
      <ExecMetrics data={data} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2">
          <SalesChart data={data} />
        </div>
        <OrderChannels data={data} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <KitchenQueue data={data} />
        <TopItems data={data} />
        <TablesAndStock data={data} />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <div className="xl:col-span-2">
          <RecentOrdersTable data={data} />
        </div>
        <QuickActions />
      </div>
    </div>
  );
}

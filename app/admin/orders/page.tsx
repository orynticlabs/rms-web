"use client";

// Real order management — orders placed from the public storefront/menu
// (app/api/public/orders, orycms/lib/orders.ts) land here. Polls every 8s while this page is
// open, which is "stays in sync automatically" without standing up WebSockets/SSE — see
// AGENTS.md "Orders sync" for why that's the deliberate scope boundary here.

import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Clock, Phone, RefreshCw } from "lucide-react";
import { AppShell } from "@/components/dashboard/AppShell";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { Order, OrderStatus } from "@/lib/orders";
import { useVoiceAnnouncer } from "@/hooks";
import type { AnnounceableOrder } from "@/lib/voice-announcer";

const POLL_MS = 8000;

async function fetchJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, { ...init, headers: { "Content-Type": "application/json", ...init?.headers } });
  const body = (await res.json().catch(() => null)) as { success?: boolean; data?: T; error?: { message: string } } | null;
  if (!res.ok || !body?.success) throw new Error(body?.error?.message ?? "Request failed.");
  return body.data as T;
}

const STATUS_LABEL: Record<OrderStatus, string> = { new: "New", preparing: "Preparing", ready: "Ready", completed: "Completed", cancelled: "Cancelled" };
const STATUS_COLOR: Record<OrderStatus, string> = {
  new: "bg-brand-orange/10 text-brand-orange",
  preparing: "bg-amber-500/10 text-amber-600",
  ready: "bg-success/10 text-success",
  completed: "bg-surface-muted text-muted-foreground",
  cancelled: "bg-destructive/10 text-destructive",
};
const NEXT_STATUS: Partial<Record<OrderStatus, OrderStatus>> = { new: "preparing", preparing: "ready", ready: "completed" };

const toAnnounceable = (o: Order): AnnounceableOrder => ({
  shortId: o.id.slice(0, 6).toUpperCase(),
  tableLabel: o.tableLabel,
  orderType: o.orderType,
  items: o.items.map((i) => ({ name: i.name, quantity: i.quantity })),
});

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  // Previous poll's id -> status, so a diff can tell "genuinely new order" apart from "still the
  // same order, just re-fetched" and "this specific order just got cancelled" apart from "some
  // other order was cancelled a while ago" — a plain before/after count can't distinguish those.
  const prevStatusById = useRef<Map<string, OrderStatus> | null>(null);
  const { announceNewOrder, announceCancellation } = useVoiceAnnouncer();

  const load = async (announceNew: boolean) => {
    try {
      const { orders: fetched } = await fetchJson<{ orders: Order[] }>("/api/orders");

      if (announceNew && prevStatusById.current) {
        const prev = prevStatusById.current;
        const newlyPlaced = fetched.filter((o) => o.status === "new" && !prev.has(o.id));
        const newlyCancelled = fetched.filter((o) => o.status === "cancelled" && prev.get(o.id) && prev.get(o.id) !== "cancelled");
        if (newlyPlaced.length > 0) {
          toast.message(`${newlyPlaced.length} new order${newlyPlaced.length > 1 ? "s" : ""}`);
          newlyPlaced.forEach((o) => announceNewOrder(toAnnounceable(o), "storefront"));
        }
        newlyCancelled.forEach((o) => announceCancellation(toAnnounceable(o), "storefront"));
      }
      prevStatusById.current = new Map(fetched.map((o) => [o.id, o.status]));
      setOrders(fetched);
    } catch (err) {
      if (!announceNew) toast.error(err instanceof Error ? err.message : "Couldn't load orders.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load(false);
    const interval = setInterval(() => void load(true), POLL_MS);
    return () => clearInterval(interval);
  }, []);

  const handleAdvance = async (order: Order, next: OrderStatus) => {
    setOrders((prev) => prev.map((o) => (o.id === order.id ? { ...o, status: next } : o)));
    try {
      await fetchJson(`/api/orders/${order.id}`, { method: "PATCH", body: JSON.stringify({ status: next }) });
    } catch {
      toast.error("Couldn't update order status.");
      void load(false);
    }
  };

  const handleCancel = async (order: Order) => {
    if (!confirm(`Cancel order from ${order.customerName}?`)) return;
    setOrders((prev) => prev.map((o) => (o.id === order.id ? { ...o, status: "cancelled" } : o)));
    try {
      await fetchJson(`/api/orders/${order.id}`, { method: "PATCH", body: JSON.stringify({ status: "cancelled" }) });
    } catch {
      toast.error("Couldn't cancel this order.");
      void load(false);
    }
  };

  const active = orders.filter((o) => o.status === "new" || o.status === "preparing" || o.status === "ready");
  const past = orders.filter((o) => o.status === "completed" || o.status === "cancelled");

  return (
    <AppShell section="Orders">
      <div className="p-6 lg:p-8 max-w-[1400px] mx-auto space-y-6">
        <PageHeader
          eyebrow="Service"
          title="Orders"
          description="Synced from the public menu as customers place them."
          actions={[{ label: "Refresh", icon: RefreshCw, onClick: () => load(false) }]}
        />

        {loading ? (
          <div className="space-y-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-24 animate-pulse rounded-xl border border-border bg-surface-muted" />
            ))}
          </div>
        ) : orders.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border bg-surface/30 px-8 py-16 text-center">
            <div className="text-[13.5px] font-medium">No orders yet</div>
            <p className="mt-1 text-[12px] text-muted-foreground">Orders placed from your public menu will show up here automatically.</p>
          </div>
        ) : (
          <div className="space-y-6">
            {active.length > 0 && (
              <div className="space-y-2.5">
                {active.map((order) => (
                  <OrderCard key={order.id} order={order} onAdvance={handleAdvance} onCancel={handleCancel} />
                ))}
              </div>
            )}
            {past.length > 0 && (
              <div>
                <div className="mb-2 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">History</div>
                <div className="space-y-2.5 opacity-70">
                  {past.map((order) => (
                    <OrderCard key={order.id} order={order} onAdvance={handleAdvance} onCancel={handleCancel} />
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </AppShell>
  );
}

function OrderCard({ order, onAdvance, onCancel }: { order: Order; onAdvance: (o: Order, next: OrderStatus) => void; onCancel: (o: Order) => void }) {
  const next = NEXT_STATUS[order.status];
  return (
    <div className="rounded-xl border border-border bg-surface p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[13.5px] font-semibold">{order.customerName}</span>
            <span className={cn("rounded-full px-2 py-0.5 text-[10.5px] font-semibold", STATUS_COLOR[order.status])}>{STATUS_LABEL[order.status]}</span>
            <span className="rounded-full border border-border px-2 py-0.5 text-[10.5px] text-muted-foreground capitalize">
              {order.orderType}
              {order.tableLabel && ` · Table ${order.tableLabel}`}
            </span>
          </div>
          <div className="mt-1 flex items-center gap-3 text-[11.5px] text-muted-foreground">
            <span className="inline-flex items-center gap-1">
              <Phone className="h-3 w-3" />
              {order.customerPhone}
            </span>
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3 w-3" />
              {new Date(order.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
            </span>
          </div>
        </div>
        <div className="text-[14px] font-semibold num">₹{order.total}</div>
      </div>

      <ul className="mt-3 space-y-0.5 border-t border-border pt-3 text-[12px] text-muted-foreground">
        {order.items.map((item) => (
          <li key={item.id} className="flex items-center justify-between">
            <span>
              {item.quantity}× {item.name}
            </span>
            <span className="num">₹{item.price * item.quantity}</span>
          </li>
        ))}
      </ul>
      {order.notes && <p className="mt-2 text-[11.5px] italic text-muted-foreground">&ldquo;{order.notes}&rdquo;</p>}

      {(next || order.status === "new" || order.status === "preparing") && (
        <div className="mt-3 flex gap-2 border-t border-border pt-3">
          {next && (
            <Button className="h-8 px-3 text-[12px]" onClick={() => onAdvance(order, next)}>
              Mark {STATUS_LABEL[next]}
            </Button>
          )}
          {(order.status === "new" || order.status === "preparing") && (
            <Button variant="outline" className="h-8 px-3 text-[12px]" onClick={() => onCancel(order)}>
              Cancel
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

"use client";

// Orders against restaurant-cafe-backend's Module 02 Orders backend — new route, not a
// replacement of /admin/orders: that page is real, working, and serving real old-schema data,
// with no migration path onto this backend's Order/OrderItem models yet (same "don't orphan real
// data" reasoning every new-backend screen so far has been built under).
//
// Active/history split and card layout borrowed from app/admin/orders/page.tsx (a proven,
// already-built UI pattern) — only the data source changes, from the old schema's orders to this
// backend's Order/OrderItem (with real status history, variants, and modifiers it never had).

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { RefreshCw, Utensils, X } from "lucide-react";
import { AppShell } from "@/components/dashboard/AppShell";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { listOutlets, listOrders, updateOrderStatus, voidOrderItem, type Outlet, type Order, type OrderStatus } from "@/lib/pos-api";

const POLL_MS = 8000;
const money = (n: string) => `₹${Number(n).toFixed(2)}`;

const STATUS_LABEL: Record<OrderStatus, string> = {
  placed: "Placed",
  preparing: "Preparing",
  ready: "Ready",
  served: "Served",
  billed: "Billed",
  cancelled: "Cancelled",
};
const STATUS_COLOR: Record<OrderStatus, string> = {
  placed: "bg-brand-orange/10 text-brand-orange",
  preparing: "bg-amber-500/10 text-amber-600",
  ready: "bg-success/10 text-success",
  served: "bg-sky-500/10 text-sky-700",
  billed: "bg-surface-muted text-muted-foreground",
  cancelled: "bg-destructive/10 text-destructive",
};
const NEXT_STATUS: Partial<Record<OrderStatus, OrderStatus>> = { placed: "preparing", preparing: "ready", ready: "served" };
const NEXT_LABEL: Partial<Record<OrderStatus, string>> = { placed: "Start preparing", preparing: "Mark ready", ready: "Mark served" };

export default function OrderQueuePage() {
  const [outlet, setOutlet] = useState<Outlet | null>(null);
  const [outlets, setOutlets] = useState<Outlet[]>([]);
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = async (outletId: string, manual = false) => {
    try {
      setOrders(await listOrders(outletId));
    } catch (err) {
      if (manual || !orders) toast.error(err instanceof Error ? err.message : "Couldn't load orders.");
    }
  };

  useEffect(() => {
    void (async () => {
      try {
        const fetchedOutlets = await listOutlets();
        if (fetchedOutlets.length === 0) {
          setError("No outlets found for this tenant yet.");
          return;
        }
        const current = fetchedOutlets.find((o) => o.isDefault) ?? fetchedOutlets[0];
        setOutlets(fetchedOutlets);
        setOutlet(current);
        await load(current.id);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Couldn't connect to the backend. Sign out and back in, then try again.");
      }
    })();
  }, []);

  useEffect(() => {
    if (!outlet) return;
    const poll = setInterval(() => void load(outlet.id), POLL_MS);
    return () => clearInterval(poll);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [outlet?.id]);

  const handleAdvance = async (order: Order, next: OrderStatus) => {
    if (!outlet) return;
    setOrders((prev) => (prev ?? []).map((o) => (o.id === order.id ? { ...o, status: next } : o)));
    try {
      await updateOrderStatus(outlet.id, order.id, next);
    } catch {
      toast.error("Couldn't update this order.");
      void load(outlet.id, true);
    }
  };

  const handleCancel = async (order: Order) => {
    if (!outlet || !confirm(`Cancel this order (${money(order.subtotal)})?`)) return;
    setOrders((prev) => (prev ?? []).map((o) => (o.id === order.id ? { ...o, status: "cancelled" } : o)));
    try {
      await updateOrderStatus(outlet.id, order.id, "cancelled");
    } catch {
      toast.error("Couldn't cancel this order.");
      void load(outlet.id, true);
    }
  };

  const handleVoidItem = async (itemId: string) => {
    if (!outlet) return;
    const reason = prompt("Reason for voiding this item?");
    if (!reason?.trim()) return;
    try {
      await voidOrderItem(outlet.id, itemId, reason.trim());
      toast.success("Item voided");
      void load(outlet.id, true);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't void this item — you may need the orders:void permission.");
    }
  };

  if (error) {
    return (
      <AppShell section="Orders">
        <div className="flex h-full flex-col items-center justify-center gap-2 p-6 text-center">
          <div className="grid h-11 w-11 place-items-center rounded-xl border border-border bg-surface">
            <Utensils className="h-5 w-5 text-muted-foreground" />
          </div>
          <p className="mt-2 text-[13.5px] font-medium">{error}</p>
          <p className="max-w-sm text-[12.5px] text-muted-foreground">This screen talks to restaurant-cafe-backend directly — make sure it&apos;s running and that you&apos;re signed in.</p>
        </div>
      </AppShell>
    );
  }

  const active = (orders ?? []).filter((o) => o.status !== "billed" && o.status !== "cancelled");
  const history = (orders ?? []).filter((o) => o.status === "billed" || o.status === "cancelled");

  return (
    <AppShell section="Orders">
      <div className="mx-auto max-w-[1400px] space-y-6 p-6 lg:p-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <PageHeader eyebrow="Service" title="Orders" description={outlet ? `Live orders for ${outlet.name}, from the new POS backend.` : undefined} actions={[{ label: "Refresh", icon: RefreshCw, onClick: () => outlet && load(outlet.id, true) }]} />
          {outlets.length > 1 && outlet && (
            <Select
              value={outlet.id}
              onValueChange={(id) => {
                const next = outlets.find((o) => o.id === id);
                if (!next) return;
                setOutlet(next);
                setOrders(null);
                void load(id);
              }}
            >
              <SelectTrigger className="w-[200px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {outlets.map((o) => (
                  <SelectItem key={o.id} value={o.id}>
                    {o.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>

        {!orders ? (
          <div className="space-y-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-24 animate-pulse rounded-xl border border-border bg-surface-muted" />
            ))}
          </div>
        ) : orders.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border bg-surface/30 px-8 py-16 text-center">
            <div className="text-[13.5px] font-medium">No orders yet</div>
            <p className="mt-1 text-[12px] text-muted-foreground">Orders placed through POS will show up here automatically.</p>
          </div>
        ) : (
          <div className="space-y-6">
            {active.length > 0 && (
              <div className="space-y-2.5">
                {active.map((order) => (
                  <OrderCard key={order.id} order={order} onAdvance={handleAdvance} onCancel={handleCancel} onVoidItem={handleVoidItem} />
                ))}
              </div>
            )}
            {history.length > 0 && (
              <div>
                <div className="mb-2 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">History</div>
                <div className="space-y-2.5 opacity-70">
                  {history.map((order) => (
                    <OrderCard key={order.id} order={order} onAdvance={handleAdvance} onCancel={handleCancel} onVoidItem={handleVoidItem} />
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

function OrderCard({
  order,
  onAdvance,
  onCancel,
  onVoidItem,
}: {
  order: Order;
  onAdvance: (order: Order, next: OrderStatus) => void;
  onCancel: (order: Order) => void;
  onVoidItem: (itemId: string) => void;
}) {
  const next = NEXT_STATUS[order.status as OrderStatus];
  const nextLabel = NEXT_LABEL[order.status as OrderStatus];
  const canCancel = order.status !== "billed" && order.status !== "cancelled";

  return (
    <div className="rounded-xl border border-border bg-surface p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-mono text-[12px] text-muted-foreground">#{order.id.slice(0, 6).toUpperCase()}</span>
            <Badge className={cn("text-[10.5px]", STATUS_COLOR[order.status as OrderStatus])}>{STATUS_LABEL[order.status as OrderStatus]}</Badge>
          </div>
          <div className="mt-0.5 text-[13.5px] font-semibold">
            {order.orderType === "dine_in" ? "Dine-in" : order.orderType === "delivery" ? "Delivery" : "Takeaway"}
            {order.customerName ? ` · ${order.customerName}` : ""}
          </div>
        </div>
        <div className="text-right">
          <div className="text-[13.5px] font-semibold num">{money(order.subtotal)}</div>
          <div className="text-[11px] text-muted-foreground">{new Date(order.createdAt).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}</div>
        </div>
      </div>
      <ul className="mt-2.5 space-y-1 border-t border-border pt-2.5">
        {order.items.map((i) => (
          <li key={i.id} className={cn("flex items-center justify-between gap-2 text-[13px]", i.status === "voided" && "text-muted-foreground line-through")}>
            <span>
              <span className="font-semibold num">{i.quantity}×</span> {i.productName}
              {i.variantLabel ? ` (${i.variantLabel})` : ""}
            </span>
            {i.status !== "voided" && (
              <button onClick={() => onVoidItem(i.id)} className="text-[11px] text-muted-foreground hover:text-destructive" title="Void item">
                <X className="h-3 w-3" />
              </button>
            )}
          </li>
        ))}
      </ul>
      {(next || canCancel) && (
        <div className="mt-3 flex gap-2 border-t border-border pt-3">
          {next && nextLabel && (
            <Button size="sm" className="flex-1" onClick={() => onAdvance(order, next)}>
              {nextLabel}
            </Button>
          )}
          {canCancel && (
            <Button size="sm" variant="outline" onClick={() => onCancel(order)}>
              Cancel
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

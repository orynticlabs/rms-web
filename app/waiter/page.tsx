"use client";

// Waiter Panel — mobile view of the same live data the desktop admin uses, from the one backend:
// this outlet's orders and tables (GET /outlets/:id/orders, /tables), "mark served"
// (PATCH order status), and clearing a guest's "call waiter"/"request bill" flag from the QR menu
// (PATCH /outlets/:id/sessions/:id). Polls every 6s.

import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { LogOut, Bell, Receipt, ChefHat, Clock, CheckCircle2, UtensilsCrossed } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/dashboard/EmptyState";
import { cn } from "@/lib/utils";
import { useOryCMSSession, hasOryCMSClientPermission } from "@/hooks";
import {
  listOrders,
  listTables,
  logout,
  updateOrderStatus,
  updateTableSession,
  type DiningTable,
  type Order,
  type OrderStatus,
} from "@/lib/pos-api";
import { defaultOutlet } from "@/lib/theme-plans";

const POLL_MS = 6000;

const WAITER_CALL_RE = /^Guest called a waiter.*$/gm;
const waiterCalled = (t: DiningTable) => Boolean(t.activeSession?.notes && /Guest called a waiter/.test(t.activeSession.notes));
const billRequested = (t: DiningTable) => t.activeSession?.billState === "bill_requested";
const itemsText = (o: Order) =>
  o.items
    .filter((i) => i.status !== "voided")
    .map((i) => `${i.quantity}× ${i.productName}`)
    .join(", ");

const STATUS_LABEL: Record<OrderStatus, string> = { placed: "New", preparing: "Preparing", ready: "Ready", served: "Served", billed: "Billed", cancelled: "Cancelled" };
const STATUS_CLASS: Record<OrderStatus, string> = {
  placed: "bg-brand-orange/10 text-brand-orange border-brand-orange/20",
  preparing: "bg-amber-500/10 text-amber-600 border-amber-500/20",
  ready: "bg-success/10 text-success border-success/20",
  served: "bg-surface-muted text-muted-foreground border-border",
  billed: "bg-surface-muted text-muted-foreground border-border",
  cancelled: "bg-destructive/10 text-destructive border-destructive/20",
};
const tableClass = (t: DiningTable) =>
  t.activeSession ? "bg-brand-orange/10 text-brand-orange" : "bg-surface-muted text-muted-foreground";

function where(o: Order, tables: DiningTable[]): string {
  if (o.orderType === "dine_in") {
    if (o.tableLabel) return `Table ${o.tableLabel}`;
    const t = tables.find((x) => x.activeSession && x.activeSession.id === o.tableSessionId);
    return t ? `Table ${t.label}` : "Dine-in";
  }
  return `Takeaway · ${o.customerName ?? "Guest"}`;
}

function minutesAgo(iso: string): number {
  return Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60000));
}

export default function WaiterDashboardPage() {
  const { user, permissions, loaded } = useOryCMSSession();
  const canTakeOrders = hasOryCMSClientPermission(permissions, "orders", "write");
  const outletIdRef = useRef<string | null>(null);

  const [orders, setOrders] = useState<Order[] | null>(null);
  const [tables, setTables] = useState<DiningTable[] | null>(null);
  const [loadingData, setLoadingData] = useState(true);
  const prevReadyIds = useRef<Set<string> | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = async () => {
    try {
      if (!outletIdRef.current) outletIdRef.current = (await defaultOutlet())?.id ?? null;
      const outletId = outletIdRef.current;
      if (!outletId) return;
      const [fetchedOrders, fetchedTables] = await Promise.all([listOrders(outletId), listTables(outletId)]);

      if (prevReadyIds.current) {
        const newlyReady = fetchedOrders.filter((o) => o.status === "ready" && !prevReadyIds.current!.has(o.id));
        newlyReady.forEach((o) =>
          toast.message(`Order ready — ${where(o, fetchedTables)}`, { description: itemsText(o) }),
        );
      }
      prevReadyIds.current = new Set(fetchedOrders.filter((o) => o.status === "ready").map((o) => o.id));

      setOrders(fetchedOrders);
      setTables(fetchedTables);
    } catch {
      // Fails quiet on background polls — a transient network blip shouldn't spam a waiter mid-shift.
    } finally {
      setLoadingData(false);
    }
  };

  useEffect(() => {
    if (!canTakeOrders) return;
    void load();
    const interval = setInterval(() => void load(), POLL_MS);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canTakeOrders]);

  const handleMarkServed = async (order: Order) => {
    setBusyId(order.id);
    setOrders((prev) => prev && prev.map((o) => (o.id === order.id ? { ...o, status: "served" } : o)));
    try {
      await updateOrderStatus(outletIdRef.current!, order.id, "served");
      toast.success("Marked as served");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't update the order.");
      void load();
    } finally {
      setBusyId(null);
    }
  };

  const handleAcknowledge = async (table: DiningTable, clear: "bill" | "waiter") => {
    const session = table.activeSession;
    if (!session || !outletIdRef.current) return;
    try {
      await updateTableSession(
        outletIdRef.current,
        session.id,
        clear === "bill" ? { billState: "payment_pending" } : { notes: (session.notes ?? "").replace(WAITER_CALL_RE, "").trim() },
      );
      void load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't clear that.");
    }
  };

  const handleSignOut = async () => {
    await logout();
    window.location.href = "/waiter/login";
  };

  if (!loaded) return null;

  if (!canTakeOrders) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-background px-6 text-center text-foreground">
        <UtensilsCrossed className="h-8 w-8 text-muted-foreground" />
        <p className="text-[14px] font-medium">Your role doesn&apos;t have access to the Waiter Panel.</p>
        <p className="max-w-xs text-[12.5px] text-muted-foreground">Signed in as {user?.name} ({user?.email}). Ask your Owner or Administrator to assign a role that can take orders.</p>
        <Button variant="outline" onClick={handleSignOut}>
          <LogOut className="mr-2 h-3.5 w-3.5" />
          Sign out
        </Button>
      </div>
    );
  }

  const active = (orders ?? []).filter((o) => o.status === "placed" || o.status === "preparing" || o.status === "ready");
  const readyOrders = active.filter((o) => o.status === "ready");
  const flaggedSessions = (tables ?? []).filter((t) => waiterCalled(t) || billRequested(t));

  return (
    <div className="min-h-screen bg-background pb-10 text-foreground">
      <header className="sticky top-0 z-10 flex items-center justify-between border-b border-border bg-background/95 px-4 py-3 backdrop-blur">
        <div>
          <div className="text-[15px] font-semibold leading-tight">Waiter Panel</div>
          <div className="text-[11.5px] text-muted-foreground">{user?.name}</div>
        </div>
        <Button variant="ghost" size="icon" onClick={handleSignOut} aria-label="Sign out">
          <LogOut className="h-4 w-4" />
        </Button>
      </header>

      <div className="mx-auto max-w-[480px] space-y-5 px-4 py-4">
        {flaggedSessions.length > 0 && (
          <section className="space-y-2">
            {flaggedSessions.map((t) => (
              <div key={t.id} className="flex items-center justify-between gap-2 rounded-xl border border-brand-orange/30 bg-brand-orange/5 px-3.5 py-2.5">
                <div className="flex items-center gap-2 text-[12.5px] font-medium">
                  {billRequested(t) ? <Receipt className="h-4 w-4 text-brand-orange" /> : <Bell className="h-4 w-4 text-brand-orange" />}
                  Table {t.label} — {billRequested(t) ? "Bill requested" : "Called a waiter"}
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  className="h-7 shrink-0 text-[11.5px]"
                  onClick={() => handleAcknowledge(t, billRequested(t) ? "bill" : "waiter")}
                >
                  Clear
                </Button>
              </div>
            ))}
          </section>
        )}

        <section>
          <div className="mb-2 flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.08em] text-muted-foreground">
            <CheckCircle2 className="h-3 w-3" />
            Ready to serve {readyOrders.length > 0 && <span className="text-foreground">({readyOrders.length})</span>}
          </div>
          {loadingData ? (
            <div className="h-20 animate-pulse rounded-xl bg-surface-muted" />
          ) : readyOrders.length === 0 ? (
            <EmptyState title="Nothing ready yet" detail="Orders the kitchen marks ready will show up here." />
          ) : (
            <div className="space-y-2.5">
              {readyOrders.map((o) => (
                <div key={o.id} className="rounded-xl border border-success/30 bg-success/5 p-3.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-[13.5px] font-semibold">
                        {where(o, tables ?? [])}
                      </div>
                      <div className="mt-0.5 text-[12px] text-muted-foreground">{itemsText(o)}</div>
                    </div>
                    <Badge variant="outline" className={cn("shrink-0 border", STATUS_CLASS.ready)}>
                      Ready
                    </Badge>
                  </div>
                  <Button className="mt-3 h-9 w-full" onClick={() => handleMarkServed(o)} disabled={busyId === o.id}>
                    {busyId === o.id ? "Updating…" : "Mark as served"}
                  </Button>
                </div>
              ))}
            </div>
          )}
        </section>

        <section>
          <div className="mb-2 flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.08em] text-muted-foreground">
            <ChefHat className="h-3 w-3" />
            Active orders
          </div>
          {loadingData ? (
            <div className="space-y-2">
              {Array.from({ length: 2 }).map((_, i) => (
                <div key={i} className="h-16 animate-pulse rounded-xl bg-surface-muted" />
              ))}
            </div>
          ) : active.length === 0 ? (
            <EmptyState title="No active orders" detail="New orders from the floor will appear here." />
          ) : (
            <div className="space-y-2">
              {active.map((o) => (
                <div key={o.id} className="rounded-xl border border-border bg-surface p-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="truncate text-[13px] font-medium">
                        {where(o, tables ?? [])}
                      </div>
                      <div className="mt-0.5 flex items-center gap-1 text-[11px] text-muted-foreground">
                        <Clock className="h-3 w-3" />
                        {minutesAgo(o.createdAt)} min ago
                      </div>
                    </div>
                    <Badge variant="outline" className={cn("shrink-0 border text-[11px]", STATUS_CLASS[o.status as OrderStatus])}>
                      {STATUS_LABEL[o.status as OrderStatus]}
                    </Badge>
                  </div>
                  <div className="mt-1.5 truncate text-[11.5px] text-muted-foreground">{itemsText(o)}</div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section>
          <div className="mb-2 text-[11px] font-medium uppercase tracking-[0.08em] text-muted-foreground">Tables</div>
          {loadingData ? (
            <div className="h-16 animate-pulse rounded-xl bg-surface-muted" />
          ) : (
            <div className="grid grid-cols-4 gap-2">
              {(tables ?? []).map((t) => (
                <div key={t.id} className={cn("rounded-lg px-2 py-2.5 text-center", tableClass(t))}>
                  <div className="text-[13px] font-semibold">{t.label}</div>
                  <div className="text-[10px] opacity-80">{t.activeSession ? "Occupied" : "Free"}</div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

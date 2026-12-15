"use client";

// Waiter Panel dashboard — mobile-only, reuses the exact same APIs as the desktop admin:
// GET/PATCH /api/orders (orycms/lib/orders.ts), GET /api/tables (orycms/lib/tables.ts), and
// PATCH /api/sessions/:id (acknowledging a guest's "call waiter"/"request bill" flag) — nothing
// here is a new backend; see app/admin/orders and app/admin/tables for the desktop equivalents
// of this same data. Polls every 6s, same "real-time means always-correct-on-next-read" scope
// boundary as the rest of this app (AGENTS.md "Orders sync") — no WebSockets/SSE.

import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { LogOut, Bell, Receipt, ChefHat, Clock, CheckCircle2, UtensilsCrossed } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/dashboard/EmptyState";
import { cn } from "@/lib/utils";
import { useOryCMSSession, hasOryCMSClientPermission } from "@/hooks";
import type { Order, OrderStatus } from "@/lib/orders";
import type { DiningTable } from "@/lib/tables";

const POLL_MS = 6000;

async function fetchJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, { ...init, headers: { "Content-Type": "application/json", ...init?.headers } });
  const body = (await res.json().catch(() => null)) as { success?: boolean; data?: T; error?: { message: string } } | null;
  if (!res.ok || !body?.success) throw new Error(body?.error?.message ?? "Request failed.");
  return body.data as T;
}

const STATUS_LABEL: Record<OrderStatus, string> = { new: "New", preparing: "Preparing", ready: "Ready", completed: "Served", cancelled: "Cancelled" };
const STATUS_CLASS: Record<OrderStatus, string> = {
  new: "bg-brand-orange/10 text-brand-orange border-brand-orange/20",
  preparing: "bg-amber-500/10 text-amber-600 border-amber-500/20",
  ready: "bg-success/10 text-success border-success/20",
  completed: "bg-surface-muted text-muted-foreground border-border",
  cancelled: "bg-destructive/10 text-destructive border-destructive/20",
};
const TABLE_STATUS_CLASS: Record<DiningTable["status"], string> = {
  free: "bg-surface-muted text-muted-foreground",
  occupied: "bg-brand-orange/10 text-brand-orange",
  reserved: "bg-info/10 text-info",
  cleaning: "bg-amber-500/10 text-amber-600",
};

function minutesAgo(iso: string): number {
  return Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60000));
}

export default function WaiterDashboardPage() {
  const { user, permissions, loaded } = useOryCMSSession();
  const canTakeOrders = hasOryCMSClientPermission(permissions, "orders", "write");

  const [orders, setOrders] = useState<Order[] | null>(null);
  const [tables, setTables] = useState<DiningTable[] | null>(null);
  const [loadingData, setLoadingData] = useState(true);
  const prevReadyIds = useRef<Set<string> | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = async () => {
    try {
      const [{ orders: fetchedOrders }, { tables: fetchedTables }] = await Promise.all([
        fetchJson<{ orders: Order[] }>("/api/orders"),
        fetchJson<{ tables: DiningTable[] }>("/api/tables"),
      ]);

      if (prevReadyIds.current) {
        const newlyReady = fetchedOrders.filter((o) => o.status === "ready" && !prevReadyIds.current!.has(o.id));
        newlyReady.forEach((o) =>
          toast.message(`Order ready — ${o.orderType === "dine-in" && o.tableLabel ? `Table ${o.tableLabel}` : "Takeaway"}`, {
            description: o.items.map((i) => `${i.quantity}× ${i.name}`).join(", "),
          }),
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
    setOrders((prev) => prev && prev.map((o) => (o.id === order.id ? { ...o, status: "completed" } : o)));
    try {
      await fetchJson(`/api/orders/${order.id}`, { method: "PATCH", body: JSON.stringify({ status: "completed" }) });
      toast.success("Marked as served");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't update the order.");
      void load();
    } finally {
      setBusyId(null);
    }
  };

  const handleAcknowledge = async (sessionId: string, clear: "bill" | "waiter") => {
    try {
      await fetchJson(`/api/sessions/${sessionId}`, { method: "PATCH", body: JSON.stringify({ clear }) });
      void load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't clear that.");
    }
  };

  const handleSignOut = async () => {
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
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

  const active = (orders ?? []).filter((o) => o.status === "new" || o.status === "preparing" || o.status === "ready");
  const readyOrders = active.filter((o) => o.status === "ready");
  const flaggedSessions = (tables ?? []).filter((t) => t.session?.waiterCalled || t.session?.billRequested);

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
                  {t.session?.billRequested ? <Receipt className="h-4 w-4 text-brand-orange" /> : <Bell className="h-4 w-4 text-brand-orange" />}
                  Table {t.label} — {t.session?.billRequested ? "Bill requested" : "Needs attention"}
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  className="h-7 shrink-0 text-[11.5px]"
                  onClick={() => handleAcknowledge(t.session!.id, t.session?.billRequested ? "bill" : "waiter")}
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
                        {o.orderType === "dine-in" && o.tableLabel ? `Table ${o.tableLabel}` : `Takeaway · ${o.customerName}`}
                      </div>
                      <div className="mt-0.5 text-[12px] text-muted-foreground">{o.items.map((i) => `${i.quantity}× ${i.name}`).join(", ")}</div>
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
                        {o.orderType === "dine-in" && o.tableLabel ? `Table ${o.tableLabel}` : `Takeaway · ${o.customerName}`}
                      </div>
                      <div className="mt-0.5 flex items-center gap-1 text-[11px] text-muted-foreground">
                        <Clock className="h-3 w-3" />
                        {minutesAgo(o.createdAt)} min ago
                      </div>
                    </div>
                    <Badge variant="outline" className={cn("shrink-0 border text-[11px]", STATUS_CLASS[o.status])}>
                      {STATUS_LABEL[o.status]}
                    </Badge>
                  </div>
                  <div className="mt-1.5 truncate text-[11.5px] text-muted-foreground">{o.items.map((i) => `${i.quantity}× ${i.name}`).join(", ")}</div>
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
                <div key={t.id} className={cn("rounded-lg px-2 py-2.5 text-center", TABLE_STATUS_CLASS[t.status])}>
                  <div className="text-[13px] font-semibold">{t.label}</div>
                  <div className="text-[10px] capitalize opacity-80">{t.status}</div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

"use client";

// Kitchen Display (KDS) — every open ticket in three lanes, oldest first, with live prep timers
// and delayed-order alerts. Bumping a ticket uses the same PATCH /api/orders/:id as the Orders
// page, so both views always agree. Polls every 5s — see app/admin/orders/page.tsx for why
// polling rather than push.

import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { AlertTriangle, ChefHat, Clock, Maximize2, RefreshCw } from "lucide-react";
import { AppShell } from "@/components/dashboard/AppShell";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { EmptyState } from "@/components/dashboard/EmptyState";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { api } from "@/lib/client-api";
import type { Order, OrderStatus } from "@/lib/orders";
import { useVoiceAnnouncer } from "@/hooks";
import type { AnnounceableOrder } from "@/lib/voice-announcer";

const POLL_MS = 5000;
/** Doc: "delayed-order alerts". Amber after WARN, red after LATE minutes since the order came in. */
const WARN_MIN = 10;
const LATE_MIN = 20;

const LANES: { status: OrderStatus; title: string; next: OrderStatus; action: string }[] = [
  { status: "new", title: "New", next: "preparing", action: "Start" },
  { status: "preparing", title: "Preparing", next: "ready", action: "Ready" },
  { status: "ready", title: "Ready to serve", next: "completed", action: "Served" },
];

const minutesSince = (iso: string, now: number) => Math.max(0, Math.floor((now - new Date(iso).getTime()) / 60000));
const kot = (id: string) => id.slice(0, 6).toUpperCase();

const toAnnounceable = (o: Order): AnnounceableOrder => ({
  shortId: kot(o.id),
  tableLabel: o.tableLabel,
  orderType: o.orderType,
  items: o.items.map((i) => ({ name: i.name, quantity: i.quantity })),
});

export default function KitchenDisplayPage() {
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const seen = useRef<Set<string> | null>(null);
  const { announceNewOrder } = useVoiceAnnouncer();

  const load = async (manual = false) => {
    try {
      const { orders: fetched } = await api<{ orders: Order[] }>("/api/kitchen");
      if (seen.current) {
        const fresh = fetched.filter((o) => o.status === "new" && !seen.current!.has(o.id));
        if (fresh.length) {
          toast.message(`${fresh.length} new ticket${fresh.length > 1 ? "s" : ""}`, { description: fresh.map((o) => `KOT #${kot(o.id)}`).join(", ") });
          fresh.forEach((o) => announceNewOrder(toAnnounceable(o), "storefront"));
        }
      }
      seen.current = new Set(fetched.map((o) => o.id));
      setOrders(fetched);
    } catch (err) {
      if (manual || !orders) toast.error(err instanceof Error ? err.message : "Couldn't load the kitchen queue.");
    }
  };

  useEffect(() => {
    void load();
    const poll = setInterval(() => void load(), POLL_MS);
    const tick = setInterval(() => setNow(Date.now()), 15_000);
    return () => {
      clearInterval(poll);
      clearInterval(tick);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const bump = async (order: Order, next: OrderStatus) => {
    setOrders((prev) => (prev ?? []).map((o) => (o.id === order.id ? { ...o, status: next } : o)).filter((o) => o.status !== "completed"));
    try {
      await api(`/api/orders/${order.id}`, { method: "PATCH", body: JSON.stringify({ status: next }) });
    } catch {
      toast.error(`Couldn't update KOT #${kot(order.id)}.`);
      void load(true);
    }
  };

  const late = (orders ?? []).filter((o) => o.status !== "ready" && minutesSince(o.createdAt, now) >= LATE_MIN).length;

  return (
    <AppShell section="Kitchen Display">
      <div className="mx-auto max-w-[1400px] space-y-5 p-6 lg:p-8">
        <PageHeader
          eyebrow="Service"
          title="Kitchen Display"
          description="Live tickets from your website, QR tables and counter. Tap to move each one along."
          actions={[
            { label: "Full screen", icon: Maximize2, onClick: () => document.documentElement.requestFullscreen?.().catch(() => {}) },
            { label: "Refresh", icon: RefreshCw, onClick: () => load(true) },
          ]}
        />

        {!orders ? (
          <div className="grid gap-4 lg:grid-cols-3">
            {LANES.map((l) => (
              <div key={l.status} className="h-96 animate-pulse rounded-xl border border-border bg-surface-muted" />
            ))}
          </div>
        ) : orders.length === 0 ? (
          <EmptyState title="Kitchen is clear" detail="New orders appear here instantly, oldest first, with a timer on each ticket." />
        ) : (
          <>
            {late > 0 && (
              <div className="flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-2.5 text-[12.5px] font-medium text-destructive">
                <AlertTriangle className="h-4 w-4" />
                {late} ticket{late > 1 ? "s" : ""} waiting over {LATE_MIN} minutes
              </div>
            )}
            <div className="grid gap-4 lg:grid-cols-3">
              {LANES.map((lane) => {
                const tickets = orders.filter((o) => o.status === lane.status);
                return (
                  <section key={lane.status} className="rounded-xl border border-border bg-surface-muted/40 p-3">
                    <div className="mb-3 flex items-center justify-between px-1">
                      <h2 className="text-[13px] font-semibold">{lane.title}</h2>
                      <span className="rounded-full bg-surface px-2 py-0.5 text-[11px] font-semibold num">{tickets.length}</span>
                    </div>
                    <div className="space-y-3">
                      {tickets.length === 0 && <p className="px-1 py-6 text-center text-[12px] text-muted-foreground">Nothing here</p>}
                      {tickets.map((o) => {
                        const mins = minutesSince(lane.status === "ready" ? (o.readyAt ?? o.createdAt) : o.createdAt, now);
                        const tone = lane.status === "ready" ? "ok" : mins >= LATE_MIN ? "late" : mins >= WARN_MIN ? "warn" : "ok";
                        return (
                          <article
                            key={o.id}
                            className={cn(
                              "rounded-lg border bg-surface p-3 shadow-xs",
                              tone === "late" ? "border-destructive/50" : tone === "warn" ? "border-amber-500/50" : "border-border",
                            )}
                          >
                            <header className="flex items-start justify-between gap-2">
                              <div>
                                <div className="font-mono text-[12px] text-muted-foreground">KOT #{kot(o.id)}</div>
                                <div className="text-[14px] font-semibold">
                                  {o.orderType === "dine-in" ? (o.tableLabel ? `Table ${o.tableLabel}` : "Dine-in") : "Takeaway"}
                                </div>
                                <div className="text-[11.5px] text-muted-foreground">{o.customerName}</div>
                              </div>
                              <span
                                className={cn(
                                  "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11.5px] font-semibold num",
                                  tone === "late" ? "bg-destructive/10 text-destructive" : tone === "warn" ? "bg-amber-500/10 text-amber-700" : "bg-surface-muted text-muted-foreground",
                                )}
                              >
                                <Clock className="h-3 w-3" />
                                {mins}m{lane.status === "ready" ? " ready" : ""}
                              </span>
                            </header>
                            <ul className="mt-2.5 space-y-1 border-t border-border pt-2.5">
                              {o.items.map((i) => (
                                <li key={i.id} className="flex gap-2 text-[13px]">
                                  <span className="w-6 shrink-0 font-semibold num">{i.quantity}×</span>
                                  <span>{i.name}</span>
                                </li>
                              ))}
                            </ul>
                            {o.notes && <p className="mt-2 rounded-md bg-amber-500/10 px-2 py-1 text-[12px] text-amber-800">{o.notes}</p>}
                            <Button className="mt-3 h-9 w-full text-[12.5px]" variant={lane.status === "ready" ? "outline" : "default"} onClick={() => bump(o, lane.next)}>
                              {lane.status === "new" && <ChefHat className="mr-1.5 h-3.5 w-3.5" />}
                              {lane.action}
                            </Button>
                          </article>
                        );
                      })}
                    </div>
                  </section>
                );
              })}
            </div>
          </>
        )}
      </div>
    </AppShell>
  );
}

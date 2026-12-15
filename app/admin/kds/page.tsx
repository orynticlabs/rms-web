"use client";

// Kitchen Display against restaurant-cafe-backend's Module 02 Phase 3 KOT/KDS backend — the
// third admin screen on the new backend after /admin/pos and /admin/billing. Deliberately a NEW
// route, not a replacement of /admin/kitchen: that page is real, working, and serving real
// old-schema data, with no migration path onto this new backend's Catalog/Order models yet (same
// "don't orphan real data" reasoning /admin/pos and /admin/billing were built under). The two
// coexist until a real data-migration decision is made.
//
// Lane layout and late-ticket coloring borrowed from app/admin/kitchen/page.tsx (a proven,
// already-built UI pattern) — only the data source changes, from the old schema's Order status to
// this backend's KitchenTicket.

import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { AlertTriangle, ChefHat, Clock, Settings2, Utensils } from "lucide-react";
import { AppShell } from "@/components/dashboard/AppShell";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { EmptyState } from "@/components/dashboard/EmptyState";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import {
  listOutlets,
  listTickets,
  updateTicketStatus,
  listStations,
  createStation,
  updateStation,
  listCategories,
  listProductsInCategory,
  listProductStations,
  assignProductStation,
  unassignProductStation,
  type KitchenTicket,
  type KitchenTicketStatus,
  type Outlet,
  type KdsStation,
  type Category,
  type Product,
  type ProductStation,
} from "@/lib/pos-api";

const POLL_MS = 5000;
const WARN_MIN = 10;
const LATE_MIN = 20;

const LANES: { status: KitchenTicketStatus; title: string; next: KitchenTicketStatus; action: string }[] = [
  { status: "new", title: "New", next: "preparing", action: "Start" },
  { status: "preparing", title: "Preparing", next: "ready", action: "Ready" },
  { status: "ready", title: "Ready to serve", next: "ready", action: "Served" },
];

const minutesSince = (iso: string, now: number) => Math.max(0, Math.floor((now - new Date(iso).getTime()) / 60000));
const kot = (id: string) => id.slice(0, 6).toUpperCase();

export default function KdsPage() {
  const [outlet, setOutlet] = useState<Outlet | null>(null);
  const [outlets, setOutlets] = useState<Outlet[]>([]);
  const [tickets, setTickets] = useState<KitchenTicket[] | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [error, setError] = useState<string | null>(null);
  const seen = useRef<Set<string> | null>(null);

  const load = async (outletId: string, manual = false) => {
    try {
      const fetched = await listTickets(outletId);
      if (seen.current) {
        const fresh = fetched.filter((t) => t.status === "new" && !seen.current!.has(t.id));
        if (fresh.length) toast.message(`${fresh.length} new ticket${fresh.length > 1 ? "s" : ""}`, { description: fresh.map((t) => `KOT #${kot(t.id)}`).join(", ") });
      }
      seen.current = new Set(fetched.map((t) => t.id));
      setTickets(fetched);
    } catch (err) {
      if (manual || !tickets) toast.error(err instanceof Error ? err.message : "Couldn't load the kitchen queue.");
    }
  };

  // Bootstrap: outlet -> tickets, once a JWT session exists (see login page's best-effort
  // desktopLogin()) — same pattern as app/admin/pos/page.tsx.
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
    const tick = setInterval(() => setNow(Date.now()), 15_000);
    return () => {
      clearInterval(poll);
      clearInterval(tick);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [outlet?.id]);

  const bump = async (ticket: KitchenTicket, next: KitchenTicketStatus) => {
    if (!outlet) return;
    setTickets((prev) => (prev ?? []).map((t) => (t.id === ticket.id ? { ...t, status: next } : t)));
    try {
      await updateTicketStatus(outlet.id, ticket.id, next);
      if (next === "ready") setTickets((prev) => (prev ?? []).filter((t) => t.id !== ticket.id || next !== "ready"));
    } catch {
      toast.error(`Couldn't update KOT #${kot(ticket.id)}.`);
      void load(outlet.id, true);
    }
  };

  // "Served" on the Ready lane has nowhere further to go in this backend yet (no "served"/
  // "completed" KitchenTicketStatus value exists) — it just drops the ticket from view locally,
  // the ticket's own status stays "ready" server-side. A real "served" state is a backend change,
  // out of scope for this first pass.
  const [servedIds, setServedIds] = useState<Set<string>>(new Set());
  const [stationsOpen, setStationsOpen] = useState(false);
  const markServed = (ticket: KitchenTicket) => setServedIds((prev) => new Set(prev).add(ticket.id));

  const visibleTickets = (tickets ?? []).filter((t) => !servedIds.has(t.id));
  const late = visibleTickets.filter((t) => t.status !== "ready" && minutesSince(t.createdAt, now) >= LATE_MIN).length;

  if (error) {
    return (
      <AppShell section="Kitchen Display">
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

  return (
    <AppShell section="Kitchen Display">
      <div className="mx-auto max-w-[1600px] space-y-5 p-6 lg:p-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <PageHeader eyebrow="Service" title="Kitchen Display" description={outlet ? `Live tickets for ${outlet.name}, from the new POS backend.` : undefined} />
          <div className="flex items-center gap-2">
            {outlet && (
              <Button variant="outline" size="sm" onClick={() => setStationsOpen(true)}>
                <Settings2 className="mr-1.5 h-3.5 w-3.5" />
                Stations
              </Button>
            )}
            {outlets.length > 1 && outlet && (
              <Select
                value={outlet.id}
                onValueChange={(id) => {
                  const next = outlets.find((o) => o.id === id);
                  if (!next) return;
                  setOutlet(next);
                  setTickets(null);
                  seen.current = null;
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
        </div>

        {!tickets ? (
          <div className="grid gap-4 lg:grid-cols-3">
            {LANES.map((l) => (
              <div key={l.status} className="h-96 animate-pulse rounded-xl border border-border bg-surface-muted" />
            ))}
          </div>
        ) : visibleTickets.length === 0 ? (
          <EmptyState title="Kitchen is clear" detail="New orders placed through POS appear here instantly, oldest first, with a timer on each ticket." />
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
                const laneTickets = visibleTickets.filter((t) => t.status === lane.status);
                return (
                  <section key={lane.status} className="rounded-xl border border-border bg-surface-muted/40 p-3">
                    <div className="mb-3 flex items-center justify-between px-1">
                      <h2 className="text-[13px] font-semibold">{lane.title}</h2>
                      <span className="rounded-full bg-surface px-2 py-0.5 text-[11px] font-semibold num">{laneTickets.length}</span>
                    </div>
                    <div className="space-y-3">
                      {laneTickets.length === 0 && <p className="px-1 py-6 text-center text-[12px] text-muted-foreground">Nothing here</p>}
                      {laneTickets.map((t) => {
                        const mins = minutesSince(lane.status === "ready" ? (t.readyAt ?? t.createdAt) : t.createdAt, now);
                        const tone = lane.status === "ready" ? "ok" : mins >= LATE_MIN ? "late" : mins >= WARN_MIN ? "warn" : "ok";
                        return (
                          <article
                            key={t.id}
                            className={cn(
                              "rounded-lg border bg-surface p-3 shadow-xs",
                              tone === "late" ? "border-destructive/50" : tone === "warn" ? "border-amber-500/50" : "border-border",
                            )}
                          >
                            <header className="flex items-start justify-between gap-2">
                              <div>
                                <div className="font-mono text-[12px] text-muted-foreground">KOT #{kot(t.id)}</div>
                                <div className="text-[14px] font-semibold">{t.order.orderType === "dine_in" ? (t.tableLabel ? `Table ${t.tableLabel}` : "Dine-in") : "Takeaway"}</div>
                                <div className="text-[11.5px] text-muted-foreground">{t.station?.name ?? "General"}{t.order.customerName ? ` · ${t.order.customerName}` : ""}</div>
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
                              {t.items.map((i) => (
                                <li key={i.orderItemId} className="flex gap-2 text-[13px]">
                                  <span className="w-6 shrink-0 font-semibold num">{i.orderItem.quantity}×</span>
                                  <span>
                                    {i.orderItem.productName}
                                    {i.orderItem.variantLabel ? ` (${i.orderItem.variantLabel})` : ""}
                                  </span>
                                </li>
                              ))}
                            </ul>
                            <Button
                              className="mt-3 h-9 w-full text-[12.5px]"
                              variant={lane.status === "ready" ? "outline" : "default"}
                              onClick={() => (lane.status === "ready" ? markServed(t) : bump(t, lane.next))}
                            >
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

      {outlet && <StationsDialog open={stationsOpen} onOpenChange={setStationsOpen} outletId={outlet.id} />}
    </AppShell>
  );
}

function StationsDialog({ open, onOpenChange, outletId }: { open: boolean; onOpenChange: (open: boolean) => void; outletId: string }) {
  const [stations, setStations] = useState<KdsStation[]>([]);
  const [products, setProducts] = useState<(Product & { categoryName: string })[]>([]);
  const [assignments, setAssignments] = useState<Map<string, string>>(new Map()); // productId -> stationId
  const [loading, setLoading] = useState(true);
  const [newStationName, setNewStationName] = useState("");
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    if (!open) return;
    setLoading(true);
    void (async () => {
      try {
        const [fetchedStations, categories, fetchedAssignments] = await Promise.all([
          listStations(outletId),
          listCategories(),
          listProductStations(outletId),
        ]);
        setStations(fetchedStations);
        setAssignments(new Map(fetchedAssignments.map((a) => [a.productId, a.stationId])));
        const perCategory = await Promise.all(categories.map((c) => listProductsInCategory(c.id).then((ps) => ps.map((p) => ({ ...p, categoryName: c.name })))));
        setProducts(perCategory.flat());
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Couldn't load stations.");
      } finally {
        setLoading(false);
      }
    })();
  }, [open, outletId]);

  const handleAddStation = async () => {
    if (!newStationName.trim()) return;
    setAdding(true);
    try {
      const station = await createStation(outletId, { name: newStationName.trim() });
      setStations((prev) => [...prev, station]);
      setNewStationName("");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't add this station.");
    } finally {
      setAdding(false);
    }
  };

  const handleToggleStation = async (station: KdsStation, isActive: boolean) => {
    setStations((prev) => prev.map((s) => (s.id === station.id ? { ...s, isActive } : s)));
    try {
      await updateStation(outletId, station.id, { isActive });
    } catch {
      toast.error(`Couldn't update ${station.name}.`);
      setStations((prev) => prev.map((s) => (s.id === station.id ? { ...s, isActive: !isActive } : s)));
    }
  };

  const handleAssign = async (productId: string, stationId: string) => {
    const prevStationId = assignments.get(productId);
    setAssignments((prev) => new Map(prev).set(productId, stationId));
    try {
      if (stationId === "none") {
        await unassignProductStation(outletId, productId);
        setAssignments((prev) => {
          const next = new Map(prev);
          next.delete(productId);
          return next;
        });
      } else {
        await assignProductStation(outletId, productId, stationId);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't update routing.");
      setAssignments((prev) => {
        const next = new Map(prev);
        if (prevStationId) next.set(productId, prevStationId);
        else next.delete(productId);
        return next;
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[80vh] max-w-[640px] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Kitchen stations</DialogTitle>
          <DialogDescription>Which counter (Grill, Dessert, Bar…) each dish routes to. Unrouted items land on a shared "General" ticket.</DialogDescription>
        </DialogHeader>
        {loading ? (
          <div className="h-40 animate-pulse rounded-lg bg-surface-muted" />
        ) : (
          <div className="space-y-5">
            <div className="space-y-2">
              {stations.map((s) => (
                <div key={s.id} className="flex items-center justify-between rounded-md border border-border px-3 py-2">
                  <span className="text-[12.5px] font-medium">{s.name}</span>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] text-muted-foreground">Active</span>
                    <Switch checked={s.isActive} onCheckedChange={(v) => handleToggleStation(s, v)} />
                  </div>
                </div>
              ))}
              <div className="flex gap-1.5 pt-1">
                <Input value={newStationName} onChange={(e) => setNewStationName(e.target.value)} placeholder="New station, e.g. Grill" onKeyDown={(e) => e.key === "Enter" && handleAddStation()} />
                <Button onClick={handleAddStation} disabled={adding || !newStationName.trim()}>
                  Add
                </Button>
              </div>
            </div>

            {stations.length > 0 && (
              <div className="space-y-1.5">
                <div className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Routing</div>
                <div className="max-h-[280px] space-y-1 overflow-y-auto">
                  {products.map((p) => (
                    <div key={p.id} className="flex items-center justify-between gap-2 rounded-md px-2 py-1.5 hover:bg-surface-muted">
                      <div className="min-w-0">
                        <div className="truncate text-[12.5px] font-medium">{p.name}</div>
                        <div className="text-[10.5px] text-muted-foreground">{p.categoryName}</div>
                      </div>
                      <Select value={assignments.get(p.id) ?? "none"} onValueChange={(v) => handleAssign(p.id, v)}>
                        <SelectTrigger className="h-8 w-[160px] shrink-0">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">General (unrouted)</SelectItem>
                          {stations.map((s) => (
                            <SelectItem key={s.id} value={s.id}>
                              {s.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

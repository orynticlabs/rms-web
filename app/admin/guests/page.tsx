"use client";

// Customers against restaurant-cafe-backend's Orders backend — new route, not a replacement of
// /admin/customers: that page is real, working, and serving real old-schema data.
//
// Customer aggregation and segmentation (regulars/new/lapsed) are computed server-side
// (GET /outlets/:id/customers, OrdersService#listCustomers) as of the frontend/backend
// architecture audit — this page used to group raw listOrders() output and decide segments in
// the browser. It still calls listOrders() separately, but only to render a selected customer's
// order history in the detail panel — that's display, not a business decision, same distinction
// the audit drew. There is still no dedicated Customer model in rms-server (same as the old
// schema's own analytics.ts) — "a customer" is still just whoever shares a phone number.

import { useEffect, useState } from "react";
import { Phone, Search, Utensils } from "lucide-react";
import { AppShell } from "@/components/dashboard/AppShell";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { EmptyState } from "@/components/dashboard/EmptyState";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { listOutlets, listOrders, listCustomers, type Outlet, type Order, type BackendCustomer } from "@/lib/pos-api";

const money = (n: number) => `₹${n.toFixed(2)}`;

type Segment = "all" | "regulars" | "new" | "lapsed";
const SEGMENTS: { id: Segment; label: string }[] = [
  { id: "all", label: "All" },
  { id: "regulars", label: "Regulars" },
  { id: "new", label: "New" },
  { id: "lapsed", label: "Lapsed" },
];

export default function GuestsPage() {
  const [outlet, setOutlet] = useState<Outlet | null>(null);
  const [customers, setCustomers] = useState<BackendCustomer[] | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [segment, setSegment] = useState<Segment>("all");
  const [selected, setSelected] = useState<BackendCustomer | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const outlets = await listOutlets();
        if (outlets.length === 0) {
          setError("No outlets found for this tenant yet.");
          return;
        }
        const current = outlets.find((o) => o.isDefault) ?? outlets[0];
        setOutlet(current);
        setCustomers(await listCustomers(current.id));
        listOrders(current.id).then(setOrders, () => {});
      } catch (err) {
        setError(err instanceof Error ? err.message : "Couldn't connect to the backend. Sign out and back in, then try again.");
      }
    })();
  }, []);

  const q = query.trim().toLowerCase();
  const filtered = (customers ?? []).filter((c) => {
    if (segment !== "all" && c.segment !== segment) return false;
    if (q && !c.name.toLowerCase().includes(q) && !c.phone.includes(q)) return false;
    return true;
  });

  const selectedOrders = selected
    ? orders.filter((o) => o.customerPhone === selected.phone).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    : [];

  if (error) {
    return (
      <AppShell section="Customers">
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
    <AppShell section="Customers">
      <div className="mx-auto max-w-[1400px] space-y-6 p-6 lg:p-8">
        <PageHeader eyebrow="Guests" title="Customers" description={outlet ? `Everyone who's ordered at ${outlet.name}, from the new POS backend.` : undefined} />

        {customers === null ? (
          <div className="space-y-2">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="h-12 animate-pulse rounded-lg border border-border bg-surface-muted" />
            ))}
          </div>
        ) : customers.length === 0 ? (
          <EmptyState title="No customers yet" detail="Once orders capture a customer phone number, they'll show up here with their visit count and total spend." />
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex gap-1.5">
                {SEGMENTS.map((s) => (
                  <button
                    key={s.id}
                    onClick={() => setSegment(s.id)}
                    className={cn("h-8 rounded-full px-3 text-[12.5px] font-medium", segment === s.id ? "bg-foreground text-background" : "border border-border bg-surface text-muted-foreground hover:text-foreground")}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
              <div className="relative w-[220px]">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search name or phone" className="pl-8" />
              </div>
            </div>

            <div className="overflow-hidden rounded-xl border border-border bg-surface">
              <table className="w-full text-[12.5px]">
                <thead>
                  <tr className="border-b border-border text-left text-[11px] uppercase tracking-wide text-muted-foreground">
                    <th className="px-4 py-2.5 font-medium">Name</th>
                    <th className="px-4 py-2.5 font-medium">Phone</th>
                    <th className="px-4 py-2.5 font-medium">Orders</th>
                    <th className="px-4 py-2.5 font-medium">Total spent</th>
                    <th className="px-4 py-2.5 font-medium">Last order</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((c) => (
                    <tr key={c.phone} onClick={() => setSelected(c)} className="cursor-pointer border-b border-border last:border-0 hover:bg-surface-muted/50">
                      <td className="px-4 py-2.5 font-medium">{c.name || c.phone}</td>
                      <td className="px-4 py-2.5 text-muted-foreground">
                        <span className="inline-flex items-center gap-1.5">
                          <Phone className="h-3 w-3" />
                          {c.phone}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 num">{c.orders}</td>
                      <td className="px-4 py-2.5 num">{money(c.totalSpent)}</td>
                      <td className="px-4 py-2.5 text-muted-foreground">{new Date(c.lastOrder).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      <Sheet open={!!selected} onOpenChange={(open) => !open && setSelected(null)}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-[420px]">
          <SheetHeader>
            <SheetTitle>{selected?.name || selected?.phone}</SheetTitle>
          </SheetHeader>
          {selected && (
            <div className="mt-4 space-y-4 px-4">
              <div className="grid grid-cols-2 gap-3 text-[12.5px]">
                <div className="rounded-lg border border-border p-2.5">
                  <div className="text-muted-foreground">Orders</div>
                  <div className="text-[14px] font-semibold num">{selected.orders}</div>
                </div>
                <div className="rounded-lg border border-border p-2.5">
                  <div className="text-muted-foreground">Total spent</div>
                  <div className="text-[14px] font-semibold num">{money(selected.totalSpent)}</div>
                </div>
              </div>
              <div className="space-y-2">
                <div className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Order history</div>
                {selectedOrders.map((o) => (
                  <div key={o.id} className="rounded-lg border border-border p-2.5 text-[12.5px]">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[11px] text-muted-foreground">#{o.id.slice(0, 6).toUpperCase()}</span>
                      <span className="font-semibold num">{money(Number(o.subtotal))}</span>
                    </div>
                    <div className="mt-1 text-muted-foreground">{o.items.map((i) => `${i.quantity}× ${i.productName}`).join(", ")}</div>
                    <div className="mt-1 text-[11px] text-muted-foreground">{new Date(o.createdAt).toLocaleString("en-IN")}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>
    </AppShell>
  );
}

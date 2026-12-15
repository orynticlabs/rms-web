"use client";

// Overview + Reports against restaurant-cafe-backend — combined into one screen since both are
// just different time-windows over the same summary, same reasoning that combined Menu Items/
// Categories/Modifiers into one Catalog screen. New route, not a replacement of /admin/reports or
// the dashboard: those read real old-schema data with no migration path yet.
//
// Deliberately narrower than the old schema's RestaurantOverview (orycms/lib/analytics.ts):
// no sales-trend chart, no vs-yesterday delta, no kitchen avg-prep-time, no low-stock (inventory
// doesn't exist in this backend at all — see AGENTS.md's checklist).
//
// Sales/order-count/AOV/top-items are computed server-side (GET /outlets/:id/reports/summary)
// as of the frontend/backend architecture audit — this page used to reduce() over raw listBills()
// output itself, which put real business decisions (what counts as revenue, how items rank) in
// the browser. It now only renders whatever BillingService#getSummary already decided.

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ShoppingBag, TrendingUp, Utensils } from "lucide-react";
import { AppShell } from "@/components/dashboard/AppShell";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { cn } from "@/lib/utils";
import { listOutlets, getReportSummary, type Outlet, type ReportSummary } from "@/lib/pos-api";

const money = (n: number) => `₹${n.toFixed(2)}`;
type Range = "today" | "7d" | "30d";

export default function InsightsPage() {
  const [outlet, setOutlet] = useState<Outlet | null>(null);
  const [summary, setSummary] = useState<ReportSummary | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [range, setRange] = useState<Range>("today");

  const load = (outletId: string, r: Range) => {
    setSummary(null);
    void getReportSummary(outletId, r).then(setSummary, (err) => {
      toast.error(err instanceof Error ? err.message : "Couldn't load reports.");
    });
  };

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
        load(current.id, range);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Couldn't connect to the backend. Sign out and back in, then try again.");
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleRangeChange = (r: Range) => {
    setRange(r);
    if (outlet) load(outlet.id, r);
  };

  if (error) {
    return (
      <AppShell section="Overview">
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
    <AppShell section="Overview">
      <div className="mx-auto max-w-[1400px] space-y-6 p-6 lg:p-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <PageHeader eyebrow="Reports" title="Sales & Reports" description={outlet ? `Revenue for ${outlet.name}, from paid bills on the new POS backend.` : undefined} />
          <div className="flex gap-1.5 rounded-lg border border-border bg-surface-muted p-1">
            {(["today", "7d", "30d"] as Range[]).map((r) => (
              <button key={r} onClick={() => handleRangeChange(r)} className={cn("h-8 rounded-md px-3 text-[12.5px] font-medium", range === r ? "bg-surface shadow-xs" : "text-muted-foreground")}>
                {r === "today" ? "Today" : r.toUpperCase()}
              </button>
            ))}
          </div>
        </div>

        {summary === null ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-24 animate-pulse rounded-xl border border-border bg-surface-muted" />
            ))}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="rounded-xl border border-border bg-surface p-4">
                <div className="flex items-center gap-1.5 text-[11.5px] text-muted-foreground">
                  <TrendingUp className="h-3.5 w-3.5" />
                  Sales
                </div>
                <div className="mt-1.5 text-[22px] font-semibold num">{money(summary.totalSales)}</div>
              </div>
              <div className="rounded-xl border border-border bg-surface p-4">
                <div className="flex items-center gap-1.5 text-[11.5px] text-muted-foreground">
                  <ShoppingBag className="h-3.5 w-3.5" />
                  Orders billed
                </div>
                <div className="mt-1.5 text-[22px] font-semibold num">{summary.orderCount}</div>
              </div>
              <div className="rounded-xl border border-border bg-surface p-4">
                <div className="text-[11.5px] text-muted-foreground">Average order value</div>
                <div className="mt-1.5 text-[22px] font-semibold num">{money(summary.averageOrderValue)}</div>
              </div>
            </div>

            <div className="rounded-xl border border-border bg-surface p-4">
              <h2 className="text-[13px] font-semibold">Top items</h2>
              {summary.topItems.length === 0 ? (
                <p className="mt-2 text-[12.5px] text-muted-foreground">No paid bills in this range yet.</p>
              ) : (
                <div className="mt-3 space-y-1.5">
                  {summary.topItems.map(({ name, qty }) => (
                    <div key={name} className="flex items-center justify-between text-[12.5px]">
                      <span>{name}</span>
                      <span className="font-semibold num">{qty} sold</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-xl border border-border bg-surface p-4">
              <h2 className="text-[13px] font-semibold">Recent bills</h2>
              {summary.recentBills.length === 0 ? (
                <p className="mt-2 text-[12.5px] text-muted-foreground">No paid bills in this range yet.</p>
              ) : (
                <div className="mt-3 space-y-1.5">
                  {summary.recentBills.map((b) => (
                    <div key={b.id} className="flex items-center justify-between text-[12.5px]">
                      <span className="font-mono text-[11px] text-muted-foreground">#{b.id.slice(0, 6).toUpperCase()}</span>
                      <span className="text-muted-foreground">
                        {new Date(b.paidAt ?? b.createdAt).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
                      </span>
                      <span className="font-semibold num">{money(b.grandTotal)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </AppShell>
  );
}

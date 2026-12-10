"use client";

// Sales reports (Notion: "Daily sales, tax and payment reports — ✓ all plans", "CSV/PDF
// exports"). Totals, a day-by-day table and item-wise sales for any range up to a year, from
// GET /api/reports/sales (orycms/lib/analytics.ts). Tax and payment-method breakdowns need data
// the order flow doesn't capture yet (per-item GST rates, payment mode) — they arrive with
// Billing & GST rather than being estimated here.

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Download, Info } from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { AppShell } from "@/components/dashboard/AppShell";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { Input } from "@/components/ui/input";
import { cn, formatCompactCurrency, formatCurrency } from "@/lib/utils";
import { api } from "@/lib/client-api";
import type { SalesReport } from "@/lib/analytics";

const iso = (d: Date) => d.toLocaleDateString("en-CA");
const shift = (days: number) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d;
};
const PRESETS: { id: string; label: string; range: () => [string, string] }[] = [
  { id: "today", label: "Today", range: () => [iso(new Date()), iso(new Date())] },
  { id: "yesterday", label: "Yesterday", range: () => [iso(shift(-1)), iso(shift(-1))] },
  { id: "7d", label: "Last 7 days", range: () => [iso(shift(-6)), iso(new Date())] },
  { id: "30d", label: "Last 30 days", range: () => [iso(shift(-29)), iso(new Date())] },
  {
    id: "month",
    label: "This month",
    range: () => {
      const d = new Date();
      return [iso(new Date(d.getFullYear(), d.getMonth(), 1)), iso(d)];
    },
  },
];

const fmtDay = (s: string) => new Date(`${s}T00:00`).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });

function exportCsv(r: SalesReport) {
  const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
  const lines = [
    `Sales report ${r.from} to ${r.to}`,
    "",
    ["Date", "Orders", "Sales", "Dine-in", "Takeaway", "Cancelled"].join(","),
    ...r.days.map((d) => [d.date, d.orders, d.sales, d.dineIn, d.takeaway, d.cancelled].map(esc).join(",")),
    ["Total", r.totals.orders, r.totals.sales, r.totals.dineIn, r.totals.takeaway, r.totals.cancelled].map(esc).join(","),
    "",
    ["Item", "Qty sold", "Sales"].join(","),
    ...r.items.map((i) => [i.name, i.qty, i.sales].map(esc).join(",")),
  ];
  const url = URL.createObjectURL(new Blob([lines.join("\n")], { type: "text/csv" }));
  Object.assign(document.createElement("a"), { href: url, download: `sales-${r.from}-to-${r.to}.csv` }).click();
  URL.revokeObjectURL(url);
}

export default function ReportsPage() {
  const [preset, setPreset] = useState("7d");
  const [[from, to], setRange] = useState<[string, string]>(PRESETS[2].range());
  const [report, setReport] = useState<SalesReport | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api<SalesReport>(`/api/reports/sales?from=${from}&to=${to}`)
      .then(setReport, (err) => toast.error(err instanceof Error ? err.message : "Couldn't load the report."))
      .finally(() => setLoading(false));
  }, [from, to]);

  const pick = (id: string) => {
    setPreset(id);
    setRange(PRESETS.find((p) => p.id === id)!.range());
  };

  return (
    <AppShell section="Reports">
      <div className="mx-auto max-w-[1200px] space-y-5 p-6 lg:p-8">
        <PageHeader
          eyebrow="Finance"
          title="Sales Reports"
          description="Day-by-day sales and what's selling, for any date range."
          actions={report ? [{ label: "Export CSV", icon: Download, onClick: () => exportCsv(report) }] : []}
        />

        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex flex-wrap rounded-lg border border-border bg-surface-muted p-0.5 text-[12.5px]">
            {PRESETS.map((p) => (
              <button
                key={p.id}
                onClick={() => pick(p.id)}
                className={cn("h-8 rounded-md px-3", preset === p.id ? "bg-surface font-medium shadow-xs" : "text-muted-foreground hover:text-foreground")}
              >
                {p.label}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-1.5 text-[12px] text-muted-foreground">
            <Input
              type="date"
              value={from}
              max={to}
              onChange={(e) => {
                setPreset("custom");
                setRange([e.target.value, to]);
              }}
              className="h-9 w-[150px]"
              aria-label="From"
            />
            to
            <Input
              type="date"
              value={to}
              min={from}
              onChange={(e) => {
                setPreset("custom");
                setRange([from, e.target.value]);
              }}
              className="h-9 w-[150px]"
              aria-label="To"
            />
          </div>
        </div>

        {!report ? (
          <div className="h-80 animate-pulse rounded-xl border border-border bg-surface-muted" />
        ) : (
          <div className={cn("space-y-5 transition-opacity", loading && "opacity-60")}>
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
              {[
                { label: "Gross sales", value: formatCurrency(report.totals.sales) },
                { label: "Orders", value: String(report.totals.orders) },
                { label: "Avg. order value", value: formatCurrency(report.totals.aov) },
                { label: "Dine-in / Takeaway", value: `${report.totals.dineIn} / ${report.totals.takeaway}` },
                { label: "Cancelled", value: String(report.totals.cancelled) },
              ].map((m) => (
                <div key={m.label} className="rounded-xl border border-border bg-surface p-4">
                  <div className="text-[11.5px] text-muted-foreground">{m.label}</div>
                  <div className="mt-1 text-[20px] font-semibold num">{m.value}</div>
                </div>
              ))}
            </div>

            {report.days.length > 1 && (
              <div className="rounded-xl border border-border bg-surface p-5">
                <div className="text-[13px] font-semibold">Sales by day</div>
                <div className="mt-3 h-[220px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={report.days} margin={{ top: 4, left: -12, right: 4, bottom: 0 }}>
                      <CartesianGrid stroke="var(--color-border)" strokeDasharray="3 4" vertical={false} />
                      <XAxis dataKey="date" tickFormatter={(d: string) => d.slice(8)} tickLine={false} axisLine={false} tick={{ fill: "var(--color-muted-foreground)", fontSize: 11 }} />
                      <YAxis tickFormatter={(v) => formatCompactCurrency(v)} tickLine={false} axisLine={false} tick={{ fill: "var(--color-muted-foreground)", fontSize: 11 }} />
                      <Tooltip
                        labelFormatter={(d) => fmtDay(String(d))}
                        formatter={(v: number) => [formatCurrency(v), "Sales"]}
                        contentStyle={{ background: "var(--color-surface)", border: "1px solid var(--color-border)", borderRadius: 8, fontSize: 12 }}
                      />
                      <Bar dataKey="sales" fill="var(--color-foreground)" radius={[4, 4, 0, 0]} maxBarSize={28} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}

            <div className="grid gap-5 lg:grid-cols-2">
              <div className="overflow-hidden rounded-xl border border-border bg-surface">
                <div className="border-b border-border px-4 py-3 text-[13px] font-semibold">Daily summary</div>
                <div className="max-h-[420px] overflow-y-auto">
                  <table className="w-full text-[12.5px]">
                    <thead className="sticky top-0 bg-surface-muted text-[11px] text-muted-foreground">
                      <tr>
                        <th className="h-8 px-4 text-left font-medium">Date</th>
                        <th className="h-8 px-3 text-right font-medium">Orders</th>
                        <th className="h-8 px-3 text-right font-medium">Dine-in</th>
                        <th className="h-8 px-4 text-right font-medium">Sales</th>
                      </tr>
                    </thead>
                    <tbody>
                      {[...report.days].reverse().map((d) => (
                        <tr key={d.date} className={cn("border-t border-border", d.orders === 0 && "text-muted-foreground")}>
                          <td className="px-4 py-2">{fmtDay(d.date)}</td>
                          <td className="px-3 py-2 text-right num">{d.orders}</td>
                          <td className="px-3 py-2 text-right num">{d.dineIn}</td>
                          <td className="px-4 py-2 text-right font-medium num">{formatCurrency(d.sales)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="overflow-hidden rounded-xl border border-border bg-surface">
                <div className="border-b border-border px-4 py-3 text-[13px] font-semibold">Item-wise sales</div>
                <div className="max-h-[420px] overflow-y-auto">
                  {report.items.length === 0 ? (
                    <p className="px-4 py-8 text-center text-[12px] text-muted-foreground">No items sold in this range.</p>
                  ) : (
                    <table className="w-full text-[12.5px]">
                      <thead className="sticky top-0 bg-surface-muted text-[11px] text-muted-foreground">
                        <tr>
                          <th className="h-8 px-4 text-left font-medium">Item</th>
                          <th className="h-8 px-3 text-right font-medium">Qty</th>
                          <th className="h-8 px-3 text-right font-medium">Share</th>
                          <th className="h-8 px-4 text-right font-medium">Sales</th>
                        </tr>
                      </thead>
                      <tbody>
                        {report.items.map((i) => (
                          <tr key={i.name} className="border-t border-border">
                            <td className="px-4 py-2">{i.name}</td>
                            <td className="px-3 py-2 text-right num">{i.qty}</td>
                            <td className="px-3 py-2 text-right text-muted-foreground num">
                              {report.totals.sales ? Math.round((i.sales / report.totals.sales) * 100) : 0}%
                            </td>
                            <td className="px-4 py-2 text-right font-medium num">{formatCurrency(i.sales)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              </div>
            </div>

            <p className="flex items-start gap-1.5 text-[11.5px] text-muted-foreground">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              Sales are at menu prices, excluding cancelled orders. GST and payment-mode breakdowns will appear once Billing &amp; GST is set up.
            </p>
          </div>
        )}
      </div>
    </AppShell>
  );
}

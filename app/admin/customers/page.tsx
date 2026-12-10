"use client";

// Customers — everyone who has ordered, grouped by phone number (orycms/lib/analytics.ts
// listCustomers). Notion: "Customer profiles and order history — Basic / ✓": every plan gets the
// list with visits and spend; per-guest order history is Pro+ (/api/customers/orders enforces it).

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Download, Lock, Phone, Search } from "lucide-react";
import { AppShell } from "@/components/dashboard/AppShell";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { EmptyState } from "@/components/dashboard/EmptyState";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { cn, formatCurrency } from "@/lib/utils";
import { api } from "@/lib/client-api";
import type { CustomerOrder, CustomerSummary } from "@/lib/analytics";

type Segment = "all" | "regulars" | "new" | "lapsed";
const DAY = 86_400_000;

/** Simple, explainable segments from visit count and recency. */
function segmentOf(c: CustomerSummary, now: number): Exclude<Segment, "all"> | null {
  if (now - new Date(c.lastOrder).getTime() > 30 * DAY) return "lapsed";
  if (c.orders >= 3) return "regulars";
  if (now - new Date(c.firstOrder).getTime() <= 14 * DAY) return "new";
  return null;
}
const SEGMENTS: { id: Segment; label: string; hint: string }[] = [
  { id: "all", label: "All", hint: "" },
  { id: "regulars", label: "Regulars", hint: "3+ orders, active in the last 30 days" },
  { id: "new", label: "New", hint: "First order in the last 14 days" },
  { id: "lapsed", label: "Lapsed", hint: "No order in 30+ days" },
];

const fmtDate = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

function downloadCsv(rows: CustomerSummary[]) {
  const esc = (v: string | number | null) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const csv = [
    ["Name", "Phone", "Orders", "Total spent", "First order", "Last order", "Favourite item"].join(","),
    ...rows.map((c) => [c.name, c.phone, c.orders, c.spent, fmtDate(c.firstOrder), fmtDate(c.lastOrder), c.favourite].map(esc).join(",")),
  ].join("\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: "customers.csv" });
  a.click();
  URL.revokeObjectURL(url);
}

export default function CustomersPage() {
  const [data, setData] = useState<{ customers: CustomerSummary[]; history: boolean } | null>(null);
  const [query, setQuery] = useState("");
  const [segment, setSegment] = useState<Segment>("all");
  const [selected, setSelected] = useState<CustomerSummary | null>(null);
  const [now] = useState(() => Date.now());

  useEffect(() => {
    api<{ customers: CustomerSummary[]; history: boolean }>("/api/customers").then(setData, (err) =>
      toast.error(err instanceof Error ? err.message : "Couldn't load customers."),
    );
  }, []);

  const customers = data?.customers ?? [];
  const counts = useMemo(() => {
    const c: Record<Segment, number> = { all: customers.length, regulars: 0, new: 0, lapsed: 0 };
    for (const x of customers) {
      const s = segmentOf(x, now);
      if (s) c[s] += 1;
    }
    return c;
  }, [customers, now]);

  const q = query.trim().toLowerCase();
  const qDigits = q.replace(/\D/g, "");
  const matches = (c: CustomerSummary) => !q || c.name.toLowerCase().includes(q) || (!!qDigits && c.phone.replace(/\D/g, "").includes(qDigits));
  const shown = customers.filter((c) => (segment === "all" || segmentOf(c, now) === segment) && matches(c));
  const totalSpent = customers.reduce((n, c) => n + c.spent, 0);

  return (
    <AppShell section="Customers">
      <div className="mx-auto max-w-[1200px] space-y-5 p-6 lg:p-8">
        <PageHeader
          eyebrow="Guests"
          title="Customers"
          description="Everyone who has ordered from you, built automatically from their orders."
          actions={customers.length ? [{ label: "Export CSV", icon: Download, onClick: () => downloadCsv(shown) }] : []}
        />

        {!data ? (
          <div className="h-72 animate-pulse rounded-xl border border-border bg-surface-muted" />
        ) : customers.length === 0 ? (
          <EmptyState title="No customers yet" detail="When guests order from your website or table QR codes, they appear here with their visits and spend." />
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { label: "Customers", value: String(customers.length) },
                { label: "Regulars", value: String(counts.regulars) },
                { label: "Lifetime sales", value: formatCurrency(totalSpent) },
                { label: "Avg. per customer", value: formatCurrency(Math.round(totalSpent / customers.length)) },
              ].map((m) => (
                <div key={m.label} className="rounded-xl border border-border bg-surface p-4">
                  <div className="text-[11.5px] text-muted-foreground">{m.label}</div>
                  <div className="mt-1 text-[20px] font-semibold num">{m.value}</div>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="relative w-full max-w-[280px]">
                <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search name or phone" className="h-9 pl-8" />
              </div>
              <div className="inline-flex rounded-lg border border-border bg-surface-muted p-0.5 text-[12.5px]">
                {SEGMENTS.map((s) => (
                  <button
                    key={s.id}
                    title={s.hint}
                    onClick={() => setSegment(s.id)}
                    className={cn("h-8 rounded-md px-3", segment === s.id ? "bg-surface font-medium shadow-xs" : "text-muted-foreground hover:text-foreground")}
                  >
                    {s.label} <span className="num text-muted-foreground">{counts[s.id]}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="overflow-x-auto rounded-xl border border-border bg-surface">
              <table className="w-full min-w-[720px] text-[13px]">
                <thead className="border-b border-border bg-surface-muted/50 text-[11px] text-muted-foreground">
                  <tr>
                    <th className="h-9 px-4 text-left font-medium">Customer</th>
                    <th className="h-9 px-3 text-right font-medium">Orders</th>
                    <th className="h-9 px-3 text-right font-medium">Spent</th>
                    <th className="h-9 px-3 text-left font-medium">Favourite</th>
                    <th className="h-9 px-4 text-left font-medium">Last order</th>
                  </tr>
                </thead>
                <tbody>
                  {shown.map((c) => (
                    <tr key={c.phone} onClick={() => setSelected(c)} className="cursor-pointer border-b border-border last:border-0 hover:bg-accent/40">
                      <td className="px-4 py-2.5">
                        <div className="font-medium">{c.name}</div>
                        <div className="text-[11.5px] text-muted-foreground">{c.phone}</div>
                      </td>
                      <td className="px-3 py-2.5 text-right num">{c.orders}</td>
                      <td className="px-3 py-2.5 text-right font-semibold num">{formatCurrency(c.spent)}</td>
                      <td className="max-w-[180px] truncate px-3 py-2.5 text-muted-foreground">{c.favourite ?? "—"}</td>
                      <td className="px-4 py-2.5 text-muted-foreground">{fmtDate(c.lastOrder)}</td>
                    </tr>
                  ))}
                  {shown.length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-4 py-8 text-center text-[12px] text-muted-foreground">
                        No customers match.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      <Sheet open={!!selected} onOpenChange={(o) => !o && setSelected(null)}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-[440px]">
          {selected && <CustomerPanel key={selected.phone} customer={selected} history={!!data?.history} />}
        </SheetContent>
      </Sheet>
    </AppShell>
  );
}

function CustomerPanel({ customer, history }: { customer: CustomerSummary; history: boolean }) {
  const [orders, setOrders] = useState<CustomerOrder[] | null>(null);

  useEffect(() => {
    if (!history) return;
    api<{ orders: CustomerOrder[] }>(`/api/customers/orders?phone=${encodeURIComponent(customer.phone)}`).then(
      (r) => setOrders(r.orders),
      () => setOrders([]),
    );
  }, [customer.phone, history]);

  return (
    <div className="space-y-5">
      <SheetHeader>
        <SheetTitle>{customer.name}</SheetTitle>
      </SheetHeader>
      <a href={`tel:${customer.phone}`} className="inline-flex items-center gap-1.5 text-[12.5px] text-muted-foreground hover:text-foreground">
        <Phone className="h-3.5 w-3.5" /> {customer.phone}
      </a>
      <div className="grid grid-cols-3 gap-2">
        {[
          { label: "Orders", value: String(customer.orders) },
          { label: "Spent", value: formatCurrency(customer.spent) },
          { label: "Avg.", value: formatCurrency(Math.round(customer.spent / customer.orders)) },
        ].map((m) => (
          <div key={m.label} className="rounded-lg border border-border p-2.5">
            <div className="text-[11px] text-muted-foreground">{m.label}</div>
            <div className="text-[15px] font-semibold num">{m.value}</div>
          </div>
        ))}
      </div>
      <p className="text-[12px] text-muted-foreground">
        Customer since {fmtDate(customer.firstOrder)}
        {customer.favourite && <> · usually orders <strong className="text-foreground">{customer.favourite}</strong></>}
      </p>

      <div>
        <div className="mb-2 text-[12.5px] font-semibold">Order history</div>
        {!history ? (
          <div className="rounded-lg border border-dashed border-border p-4 text-center text-[12px] text-muted-foreground">
            <Lock className="mx-auto mb-1.5 h-4 w-4" />
            Full order history per guest is on Pro and above.{" "}
            <Link href="/admin/settings#plan" className="font-medium text-foreground underline underline-offset-2">
              Compare plans
            </Link>
          </div>
        ) : !orders ? (
          <div className="h-24 animate-pulse rounded-lg bg-surface-muted" />
        ) : (
          <ul className="divide-y divide-border rounded-lg border border-border">
            {orders.map((o) => (
              <li key={o.id} className="p-3">
                <div className="flex items-center justify-between text-[12.5px]">
                  <span className="font-medium">{fmtDate(o.createdAt)}</span>
                  <span className="font-semibold num">{formatCurrency(o.total)}</span>
                </div>
                <div className="mt-0.5 text-[11.5px] capitalize text-muted-foreground">
                  {o.orderType} · {o.status}
                </div>
                <div className="mt-1 text-[12px] text-muted-foreground">{o.items}</div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

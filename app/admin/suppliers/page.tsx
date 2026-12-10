"use client";

// Suppliers & POs — frontend-only demo UI, no backend/DB yet.

import { useState } from "react";
import { toast } from "sonner";
import { Phone, Plus, Truck } from "lucide-react";
import { AppShell } from "@/components/dashboard/AppShell";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatCurrency, cn } from "@/lib/utils";

interface Supplier {
  id: string;
  name: string;
  contact: string;
  phone: string;
  supplies: string[];
  outstanding: number;
}
interface PurchaseOrder {
  id: string;
  poNumber: string;
  supplier: string;
  items: number;
  total: number;
  status: "draft" | "ordered" | "received";
  date: string;
}

const SUPPLIERS: Supplier[] = [
  { id: "s1", name: "Fresh Farms Produce", contact: "Ramesh Gowda", phone: "+91 98450 11223", supplies: ["Vegetables", "Paneer", "Milk"], outstanding: 4200 },
  { id: "s2", name: "SpiceCo Wholesale", contact: "Lakshmi Iyer", phone: "+91 98451 22334", supplies: ["Spices", "Masalas"], outstanding: 0 },
  { id: "s3", name: "Metro Poultry & Meats", contact: "Harpreet Singh", phone: "+91 98452 33445", supplies: ["Chicken", "Eggs"], outstanding: 9800 },
  { id: "s4", name: "Golden Grains Rice Mill", contact: "Suresh Patel", phone: "+91 98453 44556", supplies: ["Basmati Rice", "Wheat Flour"], outstanding: 0 },
  { id: "s5", name: "Dairy Direct", contact: "Anita Fernandes", phone: "+91 98454 55667", supplies: ["Milk", "Cream", "Butter"], outstanding: 2150 },
];

const PURCHASE_ORDERS: PurchaseOrder[] = [
  { id: "po1", poNumber: "PO-1042", supplier: "Metro Poultry & Meats", items: 3, total: 9800, status: "ordered", date: "2026-12-08" },
  { id: "po2", poNumber: "PO-1041", supplier: "Fresh Farms Produce", items: 6, total: 4200, status: "ordered", date: "2026-12-07" },
  { id: "po3", poNumber: "PO-1040", supplier: "Dairy Direct", items: 2, total: 2150, status: "received", date: "2026-12-05" },
  { id: "po4", poNumber: "PO-1039", supplier: "Golden Grains Rice Mill", items: 2, total: 6400, status: "received", date: "2026-12-02" },
  { id: "po5", poNumber: "PO-1038", supplier: "SpiceCo Wholesale", items: 8, total: 3100, status: "received", date: "2026-11-28" },
  { id: "po6", poNumber: "PO-1043", supplier: "Fresh Farms Produce", items: 4, total: 1850, status: "draft", date: "2026-12-10" },
];

const STATUS_STYLE: Record<PurchaseOrder["status"], string> = {
  draft: "bg-surface-muted text-muted-foreground border-border",
  ordered: "bg-amber-500/10 text-amber-700 border-amber-500/20 dark:text-amber-400",
  received: "bg-emerald-500/10 text-emerald-700 border-emerald-500/20 dark:text-emerald-400",
};

export default function SuppliersPage() {
  const [pos] = useState(PURCHASE_ORDERS);
  const outstandingTotal = SUPPLIERS.reduce((s, x) => s + x.outstanding, 0);

  return (
    <AppShell section="Suppliers & POs">
      <div className="mx-auto max-w-[1100px] space-y-6 p-6 lg:p-8">
        <PageHeader
          eyebrow="Inventory"
          title="Suppliers & Purchase Orders"
          description="Who you buy from, and what's on order."
          actions={[{ label: "New purchase order", icon: Plus, variant: "primary", onClick: () => toast.info("Demo UI — purchase order creation isn't wired up yet.") }]}
        />

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { label: "Suppliers", value: String(SUPPLIERS.length) },
            { label: "Open POs", value: String(pos.filter((p) => p.status !== "received").length) },
            { label: "Outstanding payables", value: formatCurrency(outstandingTotal) },
            { label: "Received this month", value: formatCurrency(pos.filter((p) => p.status === "received").reduce((s, p) => s + p.total, 0)) },
          ].map((m) => (
            <div key={m.label} className="rounded-xl border border-border bg-surface p-4">
              <div className="text-[11.5px] text-muted-foreground">{m.label}</div>
              <div className="mt-1 text-[18px] font-semibold num">{m.value}</div>
            </div>
          ))}
        </div>

        <Tabs defaultValue="suppliers">
          <TabsList>
            <TabsTrigger value="suppliers">Suppliers</TabsTrigger>
            <TabsTrigger value="pos">Purchase Orders</TabsTrigger>
          </TabsList>

          <TabsContent value="suppliers" className="mt-4">
            <div className="grid gap-3 sm:grid-cols-2">
              {SUPPLIERS.map((s) => (
                <div key={s.id} className="rounded-xl border border-border bg-surface p-4">
                  <div className="flex items-start gap-3">
                    <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-border bg-surface-muted">
                      <Truck className="h-4 w-4 text-muted-foreground" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-[13.5px] font-medium">{s.name}</div>
                      <div className="text-[11.5px] text-muted-foreground">{s.contact}</div>
                      <a href={`tel:${s.phone}`} className="mt-0.5 inline-flex items-center gap-1 text-[11.5px] text-muted-foreground hover:text-foreground">
                        <Phone className="h-3 w-3" /> {s.phone}
                      </a>
                    </div>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {s.supplies.map((item) => (
                      <span key={item} className="rounded-md border border-border bg-surface-muted px-2 py-0.5 text-[11px] text-muted-foreground">
                        {item}
                      </span>
                    ))}
                  </div>
                  <div className="mt-3 flex items-center justify-between border-t border-border pt-3 text-[12px]">
                    <span className="text-muted-foreground">Outstanding</span>
                    <span className={cn("num font-semibold", s.outstanding > 0 ? "text-destructive" : "text-emerald-600")}>
                      {s.outstanding > 0 ? formatCurrency(s.outstanding) : "Settled"}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="pos" className="mt-4">
            <div className="overflow-x-auto rounded-xl border border-border bg-surface">
              <table className="w-full min-w-[600px] text-[13px]">
                <thead className="border-b border-border bg-surface-muted/50 text-[11px] text-muted-foreground">
                  <tr>
                    <th className="h-9 px-4 text-left font-medium">PO #</th>
                    <th className="h-9 px-3 text-left font-medium">Supplier</th>
                    <th className="h-9 px-3 text-right font-medium">Items</th>
                    <th className="h-9 px-3 text-right font-medium">Total</th>
                    <th className="h-9 px-3 text-left font-medium">Status</th>
                    <th className="h-9 px-4 text-left font-medium">Date</th>
                  </tr>
                </thead>
                <tbody>
                  {pos.map((p) => (
                    <tr key={p.id} className="border-b border-border last:border-0 hover:bg-accent/40">
                      <td className="px-4 py-2.5 font-medium">{p.poNumber}</td>
                      <td className="px-3 py-2.5">{p.supplier}</td>
                      <td className="px-3 py-2.5 text-right num">{p.items}</td>
                      <td className="px-3 py-2.5 text-right num font-semibold">{formatCurrency(p.total)}</td>
                      <td className="px-3 py-2.5">
                        <span className={cn("inline-flex rounded-md border px-2 py-0.5 text-[11px] font-medium capitalize", STATUS_STYLE[p.status])}>{p.status}</span>
                      </td>
                      <td className="px-4 py-2.5 text-muted-foreground">
                        {new Date(p.date).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </AppShell>
  );
}

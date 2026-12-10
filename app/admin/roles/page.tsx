"use client";

// Roles & Access — frontend-only demo UI, no backend/DB yet.

import { useState } from "react";
import { toast } from "sonner";
import { Check, Shield } from "lucide-react";
import { AppShell } from "@/components/dashboard/AppShell";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { cn } from "@/lib/utils";

const ROLES = [
  { id: "owner", name: "Owner", description: "Full access to everything, including billing and settings.", staffCount: 1 },
  { id: "manager", name: "Manager", description: "Runs day-to-day operations across all modules except billing.", staffCount: 1 },
  { id: "cashier", name: "Cashier", description: "Takes orders and payments at the counter.", staffCount: 1 },
  { id: "kitchen", name: "Kitchen Staff", description: "Sees and updates kitchen tickets only.", staffCount: 2 },
  { id: "waiter", name: "Waiter", description: "Takes table orders and manages the floor plan.", staffCount: 2 },
] as const;

const RESOURCES = ["Orders", "Menu", "Inventory", "Reports", "Staff", "Billing & GST", "Settings"];

type Access = "none" | "view" | "edit";
const ACCESS_STYLE: Record<Access, string> = {
  none: "text-muted-foreground/40",
  view: "text-amber-600",
  edit: "text-emerald-600",
};

const DEFAULT_MATRIX: Record<string, Record<string, Access>> = {
  owner: Object.fromEntries(RESOURCES.map((r) => [r, "edit" as Access])),
  manager: { Orders: "edit", Menu: "edit", Inventory: "edit", Reports: "view", Staff: "edit", "Billing & GST": "view", Settings: "view" },
  cashier: { Orders: "edit", Menu: "view", Inventory: "none", Reports: "none", Staff: "none", "Billing & GST": "none", Settings: "none" },
  kitchen: { Orders: "view", Menu: "view", Inventory: "none", Reports: "none", Staff: "none", "Billing & GST": "none", Settings: "none" },
  waiter: { Orders: "edit", Menu: "view", Inventory: "none", Reports: "none", Staff: "none", "Billing & GST": "none", Settings: "none" },
};

function next(a: Access): Access {
  return a === "none" ? "view" : a === "view" ? "edit" : "none";
}

export default function RolesPage() {
  const [matrix, setMatrix] = useState(DEFAULT_MATRIX);

  const toggle = (role: string, resource: string) => {
    if (role === "owner") {
      toast.info("Owner always has full access.");
      return;
    }
    setMatrix((prev) => ({ ...prev, [role]: { ...prev[role], [resource]: next(prev[role][resource]) } }));
  };

  return (
    <AppShell section="Roles & Access">
      <div className="mx-auto max-w-[1100px] space-y-6 p-6 lg:p-8">
        <PageHeader eyebrow="Team" title="Roles & Access" description="What each role can see and change. Click a cell to cycle none → view → edit." />

        <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {ROLES.map((r) => (
            <div key={r.id} className="rounded-xl border border-border bg-surface p-4">
              <div className="flex items-center gap-2">
                <div className="grid h-8 w-8 place-items-center rounded-lg border border-border bg-surface-muted">
                  <Shield className="h-4 w-4 text-muted-foreground" />
                </div>
                <div className="text-[13px] font-semibold">{r.name}</div>
              </div>
              <p className="mt-2 text-[11.5px] leading-relaxed text-muted-foreground">{r.description}</p>
              <div className="mt-2 text-[11px] text-muted-foreground">{r.staffCount} staff</div>
            </div>
          ))}
        </div>

        <div className="overflow-x-auto rounded-xl border border-border bg-surface">
          <table className="w-full min-w-[640px] text-[12.5px]">
            <thead className="border-b border-border bg-surface-muted/50 text-[11px] text-muted-foreground">
              <tr>
                <th className="h-9 px-4 text-left font-medium">Resource</th>
                {ROLES.map((r) => (
                  <th key={r.id} className="h-9 px-2 text-center font-medium">
                    {r.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {RESOURCES.map((resource) => (
                <tr key={resource} className="border-b border-border last:border-0">
                  <td className="px-4 py-2.5 font-medium">{resource}</td>
                  {ROLES.map((r) => {
                    const access = matrix[r.id][resource];
                    return (
                      <td key={r.id} className="px-2 py-2.5 text-center">
                        <button
                          onClick={() => toggle(r.id, resource)}
                          className={cn("mx-auto grid h-6 w-6 place-items-center rounded-md border border-border hover:border-border-strong", ACCESS_STYLE[access])}
                          title={access}
                        >
                          {access === "none" ? <span className="text-[10px]">—</span> : access === "view" ? <span className="text-[10px] font-semibold">V</span> : <Check className="h-3.5 w-3.5" />}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="flex gap-4 text-[11px] text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <span className="text-[10px] text-muted-foreground/40">—</span> No access
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="text-[10px] font-semibold text-amber-600">V</span> View only
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Check className="h-3 w-3 text-emerald-600" /> Full edit
          </span>
        </div>
      </div>
    </AppShell>
  );
}

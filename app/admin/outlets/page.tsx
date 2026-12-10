"use client";

// Outlets — frontend-only demo UI, no backend/DB yet (this app is single-outlet today — see
// AGENTS.md roadmap). Mock multi-outlet view for demonstration.

import { useState } from "react";
import { toast } from "sonner";
import { MapPin, Phone, Plus, Store } from "lucide-react";
import { AppShell } from "@/components/dashboard/AppShell";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { formatCurrency, cn } from "@/lib/utils";

interface Outlet {
  id: string;
  name: string;
  address: string;
  phone: string;
  manager: string;
  status: "active" | "inactive";
  todaySales: number;
}

const OUTLETS: Outlet[] = [
  { id: "o1", name: "Garden Bistro — Indiranagar", address: "142, MG Road, Indiranagar, Bengaluru", phone: "+91 98765 43210", manager: "Deepak Kumar", status: "active", todaySales: 28400 },
  { id: "o2", name: "Garden Bistro — Koramangala", address: "7th Block, Koramangala, Bengaluru", phone: "+91 98765 43211", manager: "Nandini Rao", status: "active", todaySales: 19650 },
  { id: "o3", name: "Garden Bistro — Whitefield", address: "ITPL Main Road, Whitefield, Bengaluru", phone: "+91 98765 43212", manager: "Unassigned", status: "inactive", todaySales: 0 },
];

export default function OutletsPage() {
  const [outlets, setOutlets] = useState(OUTLETS);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [phone, setPhone] = useState("");

  const add = () => {
    if (!name.trim() || !address.trim()) {
      toast.error("Outlet name and address are required.");
      return;
    }
    setOutlets((prev) => [...prev, { id: `o${Date.now()}`, name: name.trim(), address: address.trim(), phone: phone.trim(), manager: "Unassigned", status: "inactive", todaySales: 0 }]);
    toast.success("Outlet added");
    setDialogOpen(false);
    setName("");
    setAddress("");
    setPhone("");
  };

  return (
    <AppShell section="Outlets">
      <div className="mx-auto max-w-[1000px] space-y-6 p-6 lg:p-8">
        <PageHeader
          eyebrow="System"
          title="Outlets"
          description="Your restaurant locations. Each outlet has its own menu availability, staff and sales."
          actions={[{ label: "Add outlet", icon: Plus, variant: "primary", onClick: () => setDialogOpen(true) }]}
        />

        <div className="grid gap-3 sm:grid-cols-2">
          {outlets.map((o) => (
            <div key={o.id} className="rounded-xl border border-border bg-surface p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-border bg-surface-muted">
                    <Store className="h-4 w-4 text-muted-foreground" />
                  </div>
                  <div>
                    <div className="text-[13.5px] font-medium">{o.name}</div>
                    <span className={cn("inline-flex items-center gap-1.5 text-[11px]", o.status === "active" ? "text-emerald-600" : "text-muted-foreground")}>
                      <span className={cn("h-1.5 w-1.5 rounded-full", o.status === "active" ? "bg-emerald-500" : "bg-muted-foreground/40")} />
                      {o.status === "active" ? "Active" : "Inactive"}
                    </span>
                  </div>
                </div>
              </div>
              <div className="mt-3 space-y-1 text-[12px] text-muted-foreground">
                <div className="flex items-start gap-1.5">
                  <MapPin className="mt-0.5 h-3 w-3 shrink-0" /> {o.address}
                </div>
                {o.phone && (
                  <div className="flex items-center gap-1.5">
                    <Phone className="h-3 w-3 shrink-0" /> {o.phone}
                  </div>
                )}
              </div>
              <div className="mt-3 flex items-center justify-between border-t border-border pt-3 text-[12px]">
                <span className="text-muted-foreground">Manager: {o.manager}</span>
                <span className="num font-semibold">{o.status === "active" ? `${formatCurrency(o.todaySales)} today` : "—"}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-[420px]">
          <DialogHeader>
            <DialogTitle>Add outlet</DialogTitle>
            <DialogDescription>New outlets start inactive until a manager is assigned.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label>Outlet name</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Garden Bistro — HSR Layout" />
            </div>
            <div className="space-y-1.5">
              <Label>Address</Label>
              <Input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Street, area, city" />
            </div>
            <div className="space-y-1.5">
              <Label>Phone</Label>
              <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91 90000 00000" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={add}>Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}

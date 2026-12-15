"use client";

// Outlets against restaurant-cafe-backend's OutletsController — new route, not a replacement of
// /admin/outlets: that page is real, working, and serving real old-schema data (this backend's
// Outlet model lives in the shared auth database, a genuinely different multi-outlet concept
// than anything the old schema has — see AGENTS.md's "Two backends coexist" section).

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Plus, Store, Utensils } from "lucide-react";
import { AppShell } from "@/components/dashboard/AppShell";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { listOutlets, createOutlet, updateOutlet, setDefaultOutlet, deactivateOutlet, reactivateOutlet, type Outlet, type OutletFields } from "@/lib/pos-api";

export default function OutletsPage() {
  const [outlets, setOutlets] = useState<Outlet[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<Outlet | "new" | null>(null);

  const load = async () => {
    try {
      setOutlets(await listOutlets());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't connect to the backend. Sign out and back in, then try again.");
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const handleSetDefault = async (outlet: Outlet) => {
    try {
      await setDefaultOutlet(outlet.id);
      toast.success(`${outlet.name} is now the default outlet`);
      void load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't set this as default.");
    }
  };

  const handleToggleActive = async (outlet: Outlet) => {
    try {
      if (outlet.isActive) await deactivateOutlet(outlet.id);
      else await reactivateOutlet(outlet.id);
      toast.success(outlet.isActive ? `${outlet.name} deactivated` : `${outlet.name} reactivated`);
      void load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't update this outlet.");
    }
  };

  if (error) {
    return (
      <AppShell section="Outlets">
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
    <AppShell section="Outlets">
      <div className="mx-auto max-w-[1400px] space-y-6 p-6 lg:p-8">
        <PageHeader
          eyebrow="System"
          title="Outlets"
          description="Branches under this business — each with its own floor plan, catalog availability, and staff."
          actions={[{ label: "Add outlet", icon: Plus, variant: "primary", onClick: () => setEditing("new") }]}
        />

        {outlets === null ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-40 animate-pulse rounded-xl border border-border bg-surface-muted" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {outlets.map((o) => (
              <div key={o.id} className={`rounded-xl border bg-surface p-4 ${o.isActive ? "border-border" : "border-border opacity-60"}`}>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-border bg-surface-muted">
                      <Store className="h-4 w-4 text-muted-foreground" />
                    </div>
                    <div>
                      <div className="text-[13.5px] font-semibold">{o.name}</div>
                      {o.isDefault && (
                        <Badge variant="secondary" className="mt-0.5 text-[10px]">
                          Default
                        </Badge>
                      )}
                    </div>
                  </div>
                </div>
                <div className="mt-2.5 space-y-0.5 text-[11.5px] text-muted-foreground">
                  {o.address && <div>{o.address}</div>}
                  {o.phone && <div>{o.phone}</div>}
                  <div>
                    {o.currency} · {o.timezone}
                  </div>
                  {o.gstin && <div>GSTIN: {o.gstin}</div>}
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5 border-t border-border pt-3">
                  <Button size="sm" variant="outline" onClick={() => setEditing(o)}>
                    Edit
                  </Button>
                  {!o.isDefault && (
                    <Button size="sm" variant="outline" onClick={() => handleSetDefault(o)}>
                      Set default
                    </Button>
                  )}
                  <Button size="sm" variant="outline" onClick={() => handleToggleActive(o)} disabled={o.isDefault && o.isActive}>
                    {o.isActive ? "Deactivate" : "Reactivate"}
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {editing && <OutletDialog outlet={editing === "new" ? null : editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); void load(); }} />}
    </AppShell>
  );
}

function OutletDialog({ outlet, onClose, onSaved }: { outlet: Outlet | null; onClose: () => void; onSaved: () => void }) {
  const [form, setForm] = useState<OutletFields & { name: string }>({
    name: outlet?.name ?? "",
    address: outlet?.address ?? "",
    phone: outlet?.phone ?? "",
    gstin: outlet?.gstin ?? "",
    fssaiNumber: outlet?.fssaiNumber ?? "",
  });
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!form.name.trim()) {
      toast.error("Outlet name is required.");
      return;
    }
    setSaving(true);
    try {
      if (outlet) await updateOutlet(outlet.id, form);
      else await createOutlet(form);
      toast.success(outlet ? "Outlet updated" : "Outlet added");
      onSaved();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't save this outlet.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-[420px]">
        <DialogHeader>
          <DialogTitle>{outlet ? "Edit outlet" : "Add outlet"}</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label>Name</Label>
            <Input value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} placeholder="e.g. Koramangala Branch" />
          </div>
          <div className="space-y-1.5">
            <Label>Address</Label>
            <Input value={form.address} onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Phone</Label>
              <Input value={form.phone} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} />
            </div>
            <div className="space-y-1.5">
              <Label>GSTIN</Label>
              <Input value={form.gstin} onChange={(e) => setForm((f) => ({ ...f, gstin: e.target.value }))} />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>FSSAI number</Label>
            <Input value={form.fssaiNumber} onChange={(e) => setForm((f) => ({ ...f, fssaiNumber: e.target.value }))} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={saving}>
            {saving ? "Saving…" : "Save"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

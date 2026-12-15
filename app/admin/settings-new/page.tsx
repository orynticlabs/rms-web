"use client";

// Business Settings against restaurant-cafe-backend's Outlets module, extended this pass with
// the business-identity fields the old schema's business_profile table had (legal name, contact
// email, website, PAN, business type, logo) — ported onto Outlet rather than a separate table,
// since every other business-identity field (GSTIN, FSSAI, address, phone) already lives there.
// See AGENTS.md's migration checklist.

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Save, Utensils } from "lucide-react";
import { AppShell } from "@/components/dashboard/AppShell";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { listOutlets, updateOutlet, type Outlet, type OutletFields } from "@/lib/pos-api";

export default function BusinessSettingsPage() {
  const [outlet, setOutlet] = useState<Outlet | null>(null);
  const [form, setForm] = useState<OutletFields>({});
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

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
        setForm({
          name: current.name,
          address: current.address,
          phone: current.phone ?? "",
          gstin: current.gstin ?? "",
          fssaiNumber: current.fssaiNumber ?? "",
          businessHours: current.businessHours ?? "",
          legalBusinessName: current.legalBusinessName ?? "",
          businessEmail: current.businessEmail ?? "",
          website: current.website ?? "",
          pan: current.pan ?? "",
          businessType: current.businessType ?? "",
          businessLogoUrl: current.businessLogoUrl ?? "",
        });
      } catch (err) {
        setError(err instanceof Error ? err.message : "Couldn't connect to the backend. Sign out and back in, then try again.");
      }
    })();
  }, []);

  const set = (key: keyof OutletFields) => (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const handleSave = async () => {
    if (!outlet) return;
    setSaving(true);
    try {
      const updated = await updateOutlet(outlet.id, form);
      setOutlet(updated);
      toast.success("Business settings saved");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't save settings.");
    } finally {
      setSaving(false);
    }
  };

  if (error) {
    return (
      <AppShell section="Settings">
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
    <AppShell section="Settings">
      <div className="mx-auto max-w-[720px] space-y-6 p-6 lg:p-8">
        <PageHeader eyebrow="System" title="Business Settings" description="Your business identity, used on bills, receipts, and your storefront." />

        {!outlet ? (
          <div className="h-96 animate-pulse rounded-xl border border-border bg-surface-muted" />
        ) : (
          <div className="space-y-5 rounded-xl border border-border bg-surface p-5">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Business name</Label>
                <Input value={form.name ?? ""} onChange={set("name")} />
              </div>
              <div className="space-y-1.5">
                <Label>Legal business name</Label>
                <Input value={form.legalBusinessName ?? ""} onChange={set("legalBusinessName")} placeholder="As registered" />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Address</Label>
              <Input value={form.address ?? ""} onChange={set("address")} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Phone</Label>
                <Input value={form.phone ?? ""} onChange={set("phone")} />
              </div>
              <div className="space-y-1.5">
                <Label>Business email</Label>
                <Input type="email" value={form.businessEmail ?? ""} onChange={set("businessEmail")} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Website</Label>
                <Input value={form.website ?? ""} onChange={set("website")} placeholder="https://" />
              </div>
              <div className="space-y-1.5">
                <Label>Business type</Label>
                <Input value={form.businessType ?? ""} onChange={set("businessType")} placeholder="Restaurant, Café, Cloud kitchen…" />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label>GSTIN</Label>
                <Input value={form.gstin ?? ""} onChange={set("gstin")} />
              </div>
              <div className="space-y-1.5">
                <Label>FSSAI number</Label>
                <Input value={form.fssaiNumber ?? ""} onChange={set("fssaiNumber")} />
              </div>
              <div className="space-y-1.5">
                <Label>PAN</Label>
                <Input value={form.pan ?? ""} onChange={set("pan")} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Business hours</Label>
              <Input value={form.businessHours ?? ""} onChange={set("businessHours")} placeholder="e.g. 11am - 11pm, all days" />
            </div>
            <div className="space-y-1.5">
              <Label>Logo URL</Label>
              <Input value={form.businessLogoUrl ?? ""} onChange={set("businessLogoUrl")} placeholder="https://…" />
            </div>
            <Button onClick={handleSave} disabled={saving}>
              <Save className="h-3.5 w-3.5" />
              {saving ? "Saving…" : "Save changes"}
            </Button>
          </div>
        )}
      </div>
    </AppShell>
  );
}

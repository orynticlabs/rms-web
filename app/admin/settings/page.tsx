"use client";

// A two-column grid of Card/SectionHeader/SettingRow sections under one header with
// Discard/Save, not a side-tab nav. Business Profile is real —
// restaurant_cafe_management_os.business_profile on local Postgres, via withTenant()/RLS (see
// AGENTS.md "Per-product schema + RLS"). Notifications is still mock state (no backend yet).

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Bell, Building2, CheckCircle2, FileCheck2, KeyRound, LogOut, Mail, ShieldAlert, ShieldCheck } from "lucide-react";
import { AppShell } from "@/components/dashboard/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { useOryCMSSession } from "@/hooks";
import type { BusinessProfileWithLogo } from "@/lib/business-profile";
import type { GstinVerification } from "@/lib/gstin-verify";

const CATALOG_APP_URL = process.env.NEXT_PUBLIC_CATALOG_APP_URL ?? "https://catalog.orynticlabs.com";

function Card({ id, className, children }: { id?: string; className?: string; children: React.ReactNode }) {
  return (
    <div id={id} className={cn("rounded-xl border border-border bg-surface", className)}>
      {children}
    </div>
  );
}

function SectionHeader({
  icon: Icon,
  title,
  description,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
}) {
  return (
    <div className="flex items-start gap-3">
      <div className="grid h-9 w-9 place-items-center rounded-lg bg-surface-muted text-foreground">
        <Icon className="h-4 w-4" />
      </div>
      <div>
        <div className="text-[13.5px] font-semibold">{title}</div>
        <div className="mt-0.5 text-[11.5px] text-muted-foreground">{description}</div>
      </div>
    </div>
  );
}

function SettingRow({ title, description, control }: { title: string; description: string; control: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border py-4 first:pt-0 last:border-0 last:pb-0">
      <div className="max-w-[620px]">
        <div className="text-[12.5px] font-medium">{title}</div>
        <div className="mt-0.5 text-[11.5px] leading-relaxed text-muted-foreground">{description}</div>
      </div>
      <div className="shrink-0">{control}</div>
    </div>
  );
}

export default function SettingsPage() {
  const [orderAlerts, setOrderAlerts] = useState(true);
  const [lowStock, setLowStock] = useState(true);
  const [productUpdates, setProductUpdates] = useState(false);

  const handleSaveNotifications = () => {
    toast.success("Notification preferences saved", { description: "Demo only — this part isn't wired to a backend yet." });
  };

  return (
    <AppShell section="Settings">
      <div className="mx-auto max-w-[1400px] space-y-6 p-6 lg:p-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="text-[12px] text-muted-foreground">System</div>
            <h1 className="mt-1 text-[26px] font-semibold tracking-tight">Settings</h1>
            <p className="mt-1 text-[13.5px] text-muted-foreground">
              Manage your outlet profile, notifications, plan and account.
            </p>
          </div>
        </div>

        <div className="grid gap-5 xl:grid-cols-[1.8fr_1fr]">
          <div className="space-y-5">
            <BusinessProfileCard />

            <Card className="p-5">
              <SectionHeader
                icon={Bell}
                title="Notifications"
                description="Control which operational events reach you, and where."
              />
              <div className="mt-5">
                <SettingRow
                  title="New order alerts"
                  description="Sound + desktop notification when a new order comes in."
                  control={<Switch checked={orderAlerts} onCheckedChange={setOrderAlerts} />}
                />
                <SettingRow
                  title="Low-stock alerts"
                  description="Notify when an ingredient drops below its minimum stock level."
                  control={<Switch checked={lowStock} onCheckedChange={setLowStock} />}
                />
                <SettingRow
                  title="Product updates"
                  description="Occasional email about new OryCMS features and themes."
                  control={<Switch checked={productUpdates} onCheckedChange={setProductUpdates} />}
                />
              </div>
              <div className="mt-5 flex justify-end border-t border-border pt-4">
                <Button onClick={handleSaveNotifications}>Save notification preferences</Button>
              </div>
            </Card>
          </div>

          <div className="space-y-5">
            <AccountCard />
          </div>
        </div>
      </div>
    </AppShell>
  );
}

const EMPTY_PROFILE: BusinessProfileWithLogo = {
  businessName: "",
  phone: "",
  address: "",
  city: "",
  state: "",
  pincode: "",
  gstin: null,
  fssaiNumber: null,
  businessHours: "",
  businessLogo: null,
};

// Fields PUT actually persists — businessLogo is read-only here (sourced live from catalog's
// setup wizard, see orycms/lib/business-profile.ts), so it's excluded from the save payload and
// from the "unsaved changes" comparison.
type EditableKey = keyof Omit<BusinessProfileWithLogo, "businessLogo">;

function editableSlice({ businessLogo: _businessLogo, ...rest }: BusinessProfileWithLogo): Omit<BusinessProfileWithLogo, "businessLogo"> {
  return rest;
}

function BusinessProfileCard() {
  const [profile, setProfile] = useState<BusinessProfileWithLogo>(EMPTY_PROFILE);
  const [saved, setSaved] = useState<BusinessProfileWithLogo>(EMPTY_PROFILE);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [gstVerification, setGstVerification] = useState<GstinVerification | null>(null);
  const [verifyingGst, setVerifyingGst] = useState(false);
  const [gstVerifyError, setGstVerifyError] = useState<string | null>(null);

  const handleVerifyGstin = async () => {
    if (!profile.gstin) return;
    setVerifyingGst(true);
    setGstVerifyError(null);
    try {
      // Best-effort: Instantpay requires a lat/long on every call, but a GSTIN lookup doesn't
      // need to block on location permission — fall back to a neutral default server-side if
      // this doesn't resolve (or is denied) within 3s. See app/api/business-profile/verify-gstin/route.ts.
      const coords = await new Promise<{ latitude: number; longitude: number } | null>((resolve) => {
        if (typeof navigator === "undefined" || !navigator.geolocation) {
          resolve(null);
          return;
        }
        const timeout = setTimeout(() => resolve(null), 3000);
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            clearTimeout(timeout);
            resolve({ latitude: pos.coords.latitude, longitude: pos.coords.longitude });
          },
          () => {
            clearTimeout(timeout);
            resolve(null);
          },
          { timeout: 3000 },
        );
      });

      const res = await fetch("/api/business-profile/verify-gstin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ gstin: profile.gstin, ...coords }),
      });
      const body = (await res.json().catch(() => null)) as { success?: boolean; data?: { result: GstinVerification }; error?: { message: string } } | null;
      if (!res.ok || !body?.success || !body.data) {
        throw new Error(body?.error?.message ?? "GST verification failed.");
      }
      setGstVerification(body.data.result);
      toast.success("GSTIN verified");
    } catch (err) {
      const message = err instanceof Error ? err.message : "GST verification failed.";
      setGstVerifyError(message);
      toast.error(message);
    } finally {
      setVerifyingGst(false);
    }
  };

  useEffect(() => {
    let cancelled = false;
    fetch("/api/business-profile")
      .then((res) => res.json())
      .then((body: { success?: boolean; data?: { profile: BusinessProfileWithLogo } }) => {
        if (cancelled || !body?.success || !body.data) return;
        setProfile(body.data.profile);
        setSaved(body.data.profile);
      })
      .catch(() => {
        if (!cancelled) setError("Couldn't load your business profile.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const field = (key: EditableKey) => ({
    value: profile[key] ?? "",
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      if (key === "gstin") {
        setGstVerification(null);
        setGstVerifyError(null);
      }
      setProfile((p) => ({ ...p, [key]: e.target.value }));
    },
  });

  const dirty = JSON.stringify(editableSlice(profile)) !== JSON.stringify(editableSlice(saved));

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/business-profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editableSlice(profile)),
      });
      const body = (await res.json().catch(() => null)) as { success?: boolean; data?: { profile: BusinessProfileWithLogo }; error?: { message: string } } | null;
      if (!res.ok || !body?.success || !body.data) {
        throw new Error(body?.error?.message ?? "Couldn't save your business profile.");
      }
      setProfile(body.data.profile);
      setSaved(body.data.profile);
      toast.success("Business profile saved");
    } catch (err) {
      const message = err instanceof Error ? err.message : "Couldn't save your business profile.";
      setError(message);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card className="p-5">
      <SectionHeader icon={Building2} title="Business profile" description="Shown on your website, menu and order receipts." />
      {loading ? (
        <div className="mt-5 grid gap-4 md:grid-cols-2">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className={cn("h-9 animate-pulse rounded-md bg-surface-muted", i < 2 && "md:col-span-2")} />
          ))}
        </div>
      ) : (
        <>
          <div className="mt-5 flex items-center gap-3 rounded-lg border border-border bg-surface-muted/40 p-3">
            <div className="grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-lg border border-border bg-surface">
              {profile.businessLogo ? (
                // eslint-disable-next-line @next/next/no-img-element -- base64 data URL from catalog_onboarding_requests, not a static asset
                <img src={profile.businessLogo} alt="Business logo" className="h-full w-full object-cover" />
              ) : (
                <Building2 className="h-5 w-5 text-muted-foreground" />
              )}
            </div>
            <div className="min-w-0">
              <div className="text-[12px] font-medium">Business logo</div>
              <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">Logo upload isn&apos;t available yet.</p>
            </div>
          </div>

          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <label className="space-y-1.5 md:col-span-2">
              <span className="text-[11.5px] font-medium text-muted-foreground">Business name</span>
              <Input {...field("businessName")} />
            </label>
            <label className="space-y-1.5">
              <span className="text-[11.5px] font-medium text-muted-foreground">Phone</span>
              <Input {...field("phone")} />
            </label>
            <label className="space-y-1.5">
              <span className="text-[11.5px] font-medium text-muted-foreground">GSTIN</span>
              <div className="flex gap-1.5">
                <Input placeholder="Optional — 15 characters" className="uppercase" {...field("gstin")} />
                <Button
                  type="button"
                  variant="outline"
                  className="h-9 shrink-0 px-3"
                  disabled={!profile.gstin || profile.gstin.length !== 15 || verifyingGst}
                  onClick={handleVerifyGstin}
                >
                  {verifyingGst ? "Checking…" : "Verify"}
                </Button>
              </div>
            </label>
            {(gstVerification || gstVerifyError) && (
              <div className="md:col-span-2">
                {gstVerification ? (
                  <div
                    className={cn(
                      "flex items-start gap-2.5 rounded-lg border p-3",
                      gstVerification.status === "Active" ? "border-success/30 bg-success/5" : "border-destructive/30 bg-destructive/5",
                    )}
                  >
                    {gstVerification.status === "Active" ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                    ) : (
                      <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
                    )}
                    <div className="min-w-0 text-[12px]">
                      <div className="font-medium">
                        {gstVerification.legalName || "GSTIN"} —{" "}
                        <span className={gstVerification.status === "Active" ? "text-success" : "text-destructive"}>{gstVerification.status}</span>
                      </div>
                      {gstVerification.registeredAddress && <div className="mt-0.5 text-muted-foreground">{gstVerification.registeredAddress}</div>}
                      {gstVerification.legalName && gstVerification.legalName.trim().toLowerCase() !== profile.businessName.trim().toLowerCase() && (
                        <button
                          type="button"
                          onClick={() => setProfile((p) => ({ ...p, businessName: gstVerification.legalName }))}
                          className="mt-1.5 text-[11.5px] font-medium text-foreground underline underline-offset-2"
                        >
                          Use &ldquo;{gstVerification.legalName}&rdquo; as business name
                        </button>
                      )}
                    </div>
                  </div>
                ) : (
                  <p className="text-[12px] text-destructive">{gstVerifyError}</p>
                )}
              </div>
            )}
            <label className="space-y-1.5 md:col-span-2">
              <span className="text-[11.5px] font-medium text-muted-foreground">Address</span>
              <Textarea rows={2} {...field("address")} />
            </label>
            <label className="space-y-1.5">
              <span className="text-[11.5px] font-medium text-muted-foreground">City</span>
              <Input {...field("city")} />
            </label>
            <label className="space-y-1.5">
              <span className="text-[11.5px] font-medium text-muted-foreground">State</span>
              <Input {...field("state")} />
            </label>
            <label className="space-y-1.5">
              <span className="text-[11.5px] font-medium text-muted-foreground">Pincode</span>
              <Input {...field("pincode")} />
            </label>
            <label className="space-y-1.5">
              <span className="text-[11.5px] font-medium text-muted-foreground">Business hours</span>
              <Input {...field("businessHours")} />
            </label>
          </div>

          <div className="mt-5 rounded-lg border border-border bg-surface-muted/40 p-4">
            <div className="flex items-center gap-2 text-[12.5px] font-medium">
              <FileCheck2 className="h-3.5 w-3.5 text-muted-foreground" />
              FSSAI license
            </div>
            <p className="mt-0.5 text-[11.5px] text-muted-foreground">
              Required to legally operate a food business in India — your basic registration or state/central license number.
            </p>
            <label className="mt-3 block space-y-1.5">
              <span className="text-[11.5px] font-medium text-muted-foreground">FSSAI number</span>
              <Input placeholder="14-digit number" {...field("fssaiNumber")} />
            </label>
          </div>

          {error && <p className="mt-3 text-[12px] text-destructive">{error}</p>}

          <div className="mt-5 flex items-center justify-end gap-2 border-t border-border pt-4">
            <Button variant="outline" onClick={() => setProfile(saved)} disabled={!dirty || saving}>
              Discard changes
            </Button>
            <Button onClick={handleSave} disabled={!dirty || saving}>
              {saving ? "Saving…" : "Save changes"}
            </Button>
          </div>
        </>
      )}
    </Card>
  );
}

function AccountCard() {
  const router = useRouter();
  const { user } = useOryCMSSession();
  const [signingOut, setSigningOut] = useState(false);

  const handleSignOut = async () => {
    setSigningOut(true);
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
    router.push("/admin/login");
  };

  return (
    <Card className="p-5">
      <SectionHeader icon={ShieldCheck} title="Account and security" description="Your sign-in identity and session." />
      <div className="mt-5">
        <SettingRow
          title="Sign-in email"
          description="This is your catalog account — the one you use to purchase and manage products."
          control={
            <div className="flex items-center gap-1.5 rounded-md border border-border bg-surface-muted px-2.5 h-9 text-[12px] text-muted-foreground">
              <Mail className="h-3.5 w-3.5 shrink-0" />
              {user?.email ?? "—"}
            </div>
          }
        />
        <SettingRow
          title="Password"
          description="Reset from your catalog account — it applies here too."
          control={
            <a href={`${CATALOG_APP_URL}/forgot-password`} target="_blank" rel="noopener">
              <Button variant="outline">
                <KeyRound className="mr-2 h-3.5 w-3.5" />
                Reset password
              </Button>
            </a>
          }
        />
        <SettingRow
          title="This device"
          description="Ends your session on this device only."
          control={
            <Button variant="outline" onClick={handleSignOut} disabled={signingOut}>
              <LogOut className="mr-2 h-3.5 w-3.5" />
              {signingOut ? "Signing out…" : "Sign out"}
            </Button>
          }
        />
      </div>
    </Card>
  );
}

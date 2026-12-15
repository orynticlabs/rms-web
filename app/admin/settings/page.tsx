"use client";

// A two-column grid of Card/SectionHeader/SettingRow sections under one header with
// Discard/Save, not a side-tab nav. Business Profile is real —
// restaurant_cafe_management_os.business_profile on local Postgres, via withTenant()/RLS (see
// AGENTS.md "Per-product schema + RLS"). Notifications is still mock state (no backend yet).

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ArrowUpRight, Bell, Building2, FileCheck2, KeyRound, LogOut, Mail, Megaphone, ShieldCheck, Sparkles, Volume2 } from "lucide-react";
import { AppShell } from "@/components/dashboard/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PhoneInput } from "@/components/ui/phone-input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Slider } from "@/components/ui/slider";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { useOryCMSSession, hasOryCMSClientPermission } from "@/hooks";
import { BUSINESS_TYPES, CURRENCIES, TIMEZONES, type BusinessProfileWithLogo, type BusinessType } from "@/lib/business-profile-types";
import { DEFAULT_VOICE_SETTINGS, type VoiceAnnouncementSettings } from "@/lib/voice-settings-types";
import { buildAnnouncementText, isVoiceSupported, pickVoice, speak } from "@/lib/voice-announcer";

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
                  description="Occasional email about new product features and themes."
                  control={<Switch checked={productUpdates} onCheckedChange={setProductUpdates} />}
                />
              </div>
              <div className="mt-5 flex justify-end border-t border-border pt-4">
                <Button onClick={handleSaveNotifications}>Save notification preferences</Button>
              </div>
            </Card>

            <VoiceAnnouncementsCard />
          </div>

          <div className="space-y-5">
            <PlanCard />
            <AccountCard />
          </div>
        </div>
      </div>
    </AppShell>
  );
}

// Plan/billing is deliberately NOT read from any local table: the old plan-entitlement system
// (catalog_user_products, "Plan-wise feature gating" in AGENTS.md) depended on the shared Neon
// identity this app stopped using when it moved to its own local accounts (see
// scripts/migrations/009_local_identity.sql and orycms/lib/api.ts's own comment — "every module
// is available to any signed-in user now"). There is no real current-plan value anywhere in this
// app to show, so this card doesn't invent one ("Pro", "Growth", etc.) — it only ever points to
// the catalog account, which still owns plan/billing for real.
function PlanCard() {
  return (
    <Card className="p-5">
      <SectionHeader icon={Sparkles} title="Plan" description="Manage your subscription from your catalog account." />
      <p className="mt-4 text-[12.5px] leading-relaxed text-muted-foreground">
        Your plan controls which modules, outlets, themes and limits are available here. Upgrading unlocks more of them immediately —
        no reinstall needed.
      </p>
      <a href={`${CATALOG_APP_URL}/pricing`} target="_blank" rel="noopener" className="mt-4 block">
        <Button className="w-full">
          Upgrade plan
          <ArrowUpRight className="ml-2 h-3.5 w-3.5" />
        </Button>
      </a>
    </Card>
  );
}

const EMPTY_PROFILE: BusinessProfileWithLogo = {
  restaurantId: "",
  businessName: "",
  legalBusinessName: "",
  phone: "",
  businessEmail: null,
  website: null,
  address: "",
  city: "",
  state: "",
  pincode: "",
  gstin: null,
  fssaiNumber: null,
  pan: null,
  businessType: null,
  currency: "INR",
  timezone: "Asia/Kolkata",
  businessHours: "",
  businessLogo: null,
};

const BUSINESS_TYPE_LABEL: Record<BusinessType, string> = {
  restaurant: "Restaurant",
  cafe: "Café",
  cloud_kitchen: "Cloud kitchen",
  bakery: "Bakery",
  bar: "Bar",
  food_truck: "Food truck",
  catering: "Catering",
  other: "Other",
};

// Fields PUT actually persists — businessLogo is read-only here (sourced live from catalog's
// setup wizard, see orycms/lib/business-profile.ts), and restaurantId is server-generated
// (never user-editable, see ensureBusinessProfileRow), so both are excluded from the save
// payload and from the "unsaved changes" comparison.
type EditableKey = keyof Omit<BusinessProfileWithLogo, "businessLogo" | "restaurantId">;

function editableSlice({
  businessLogo: _businessLogo,
  restaurantId: _restaurantId,
  ...rest
}: BusinessProfileWithLogo): Omit<BusinessProfileWithLogo, "businessLogo" | "restaurantId"> {
  return rest;
}

function BusinessProfileCard() {
  const { permissions } = useOryCMSSession();
  // Owner and Administrator today (orycms/lib/permissions.ts) — matches what PUT /api/business-profile
  // and POST/DELETE /api/business-profile/logo actually enforce server-side; every other role still
  // sees this card (business name/logo are shown elsewhere, e.g. receipts) but can't edit it.
  const canEdit = hasOryCMSClientPermission(permissions, "settings", "write");

  const [profile, setProfile] = useState<BusinessProfileWithLogo>(EMPTY_PROFILE);
  const [saved, setSaved] = useState<BusinessProfileWithLogo>(EMPTY_PROFILE);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const logoInputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);

  const handleLogoSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) return toast.error("Logo must be 5MB or smaller.");
    if (!["image/jpeg", "image/png", "image/webp", "image/svg+xml"].includes(file.type)) return toast.error("Please choose a JPG, PNG, WEBP or SVG image.");

    setUploadingLogo(true);
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch("/api/business-profile/logo", { method: "POST", body: form });
      const body = (await res.json().catch(() => null)) as { success?: boolean; data?: { businessLogo: string }; error?: { message: string } } | null;
      if (!res.ok || !body?.success || !body.data) throw new Error(body?.error?.message ?? "Couldn't upload that logo.");
      setProfile((p) => ({ ...p, businessLogo: body.data!.businessLogo }));
      setSaved((p) => ({ ...p, businessLogo: body.data!.businessLogo }));
      toast.success("Business logo updated");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't upload that logo.");
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleRemoveLogo = async () => {
    setUploadingLogo(true);
    try {
      const res = await fetch("/api/business-profile/logo", { method: "DELETE" });
      const body = (await res.json().catch(() => null)) as { success?: boolean; error?: { message: string } } | null;
      if (!res.ok || !body?.success) throw new Error(body?.error?.message ?? "Couldn't remove that logo.");
      setProfile((p) => ({ ...p, businessLogo: null }));
      setSaved((p) => ({ ...p, businessLogo: null }));
      toast.success("Business logo removed");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't remove that logo.");
    } finally {
      setUploadingLogo(false);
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
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setProfile((p) => ({ ...p, [key]: e.target.value })),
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
            <input ref={logoInputRef} type="file" accept="image/jpeg,image/png,image/webp,image/svg+xml" className="hidden" onChange={handleLogoSelected} />
            <div className="grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-lg border border-border bg-surface">
              {profile.businessLogo ? (
                // eslint-disable-next-line @next/next/no-img-element -- ImageKit CDN URL, not a static asset
                <img src={profile.businessLogo} alt="Business logo" className="h-full w-full object-contain" />
              ) : (
                <Building2 className="h-5 w-5 text-muted-foreground" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-[12px] font-medium">Business logo</div>
              <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">
                Shown on your website, public menu and receipts. JPG, PNG, WEBP or SVG, up to 5MB.
              </p>
            </div>
            {canEdit && (
              <div className="flex shrink-0 gap-1.5">
                <Button type="button" variant="outline" size="sm" onClick={() => logoInputRef.current?.click()} disabled={uploadingLogo}>
                  {uploadingLogo ? "Uploading…" : profile.businessLogo ? "Change" : "Upload"}
                </Button>
                {profile.businessLogo && (
                  <Button type="button" variant="ghost" size="sm" className="text-destructive hover:text-destructive" onClick={handleRemoveLogo} disabled={uploadingLogo}>
                    Remove
                  </Button>
                )}
              </div>
            )}
          </div>

          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <label className="space-y-1.5 md:col-span-2">
              <span className="text-[11.5px] font-medium text-muted-foreground">Business name</span>
              <Input {...field("businessName")} disabled={!canEdit} />
            </label>
            <label className="space-y-1.5 md:col-span-2">
              <span className="text-[11.5px] font-medium text-muted-foreground">Legal business name</span>
              <Input placeholder="Optional — if different from the name above" {...field("legalBusinessName")} disabled={!canEdit} />
            </label>
            <label className="space-y-1.5">
              <span className="text-[11.5px] font-medium text-muted-foreground">Phone</span>
              <PhoneInput value={profile.phone} onChange={(phone) => setProfile((p) => ({ ...p, phone }))} />
            </label>
            <label className="space-y-1.5">
              <span className="text-[11.5px] font-medium text-muted-foreground">Business email</span>
              <Input type="email" placeholder="Optional" {...field("businessEmail")} disabled={!canEdit} />
            </label>
            <label className="space-y-1.5 md:col-span-2">
              <span className="text-[11.5px] font-medium text-muted-foreground">Website</span>
              <Input placeholder="https://example.com" {...field("website")} disabled={!canEdit} />
            </label>
            <label className="space-y-1.5">
              <span className="text-[11.5px] font-medium text-muted-foreground">Business type</span>
              <Select value={profile.businessType ?? ""} onValueChange={(v) => setProfile((p) => ({ ...p, businessType: v as BusinessType }))} disabled={!canEdit}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a type" />
                </SelectTrigger>
                <SelectContent>
                  {BUSINESS_TYPES.map((t) => (
                    <SelectItem key={t} value={t}>
                      {BUSINESS_TYPE_LABEL[t]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </label>
            <label className="space-y-1.5">
              <span className="text-[11.5px] font-medium text-muted-foreground">GSTIN</span>
              <Input placeholder="Optional — 15 characters" className="uppercase" {...field("gstin")} disabled={!canEdit} />
            </label>
            <label className="space-y-1.5 md:col-span-2">
              <span className="text-[11.5px] font-medium text-muted-foreground">Address</span>
              <Textarea rows={2} {...field("address")} disabled={!canEdit} />
            </label>
            <label className="space-y-1.5">
              <span className="text-[11.5px] font-medium text-muted-foreground">City</span>
              <Input {...field("city")} disabled={!canEdit} />
            </label>
            <label className="space-y-1.5">
              <span className="text-[11.5px] font-medium text-muted-foreground">State</span>
              <Input {...field("state")} disabled={!canEdit} />
            </label>
            <label className="space-y-1.5">
              <span className="text-[11.5px] font-medium text-muted-foreground">Pincode</span>
              <Input {...field("pincode")} disabled={!canEdit} />
            </label>
            <label className="space-y-1.5">
              <span className="text-[11.5px] font-medium text-muted-foreground">Business hours</span>
              <Input {...field("businessHours")} disabled={!canEdit} />
            </label>
            <label className="space-y-1.5">
              <span className="text-[11.5px] font-medium text-muted-foreground">Currency</span>
              <Select value={profile.currency} onValueChange={(v) => setProfile((p) => ({ ...p, currency: v }))} disabled={!canEdit}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CURRENCIES.map((c) => (
                    <SelectItem key={c} value={c}>
                      {c}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </label>
            <label className="space-y-1.5">
              <span className="text-[11.5px] font-medium text-muted-foreground">Timezone</span>
              <Select value={profile.timezone} onValueChange={(v) => setProfile((p) => ({ ...p, timezone: v }))} disabled={!canEdit}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TIMEZONES.map((tz) => (
                    <SelectItem key={tz} value={tz}>
                      {tz}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </label>
          </div>

          <div className="mt-5 grid gap-4 md:grid-cols-2">
            <div className="rounded-lg border border-border bg-surface-muted/40 p-4">
              <div className="flex items-center gap-2 text-[12.5px] font-medium">
                <FileCheck2 className="h-3.5 w-3.5 text-muted-foreground" />
                FSSAI license
              </div>
              <p className="mt-0.5 text-[11.5px] text-muted-foreground">
                Required to legally operate a food business in India — your basic registration or state/central license number.
              </p>
              <label className="mt-3 block space-y-1.5">
                <span className="text-[11.5px] font-medium text-muted-foreground">FSSAI number</span>
                <Input placeholder="14-digit number" {...field("fssaiNumber")} disabled={!canEdit} />
              </label>
            </div>
            <div className="rounded-lg border border-border bg-surface-muted/40 p-4">
              <div className="flex items-center gap-2 text-[12.5px] font-medium">
                <FileCheck2 className="h-3.5 w-3.5 text-muted-foreground" />
                PAN
              </div>
              <p className="mt-0.5 text-[11.5px] text-muted-foreground">Business or proprietor PAN — used on invoices and tax filings.</p>
              <label className="mt-3 block space-y-1.5">
                <span className="text-[11.5px] font-medium text-muted-foreground">PAN</span>
                <Input placeholder="ABCDE1234F" className="uppercase" {...field("pan")} disabled={!canEdit} />
              </label>
            </div>
          </div>

          {error && <p className="mt-3 text-[12px] text-destructive">{error}</p>}

          {!canEdit && (
            <p className="mt-3 text-[11.5px] text-muted-foreground">Your role can view business settings but not change them.</p>
          )}

          {canEdit && (
            <div className="mt-5 flex items-center justify-end gap-2 border-t border-border pt-4">
              <Button variant="outline" onClick={() => setProfile(saved)} disabled={!dirty || saving}>
                Discard changes
              </Button>
              <Button onClick={handleSave} disabled={!dirty || saving}>
                {saving ? "Saving…" : "Save changes"}
              </Button>
            </div>
          )}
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

// Settings → Notifications & Sounds → Voice Order Announcements. Grouped here with the
// Notifications card above (this app's Settings is one flat page, not the nested
// section/sub-page hierarchy the feature spec sketched — a separate Card in the same place is
// the equivalent given that layout). Persists to restaurant_cafe_management_os.voice_announcement_settings
// (scripts/migrations/014_voice_announcement_settings.sql) via orycms/lib/voice-settings.ts; the
// actual speaking happens client-side through orycms/lib/voice-announcer.ts (Web Speech API),
// wired into app/admin/orders, app/admin/kitchen and app/admin/pos.
function VoiceAnnouncementsCard() {
  const [settings, setSettings] = useState<VoiceAnnouncementSettings>(DEFAULT_VOICE_SETTINGS);
  const [saved, setSaved] = useState<VoiceAnnouncementSettings>(DEFAULT_VOICE_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [pickedVoiceLabel, setPickedVoiceLabel] = useState<string | null>(null);
  const [availableVoices, setAvailableVoices] = useState<SpeechSynthesisVoice[]>([]);

  useEffect(() => {
    if (!isVoiceSupported()) return;
    // getVoices() can return empty until this event fires at least once on first page load.
    const load = () => setAvailableVoices(window.speechSynthesis.getVoices());
    load();
    window.speechSynthesis.addEventListener("voiceschanged", load);
    return () => window.speechSynthesis.removeEventListener("voiceschanged", load);
  }, []);

  useEffect(() => {
    fetch("/api/settings/voice-announcements", { cache: "no-store" })
      .then((res) => res.json())
      .then((body: { success?: boolean; data?: { settings: VoiceAnnouncementSettings } }) => {
        if (body?.success && body.data?.settings) {
          setSettings(body.data.settings);
          setSaved(body.data.settings);
        }
      })
      .catch(() => toast.error("Couldn't load voice announcement settings."))
      .finally(() => setLoading(false));
  }, []);

  const dirty = JSON.stringify(settings) !== JSON.stringify(saved);
  const set = <K extends keyof VoiceAnnouncementSettings>(key: K, value: VoiceAnnouncementSettings[K]) =>
    setSettings((s) => ({ ...s, [key]: value }));

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch("/api/settings/voice-announcements", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      const body = (await res.json().catch(() => null)) as { success?: boolean; data?: { settings: VoiceAnnouncementSettings }; error?: { message: string } } | null;
      if (!res.ok || !body?.success) throw new Error(body?.error?.message ?? "Couldn't save voice settings.");
      setSaved(body.data!.settings);
      setSettings(body.data!.settings);
      toast.success("Voice announcement settings saved");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't save voice settings.");
    } finally {
      setSaving(false);
    }
  };

  const handleTest = async () => {
    if (!isVoiceSupported()) {
      toast.error("This browser doesn't support spoken announcements.");
      return;
    }
    setTesting(true);
    // No browser exposes installed voices until getVoices() has fired at least once — on a
    // fresh page load the very first test could otherwise silently pick a fallback before the
    // real voice list is ready.
    window.speechSynthesis.getVoices();
    const voice = pickVoice(settings.language, settings.voiceGender, settings.voiceName);
    setPickedVoiceLabel(voice ? `${voice.name} (${voice.lang})` : "No matching voice installed — using this browser's default");
    const sample = buildAnnouncementText(
      { shortId: "A1B2C3", tableLabel: "7", orderType: "dine-in", items: [{ name: "Paneer Tikka", quantity: 1 }, { name: "Butter Naan", quantity: 2 }] },
      settings,
      "new",
    );
    await speak(sample, settings);
    setTesting(false);
  };

  return (
    <Card className="p-5">
      <SectionHeader icon={Megaphone} title="Voice Order Announcements" description="Have new orders announced out loud on this device — a kitchen display, POS terminal or any screen with speakers." />
      {loading ? (
        <div className="mt-5 h-40 animate-pulse rounded-lg bg-surface-muted" />
      ) : (
        <>
          <div className="mt-5">
            <SettingRow
              title="Voice announcements"
              description="Turn spoken announcements on or off for this restaurant."
              control={<Switch checked={settings.enabled} onCheckedChange={(v) => set("enabled", v)} />}
            />
            <SettingRow
              title="Language"
              description="What language the announcement is spoken in."
              control={
                <Select value={settings.language} onValueChange={(v) => set("language", v as VoiceAnnouncementSettings["language"])}>
                  <SelectTrigger className="w-[140px]"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="english">English</SelectItem>
                    <SelectItem value="hinglish">Hinglish</SelectItem>
                    <SelectItem value="hindi">Hindi</SelectItem>
                  </SelectContent>
                </Select>
              }
            />
            <SettingRow
              title="Voice"
              description="Male or female voice — actual availability depends on this device's browser."
              control={
                <Select value={settings.voiceGender} onValueChange={(v) => set("voiceGender", v as VoiceAnnouncementSettings["voiceGender"])}>
                  <SelectTrigger className="w-[140px]"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="female">Female</SelectItem>
                    <SelectItem value="male">Male</SelectItem>
                  </SelectContent>
                </Select>
              }
            />
            <SettingRow
              title="Exact voice"
              description={
                availableVoices.length === 0
                  ? "No voices detected on this browser/device yet — try clicking Test announcement once, or check again on the device that'll actually play announcements."
                  : "Pick the exact installed voice by name (e.g. a specific \"Maya\"-type voice), overriding Male/Female above. Only voices installed on THIS device are listed."
              }
              control={
                <Select value={settings.voiceName ?? "auto"} onValueChange={(v) => set("voiceName", v === "auto" ? null : v)}>
                  <SelectTrigger className="w-[220px]"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="auto">Auto (match Language/Voice above)</SelectItem>
                    {availableVoices.map((v) => (
                      <SelectItem key={`${v.name}-${v.lang}`} value={v.name}>
                        {v.name} ({v.lang})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              }
            />
            <SettingRow
              title="Order source"
              description="Which orders trigger an announcement. 'Platforms' (Zomato/Swiggy) has no live integration in this app yet, so it won't announce anything until that exists."
              control={
                <Select value={settings.orderSource} onValueChange={(v) => set("orderSource", v as VoiceAnnouncementSettings["orderSource"])}>
                  <SelectTrigger className="w-[140px]"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All</SelectItem>
                    <SelectItem value="dine_in">Dine-in / POS</SelectItem>
                    <SelectItem value="online">Online</SelectItem>
                    <SelectItem value="platforms">Platforms</SelectItem>
                  </SelectContent>
                </Select>
              }
            />
            <SettingRow
              title="Announcement volume"
              description="How loud the spoken announcement plays."
              control={
                <div className="flex w-[160px] items-center gap-2">
                  <Volume2 className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                  <Slider value={[settings.volume]} min={0} max={100} step={5} onValueChange={([v]) => set("volume", v)} />
                  <span className="w-8 shrink-0 text-right text-[11px] tabular-nums text-muted-foreground">{settings.volume}%</span>
                </div>
              }
            />
            <SettingRow
              title="Repeat announcement"
              description="How many times each announcement is spoken."
              control={
                <Select value={String(settings.repeatCount)} onValueChange={(v) => set("repeatCount", Number(v))}>
                  <SelectTrigger className="w-[90px]"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1">1×</SelectItem>
                    <SelectItem value="2">2×</SelectItem>
                    <SelectItem value="3">3×</SelectItem>
                  </SelectContent>
                </Select>
              }
            />
            <SettingRow
              title="Order details"
              description="Read out every item, or just a short summary."
              control={
                <Select value={settings.detailLevel} onValueChange={(v) => set("detailLevel", v as VoiceAnnouncementSettings["detailLevel"])}>
                  <SelectTrigger className="w-[140px]"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="short">Short summary</SelectItem>
                    <SelectItem value="full">Full order</SelectItem>
                  </SelectContent>
                </Select>
              }
            />
            <SettingRow
              title="New order sound"
              description="Play an attention-getting beep before the spoken announcement."
              control={
                <Select value={settings.newOrderSound} onValueChange={(v) => set("newOrderSound", v as VoiceAnnouncementSettings["newOrderSound"])}>
                  <SelectTrigger className="w-[140px]"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="beep_voice">Beep + voice</SelectItem>
                    <SelectItem value="voice_only">Voice only</SelectItem>
                  </SelectContent>
                </Select>
              }
            />
            <SettingRow
              title="Announce cancellations"
              description="Speak an announcement when an order is cancelled."
              control={<Switch checked={settings.announceCancellation} onCheckedChange={(v) => set("announceCancellation", v)} />}
            />
            <SettingRow
              title="Announce modifications"
              description="Speak an announcement when an order is changed after being placed."
              control={<Switch checked={settings.announceModification} onCheckedChange={(v) => set("announceModification", v)} />}
            />
          </div>

          <div className="mt-5 flex items-center justify-between gap-2 border-t border-border pt-4">
            <div>
              <Button variant="outline" onClick={handleTest} disabled={testing}>
                {testing ? "Playing…" : "Test announcement"}
              </Button>
              {pickedVoiceLabel && <p className="mt-1.5 text-[11px] text-muted-foreground">Voice used: {pickedVoiceLabel}</p>}
            </div>
            <div className="flex items-center gap-2">
              {dirty && (
                <Button variant="ghost" onClick={() => setSettings(saved)}>
                  Discard
                </Button>
              )}
              <Button onClick={handleSave} disabled={!dirty || saving}>
                {saving ? "Saving…" : "Save voice settings"}
              </Button>
            </div>
          </div>
        </>
      )}
    </Card>
  );
}

"use client";

// Real: name/phone/job title/bio persist to restaurant_cafe_management_os.users (PATCH
// /api/profile) and the photo uploads to ImageKit (POST/DELETE /api/profile/avatar) — see
// scripts/migrations/010_user_profile_fields.sql and orycms/lib/imagekit.ts. "Role" stays
// read-only/mock since this app has no separate staff/role system yet (useOryCMSSession always
// resolves roleName to "Owner", and that's deliberately not editable here). Restaurant ID / User
// ID are real, server-generated identifiers (scripts/migrations/013_identity_ids.sql,
// orycms/lib/identity-ids.ts) — also never editable, just displayed.

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Briefcase, Camera, FileText, Globe, Loader2, Mail, Phone, Settings as SettingsIcon, ShieldCheck, Sparkles, Trash2, User } from "lucide-react";
import { AppShell } from "@/components/dashboard/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { AvatarCropDialog } from "@/components/profile/AvatarCropDialog";
import { PhoneInput } from "@/components/ui/phone-input";
import { cn, oryCMSAvatarUrl } from "@/lib/utils";
import { useOryCMSSession } from "@/hooks";

function Card({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div className={cn("rounded-xl border border-border bg-surface", className)}>{children}</div>;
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

interface ProfileFields {
  name: string;
  phone: string;
  bio: string;
  country: string;
}

const EMPTY: ProfileFields = { name: "", phone: "", bio: "", country: "India" };
// Mirrors BIO_MAX_CHARS in orycms/lib/ai-summarize.ts (the server-side source of truth, enforced
// again in PATCH /api/profile) — duplicated here only so the textarea's maxLength/counter don't
// need a round trip to know the limit.
const BIO_MAX_CHARS = 1000;

// Shortlist for this product's current markets — India first/default, rest alphabetical.
const COUNTRIES = [
  "India",
  "Australia",
  "Canada",
  "Germany",
  "Nepal",
  "Singapore",
  "United Arab Emirates",
  "United Kingdom",
  "United States",
] as const;

export default function ProfilePage() {
  const { user, roleName, loaded, refresh } = useOryCMSSession();

  const [fields, setFields] = useState<ProfileFields>(EMPTY);
  const [saved, setSaved] = useState<ProfileFields>(EMPTY);
  const [synced, setSynced] = useState(false);
  const [saving, setSaving] = useState(false);
  // Restaurant ID lives on business_profile, not on the session user — fetched separately. See
  // orycms/lib/business-profile.ts#ensureBusinessProfileRow: it exists from the very first load,
  // before the restaurant has saved any business details.
  const [restaurantId, setRestaurantId] = useState<string | null>(null);
  const [summarizing, setSummarizing] = useState(false);

  useEffect(() => {
    if (!loaded || !user) return;
    fetch("/api/business-profile", { cache: "no-store" })
      .then((res) => res.json())
      .then((body: { success?: boolean; data?: { profile?: { restaurantId?: string } } }) => {
        if (body?.success) setRestaurantId(body.data?.profile?.restaurantId ?? null);
      })
      .catch(() => {});
  }, [loaded, user]);

  // Session loads async — pull the real row in once, the first time it's available. Guarded by
  // `synced` (not `dirty`) so we don't keep re-syncing after every save response.
  useEffect(() => {
    if (!loaded || !user || synced) return;
    const fromServer: ProfileFields = {
      name: user.name ?? "",
      phone: user.phone ?? "",
      bio: user.bio ?? "",
      country: user.country || "India",
    };
    setFields(fromServer);
    setSaved(fromServer);
    setSynced(true);
  }, [loaded, user, synced]);

  const dirty = JSON.stringify(fields) !== JSON.stringify(saved);

  const field = (key: keyof ProfileFields) => ({
    value: fields[key],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setFields((f) => ({ ...f, [key]: e.target.value })),
  });

  const handleSummarizeBio = async () => {
    if (!fields.bio.trim() || summarizing) return;
    setSummarizing(true);
    try {
      const res = await fetch("/api/profile/summarize-bio", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: fields.bio }),
      });
      const body = (await res.json().catch(() => null)) as { success?: boolean; error?: { message: string }; data?: { summary: string } } | null;
      if (!res.ok || !body?.success) {
        throw new Error(body?.error?.message ?? "Couldn't summarize that right now.");
      }
      setFields((f) => ({ ...f, bio: body.data!.summary }));
      toast.success("About summarized");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't summarize that right now.");
    } finally {
      setSummarizing(false);
    }
  };

  const handleSave = async () => {
    if (!fields.name.trim()) {
      toast.error("Name is required.");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(fields),
      });
      const body = (await res.json().catch(() => null)) as { success?: boolean; error?: { message: string } } | null;
      if (!res.ok || !body?.success) {
        throw new Error(body?.error?.message ?? "Couldn't save your profile.");
      }
      setSaved(fields);
      await refresh();
      toast.success("Profile saved");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't save your profile.");
    } finally {
      setSaving(false);
    }
  };

  const displayName = user?.name?.trim() || user?.email || "Account";
  const initials =
    user?.name
      ?.trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("") || displayName[0]?.toUpperCase() || "?";

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  // The picked file waits here while the crop dialog is open — upload only happens after the
  // user confirms the crop, from the cropped canvas blob, never the raw picked file.
  const [cropFile, setCropFile] = useState<File | null>(null);

  const handlePickPhoto = () => fileInputRef.current?.click();

  const handlePhotoSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // allow re-selecting the same file later
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      toast.error("Image must be 5MB or smaller.");
      return;
    }
    if (!file.type.startsWith("image/")) {
      toast.error("Please choose an image file.");
      return;
    }
    setCropFile(file);
  };

  const uploadCroppedPhoto = async (blob: Blob) => {
    setCropFile(null);
    setUploadingPhoto(true);
    try {
      const form = new FormData();
      form.append("file", blob, "avatar.jpg");
      const res = await fetch("/api/profile/avatar", { method: "POST", body: form });
      const body = (await res.json().catch(() => null)) as { success?: boolean; error?: { message: string } } | null;
      if (!res.ok || !body?.success) {
        throw new Error(body?.error?.message ?? "Couldn't upload that photo.");
      }
      await refresh();
      toast.success("Profile photo updated");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't upload that photo.");
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleRemovePhoto = async () => {
    setUploadingPhoto(true);
    try {
      const res = await fetch("/api/profile/avatar", { method: "DELETE" });
      const body = (await res.json().catch(() => null)) as { success?: boolean; error?: { message: string } } | null;
      if (!res.ok || !body?.success) {
        throw new Error(body?.error?.message ?? "Couldn't remove that photo.");
      }
      await refresh();
      toast.success("Profile photo removed");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't remove that photo.");
    } finally {
      setUploadingPhoto(false);
    }
  };

  return (
    <AppShell section="Profile">
      <div className="mx-auto max-w-[1400px] space-y-6 p-6 lg:p-8">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="text-[12px] text-muted-foreground">Account</div>
            <h1 className="mt-1 text-[26px] font-semibold tracking-tight">Profile</h1>
            <p className="mt-1 text-[13.5px] text-muted-foreground">Set up how you appear across this admin.</p>
          </div>
          <Link
            href="/admin/profile-new"
            className="mt-1 shrink-0 text-[12px] font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
          >
            View backend account →
          </Link>
        </div>

        <div className="grid gap-5 xl:grid-cols-[1.8fr_1fr]">
          <div className="space-y-5">
            <Card className="p-5">
              <SectionHeader icon={FileText} title="Personal details" description="Your name, contact details and role." />
              <div className="mt-5 grid gap-4 md:grid-cols-2">
                <label className="space-y-1.5">
                  <span className="flex items-center gap-1.5 text-[11.5px] font-medium text-muted-foreground">
                    <User className="h-3 w-3" /> Full name
                  </span>
                  <Input {...field("name")} placeholder="Your name" />
                </label>
                <label className="space-y-1.5">
                  <span className="flex items-center gap-1.5 text-[11.5px] font-medium text-muted-foreground">
                    <Mail className="h-3 w-3" /> Email
                  </span>
                  <div className="flex h-9 items-center rounded-md border border-border bg-surface-muted px-2.5 text-[12px] text-muted-foreground">
                    {user?.email ?? "—"}
                  </div>
                </label>
                <label className="space-y-1.5">
                  <span className="flex items-center gap-1.5 text-[11.5px] font-medium text-muted-foreground">
                    <Phone className="h-3 w-3" /> Phone
                  </span>
                  <PhoneInput value={fields.phone} onChange={(phone) => setFields((f) => ({ ...f, phone }))} />
                </label>
                <label className="space-y-1.5">
                  <span className="flex items-center gap-1.5 text-[11.5px] font-medium text-muted-foreground">
                    <Briefcase className="h-3 w-3" /> Job title
                  </span>
                  {/* Set by the admin/team, not the account holder — same "not editable" reasoning
                      as the Role field below, so this is a plain read-only display, not an Input. */}
                  <div className="flex h-9 items-center rounded-md border border-border bg-surface-muted px-2.5 text-[12px] text-muted-foreground">
                    {user?.jobTitle ?? roleName ?? "—"}
                  </div>
                </label>
                <label className="space-y-1.5">
                  <span className="flex items-center gap-1.5 text-[11.5px] font-medium text-muted-foreground">
                    <Globe className="h-3 w-3" /> Country
                  </span>
                  <Select value={fields.country} onValueChange={(v) => setFields((f) => ({ ...f, country: v }))}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {COUNTRIES.map((c) => (
                        <SelectItem key={c} value={c}>
                          {c}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </label>
                <label className="space-y-1.5 md:col-span-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11.5px] font-medium text-muted-foreground">About</span>
                    <span className={cn("text-[11px] tabular-nums", fields.bio.length > BIO_MAX_CHARS ? "text-destructive" : "text-muted-foreground")}>
                      {fields.bio.length} / {BIO_MAX_CHARS}
                    </span>
                  </div>
                  <Textarea rows={3} maxLength={BIO_MAX_CHARS} {...field("bio")} placeholder="A few words about yourself — AI can turn it into a full bio." />
                  {/* Available as soon as there's any context to work with — a few words are enough
                      for the model to expand into a bio, not just long text to condense. */}
                  {fields.bio.trim().length > 0 && (
                    <Button type="button" variant="ghost" size="sm" className="h-7 px-2 text-[11.5px]" onClick={handleSummarizeBio} disabled={summarizing}>
                      <Sparkles className="mr-1.5 h-3 w-3" />
                      {summarizing ? "Summarizing…" : "Summarize with AI"}
                    </Button>
                  )}
                </label>
              </div>

              <div className="mt-5 flex items-center justify-end gap-2 border-t border-border pt-4">
                <Button variant="outline" onClick={() => setFields(saved)} disabled={!dirty || saving}>
                  Discard changes
                </Button>
                <Button onClick={handleSave} disabled={!dirty || saving}>
                  {saving ? "Saving…" : "Save changes"}
                </Button>
              </div>
            </Card>

            <Card className="flex flex-wrap items-center justify-between gap-3 p-5">
              <div className="min-w-0">
                <div className="text-[12.5px] font-medium">Business details, password and sign-in</div>
                <div className="mt-0.5 text-[11.5px] text-muted-foreground">
                  Your restaurant&apos;s profile, password reset and device sessions live in Settings.
                </div>
              </div>
              <Link href="/admin/settings">
                <Button variant="outline">
                  <SettingsIcon className="mr-2 h-3.5 w-3.5" />
                  Go to Settings
                </Button>
              </Link>
            </Card>
          </div>

          <div className="space-y-5">
            <Card className="p-5">
              <SectionHeader icon={User} title="Profile photo" description="Shown in the sidebar and wherever your name appears." />
              <div className="mt-5 flex flex-col items-center gap-3 text-center">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={handlePhotoSelected}
                />
                <Avatar className="h-20 w-20 border border-border">
                  {user?.id && <AvatarImage src={user.avatarUrl ?? oryCMSAvatarUrl(user.id)} alt="" />}
                  <AvatarFallback className="bg-gradient-to-br from-chart-3 to-chart-4 text-lg font-semibold text-white">
                    {initials}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0">
                  <div className="text-[13.5px] font-medium">{displayName}</div>
                  <div className="mt-0.5 truncate text-[11.5px] text-muted-foreground">{user?.email ?? "—"}</div>
                </div>
                <Button type="button" variant="outline" className="w-full" onClick={handlePickPhoto} disabled={uploadingPhoto}>
                  {uploadingPhoto ? <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" /> : <Camera className="mr-2 h-3.5 w-3.5" />}
                  {uploadingPhoto ? "Uploading…" : "Change photo"}
                </Button>
                {user?.avatarUrl && (
                  <Button type="button" variant="ghost" className="w-full text-destructive hover:text-destructive" onClick={handleRemovePhoto} disabled={uploadingPhoto}>
                    <Trash2 className="mr-2 h-3.5 w-3.5" />
                    Remove photo
                  </Button>
                )}
                <p className="text-[11px] text-muted-foreground">JPG, PNG or WEBP, up to 5MB.</p>
              </div>
            </Card>

            <Card className="p-5">
              <SectionHeader icon={ShieldCheck} title="Role and access" description="What you can see and do in this admin." />
              <div className="mt-5 space-y-3 text-[12.5px]">
                <div className="flex items-center justify-between border-b border-border pb-3">
                  <span className="text-muted-foreground">Role</span>
                  <span className="font-medium">{roleName ?? "—"}</span>
                </div>
                <div className="flex items-center justify-between border-b border-border pb-3">
                  <span className="text-muted-foreground">Access</span>
                  <span className="font-medium">Full access</span>
                </div>
                <div className="flex items-center justify-between border-b border-border pb-3">
                  <span className="text-muted-foreground">Restaurant ID</span>
                  <span className="font-mono font-medium tracking-wide">{restaurantId ?? "—"}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">User ID</span>
                  <span className="font-mono font-medium tracking-wide">{user?.userId ?? "—"}</span>
                </div>
              </div>
            </Card>
          </div>
        </div>
      </div>

      <AvatarCropDialog open={!!cropFile} file={cropFile} onCancel={() => setCropFile(null)} onCropped={uploadCroppedPhoto} />
    </AppShell>
  );
}

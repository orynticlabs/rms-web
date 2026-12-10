"use client";

// UI/UX first, per AGENTS.md "Build order" — this is a brand-new page, so everything beyond the
// live session (name, email, role) is local/mock state for now, clearly labeled, the same way
// Settings' Notifications card is mock while Business Profile is real. Only Settings' real
// Business Profile + Account cards are backed by a database today; wiring a real PATCH for the
// personal-details fields here (phone, job title, bio, photo) is the deliberate next step once
// this layout is agreed, not part of this pass.

import { useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Briefcase, Camera, FileText, Mail, Phone, Settings as SettingsIcon, ShieldCheck, User } from "lucide-react";
import { AppShell } from "@/components/dashboard/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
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
  jobTitle: string;
  bio: string;
}

export default function ProfilePage() {
  const { user, roleName, loaded } = useOryCMSSession();

  const initial: ProfileFields = {
    name: user?.name ?? "",
    phone: "",
    jobTitle: roleName ?? "",
    bio: "",
  };

  const [fields, setFields] = useState<ProfileFields>(initial);
  const [saved, setSaved] = useState<ProfileFields>(initial);

  // Session loads async — sync local state once the real name/role come in, but only before the
  // person has touched anything (don't clobber in-progress edits on an unrelated re-render).
  useEffect(() => {
    if (!loaded) return;
    setFields((f) => (f === saved ? { ...f, name: user?.name ?? f.name, jobTitle: f.jobTitle || roleName || "" } : f));
    setSaved((s) => ({ ...s, name: user?.name ?? s.name, jobTitle: s.jobTitle || roleName || "" }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded, user?.name, roleName]);

  const dirty = JSON.stringify(fields) !== JSON.stringify(saved);

  const field = (key: keyof ProfileFields) => ({
    value: fields[key],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setFields((f) => ({ ...f, [key]: e.target.value })),
  });

  const handleSave = () => {
    setSaved(fields);
    toast.success("Profile details saved", { description: "Demo only — this part isn't wired to a backend yet." });
  };

  const displayName = user?.name?.trim() || user?.email || "Account";
  const initials =
    user?.name
      ?.trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("") || displayName[0]?.toUpperCase() || "?";

  return (
    <AppShell section="Profile">
      <div className="mx-auto max-w-[1400px] space-y-6 p-6 lg:p-8">
        <div>
          <div className="text-[12px] text-muted-foreground">Account</div>
          <h1 className="mt-1 text-[26px] font-semibold tracking-tight">Profile</h1>
          <p className="mt-1 text-[13.5px] text-muted-foreground">Set up how you appear across this admin.</p>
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
                  <Input {...field("phone")} placeholder="+91 90000 00000" />
                </label>
                <label className="space-y-1.5">
                  <span className="flex items-center gap-1.5 text-[11.5px] font-medium text-muted-foreground">
                    <Briefcase className="h-3 w-3" /> Job title
                  </span>
                  <Input {...field("jobTitle")} placeholder="e.g. Owner, Manager" />
                </label>
                <label className="space-y-1.5 md:col-span-2">
                  <span className="text-[11.5px] font-medium text-muted-foreground">About</span>
                  <Textarea rows={3} {...field("bio")} placeholder="A short note about yourself (optional)." />
                </label>
              </div>

              <div className="mt-5 flex items-center justify-end gap-2 border-t border-border pt-4">
                <Button variant="outline" onClick={() => setFields(saved)} disabled={!dirty}>
                  Discard changes
                </Button>
                <Button onClick={handleSave} disabled={!dirty}>
                  Save changes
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
                <Avatar className="h-20 w-20 border border-border">
                  {user?.id && <AvatarImage src={oryCMSAvatarUrl(user.id)} alt="" />}
                  <AvatarFallback className="bg-gradient-to-br from-chart-3 to-chart-4 text-lg font-semibold text-white">
                    {initials}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0">
                  <div className="text-[13.5px] font-medium">{displayName}</div>
                  <div className="mt-0.5 truncate text-[11.5px] text-muted-foreground">{user?.email ?? "—"}</div>
                </div>
                <Button type="button" variant="outline" className="w-full" disabled title="Photo upload isn't available yet">
                  <Camera className="mr-2 h-3.5 w-3.5" />
                  Change photo
                </Button>
              </div>
            </Card>

            <Card className="p-5">
              <SectionHeader icon={ShieldCheck} title="Role and access" description="What you can see and do in this admin." />
              <div className="mt-5 space-y-3 text-[12.5px]">
                <div className="flex items-center justify-between border-b border-border pb-3">
                  <span className="text-muted-foreground">Role</span>
                  <span className="font-medium">{roleName ?? "—"}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Access</span>
                  <span className="font-medium">Full access</span>
                </div>
              </div>
            </Card>
          </div>
        </div>
      </div>
    </AppShell>
  );
}

"use client";

// Staff & Roles — real staff accounts with the 8 predefined roles (orycms/lib/roles.ts), gated
// on the "roles" permission (Owner and Administrator per orycms/lib/permissions.ts — app/api/staff
// enforces this server-side too, not just hidden here). Each staff member signs in with their own
// email/password, same as the owner does, and lands in the SAME restaurant's data (see
// scripts/migrations/015_staff_roles.sql on why tenant_id makes that work).
//
// The list itself is deliberately minimal (name, email, status) — role isn't shown or editable
// inline, and clicking a row opens the detail panel (editable name/role, deactivate, remove)
// instead, so the list reads as a directory to search, not a bulk-edit grid.

import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Crown, Plus, Search, Shield, Trash2, UserPlus, UserX, UserCheck, ChevronRight } from "lucide-react";
import { AppShell } from "@/components/dashboard/AppShell";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription, SheetFooter } from "@/components/ui/sheet";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useOryCMSSession, hasOryCMSClientPermission } from "@/hooks";
import { oryCMSAvatarUrl } from "@/lib/utils";
import { ROLES, roleLabel, type StaffRole } from "@/lib/roles";

interface StaffMember {
  id: string;
  name: string;
  email: string;
  userId: string;
  role: StaffRole;
  isOwner: boolean;
  isActive: boolean;
  avatarUrl: string | null;
  createdAt: string;
}

const ASSIGNABLE_ROLES = ROLES.filter((r) => r.role !== "owner");

async function fetchJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, { ...init, headers: { "Content-Type": "application/json", ...init?.headers } });
  const body = (await res.json().catch(() => null)) as { success?: boolean; data?: T; error?: { message: string } } | null;
  if (!res.ok || !body?.success) throw new Error(body?.error?.message ?? "Request failed.");
  return body.data as T;
}

function initialsOf(name: string): string {
  return name.trim().split(/\s+/).slice(0, 2).map((p) => p[0]?.toUpperCase()).join("") || "?";
}

export default function RolesPage() {
  const { user, permissions } = useOryCMSSession();
  // Matches the "roles" resource app/api/staff actually checks — Owner and Administrator today.
  const canManageStaff = hasOryCMSClientPermission(permissions, "roles", "write");

  const [staff, setStaff] = useState<StaffMember[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [addOpen, setAddOpen] = useState(false);
  const [selected, setSelected] = useState<StaffMember | null>(null);
  const [removing, setRemoving] = useState<StaffMember | null>(null);

  const load = () => {
    setLoading(true);
    fetchJson<{ staff: StaffMember[] }>("/api/staff")
      .then(({ staff }) => setStaff(staff))
      .catch((err) => {
        // A role without "roles" access correctly gets 403 here — not an error to surface loudly, just an empty list.
        setStaff([]);
        if (canManageStaff) toast.error(err instanceof Error ? err.message : "Couldn't load staff.");
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (user) load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  const filtered = useMemo(() => {
    if (!staff) return [];
    const q = query.trim().toLowerCase();
    if (!q) return staff;
    return staff.filter((m) => m.name.toLowerCase().includes(q) || m.email.toLowerCase().includes(q) || m.userId.includes(q));
  }, [staff, query]);

  const handleUpdated = (member: StaffMember) => {
    setStaff((s) => s!.map((m) => (m.id === member.id ? member : m)));
    setSelected(member);
  };

  const handleRemove = async () => {
    if (!removing) return;
    const target = removing;
    setRemoving(null);
    try {
      await fetchJson(`/api/staff/${target.id}`, { method: "DELETE" });
      setStaff((s) => s!.filter((m) => m.id !== target.id));
      if (selected?.id === target.id) setSelected(null);
      toast.success(`${target.name} removed`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't remove that staff member.");
    }
  };

  return (
    <AppShell section="Roles & Access">
      <div className="mx-auto max-w-[1400px] space-y-6 p-6 lg:p-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <PageHeader eyebrow="Team" title="Staff & Roles" description="Who has an account for this restaurant, and which of the 8 predefined roles they have." />
          {canManageStaff && (
            <Button onClick={() => setAddOpen(true)}>
              <UserPlus className="mr-2 h-3.5 w-3.5" />
              Add staff
            </Button>
          )}
        </div>

        {/* Reference: the 8 fixed roles this product offers — not editable, just explained. */}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {ROLES.map((r) => (
            <div key={r.role} className="rounded-xl border border-border bg-surface p-4">
              <div className="flex items-center gap-2">
                {r.role === "owner" ? <Crown className="h-4 w-4 text-brand-orange" /> : <Shield className="h-4 w-4 text-muted-foreground" />}
                <span className="text-[13px] font-semibold">{r.label}</span>
              </div>
              <p className="mt-1.5 text-[11.5px] leading-relaxed text-muted-foreground">{r.description}</p>
              {r.role === "owner" && (
                <Badge variant="outline" className="mt-2 border-success/30 bg-success/10 text-success">
                  All permissions
                </Badge>
              )}
            </div>
          ))}
        </div>

        {/* Real staff list */}
        <div className="rounded-xl border border-border bg-surface">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-3.5">
            <span className="text-[12.5px] font-medium">
              {staff ? `${filtered.length} of ${staff.length} account${staff.length === 1 ? "" : "s"}` : "Accounts"}
            </span>
            {canManageStaff && (
              <div className="relative w-full max-w-[240px]">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search name, email, user ID…"
                  className="h-8 pl-8 text-[12.5px]"
                />
              </div>
            )}
          </div>

          {!canManageStaff && !loading ? (
            <div className="p-8 text-center text-[12.5px] text-muted-foreground">Your role doesn&apos;t have access to staff management.</div>
          ) : loading ? (
            <div className="space-y-2 p-5">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="h-12 animate-pulse rounded-lg bg-surface-muted" />
              ))}
            </div>
          ) : filtered.length > 0 ? (
            <div className="divide-y divide-border">
              {filtered.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setSelected(m)}
                  className="flex w-full items-center justify-between gap-3 px-5 py-3.5 text-left transition-colors hover:bg-surface-muted/60"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <Avatar className="h-8 w-8 shrink-0 border border-border">
                      <AvatarImage src={m.avatarUrl ?? oryCMSAvatarUrl(m.id)} alt="" />
                      <AvatarFallback className="bg-gradient-to-br from-chart-3 to-chart-4 text-[11px] font-semibold text-white">
                        {initialsOf(m.name)}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-[13px] font-medium">
                        <span className="truncate">{m.name}</span>
                        {m.isOwner && <Crown className="h-3.5 w-3.5 shrink-0 text-brand-orange" />}
                        {!m.isActive && (
                          <Badge variant="outline" className="shrink-0 border-destructive/30 bg-destructive/10 text-[10px] text-destructive">
                            Deactivated
                          </Badge>
                        )}
                      </div>
                      <div className="mt-0.5 flex items-center gap-1.5 truncate text-[11.5px] text-muted-foreground">
                        <span className="truncate">{m.email}</span>
                        <span className="shrink-0 text-border">·</span>
                        <span className="shrink-0 font-mono tracking-wide">{m.userId}</span>
                      </div>
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                </button>
              ))}
            </div>
          ) : staff && staff.length > 0 ? (
            <div className="p-8 text-center text-[12.5px] text-muted-foreground">No accounts match &ldquo;{query}&rdquo;.</div>
          ) : (
            <div className="p-8 text-center text-[12.5px] text-muted-foreground">No staff accounts yet.</div>
          )}
        </div>
      </div>

      <AddStaffDialog open={addOpen} onOpenChange={setAddOpen} onCreated={(m) => setStaff((s) => [...(s ?? []), m])} />

      <StaffDetailSheet
        member={selected}
        onOpenChange={(open) => !open && setSelected(null)}
        onUpdated={handleUpdated}
        onRequestRemove={(m) => setRemoving(m)}
      />

      <AlertDialog open={!!removing} onOpenChange={(open) => !open && setRemoving(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove {removing?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently deletes their login — they&apos;ll no longer be able to sign in. Orders, menu edits and other data they created stay with the restaurant. To temporarily block them without deleting the account, deactivate instead.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleRemove} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AppShell>
  );
}

function StaffDetailSheet({
  member,
  onOpenChange,
  onUpdated,
  onRequestRemove,
}: {
  member: StaffMember | null;
  onOpenChange: (open: boolean) => void;
  onUpdated: (member: StaffMember) => void;
  onRequestRemove: (member: StaffMember) => void;
}) {
  const [name, setName] = useState("");
  const [role, setRole] = useState<StaffRole>("waiter_steward");
  const [saving, setSaving] = useState(false);
  const [togglingActive, setTogglingActive] = useState(false);

  useEffect(() => {
    if (member) {
      setName(member.name);
      setRole(member.role);
    }
  }, [member]);

  if (!member) return <Sheet open={false} onOpenChange={onOpenChange} />;

  const dirty = name.trim() !== member.name || role !== member.role;

  const handleSave = async () => {
    if (!name.trim()) return toast.error("Name can't be empty.");
    setSaving(true);
    try {
      const patch: Record<string, unknown> = {};
      if (name.trim() !== member.name) patch.name = name.trim();
      if (role !== member.role) patch.role = role;
      const { staff: updated } = await fetchJson<{ staff: StaffMember }>(`/api/staff/${member.id}`, {
        method: "PATCH",
        body: JSON.stringify(patch),
      });
      onUpdated(updated);
      toast.success("Saved");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't save changes.");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async () => {
    setTogglingActive(true);
    try {
      const { staff: updated } = await fetchJson<{ staff: StaffMember }>(`/api/staff/${member.id}`, {
        method: "PATCH",
        body: JSON.stringify({ isActive: !member.isActive }),
      });
      onUpdated(updated);
      toast.success(updated.isActive ? `${updated.name} reactivated` : `${updated.name} deactivated`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't update status.");
    } finally {
      setTogglingActive(false);
    }
  };

  return (
    <Sheet open={!!member} onOpenChange={onOpenChange}>
      <SheetContent className="flex w-full flex-col sm:max-w-[400px]">
        <SheetHeader>
          <div className="flex items-center gap-3">
            <Avatar className="h-11 w-11 border border-border">
              <AvatarImage src={member.avatarUrl ?? oryCMSAvatarUrl(member.id)} alt="" />
              <AvatarFallback className="bg-gradient-to-br from-chart-3 to-chart-4 text-[13px] font-semibold text-white">
                {initialsOf(member.name)}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <SheetTitle className="flex items-center gap-2">
                {member.name}
                {member.isOwner && <Crown className="h-4 w-4 text-brand-orange" />}
              </SheetTitle>
              <SheetDescription>{member.email}</SheetDescription>
            </div>
          </div>
        </SheetHeader>

        <div className="mt-2 flex-1 space-y-4 overflow-y-auto">
          <div className="flex items-center justify-between rounded-lg border border-border bg-surface-muted/40 px-3 py-2 text-[12px]">
            <span className="text-muted-foreground">User ID</span>
            <span className="font-mono font-medium tracking-wide">{member.userId}</span>
          </div>
          <div className="flex items-center justify-between rounded-lg border border-border bg-surface-muted/40 px-3 py-2 text-[12px]">
            <span className="text-muted-foreground">Status</span>
            <Badge
              variant="outline"
              className={member.isActive ? "border-success/30 bg-success/10 text-success" : "border-destructive/30 bg-destructive/10 text-destructive"}
            >
              {member.isActive ? "Active" : "Deactivated"}
            </Badge>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="edit-name">Name</Label>
            <Input id="edit-name" value={name} onChange={(e) => setName(e.target.value)} disabled={member.isOwner} />
          </div>
          <div className="space-y-1.5">
            <Label>Role</Label>
            {member.isOwner ? (
              <div className="flex h-9 items-center rounded-md border border-border bg-surface-muted px-2.5 text-[12.5px] text-muted-foreground">
                Owner / Super Admin — not editable
              </div>
            ) : (
              <Select value={role} onValueChange={(v) => setRole(v as StaffRole)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {ASSIGNABLE_ROLES.map((r) => (
                    <SelectItem key={r.role} value={r.role}>
                      {r.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>

          {!member.isOwner && (
            <Button
              type="button"
              variant="outline"
              className="w-full"
              onClick={handleToggleActive}
              disabled={togglingActive}
            >
              {member.isActive ? <UserX className="mr-2 h-3.5 w-3.5" /> : <UserCheck className="mr-2 h-3.5 w-3.5" />}
              {togglingActive ? "Updating…" : member.isActive ? "Deactivate user" : "Reactivate user"}
            </Button>
          )}
        </div>

        {!member.isOwner && (
          <SheetFooter className="mt-4 flex-row items-center justify-between gap-2 sm:justify-between">
            <Button type="button" variant="ghost" className="text-destructive hover:text-destructive" onClick={() => onRequestRemove(member)}>
              <Trash2 className="mr-2 h-3.5 w-3.5" />
              Remove
            </Button>
            <Button type="button" onClick={handleSave} disabled={!dirty || saving}>
              {saving ? "Saving…" : "Save changes"}
            </Button>
          </SheetFooter>
        )}
      </SheetContent>
    </Sheet>
  );
}

function AddStaffDialog({
  open,
  onOpenChange,
  onCreated,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated: (member: StaffMember) => void;
}) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<StaffRole>("waiter_steward");
  const [submitting, setSubmitting] = useState(false);

  const reset = () => {
    setName("");
    setEmail("");
    setPassword("");
    setRole("waiter_steward");
  };

  const handleSubmit = async () => {
    if (!name.trim()) return toast.error("Enter a name.");
    if (!/^\S+@\S+\.\S+$/.test(email)) return toast.error("Enter a valid email.");
    if (password.length < 8) return toast.error("Password must be at least 8 characters.");

    setSubmitting(true);
    try {
      const { staff: member } = await fetchJson<{ staff: StaffMember }>("/api/staff", {
        method: "POST",
        body: JSON.stringify({ name: name.trim(), email, password, role }),
      });
      onCreated(member);
      toast.success(`${member.name} added as ${roleLabel(member.role)}`);
      reset();
      onOpenChange(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't create that account.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add staff</DialogTitle>
          <DialogDescription>They&apos;ll sign in with this email and password, same as the sign-in screen you use.</DialogDescription>
        </DialogHeader>
        <div className="space-y-3" onKeyDown={(e) => e.key === "Enter" && !submitting && handleSubmit()}>
          <div className="space-y-1.5">
            <Label htmlFor="staff-name">Name</Label>
            <Input id="staff-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Staff member's name" autoFocus />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="staff-email">Email</Label>
            <Input id="staff-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@example.com" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="staff-password">Temporary password</Label>
            <PasswordInput id="staff-password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="At least 8 characters" />
          </div>
          <div className="space-y-1.5">
            <Label>Role</Label>
            <Select value={role} onValueChange={(v) => setRole(v as StaffRole)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {ASSIGNABLE_ROLES.map((r) => (
                  <SelectItem key={r.role} value={r.role}>
                    {r.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={submitting}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={submitting}>
            <Plus className="mr-2 h-3.5 w-3.5" />
            {submitting ? "Adding…" : "Add staff"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

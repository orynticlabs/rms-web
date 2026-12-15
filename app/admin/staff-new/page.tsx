"use client";

// Staff management against restaurant-cafe-backend's new Staff module — built on the real
// User/Role/Permission/UserOutletRole RBAC tables that already existed in rms-server's shared
// auth database (seeded via scripts/seed-permissions.mjs) but had no invite/assign UI or
// controller until now — see AGENTS.md's migration checklist "List 2".
//
// The old schema's real equivalent is /admin/roles (NOT the mock /admin/staff — that one is
// frontend-only demo data, no backend). This screen is genuinely more capable than either: real
// granular per-permission roles instead of a flat unenforced role string, and removal is blocked
// if it would leave an outlet with no Owner at all.

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Mail, Plus, Shield, Trash2, Users, Utensils } from "lucide-react";
import { AppShell } from "@/components/dashboard/AppShell";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { EmptyState } from "@/components/dashboard/EmptyState";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  listOutlets,
  listStaff,
  listRoles,
  inviteStaff,
  updateStaffRole,
  removeStaff,
  type Outlet,
  type StaffMember,
  type Role,
} from "@/lib/pos-api";

export default function StaffPage() {
  const [outlet, setOutlet] = useState<Outlet | null>(null);
  const [staff, setStaff] = useState<StaffMember[] | null>(null);
  const [roles, setRoles] = useState<Role[]>([]);
  const [inviting, setInviting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = (outletId: string) => {
    void listStaff(outletId).then(setStaff, (err) => toast.error(err instanceof Error ? err.message : "Couldn't load staff."));
  };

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
        load(current.id);
        listRoles().then(setRoles, () => {});
      } catch (err) {
        setError(err instanceof Error ? err.message : "Couldn't connect to the backend. Sign out and back in, then try again.");
      }
    })();
  }, []);

  const handleRoleChange = async (member: StaffMember, roleId: string) => {
    if (!outlet) return;
    try {
      const updated = await updateStaffRole(outlet.id, member.userId, roleId);
      setStaff((prev) => (prev ?? []).map((m) => (m.userId === member.userId ? updated : m)));
      toast.success(`${member.user.name}'s role updated`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't update role.");
    }
  };

  const handleRemove = async (member: StaffMember) => {
    if (!outlet) return;
    if (!confirm(`Remove ${member.user.name} from this outlet?`)) return;
    try {
      await removeStaff(outlet.id, member.userId);
      setStaff((prev) => (prev ?? []).filter((m) => m.userId !== member.userId));
      toast.success(`${member.user.name} removed`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't remove this person.");
    }
  };

  if (error) {
    return (
      <AppShell section="Staff">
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
    <AppShell section="Staff">
      <div className="mx-auto max-w-[1100px] space-y-6 p-6 lg:p-8">
        <PageHeader
          eyebrow="Team"
          title="Staff"
          description="Who has access to this outlet, and what role they hold."
          actions={[{ label: "Invite staff", icon: Plus, variant: "primary", onClick: () => setInviting(true) }]}
        />

        {!staff ? (
          <div className="h-48 animate-pulse rounded-xl border border-border bg-surface-muted" />
        ) : staff.length === 0 ? (
          <EmptyState title="No staff yet" detail="Invite your first team member to get started." />
        ) : (
          <div className="overflow-hidden rounded-xl border border-border bg-surface">
            {staff.map((m) => (
              <div key={m.userId} className="flex items-center justify-between gap-3 border-b border-border px-4 py-3 last:border-0">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-border bg-surface-muted">
                    <Users className="h-4 w-4 text-muted-foreground" />
                  </div>
                  <div className="min-w-0">
                    <div className="truncate text-[13.5px] font-semibold">{m.user.name}</div>
                    <div className="flex items-center gap-1 truncate text-[11.5px] text-muted-foreground">
                      <Mail className="h-3 w-3" />
                      {m.user.email}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    value={m.roleId}
                    onChange={(e) => handleRoleChange(m, e.target.value)}
                    className="h-8 rounded-md border border-border bg-surface px-2 text-[12px]"
                  >
                    {roles.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name}
                      </option>
                    ))}
                  </select>
                  <Button size="icon" variant="outline" className="h-8 w-8" onClick={() => handleRemove(m)}>
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="rounded-xl border border-border bg-surface p-4">
          <div className="flex items-center gap-1.5 text-[13px] font-semibold">
            <Shield className="h-3.5 w-3.5" />
            Roles & permissions
          </div>
          <div className="mt-3 space-y-2">
            {roles.map((r) => (
              <div key={r.id} className="rounded-lg border border-border p-2.5">
                <div className="text-[12.5px] font-semibold">{r.name}</div>
                <div className="mt-1 flex flex-wrap gap-1">
                  {r.permissions.length === 0 ? (
                    <span className="text-[11px] text-muted-foreground">No gated permissions — every everyday action is open.</span>
                  ) : (
                    r.permissions.map((p) => (
                      <span key={p.permission.key} className="rounded-full bg-surface-muted px-2 py-0.5 text-[10.5px] text-muted-foreground">
                        {p.permission.key}
                      </span>
                    ))
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {outlet && inviting && (
        <InviteStaffDialog
          outletId={outlet.id}
          roles={roles}
          onClose={() => setInviting(false)}
          onInvited={(m) => {
            setStaff((prev) => [...(prev ?? []), m]);
            setInviting(false);
          }}
        />
      )}
    </AppShell>
  );
}

function InviteStaffDialog({
  outletId,
  roles,
  onClose,
  onInvited,
}: {
  outletId: string;
  roles: Role[];
  onClose: () => void;
  onInvited: (m: StaffMember) => void;
}) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [roleId, setRoleId] = useState(roles[0]?.id ?? "");
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!name.trim() || !email.trim() || !roleId) {
      toast.error("Name, email, and role are required.");
      return;
    }
    if (password.length < 8) {
      toast.error("Password must be at least 8 characters.");
      return;
    }
    setSaving(true);
    try {
      const member = await inviteStaff(outletId, { name, email, password, roleId });
      onInvited(member);
      toast.success(`${member.user.name} added`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't invite this person.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-[420px]">
        <DialogHeader>
          <DialogTitle>Invite staff</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label>Name</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Full name" />
          </div>
          <div className="space-y-1.5">
            <Label>Email</Label>
            <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@restaurant.com" />
          </div>
          <div className="space-y-1.5">
            <Label>Temporary password</Label>
            <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="At least 8 characters" />
          </div>
          <div className="space-y-1.5">
            <Label>Role</Label>
            <select value={roleId} onChange={(e) => setRoleId(e.target.value)} className="h-9 w-full rounded-md border border-border bg-surface px-2 text-[13px]">
              {roles.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={saving}>
            {saving ? "Inviting…" : "Invite"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

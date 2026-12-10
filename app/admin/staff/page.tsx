"use client";

// Staff — frontend-only demo UI, no backend/DB yet.

import { useState } from "react";
import { toast } from "sonner";
import { Mail, Pencil, Phone, Plus, Trash2 } from "lucide-react";
import { AppShell } from "@/components/dashboard/AppShell";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

type Role = "Manager" | "Cashier" | "Kitchen Staff" | "Waiter";
interface Employee {
  id: string;
  name: string;
  role: Role;
  phone: string;
  email: string;
  status: "active" | "on leave";
  joined: string;
}

const ROLES: Role[] = ["Manager", "Cashier", "Kitchen Staff", "Waiter"];

const EMPLOYEES: Employee[] = [
  { id: "e1", name: "Deepak Kumar", role: "Manager", phone: "+91 90000 11111", email: "deepak@gardenbistro.in", status: "active", joined: "2025-03-12" },
  { id: "e2", name: "Sunita Yadav", role: "Cashier", phone: "+91 90000 22222", email: "sunita@gardenbistro.in", status: "active", joined: "2025-06-01" },
  { id: "e3", name: "Mohammed Irfan", role: "Kitchen Staff", phone: "+91 90000 33333", email: "irfan@gardenbistro.in", status: "active", joined: "2024-11-20" },
  { id: "e4", name: "Lakshmi Devi", role: "Kitchen Staff", phone: "+91 90000 44444", email: "lakshmi@gardenbistro.in", status: "on leave", joined: "2025-01-15" },
  { id: "e5", name: "Arjun Mehta", role: "Waiter", phone: "+91 90000 55555", email: "arjun@gardenbistro.in", status: "active", joined: "2026-02-10" },
  { id: "e6", name: "Fatima Sheikh", role: "Waiter", phone: "+91 90000 66666", email: "fatima@gardenbistro.in", status: "active", joined: "2026-05-22" },
];

const EMPTY: Omit<Employee, "id" | "joined"> = { name: "", role: "Waiter", phone: "", email: "", status: "active" };

export default function StaffPage() {
  const [employees, setEmployees] = useState(EMPLOYEES);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Employee | null>(null);
  const [form, setForm] = useState(EMPTY);

  const openAdd = () => {
    setEditing(null);
    setForm(EMPTY);
    setDialogOpen(true);
  };
  const openEdit = (e: Employee) => {
    setEditing(e);
    setForm({ name: e.name, role: e.role, phone: e.phone, email: e.email, status: e.status });
    setDialogOpen(true);
  };

  const save = () => {
    if (!form.name.trim() || !form.phone.trim()) {
      toast.error("Name and phone are required.");
      return;
    }
    if (editing) {
      setEmployees((prev) => prev.map((e) => (e.id === editing.id ? { ...e, ...form } : e)));
      toast.success("Staff member updated");
    } else {
      setEmployees((prev) => [...prev, { id: `e${Date.now()}`, joined: new Date().toISOString().slice(0, 10), ...form }]);
      toast.success("Staff member added");
    }
    setDialogOpen(false);
  };

  const remove = (e: Employee) => {
    if (!confirm(`Remove ${e.name} from staff?`)) return;
    setEmployees((prev) => prev.filter((x) => x.id !== e.id));
    toast.success("Staff member removed");
  };

  return (
    <AppShell section="Staff">
      <div className="mx-auto max-w-[1000px] space-y-6 p-6 lg:p-8">
        <PageHeader
          eyebrow="Team"
          title="Staff"
          description={`${employees.filter((e) => e.status === "active").length} active of ${employees.length} team members.`}
          actions={[{ label: "Add staff", icon: Plus, variant: "primary", onClick: openAdd }]}
        />

        <div className="overflow-x-auto rounded-xl border border-border bg-surface">
          <table className="w-full min-w-[680px] text-[13px]">
            <thead className="border-b border-border bg-surface-muted/50 text-[11px] text-muted-foreground">
              <tr>
                <th className="h-9 px-4 text-left font-medium">Name</th>
                <th className="h-9 px-3 text-left font-medium">Role</th>
                <th className="h-9 px-3 text-left font-medium">Contact</th>
                <th className="h-9 px-3 text-left font-medium">Status</th>
                <th className="h-9 px-3 text-left font-medium">Joined</th>
                <th className="h-9 px-4 text-right font-medium" />
              </tr>
            </thead>
            <tbody>
              {employees.map((e) => (
                <tr key={e.id} className="border-b border-border last:border-0 hover:bg-accent/40">
                  <td className="px-4 py-2.5 font-medium">{e.name}</td>
                  <td className="px-3 py-2.5">
                    <span className="rounded-md border border-border bg-surface-muted px-2 py-0.5 text-[11px]">{e.role}</span>
                  </td>
                  <td className="px-3 py-2.5 text-muted-foreground">
                    <div className="flex items-center gap-1 text-[11.5px]">
                      <Phone className="h-3 w-3" /> {e.phone}
                    </div>
                    <div className="flex items-center gap-1 text-[11px]">
                      <Mail className="h-3 w-3" /> {e.email}
                    </div>
                  </td>
                  <td className="px-3 py-2.5">
                    <span className={cn("inline-flex items-center gap-1.5 text-[12px]", e.status === "active" ? "text-emerald-600" : "text-amber-600")}>
                      <span className={cn("h-1.5 w-1.5 rounded-full", e.status === "active" ? "bg-emerald-500" : "bg-amber-500")} />
                      {e.status === "active" ? "Active" : "On leave"}
                    </span>
                  </td>
                  <td className="px-3 py-2.5 text-muted-foreground">{new Date(e.joined).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</td>
                  <td className="px-4 py-2.5">
                    <div className="flex items-center justify-end gap-1">
                      <button onClick={() => openEdit(e)} className="grid h-7 w-7 place-items-center rounded-md text-muted-foreground hover:bg-surface-muted hover:text-foreground">
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button onClick={() => remove(e)} className="grid h-7 w-7 place-items-center rounded-md text-muted-foreground hover:bg-destructive/10 hover:text-destructive">
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-[440px]">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit staff member" : "Add staff member"}</DialogTitle>
            <DialogDescription>Role controls what they can see and do — see Roles & Access.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label>Full name</Label>
              <Input value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} placeholder="e.g. Arjun Mehta" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Role</Label>
                <Select value={form.role} onValueChange={(v) => setForm((f) => ({ ...f, role: v as Role }))}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {ROLES.map((r) => (
                      <SelectItem key={r} value={r}>
                        {r}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Status</Label>
                <Select value={form.status} onValueChange={(v) => setForm((f) => ({ ...f, status: v as Employee["status"] }))}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="on leave">On leave</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Phone</Label>
                <Input value={form.phone} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} placeholder="+91 90000 00000" />
              </div>
              <div className="space-y-1.5">
                <Label>Email</Label>
                <Input value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} placeholder="name@business.in" />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={save}>Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}

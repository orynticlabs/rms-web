"use client";

// Menu Categories — dedicated screen for reordering/renaming categories (item counts, up/down
// reorder) on top of the SAME backend app/admin/menu's Categories dialog uses
// (app/api/menu/categories, orycms/lib/menu.ts — tenant_id + RLS per AGENTS.md). Both surfaces
// read/write the real menu_categories table, including the parent/child hierarchy, so a category
// created here shows up there and vice versa — no separate mock state.

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ArrowDown, ArrowUp, BookOpen, Pencil, Plus, Trash2 } from "lucide-react";
import { AppShell } from "@/components/dashboard/AppShell";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { MenuCategory, MenuItem } from "@/lib/menu";

async function fetchJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, { ...init, headers: { "Content-Type": "application/json", ...init?.headers } });
  const body = (await res.json().catch(() => null)) as { success?: boolean; data?: T; error?: { message: string } } | null;
  if (!res.ok || !body?.success) throw new Error(body?.error?.message ?? "Request failed.");
  return body.data as T;
}

export default function MenuCategoriesPage() {
  const [categories, setCategories] = useState<MenuCategory[]>([]);
  const [itemCounts, setItemCounts] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<MenuCategory | null>(null);
  const [name, setName] = useState("");
  const [parentId, setParentId] = useState<string>("none");
  const [saving, setSaving] = useState(false);

  const load = async () => {
    try {
      const [{ categories: fetchedCategories }, { items }] = await Promise.all([
        fetchJson<{ categories: MenuCategory[] }>("/api/menu/categories"),
        fetchJson<{ items: MenuItem[] }>("/api/menu/items"),
      ]);
      setCategories(fetchedCategories);
      const counts: Record<string, number> = {};
      for (const item of items) if (item.categoryId) counts[item.categoryId] = (counts[item.categoryId] ?? 0) + 1;
      setItemCounts(counts);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't load categories.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const openAdd = () => {
    setEditing(null);
    setName("");
    setParentId("none");
    setDialogOpen(true);
  };
  const openEdit = (c: MenuCategory) => {
    setEditing(c);
    setName(c.name);
    setParentId(c.parentId ?? "none");
    setDialogOpen(true);
  };

  const save = async () => {
    if (!name.trim()) {
      toast.error("Category name is required.");
      return;
    }
    setSaving(true);
    try {
      await fetchJson<{ category: MenuCategory }>(editing ? `/api/menu/categories/${editing.id}` : "/api/menu/categories", {
        method: editing ? "PATCH" : "POST",
        body: JSON.stringify({ name: name.trim(), sortOrder: editing?.sortOrder ?? categories.length, parentId: parentId === "none" ? null : parentId }),
      });
      await load();
      toast.success(editing ? "Category updated" : "Category added");
      setDialogOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't save this category.");
    } finally {
      setSaving(false);
    }
  };

  const remove = async (c: MenuCategory) => {
    const count = itemCounts[c.id] ?? 0;
    if (count > 0 && !confirm(`"${c.name}" has ${count} menu item${count === 1 ? "" : "s"}. Delete anyway? They'll become uncategorized.`)) return;
    try {
      await fetchJson(`/api/menu/categories/${c.id}`, { method: "DELETE" });
      await load();
      toast.success("Category deleted");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't delete this category.");
    }
  };

  // Reordering only makes sense between siblings (same parent) — swap their sortOrder and save both.
  const move = async (c: MenuCategory, dir: -1 | 1) => {
    const siblings = categories.filter((x) => x.parentId === c.parentId);
    const idx = siblings.findIndex((x) => x.id === c.id);
    const swapWith = siblings[idx + dir];
    if (!swapWith) return;
    setCategories((prev) =>
      prev.map((x) => {
        if (x.id === c.id) return { ...x, sortOrder: swapWith.sortOrder };
        if (x.id === swapWith.id) return { ...x, sortOrder: c.sortOrder };
        return x;
      }),
    );
    try {
      await Promise.all([
        fetchJson(`/api/menu/categories/${c.id}`, { method: "PATCH", body: JSON.stringify({ name: c.name, sortOrder: swapWith.sortOrder, parentId: c.parentId }) }),
        fetchJson(`/api/menu/categories/${swapWith.id}`, { method: "PATCH", body: JSON.stringify({ name: swapWith.name, sortOrder: c.sortOrder, parentId: swapWith.parentId }) }),
      ]);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't reorder categories.");
      void load();
    }
  };

  return (
    <AppShell section="Categories">
      <div className="mx-auto max-w-[1400px] space-y-6 p-6 lg:p-8">
        <PageHeader
          eyebrow="Menu"
          title="Categories"
          description="How items are grouped on your menu and public storefront."
          actions={[{ label: "Add category", icon: Plus, variant: "primary", onClick: openAdd }]}
        />

        {loading ? (
          <div className="space-y-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-16 animate-pulse rounded-lg border border-border bg-surface-muted" />
            ))}
          </div>
        ) : categories.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border bg-surface/30 px-8 py-16 text-center">
            <BookOpen className="mx-auto h-6 w-6 text-muted-foreground" />
            <div className="mt-3 text-[13.5px] font-medium">No categories yet</div>
            <p className="mt-1 text-[12px] text-muted-foreground">Add a category to group items on the menu and public storefront.</p>
            <Button className="mt-4" onClick={openAdd}>
              <Plus className="mr-1.5 h-3.5 w-3.5" />
              Add category
            </Button>
          </div>
        ) : (
          <div className="overflow-hidden rounded-xl border border-border bg-surface">
            <ul className="divide-y divide-border">
              {categories.map((c) => {
                const siblings = categories.filter((x) => x.parentId === c.parentId);
                const siblingIdx = siblings.findIndex((x) => x.id === c.id);
                const count = itemCounts[c.id] ?? 0;
                return (
                  <li key={c.id} className="flex items-center gap-3 px-4 py-3" style={{ marginLeft: c.depth * 20 }}>
                    <div className="flex flex-col">
                      <button disabled={siblingIdx === 0} onClick={() => move(c, -1)} className="grid h-4 w-4 place-items-center text-muted-foreground disabled:opacity-20 hover:text-foreground">
                        <ArrowUp className="h-3 w-3" />
                      </button>
                      <button disabled={siblingIdx === siblings.length - 1} onClick={() => move(c, 1)} className="grid h-4 w-4 place-items-center text-muted-foreground disabled:opacity-20 hover:text-foreground">
                        <ArrowDown className="h-3 w-3" />
                      </button>
                    </div>
                    <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-border bg-surface-muted">
                      <BookOpen className="h-4 w-4 text-muted-foreground" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[13.5px] font-medium">{c.name}</div>
                      <div className="text-[11.5px] text-muted-foreground">
                        {count} {count === 1 ? "item" : "items"}
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <button onClick={() => openEdit(c)} className="grid h-7 w-7 place-items-center rounded-md text-muted-foreground hover:bg-surface-muted hover:text-foreground">
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button onClick={() => remove(c)} className="grid h-7 w-7 place-items-center rounded-md text-muted-foreground hover:bg-destructive/10 hover:text-destructive">
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-[400px]">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit category" : "Add category"}</DialogTitle>
            <DialogDescription>Shown on the admin menu list and your public storefront.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label>Name</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Starters" onKeyDown={(e) => e.key === "Enter" && save()} />
            </div>
            <div className="space-y-1.5">
              <Label>Parent category</Label>
              <Select value={parentId} onValueChange={setParentId}>
                <SelectTrigger>
                  <SelectValue placeholder="Top-level" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Top-level</SelectItem>
                  {categories
                    .filter((c) => c.id !== editing?.id)
                    .map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {"— ".repeat(c.depth)}
                        {c.name}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={save} disabled={saving}>
              {saving ? "Saving…" : "Save"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}

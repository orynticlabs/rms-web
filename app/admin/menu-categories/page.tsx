"use client";

// Menu Categories — frontend-only demo UI. menu_categories already exists as a real table
// (scripts/migrations/002_menu_and_inventory.sql) and app/admin/menu reads/writes it inline, but
// there's no dedicated route for managing categories on their own yet — this gives Categories its
// own screen (reorder, rename, see item counts) with mock data. No API wiring yet.

import { useState } from "react";
import { toast } from "sonner";
import { ArrowDown, ArrowUp, BookOpen, Pencil, Plus, Trash2 } from "lucide-react";
import { AppShell } from "@/components/dashboard/AppShell";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";

interface Category {
  id: string;
  name: string;
  itemCount: number;
  sortOrder: number;
}

const MOCK_CATEGORIES: Category[] = [
  { id: "c1", name: "Starters & Soups", itemCount: 5, sortOrder: 0 },
  { id: "c2", name: "Main Course", itemCount: 6, sortOrder: 1 },
  { id: "c3", name: "Breads", itemCount: 4, sortOrder: 2 },
  { id: "c4", name: "Biryani & Rice", itemCount: 4, sortOrder: 3 },
  { id: "c5", name: "Desserts", itemCount: 4, sortOrder: 4 },
  { id: "c6", name: "Beverages", itemCount: 7, sortOrder: 5 },
];

export default function MenuCategoriesPage() {
  const [categories, setCategories] = useState<Category[]>(MOCK_CATEGORIES);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [name, setName] = useState("");

  const sorted = [...categories].sort((a, b) => a.sortOrder - b.sortOrder);

  const openAdd = () => {
    setEditing(null);
    setName("");
    setDialogOpen(true);
  };
  const openEdit = (c: Category) => {
    setEditing(c);
    setName(c.name);
    setDialogOpen(true);
  };

  const save = () => {
    if (!name.trim()) {
      toast.error("Category name is required.");
      return;
    }
    if (editing) {
      setCategories((prev) => prev.map((c) => (c.id === editing.id ? { ...c, name: name.trim() } : c)));
      toast.success("Category updated");
    } else {
      setCategories((prev) => [...prev, { id: `c${Date.now()}`, name: name.trim(), itemCount: 0, sortOrder: prev.length }]);
      toast.success("Category added");
    }
    setDialogOpen(false);
  };

  const remove = (c: Category) => {
    if (c.itemCount > 0 && !confirm(`"${c.name}" has ${c.itemCount} menu items. Delete anyway? They'll become uncategorized.`)) return;
    setCategories((prev) => prev.filter((x) => x.id !== c.id));
    toast.success("Category deleted");
  };

  const move = (c: Category, dir: -1 | 1) => {
    const idx = sorted.findIndex((x) => x.id === c.id);
    const swapWith = sorted[idx + dir];
    if (!swapWith) return;
    setCategories((prev) =>
      prev.map((x) => {
        if (x.id === c.id) return { ...x, sortOrder: swapWith.sortOrder };
        if (x.id === swapWith.id) return { ...x, sortOrder: c.sortOrder };
        return x;
      }),
    );
  };

  return (
    <AppShell section="Categories">
      <div className="mx-auto max-w-[760px] space-y-6 p-6 lg:p-8">
        <PageHeader
          eyebrow="Menu"
          title="Categories"
          description="How items are grouped on your menu and public storefront."
          actions={[{ label: "Add category", icon: Plus, variant: "primary", onClick: openAdd }]}
        />

        <div className="overflow-hidden rounded-xl border border-border bg-surface">
          <ul className="divide-y divide-border">
            {sorted.map((c, idx) => (
              <li key={c.id} className="flex items-center gap-3 px-4 py-3">
                <div className="flex flex-col">
                  <button disabled={idx === 0} onClick={() => move(c, -1)} className="grid h-4 w-4 place-items-center text-muted-foreground disabled:opacity-20 hover:text-foreground">
                    <ArrowUp className="h-3 w-3" />
                  </button>
                  <button disabled={idx === sorted.length - 1} onClick={() => move(c, 1)} className="grid h-4 w-4 place-items-center text-muted-foreground disabled:opacity-20 hover:text-foreground">
                    <ArrowDown className="h-3 w-3" />
                  </button>
                </div>
                <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-border bg-surface-muted">
                  <BookOpen className="h-4 w-4 text-muted-foreground" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[13.5px] font-medium">{c.name}</div>
                  <div className="text-[11.5px] text-muted-foreground">
                    {c.itemCount} {c.itemCount === 1 ? "item" : "items"}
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
            ))}
          </ul>
        </div>
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-[400px]">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit category" : "Add category"}</DialogTitle>
            <DialogDescription>Shown on the admin menu list and your public storefront.</DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label>Name</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Starters" />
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

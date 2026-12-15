"use client";

// Ingredient master — see AGENTS.md "Per-product schema + RLS". Backs onto
// restaurant_cafe_management_os.ingredients (scripts/migrations/002_menu_and_inventory.sql) via
// app/api/inventory/ingredients. Menu items link against these for their recipe
// (orycms/lib/menu.ts) — see app/admin/menu/page.tsx.

import { Fragment, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { AlertTriangle, Boxes, Pencil, Plus, Settings2, Trash2 } from "lucide-react";
import { AppShell } from "@/components/dashboard/AppShell";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import type { Ingredient, IngredientCategory, IngredientInput } from "@/lib/inventory";

const POLL_MS = 10_000;

async function fetchJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, { ...init, headers: { "Content-Type": "application/json", ...init?.headers } });
  const body = (await res.json().catch(() => null)) as { success?: boolean; data?: T; error?: { message: string } } | null;
  if (!res.ok || !body?.success) throw new Error(body?.error?.message ?? "Request failed.");
  return body.data as T;
}

const EMPTY: IngredientInput = { name: "", unit: "pcs", stockQuantity: 0, minStockQuantity: 0, categoryId: null };

export default function InventoryPage() {
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [categories, setCategories] = useState<IngredientCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [categoriesDialogOpen, setCategoriesDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Ingredient | null>(null);
  // Suppresses the loading skeleton on background polls — only the very first load should show it.
  const loadedOnce = useRef(false);

  const load = async () => {
    if (!loadedOnce.current) setLoading(true);
    try {
      const [{ ingredients: fetchedIngredients }, { categories: fetchedCategories }] = await Promise.all([
        fetchJson<{ ingredients: Ingredient[] }>("/api/inventory/ingredients"),
        fetchJson<{ categories: IngredientCategory[] }>("/api/inventory/categories"),
      ]);
      setIngredients(fetchedIngredients);
      setCategories(fetchedCategories);
    } catch (err) {
      if (!loadedOnce.current) toast.error(err instanceof Error ? err.message : "Couldn't load inventory.");
    } finally {
      loadedOnce.current = true;
      setLoading(false);
    }
  };

  // Real-time: stock changes the instant an order is placed/cancelled elsewhere (POS, storefront,
  // waiter panel) — poll so this page reflects that without a manual refresh, same reasoning as
  // Orders/Kitchen's own polling (AGENTS.md "Orders sync").
  useEffect(() => {
    void load();
    const interval = setInterval(() => void load(), POLL_MS);
    return () => clearInterval(interval);
  }, []);

  const reloadCategories = async () => {
    try {
      const { categories: fetched } = await fetchJson<{ categories: IngredientCategory[] }>("/api/inventory/categories");
      setCategories(fetched);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't reload categories.");
    }
  };

  const handleDelete = async (ingredient: Ingredient) => {
    if (!confirm(`Delete "${ingredient.name}"? Menu items using it will lose that line from their recipe.`)) return;
    try {
      await fetchJson(`/api/inventory/ingredients/${ingredient.id}`, { method: "DELETE" });
      setIngredients((prev) => prev.filter((i) => i.id !== ingredient.id));
      toast.success("Ingredient deleted");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't delete this ingredient.");
    }
  };

  const lowStockCount = ingredients.filter((i) => i.stockQuantity <= i.minStockQuantity && i.minStockQuantity > 0).length;

  return (
    <AppShell section="Ingredients">
      <div className="p-6 lg:p-8 max-w-[1400px] mx-auto space-y-6">
        <PageHeader
          eyebrow="Inventory"
          title="Ingredients"
          description={lowStockCount > 0 ? `${lowStockCount} ingredient${lowStockCount > 1 ? "s" : ""} at or below minimum stock.` : "Stock levels used for recipe ingredients and low-stock alerts."}
          actions={[
            { label: "Categories", icon: Settings2, onClick: () => setCategoriesDialogOpen(true) },
            { label: "Add ingredient", icon: Plus, variant: "primary", onClick: () => { setEditing(null); setDialogOpen(true); } },
          ]}
        />

        {loading ? (
          <div className="space-y-2">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-12 animate-pulse rounded-lg border border-border bg-surface-muted" />
            ))}
          </div>
        ) : ingredients.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border bg-surface/30 px-8 py-16 text-center">
            <Boxes className="mx-auto h-6 w-6 text-muted-foreground" />
            <div className="mt-3 text-[13.5px] font-medium">No ingredients yet</div>
            <p className="mt-1 text-[12px] text-muted-foreground">Add ingredients here, then link them to menu items as a recipe.</p>
            <Button className="mt-4" onClick={() => { setEditing(null); setDialogOpen(true); }}>
              <Plus className="mr-1.5 h-3.5 w-3.5" />
              Add ingredient
            </Button>
          </div>
        ) : (
          <div className="overflow-hidden rounded-xl border border-border bg-surface">
            <table className="w-full text-[12.5px]">
              <thead>
                <tr className="border-b border-border text-left text-[11px] uppercase tracking-wide text-muted-foreground">
                  <th className="px-4 py-2.5 font-medium">Name</th>
                  <th className="px-4 py-2.5 font-medium">Stock</th>
                  <th className="px-4 py-2.5 font-medium">Minimum</th>
                  <th className="px-4 py-2.5 font-medium" />
                </tr>
              </thead>
              <tbody>
                {ingredients.map((ing, idx) => {
                  const low = ing.minStockQuantity > 0 && ing.stockQuantity <= ing.minStockQuantity;
                  const prevCategoryId = idx > 0 ? ingredients[idx - 1].categoryId : undefined;
                  const showCategoryHeader = ing.categoryId !== prevCategoryId;
                  return (
                    <Fragment key={ing.id}>
                      {showCategoryHeader && (
                        <tr className="bg-surface-muted/60">
                          <td colSpan={4} className="px-4 py-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                            {ing.categoryName ?? "Uncategorized"}
                          </td>
                        </tr>
                      )}
                      <tr className="border-b border-border last:border-0 hover:bg-surface-muted/50">
                        <td className="px-4 py-2.5 font-medium">{ing.name}</td>
                        <td className={cn("px-4 py-2.5 num", low && "font-semibold text-destructive")}>
                          <span className="inline-flex items-center gap-1.5">
                            {low && <AlertTriangle className="h-3.5 w-3.5" />}
                            {ing.stockQuantity} {ing.unit}
                          </span>
                        </td>
                        <td className="px-4 py-2.5 text-muted-foreground num">
                          {ing.minStockQuantity} {ing.unit}
                        </td>
                        <td className="px-4 py-2.5">
                          <div className="flex items-center justify-end gap-1">
                            <button onClick={() => { setEditing(ing); setDialogOpen(true); }} className="grid h-7 w-7 place-items-center rounded-md text-muted-foreground hover:bg-surface-muted hover:text-foreground">
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button onClick={() => handleDelete(ing)} className="grid h-7 w-7 place-items-center rounded-md text-muted-foreground hover:bg-destructive/10 hover:text-destructive">
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <IngredientDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        ingredient={editing}
        categories={categories}
        onSaved={(saved) => setIngredients((prev) => (prev.some((i) => i.id === saved.id) ? prev.map((i) => (i.id === saved.id ? saved : i)) : [...prev, saved]))}
      />
      <IngredientCategoriesDialog open={categoriesDialogOpen} onOpenChange={setCategoriesDialogOpen} categories={categories} onChanged={reloadCategories} />
    </AppShell>
  );
}

function IngredientDialog({
  open,
  onOpenChange,
  ingredient,
  categories,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  ingredient: Ingredient | null;
  categories: IngredientCategory[];
  onSaved: (ingredient: Ingredient) => void;
}) {
  const [form, setForm] = useState<IngredientInput>(EMPTY);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open)
      setForm(
        ingredient
          ? {
              id: ingredient.id,
              name: ingredient.name,
              unit: ingredient.unit,
              stockQuantity: ingredient.stockQuantity,
              minStockQuantity: ingredient.minStockQuantity,
              categoryId: ingredient.categoryId,
            }
          : EMPTY,
      );
  }, [open, ingredient]);

  const handleSave = async () => {
    if (!form.name.trim()) {
      toast.error("Ingredient name is required.");
      return;
    }
    setSaving(true);
    try {
      const saved = await fetchJson<{ ingredient: Ingredient }>(form.id ? `/api/inventory/ingredients/${form.id}` : "/api/inventory/ingredients", {
        method: form.id ? "PATCH" : "POST",
        body: JSON.stringify(form),
      });
      onSaved(saved.ingredient);
      toast.success(form.id ? "Ingredient updated" : "Ingredient added");
      onOpenChange(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't save this ingredient.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[420px]">
        <DialogHeader>
          <DialogTitle>{form.id ? "Edit ingredient" : "Add ingredient"}</DialogTitle>
          <DialogDescription>Used in recipes and for low-stock alerts.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label>Name</Label>
            <Input value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} placeholder="Whole milk" />
          </div>
          <div className="space-y-1.5">
            <Label>Category</Label>
            <Select value={form.categoryId ?? "none"} onValueChange={(v) => setForm((f) => ({ ...f, categoryId: v === "none" ? null : v }))}>
              <SelectTrigger>
                <SelectValue placeholder="No category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">No category</SelectItem>
                {categories.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <Label>Unit</Label>
              <Input value={form.unit} onChange={(e) => setForm((f) => ({ ...f, unit: e.target.value }))} placeholder="kg, l, pcs…" />
            </div>
            <div className="space-y-1.5">
              <Label>Stock</Label>
              <Input type="number" min={0} step="0.01" value={form.stockQuantity} onChange={(e) => setForm((f) => ({ ...f, stockQuantity: Number(e.target.value) || 0 }))} />
            </div>
            <div className="space-y-1.5">
              <Label>Min. stock</Label>
              <Input type="number" min={0} step="0.01" value={form.minStockQuantity} onChange={(e) => setForm((f) => ({ ...f, minStockQuantity: Number(e.target.value) || 0 }))} />
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={saving}>
            {saving ? "Saving…" : "Save"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function IngredientCategoriesDialog({
  open,
  onOpenChange,
  categories,
  onChanged,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  categories: IngredientCategory[];
  onChanged: () => Promise<void>;
}) {
  const [newName, setNewName] = useState("");
  const [busy, setBusy] = useState(false);

  const handleAdd = async () => {
    if (!newName.trim()) return;
    setBusy(true);
    try {
      await fetchJson<{ category: IngredientCategory }>("/api/inventory/categories", {
        method: "POST",
        body: JSON.stringify({ name: newName.trim(), sortOrder: categories.length }),
      });
      await onChanged();
      setNewName("");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't add category.");
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await fetchJson(`/api/inventory/categories/${id}`, { method: "DELETE" });
      await onChanged();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't delete category.");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[420px]">
        <DialogHeader>
          <DialogTitle>Ingredient categories</DialogTitle>
          <DialogDescription>Group ingredients on the inventory list — e.g. Dairy, Vegetables, Spices, Packaging.</DialogDescription>
        </DialogHeader>
        <div className="space-y-2">
          {categories.map((c) => (
            <div key={c.id} className="flex items-center justify-between rounded-md border border-border px-3 py-2">
              <span className="text-[12.5px]">{c.name}</span>
              <button onClick={() => handleDelete(c.id)} className="grid h-6 w-6 place-items-center rounded text-muted-foreground hover:bg-destructive/10 hover:text-destructive">
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
          <div className="flex gap-1.5 pt-1">
            <Input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="New category" onKeyDown={(e) => e.key === "Enter" && handleAdd()} />
            <Button onClick={handleAdd} disabled={busy || !newName.trim()}>
              Add
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

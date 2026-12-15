"use client";

// Inventory/Stock against restaurant-cafe-backend's new Inventory module (added this pass — no
// backend existed for this at all before; see AGENTS.md's migration checklist "List 2"). Ported
// from the old schema's ingredients/ingredient_categories/menu_item_ingredients/stock_movements
// tables (orycms/lib/inventory.ts) — same shape, new backend, now outlet-scoped instead of
// tenant-only. Stock deducts automatically when an order is placed (and restores on cancel) —
// that happens server-side in OrdersService, this screen only reads/adjusts it directly.
//
// Suppliers & POs is deliberately NOT included here: the OLD schema's /admin/suppliers is itself
// just frontend-only mock data with no backend at all, so there's nothing real to port yet — see
// AGENTS.md.

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { AlertTriangle, Boxes, Minus, Plus, Utensils } from "lucide-react";
import { AppShell } from "@/components/dashboard/AppShell";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { EmptyState } from "@/components/dashboard/EmptyState";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import {
  listOutlets,
  listIngredientCategories,
  createIngredientCategory,
  listIngredients,
  createIngredient,
  adjustStock,
  listCategories,
  listProductsInCategory,
  getRecipe,
  setRecipe,
  type Outlet,
  type IngredientCategory,
  type Ingredient,
  type Product,
  type RecipeLine,
} from "@/lib/pos-api";

export default function StockPage() {
  const [outlet, setOutlet] = useState<Outlet | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const outlets = await listOutlets();
        if (outlets.length === 0) {
          setError("No outlets found for this tenant yet.");
          return;
        }
        setOutlet(outlets.find((o) => o.isDefault) ?? outlets[0]);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Couldn't connect to the backend. Sign out and back in, then try again.");
      }
    })();
  }, []);

  if (error) {
    return (
      <AppShell section="Stock">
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
    <AppShell section="Stock">
      <div className="mx-auto max-w-[1200px] space-y-6 p-6 lg:p-8">
        <PageHeader eyebrow="Inventory" title="Stock" description="Ingredients, categories, and recipes on the new POS backend." />
        {!outlet ? (
          <div className="h-64 animate-pulse rounded-xl border border-border bg-surface-muted" />
        ) : (
          <Tabs defaultValue="ingredients">
            <TabsList>
              <TabsTrigger value="ingredients">Ingredients</TabsTrigger>
              <TabsTrigger value="recipes">Recipes</TabsTrigger>
            </TabsList>
            <TabsContent value="ingredients" className="mt-4">
              <IngredientsTab outletId={outlet.id} />
            </TabsContent>
            <TabsContent value="recipes" className="mt-4">
              <RecipesTab outletId={outlet.id} />
            </TabsContent>
          </Tabs>
        )}
      </div>
    </AppShell>
  );
}

function IngredientsTab({ outletId }: { outletId: string }) {
  const [ingredients, setIngredients] = useState<Ingredient[] | null>(null);
  const [categories, setCategories] = useState<IngredientCategory[]>([]);
  const [adding, setAdding] = useState(false);
  const [addingCategory, setAddingCategory] = useState(false);

  const load = () => {
    void listIngredients(outletId).then(setIngredients, (err) => toast.error(err instanceof Error ? err.message : "Couldn't load ingredients."));
    void listIngredientCategories(outletId).then(setCategories, () => {});
  };

  useEffect(load, [outletId]);

  const handleAdjust = async (ing: Ingredient, delta: number) => {
    try {
      const updated = await adjustStock(outletId, ing.id, delta);
      setIngredients((prev) => (prev ?? []).map((i) => (i.id === ing.id ? updated : i)));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't adjust stock.");
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-[13px] font-semibold text-muted-foreground">{ingredients?.length ?? 0} ingredients</h2>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => setAddingCategory(true)}>
            Manage categories
          </Button>
          <Button size="sm" onClick={() => setAdding(true)}>
            <Plus className="h-3.5 w-3.5" /> Add ingredient
          </Button>
        </div>
      </div>

      {ingredients === null ? (
        <div className="h-48 animate-pulse rounded-xl border border-border bg-surface-muted" />
      ) : ingredients.length === 0 ? (
        <EmptyState title="No ingredients yet" detail="Add ingredients to track stock and link them to recipes." />
      ) : (
        <div className="overflow-hidden rounded-xl border border-border bg-surface">
          {ingredients.map((ing) => {
            const low = Number(ing.stockQuantity) <= Number(ing.minStockQuantity);
            return (
              <div key={ing.id} className="flex items-center justify-between gap-3 border-b border-border px-4 py-3 last:border-0">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="truncate text-[13.5px] font-semibold">{ing.name}</span>
                    {ing.category && <span className="rounded-full bg-surface-muted px-2 py-0.5 text-[10.5px] text-muted-foreground">{ing.category.name}</span>}
                    {low && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-destructive/10 px-2 py-0.5 text-[10.5px] font-semibold text-destructive">
                        <AlertTriangle className="h-3 w-3" /> Low stock
                      </span>
                    )}
                  </div>
                  <div className="mt-0.5 text-[11.5px] text-muted-foreground">
                    Min {ing.minStockQuantity} {ing.unit}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Button size="icon" variant="outline" className="h-7 w-7" onClick={() => handleAdjust(ing, -1)}>
                    <Minus className="h-3.5 w-3.5" />
                  </Button>
                  <span className={cn("w-20 text-center text-[14px] font-semibold num", low && "text-destructive")}>
                    {ing.stockQuantity} {ing.unit}
                  </span>
                  <Button size="icon" variant="outline" className="h-7 w-7" onClick={() => handleAdjust(ing, 1)}>
                    <Plus className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {adding && (
        <AddIngredientDialog
          outletId={outletId}
          categories={categories}
          onClose={() => setAdding(false)}
          onAdded={(ing) => {
            setIngredients((prev) => [...(prev ?? []), ing]);
            setAdding(false);
          }}
        />
      )}
      {addingCategory && (
        <ManageCategoriesDialog
          outletId={outletId}
          categories={categories}
          onClose={() => setAddingCategory(false)}
          onChanged={(cats) => setCategories(cats)}
        />
      )}
    </div>
  );
}

function AddIngredientDialog({
  outletId,
  categories,
  onClose,
  onAdded,
}: {
  outletId: string;
  categories: IngredientCategory[];
  onClose: () => void;
  onAdded: (ing: Ingredient) => void;
}) {
  const [name, setName] = useState("");
  const [unit, setUnit] = useState("pcs");
  const [stockQuantity, setStockQuantity] = useState("0");
  const [minStockQuantity, setMinStockQuantity] = useState("0");
  const [categoryId, setCategoryId] = useState("");
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!name.trim()) {
      toast.error("Ingredient name is required.");
      return;
    }
    setSaving(true);
    try {
      const ing = await createIngredient(outletId, {
        name,
        unit,
        stockQuantity: Number(stockQuantity) || 0,
        minStockQuantity: Number(minStockQuantity) || 0,
        categoryId: categoryId || null,
      });
      onAdded(ing);
      toast.success("Ingredient added");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't add ingredient.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-[420px]">
        <DialogHeader>
          <DialogTitle>Add ingredient</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label>Name</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Paneer" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Unit</Label>
              <Input value={unit} onChange={(e) => setUnit(e.target.value)} placeholder="kg, g, l, pcs…" />
            </div>
            <div className="space-y-1.5">
              <Label>Category</Label>
              <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)} className="h-9 w-full rounded-md border border-border bg-surface px-2 text-[13px]">
                <option value="">No category</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Starting stock</Label>
              <Input type="number" value={stockQuantity} onChange={(e) => setStockQuantity(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Low-stock alert below</Label>
              <Input type="number" value={minStockQuantity} onChange={(e) => setMinStockQuantity(e.target.value)} />
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={saving}>
            {saving ? "Saving…" : "Add ingredient"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function ManageCategoriesDialog({
  outletId,
  categories,
  onClose,
  onChanged,
}: {
  outletId: string;
  categories: IngredientCategory[];
  onClose: () => void;
  onChanged: (cats: IngredientCategory[]) => void;
}) {
  const [name, setName] = useState("");
  const [list, setList] = useState(categories);
  const [saving, setSaving] = useState(false);

  const handleAdd = async () => {
    if (!name.trim()) return;
    setSaving(true);
    try {
      const cat = await createIngredientCategory(outletId, { name });
      const next = [...list, cat];
      setList(next);
      onChanged(next);
      setName("");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't add category.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-[380px]">
        <DialogHeader>
          <DialogTitle>Ingredient categories</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1.5">
            {list.map((c) => (
              <div key={c.id} className="rounded-md border border-border px-3 py-1.5 text-[13px]">
                {c.name}
              </div>
            ))}
          </div>
          <div className="flex gap-2">
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Vegetables" onKeyDown={(e) => e.key === "Enter" && handleAdd()} />
            <Button onClick={handleAdd} disabled={saving}>
              Add
            </Button>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Done
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function RecipesTab({ outletId }: { outletId: string }) {
  const [products, setProducts] = useState<Product[] | null>(null);
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [selectedProductId, setSelectedProductId] = useState<string>("");
  const [recipe, setRecipeLines] = useState<RecipeLine[] | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    void listIngredients(outletId).then(setIngredients, () => {});
    void (async () => {
      try {
        const cats = await listCategories();
        const lists = await Promise.all(cats.map((c) => listProductsInCategory(c.id)));
        setProducts(lists.flat());
      } catch {
        setProducts([]);
      }
    })();
  }, [outletId]);

  useEffect(() => {
    if (!selectedProductId) {
      setRecipeLines(null);
      return;
    }
    void getRecipe(outletId, selectedProductId).then(setRecipeLines, () => setRecipeLines([]));
  }, [outletId, selectedProductId]);

  const [draft, setDraft] = useState<Map<string, string>>(new Map());

  useEffect(() => {
    setDraft(new Map((recipe ?? []).map((l) => [l.ingredientId, l.quantity])));
  }, [recipe]);

  const handleSave = async () => {
    if (!selectedProductId) return;
    setSaving(true);
    try {
      const lines = [...draft.entries()].filter(([, qty]) => Number(qty) > 0).map(([ingredientId, qty]) => ({ ingredientId, quantity: Number(qty) }));
      const updated = await setRecipe(outletId, selectedProductId, lines);
      setRecipeLines(updated);
      toast.success("Recipe saved");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't save recipe.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="max-w-sm space-y-1.5">
        <Label>Product</Label>
        <select
          value={selectedProductId}
          onChange={(e) => setSelectedProductId(e.target.value)}
          className="h-9 w-full rounded-md border border-border bg-surface px-2 text-[13px]"
        >
          <option value="">Choose a product…</option>
          {(products ?? []).map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </div>

      {!selectedProductId ? (
        <EmptyState title="Pick a product" detail="Choose a menu item above to view or edit what ingredients it uses." />
      ) : recipe === null ? (
        <div className="h-32 animate-pulse rounded-xl border border-border bg-surface-muted" />
      ) : ingredients.length === 0 ? (
        <EmptyState title="No ingredients yet" detail="Add ingredients in the Ingredients tab before building a recipe." />
      ) : (
        <div className="overflow-hidden rounded-xl border border-border bg-surface">
          {ingredients.map((ing) => (
            <div key={ing.id} className="flex items-center justify-between gap-3 border-b border-border px-4 py-2.5 last:border-0">
              <span className="text-[13px]">{ing.name}</span>
              <div className="flex items-center gap-1.5">
                <Input
                  type="number"
                  className="h-8 w-24"
                  value={draft.get(ing.id) ?? ""}
                  placeholder="0"
                  onChange={(e) => setDraft((prev) => new Map(prev).set(ing.id, e.target.value))}
                />
                <span className="w-8 text-[12px] text-muted-foreground">{ing.unit}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {selectedProductId && recipe !== null && ingredients.length > 0 && (
        <Button onClick={handleSave} disabled={saving}>
          {saving ? "Saving…" : "Save recipe"}
        </Button>
      )}
    </div>
  );
}

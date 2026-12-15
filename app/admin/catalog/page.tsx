"use client";

// Categories + products + modifier-group management against restaurant-cafe-backend's Module 02
// Catalog backend (Category/Product/ProductVariant/ModifierGroup/Modifier) — new route, not a
// replacement of /admin/menu, /admin/menu-categories, or /admin/modifiers: those pages are real,
// working, and serving real old-schema data, with no migration path onto this backend's Catalog
// models yet (same "don't orphan real data" reasoning every new-backend screen so far has been
// built under).
//
// Add/Edit Item is a dedicated page (app/admin/catalog/items/[itemId]/page.tsx), not a dialog —
// replaces the old ProductDialog modal that used to live in this file.

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ChevronLeft, ChevronRight, ImageOff, Pencil, Plus, Search, Settings2, Share2, Trash2, Utensils } from "lucide-react";
import { MenuShareDialog } from "@/components/menu/MenuShareDialog";
import { AppShell } from "@/components/dashboard/AppShell";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import {
  listCategories,
  createCategory,
  updateCategory,
  listProducts,
  updateProduct,
  deleteProduct,
  listModifierGroups,
  createModifierGroup,
  addModifier,
  type Category,
  type Product,
  type ModifierGroup,
} from "@/lib/pos-api";

const money = (n: string | number) => `₹${Number(n).toFixed(2)}`;
const PAGE_SIZE = 12;

type AvailabilityFilter = "all" | "available" | "unavailable";

export default function CatalogPage() {
  const router = useRouter();
  const [categories, setCategories] = useState<Category[]>([]);
  const [allProducts, setAllProducts] = useState<Product[]>([]);
  const [modifierGroups, setModifierGroups] = useState<ModifierGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeCategory, setActiveCategory] = useState<string | "all">("all");
  const [availabilityFilter, setAvailabilityFilter] = useState<AvailabilityFilter>("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [groupsOpen, setGroupsOpen] = useState(false);

  // Fetches every product directly (GET /products) rather than looping listProductsInCategory
  // per known category — that per-category approach silently hid any product with a null or
  // deleted categoryId, since no "uncategorized" bucket was ever fetched.
  const load = async () => {
    try {
      const [fetchedCategories, fetchedProducts, fetchedGroups] = await Promise.all([listCategories(), listProducts(), listModifierGroups()]);
      setCategories(fetchedCategories);
      setAllProducts(fetchedProducts);
      setModifierGroups(fetchedGroups);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't connect to the backend. Sign out and back in, then try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  useEffect(() => {
    setPage(1);
  }, [activeCategory, availabilityFilter, search]);

  const filteredProducts = useMemo(() => {
    const term = search.trim().toLowerCase();
    return allProducts.filter((p) => {
      if (activeCategory !== "all" && p.categoryId !== activeCategory) return false;
      if (availabilityFilter === "available" && !p.isAvailable) return false;
      if (availabilityFilter === "unavailable" && p.isAvailable) return false;
      if (term && !p.name.toLowerCase().includes(term)) return false;
      return true;
    });
  }, [allProducts, activeCategory, availabilityFilter, search]);

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / PAGE_SIZE));
  const visibleProducts = filteredProducts.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const countForCategory = (categoryId: string) => allProducts.filter((p) => p.categoryId === categoryId).length;

  if (error) {
    return (
      <AppShell section="Menu Items">
        <div className="flex h-full flex-col items-center justify-center gap-2 p-6 text-center">
          <div className="grid h-11 w-11 place-items-center rounded-xl border border-border bg-surface">
            <Utensils className="h-5 w-5 text-muted-foreground" />
          </div>
          <p className="mt-2 text-[13.5px] font-medium">{error}</p>
          <p className="max-w-sm text-[12.5px] text-muted-foreground">Make sure the backend is running and that you&apos;re signed in.</p>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell section="Menu Items">
      <MenuShareDialog open={shareOpen} onOpenChange={setShareOpen} />
      <div className="mx-auto max-w-[1400px] space-y-6 p-6 lg:p-8">
        <PageHeader
          eyebrow="Menu"
          title="Catalog"
          description="Categories, products, variants and modifier groups."
          actions={[
            { label: "Share menu", icon: Share2, onClick: () => setShareOpen(true) },
            { label: "Modifier groups", icon: Settings2, onClick: () => setGroupsOpen(true) },
            { label: "Categories", icon: Settings2, onClick: () => setCategoriesOpen(true) },
            { label: "Add item", icon: Plus, variant: "primary", onClick: () => router.push("/admin/catalog/items/new") },
          ]}
        />

        {loading ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="h-[180px] animate-pulse rounded-xl border border-border bg-surface-muted" />
            ))}
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-1.5">
                <button
                  onClick={() => setActiveCategory("all")}
                  className={cn("h-8 rounded-full px-3 text-[12.5px] font-medium", activeCategory === "all" ? "bg-foreground text-background" : "border border-border bg-surface text-muted-foreground hover:text-foreground")}
                >
                  All ({allProducts.length})
                </button>
                {categories.map((c) => (
                  <button
                    key={c.id}
                    onClick={() => setActiveCategory(c.id)}
                    className={cn("h-8 rounded-full px-3 text-[12.5px] font-medium", activeCategory === c.id ? "bg-foreground text-background" : "border border-border bg-surface text-muted-foreground hover:text-foreground")}
                  >
                    {c.name} ({countForCategory(c.id)})
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                  <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search items…" className="h-8 w-[180px] pl-8 text-[12.5px]" />
                </div>
                <div className="flex h-8 items-center gap-0.5 rounded-lg border border-border bg-surface-muted p-0.5">
                  {([
                    { value: "all", label: "All" },
                    { value: "available", label: "Available" },
                    { value: "unavailable", label: "86'd" },
                  ] as const).map((f) => (
                    <button
                      key={f.value}
                      onClick={() => setAvailabilityFilter(f.value)}
                      className={cn("h-7 rounded-md px-2.5 text-[11.5px] font-medium transition-colors", availabilityFilter === f.value ? "bg-surface shadow-xs" : "text-muted-foreground hover:text-foreground")}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {filteredProducts.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border bg-surface/30 px-8 py-16 text-center">
                <div className="text-[13.5px] font-medium">{allProducts.length === 0 ? "No items yet" : "No items match these filters"}</div>
                <p className="mt-1 text-[12px] text-muted-foreground">{allProducts.length === 0 ? "Add your first item to get started." : "Try a different search term or filter."}</p>
                {allProducts.length === 0 && (
                  <Button className="mt-4" onClick={() => router.push("/admin/catalog/items/new")}>
                    <Plus className="mr-1.5 h-3.5 w-3.5" />
                    Add item
                  </Button>
                )}
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {visibleProducts.map((p) => (
                    <div key={p.id} className={cn("rounded-xl border bg-surface p-3.5 transition-opacity", p.isAvailable ? "border-border" : "border-border opacity-60")}>
                      <div className="flex items-start gap-2.5">
                        <div className="h-11 w-11 shrink-0 overflow-hidden rounded-lg border border-border bg-surface-muted">
                          {p.images[0] ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={p.images[0]} alt="" className="h-full w-full object-cover" />
                          ) : (
                            <div className="grid h-full w-full place-items-center">
                              <ImageOff className="h-4 w-4 text-muted-foreground" />
                            </div>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className={cn("inline-flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-[3px] border-2", p.isVeg ? "border-success" : "border-destructive")}>
                                  <span className={cn("h-1.5 w-1.5 rounded-full", p.isVeg ? "bg-success" : "bg-destructive")} />
                                </span>
                                <span className="truncate text-[13px] font-semibold">{p.name}</span>
                              </div>
                              <div className="mt-0.5 truncate text-[11px] text-muted-foreground">{p.category?.name ?? "Uncategorized"}</div>
                            </div>
                            <div className="shrink-0 text-[13px] font-semibold num">{money(p.basePrice)}</div>
                          </div>
                        </div>
                      </div>
                      {p.variants.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1">
                          {p.variants.map((v) => (
                            <Badge key={v.id} variant="secondary" className="text-[10px]">
                              {v.label} {money(v.price)}
                            </Badge>
                          ))}
                        </div>
                      )}
                      {p.modifierGroups.length > 0 && <div className="mt-1.5 text-[10.5px] text-muted-foreground">{p.modifierGroups.map((mg) => mg.group.name).join(", ")}</div>}
                      <div className="mt-3 flex items-center justify-between border-t border-border pt-2.5">
                        <div className="flex items-center gap-1.5">
                          <Switch
                            checked={p.isAvailable}
                            onCheckedChange={async (v) => {
                              setAllProducts((prev) => prev.map((x) => (x.id === p.id ? { ...x, isAvailable: v } : x)));
                              try {
                                await updateProduct(p.id, { isAvailable: v });
                              } catch {
                                toast.error("Couldn't update availability.");
                                void load();
                              }
                            }}
                          />
                          <span className="text-[11px] text-muted-foreground">{p.isAvailable ? "Available" : "86'd"}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <button onClick={() => router.push(`/admin/catalog/items/${p.id}`)} className="grid h-7 w-7 place-items-center rounded-md text-muted-foreground hover:bg-surface-muted hover:text-foreground">
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={async () => {
                              if (!confirm(`Delete "${p.name}"?`)) return;
                              try {
                                await deleteProduct(p.id);
                                setAllProducts((prev) => prev.filter((x) => x.id !== p.id));
                                toast.success("Item deleted");
                              } catch (err) {
                                toast.error(err instanceof Error ? err.message : "Couldn't delete this item.");
                              }
                            }}
                            className="grid h-7 w-7 place-items-center rounded-md text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {totalPages > 1 && (
                  <div className="flex items-center justify-between pt-1">
                    <p className="text-[11.5px] text-muted-foreground">
                      Page {page} of {totalPages} · {filteredProducts.length} item{filteredProducts.length === 1 ? "" : "s"}
                    </p>
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => setPage((p) => Math.max(1, p - 1))}
                        disabled={page === 1}
                        className="grid h-7 w-7 place-items-center rounded-md border border-border text-muted-foreground hover:bg-surface-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-40"
                      >
                        <ChevronLeft className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                        disabled={page === totalPages}
                        className="grid h-7 w-7 place-items-center rounded-md border border-border text-muted-foreground hover:bg-surface-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-40"
                      >
                        <ChevronRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </>
        )}
      </div>

      <CategoriesDialog open={categoriesOpen} onOpenChange={setCategoriesOpen} categories={categories} onChanged={load} />
      <ModifierGroupsDialog open={groupsOpen} onOpenChange={setGroupsOpen} groups={modifierGroups} onChanged={load} />
    </AppShell>
  );
}

function CategoriesDialog({ open, onOpenChange, categories, onChanged }: { open: boolean; onOpenChange: (open: boolean) => void; categories: Category[]; onChanged: () => Promise<void> }) {
  const [newName, setNewName] = useState("");
  const [busy, setBusy] = useState(false);

  const handleAdd = async () => {
    if (!newName.trim()) return;
    setBusy(true);
    try {
      await createCategory({ name: newName.trim(), sortOrder: categories.length });
      await onChanged();
      setNewName("");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't add this category.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[400px]">
        <DialogHeader>
          <DialogTitle>Categories</DialogTitle>
        </DialogHeader>
        <div className="space-y-2">
          {categories.map((c) => (
            <div key={c.id} className="flex items-center justify-between rounded-md border border-border px-3 py-2">
              <span className="text-[12.5px]">{c.name}</span>
              <Switch
                checked={c.isActive}
                onCheckedChange={async (v) => {
                  try {
                    await updateCategory(c.id, { isActive: v });
                    await onChanged();
                  } catch {
                    toast.error("Couldn't update this category.");
                  }
                }}
              />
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

function ModifierGroupsDialog({ open, onOpenChange, groups, onChanged }: { open: boolean; onOpenChange: (open: boolean) => void; groups: ModifierGroup[]; onChanged: () => Promise<void> }) {
  const [newGroupName, setNewGroupName] = useState("");
  const [newModifierName, setNewModifierName] = useState<Record<string, string>>({});
  const [newModifierPrice, setNewModifierPrice] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  const handleAddGroup = async () => {
    if (!newGroupName.trim()) return;
    setBusy(true);
    try {
      await createModifierGroup({ name: newGroupName.trim() });
      await onChanged();
      setNewGroupName("");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't add this group.");
    } finally {
      setBusy(false);
    }
  };

  const handleAddModifier = async (groupId: string) => {
    const name = newModifierName[groupId]?.trim();
    if (!name) return;
    setBusy(true);
    try {
      await addModifier(groupId, { name, priceDelta: Number(newModifierPrice[groupId]) || 0 });
      await onChanged();
      setNewModifierName((prev) => ({ ...prev, [groupId]: "" }));
      setNewModifierPrice((prev) => ({ ...prev, [groupId]: "" }));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't add this modifier.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[80vh] max-w-[480px] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Modifier groups</DialogTitle>
          <DialogDescription>Reusable add-ons (e.g. "Extra Cheese +₹30") attachable to any product.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          {groups.map((g) => (
            <div key={g.id} className="rounded-lg border border-border p-3">
              <div className="text-[12.5px] font-semibold">{g.name}</div>
              <div className="mt-1.5 space-y-1">
                {g.modifiers.map((m) => (
                  <div key={m.id} className="flex items-center justify-between text-[12px]">
                    <span>{m.name}</span>
                    <span className="text-muted-foreground num">{Number(m.priceDelta) >= 0 ? "+" : ""}{money(m.priceDelta)}</span>
                  </div>
                ))}
              </div>
              <div className="mt-2 flex gap-1.5">
                <Input
                  value={newModifierName[g.id] ?? ""}
                  onChange={(e) => setNewModifierName((prev) => ({ ...prev, [g.id]: e.target.value }))}
                  placeholder="e.g. Extra Cheese"
                  className="h-7 flex-1 text-[12px]"
                />
                <Input
                  type="number"
                  value={newModifierPrice[g.id] ?? ""}
                  onChange={(e) => setNewModifierPrice((prev) => ({ ...prev, [g.id]: e.target.value }))}
                  placeholder="+₹"
                  className="h-7 w-20 text-[12px]"
                />
                <Button size="sm" className="h-7" onClick={() => handleAddModifier(g.id)} disabled={busy}>
                  Add
                </Button>
              </div>
            </div>
          ))}
          <div className="flex gap-1.5">
            <Input value={newGroupName} onChange={(e) => setNewGroupName(e.target.value)} placeholder="New group, e.g. Spice Level" onKeyDown={(e) => e.key === "Enter" && handleAddGroup()} />
            <Button onClick={handleAddGroup} disabled={busy || !newGroupName.trim()}>
              Add group
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

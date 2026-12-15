"use client";

// Menu management — see AGENTS.md "Per-product schema + RLS". Backs onto
// restaurant_cafe_management_os.{menu_categories,menu_items,menu_item_ingredients} on local
// Postgres (scripts/migrations/002_menu_and_inventory.sql, 003_menu_item_media_and_tags.sql) via
// app/api/menu/*. Adding/editing an item is its own page (app/admin/menu/[itemId]) — not a
// dialog, so there's room for multiple photos and a rich-text description. The public,
// unauthenticated storefront view is app/menu/[tenantId]/page.tsx — "Share menu" below opens
// its QR code + link (orycms/components/menu/MenuShareDialog.tsx).

import { useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { ImageOff, Leaf, Pencil, Plus, QrCode, Settings2, Trash2 } from "lucide-react";
import { AppShell } from "@/components/dashboard/AppShell";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { MenuShareDialog } from "@/components/menu/MenuShareDialog";
import type { MenuCategory, MenuItem } from "@/lib/menu";

async function fetchJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, { ...init, headers: { "Content-Type": "application/json", ...init?.headers } });
  const body = (await res.json().catch(() => null)) as { success?: boolean; data?: T; error?: { message: string } } | null;
  if (!res.ok || !body?.success) throw new Error(body?.error?.message ?? "Request failed.");
  return body.data as T;
}

export default function MenuPage() {
  const [items, setItems] = useState<MenuItem[]>([]);
  const [categories, setCategories] = useState<MenuCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState<string | "all">("all");
  const [categoriesDialogOpen, setCategoriesDialogOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [{ items: fetchedItems }, { categories: fetchedCategories }] = await Promise.all([
        fetchJson<{ items: MenuItem[] }>("/api/menu/items"),
        fetchJson<{ categories: MenuCategory[] }>("/api/menu/categories"),
      ]);
      setItems(fetchedItems);
      setCategories(fetchedCategories);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't load the menu.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAll();
  }, []);

  const reloadCategories = async () => {
    try {
      const { categories: fetched } = await fetchJson<{ categories: MenuCategory[] }>("/api/menu/categories");
      setCategories(fetched);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't reload categories.");
    }
  };

  const visibleItems = activeCategory === "all" ? items : items.filter((i) => i.categoryId === activeCategory);

  const handleToggleAvailability = async (item: MenuItem, next: boolean) => {
    setItems((prev) => prev.map((i) => (i.id === item.id ? { ...i, isAvailable: next } : i)));
    try {
      await fetchJson(`/api/menu/items/${item.id}`, { method: "PATCH", body: JSON.stringify({ isAvailable: next }) });
    } catch {
      setItems((prev) => prev.map((i) => (i.id === item.id ? { ...i, isAvailable: !next } : i)));
      toast.error("Couldn't update availability.");
    }
  };

  const handleDeleteItem = async (item: MenuItem) => {
    if (!confirm(`Delete "${item.name}"? This can't be undone.`)) return;
    try {
      await fetchJson(`/api/menu/items/${item.id}`, { method: "DELETE" });
      setItems((prev) => prev.filter((i) => i.id !== item.id));
      toast.success("Item deleted");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't delete this item.");
    }
  };

  return (
    <AppShell section="Menu Items">
      <div className="p-6 lg:p-8 max-w-[1400px] mx-auto space-y-6">
        <PageHeader
          eyebrow="Menu"
          title="Menu Items"
          description="What's on the menu — with photos, ingredients and live availability."
          actions={[
            { label: "Categories", icon: Settings2, onClick: () => setCategoriesDialogOpen(true) },
          ]}
        />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            <button
              onClick={() => setActiveCategory("all")}
              className={cn(
                "h-8 rounded-full px-3 text-[12.5px] font-medium transition-colors",
                activeCategory === "all" ? "bg-foreground text-background" : "border border-border bg-surface text-muted-foreground hover:text-foreground",
              )}
            >
              All ({items.length})
            </button>
            {categories.map((c) => (
              <button
                key={c.id}
                onClick={() => setActiveCategory(c.id)}
                className={cn(
                  "h-8 rounded-full px-3 text-[12.5px] font-medium transition-colors",
                  activeCategory === c.id ? "bg-foreground text-background" : "border border-border bg-surface text-muted-foreground hover:text-foreground",
                )}
              >
                {"— ".repeat(c.depth)}
                {c.name} ({items.filter((i) => i.categoryId === c.id).length})
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShareOpen(true)}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-surface px-3 text-[12px] font-medium hover:border-border-strong"
            >
              <QrCode className="h-3.5 w-3.5" />
              Share menu
            </button>
            <Link href="/admin/menu/new" className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-foreground px-3 text-[12px] font-medium text-background hover:opacity-90">
              <Plus className="h-3.5 w-3.5" />
              Add item
            </Link>
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="h-[230px] animate-pulse rounded-xl border border-border bg-surface-muted" />
            ))}
          </div>
        ) : visibleItems.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border bg-surface/30 px-8 py-16 text-center">
            <div className="text-[13.5px] font-medium">No menu items yet</div>
            <p className="mt-1 text-[12px] text-muted-foreground">Add your first item to get it onto the counter and the public menu.</p>
            <Link href="/admin/menu/new" className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-lg bg-foreground px-4 text-[12.5px] font-medium text-background hover:opacity-90">
              <Plus className="h-3.5 w-3.5" />
              Add item
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {visibleItems.map((item) => (
              <div key={item.id} className={cn("overflow-hidden rounded-xl border bg-surface transition-opacity", item.isAvailable ? "border-border" : "border-border opacity-60")}>
                <Link href={`/admin/menu/${item.id}`} className="relative block h-32 border-b border-border bg-surface-muted">
                  {item.images[0] ? (
                    // eslint-disable-next-line @next/next/no-img-element -- base64 data URL, not a static asset
                    <img src={item.images[0]} alt={item.name} className="h-full w-full object-cover" />
                  ) : (
                    <div className="grid h-full w-full place-items-center text-muted-foreground">
                      <ImageOff className="h-6 w-6" />
                    </div>
                  )}
                  {item.images.length > 1 && (
                    <span className="absolute bottom-2 right-2 rounded-full bg-background/90 px-1.5 py-0.5 text-[10px] font-semibold">+{item.images.length - 1}</span>
                  )}
                  <span
                    className={cn("absolute left-2 top-2 inline-flex h-4 w-4 items-center justify-center rounded-[3px] border-2 bg-background", item.isVeg ? "border-success" : "border-destructive")}
                    title={item.isVeg ? "Veg" : "Non-veg"}
                  >
                    <span className={cn("h-1.5 w-1.5 rounded-full", item.isVeg ? "bg-success" : "bg-destructive")} />
                  </span>
                  {!item.isAvailable && (
                    <span className="absolute right-2 top-2 rounded-full bg-background/90 px-2 py-0.5 text-[10px] font-semibold text-muted-foreground">86&apos;d</span>
                  )}
                </Link>
                <div className="p-3.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <Link href={`/admin/menu/${item.id}`} className="truncate text-[13px] font-semibold hover:underline">
                        {item.name}
                      </Link>
                      {item.categoryName && <div className="text-[11px] text-muted-foreground">{item.categoryName}</div>}
                    </div>
                    <div className="shrink-0 text-[13px] font-semibold num">₹{item.price}</div>
                  </div>
                  {item.tags.length > 0 && (
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      {item.tags.slice(0, 3).map((tag) => (
                        <Badge key={tag} variant="secondary" className="text-[10px]">
                          {tag}
                        </Badge>
                      ))}
                    </div>
                  )}
                  {item.ingredients.length > 0 && (
                    <div className="mt-1.5 flex items-center gap-1 text-[10.5px] text-muted-foreground">
                      <Leaf className="h-3 w-3 shrink-0" />
                      {item.ingredients.length} ingredient{item.ingredients.length > 1 ? "s" : ""}
                    </div>
                  )}
                  <div className="mt-3 flex items-center justify-between gap-2 border-t border-border pt-3">
                    <div className="flex items-center gap-1.5">
                      <Switch checked={item.isAvailable} onCheckedChange={(v) => handleToggleAvailability(item, v)} />
                      <span className="text-[11px] text-muted-foreground">{item.isAvailable ? "Available" : "86'd"}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Link href={`/admin/menu/${item.id}`} className="grid h-7 w-7 place-items-center rounded-md text-muted-foreground hover:bg-surface-muted hover:text-foreground">
                        <Pencil className="h-3.5 w-3.5" />
                      </Link>
                      <button onClick={() => handleDeleteItem(item)} className="grid h-7 w-7 place-items-center rounded-md text-muted-foreground hover:bg-destructive/10 hover:text-destructive">
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <CategoriesDialog open={categoriesDialogOpen} onOpenChange={setCategoriesDialogOpen} categories={categories} onChanged={reloadCategories} />
      <MenuShareDialog open={shareOpen} onOpenChange={setShareOpen} />
    </AppShell>
  );
}

function CategoriesDialog({
  open,
  onOpenChange,
  categories,
  onChanged,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  categories: MenuCategory[];
  onChanged: () => Promise<void>;
}) {
  const [newName, setNewName] = useState("");
  const [newParentId, setNewParentId] = useState<string>("none");
  const [busy, setBusy] = useState(false);

  const handleAdd = async () => {
    if (!newName.trim()) return;
    setBusy(true);
    try {
      await fetchJson<{ category: MenuCategory }>("/api/menu/categories", {
        method: "POST",
        body: JSON.stringify({ name: newName.trim(), sortOrder: categories.length, parentId: newParentId === "none" ? null : newParentId }),
      });
      await onChanged();
      setNewName("");
      setNewParentId("none");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't add category.");
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await fetchJson(`/api/menu/categories/${id}`, { method: "DELETE" });
      await onChanged();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't delete category.");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[460px]">
        <DialogHeader>
          <DialogTitle>Categories</DialogTitle>
          <DialogDescription>Group items on the menu, nested as deep as you like — e.g. Food &gt; Starters &gt; Veg Starters.</DialogDescription>
        </DialogHeader>
        <div className="space-y-2">
          {categories.map((c) => (
            <div key={c.id} className="flex items-center justify-between rounded-md border border-border px-3 py-2" style={{ marginLeft: c.depth * 16 }}>
              <span className="text-[12.5px]">{c.name}</span>
              <button onClick={() => handleDelete(c.id)} className="grid h-6 w-6 place-items-center rounded text-muted-foreground hover:bg-destructive/10 hover:text-destructive">
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
          <div className="flex flex-wrap gap-1.5 pt-1">
            <Input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="New category" onKeyDown={(e) => e.key === "Enter" && handleAdd()} className="min-w-[140px] flex-1" />
            <Select value={newParentId} onValueChange={setNewParentId}>
              <SelectTrigger className="w-[160px]">
                <SelectValue placeholder="Top-level" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Top-level</SelectItem>
                {categories.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {"— ".repeat(c.depth)}
                    {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button onClick={handleAdd} disabled={busy || !newName.trim()}>
              Add
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

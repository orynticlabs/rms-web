"use client";

// Dedicated add/edit page for one menu item — replaces the earlier modal. `itemId` is the
// literal "new" for creation, or an existing item's id. Multi-image + rich-text description per
// AGENTS.md "Per-product schema + RLS" (restaurant_cafe_management_os.menu_items, migrations
// 002/003) via app/api/menu/items.

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { toast } from "sonner";
import { ArrowLeft, ImageOff, Leaf, Plus, Star, Trash2, X } from "lucide-react";
import { AppShell } from "@/components/dashboard/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { RichTextEditor } from "@/components/ui/rich-text-editor";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import type { Ingredient } from "@/lib/inventory";
import type { MenuCategory, MenuItem, MenuItemInput } from "@/lib/menu";

const MAX_IMAGE_BYTES = 1.5 * 1024 * 1024; // base64 data URL stored directly in Postgres, same as the business logo
const MAX_IMAGES = 6;

async function fetchJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, { ...init, headers: { "Content-Type": "application/json", ...init?.headers } });
  const body = (await res.json().catch(() => null)) as { success?: boolean; data?: T; error?: { message: string } } | null;
  if (!res.ok || !body?.success) throw new Error(body?.error?.message ?? "Request failed.");
  return body.data as T;
}

function Card({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div className={cn("rounded-xl border border-border bg-surface", className)}>{children}</div>;
}

const EMPTY: MenuItemInput = {
  categoryId: null,
  name: "",
  description: "",
  price: 0,
  images: [],
  tags: [],
  prepTimeMinutes: null,
  isVeg: true,
  isAvailable: true,
  ingredients: [],
};

export default function MenuItemPage() {
  const router = useRouter();
  const params = useParams<{ itemId: string }>();
  const isNew = params.itemId === "new";

  const [form, setForm] = useState<MenuItemInput>(EMPTY);
  const [categories, setCategories] = useState<MenuCategory[]>([]);
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [tagInput, setTagInput] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [{ categories: cats }, { ingredients: ings }] = await Promise.all([
          fetchJson<{ categories: MenuCategory[] }>("/api/menu/categories"),
          fetchJson<{ ingredients: Ingredient[] }>("/api/inventory/ingredients"),
        ]);
        if (cancelled) return;
        setCategories(cats);
        setIngredients(ings);

        if (!isNew) {
          const { item } = await fetchJson<{ item: MenuItem }>(`/api/menu/items/${params.itemId}`);
          if (cancelled) return;
          setForm({
            id: item.id,
            categoryId: item.categoryId,
            name: item.name,
            description: item.description,
            price: item.price,
            images: item.images,
            tags: item.tags,
            prepTimeMinutes: item.prepTimeMinutes,
            isVeg: item.isVeg,
            isAvailable: item.isAvailable,
            ingredients: item.ingredients.map((i) => ({ ingredientId: i.ingredientId, quantity: i.quantity })),
          });
        }
      } catch (err) {
        if (!cancelled) toast.error(err instanceof Error ? err.message : "Couldn't load this item.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.itemId]);

  const handleAddImages = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";
    const room = MAX_IMAGES - form.images.length;
    if (room <= 0) {
      toast.error(`Up to ${MAX_IMAGES} images per item.`);
      return;
    }
    for (const file of files.slice(0, room)) {
      if (file.size > MAX_IMAGE_BYTES) {
        toast.error(`${file.name} is too large — please use images under 1.5MB.`);
        continue;
      }
      const reader = new FileReader();
      reader.onload = () => setForm((f) => (f.images.length >= MAX_IMAGES ? f : { ...f, images: [...f.images, reader.result as string] }));
      reader.readAsDataURL(file);
    }
  };

  const removeImage = (idx: number) => setForm((f) => ({ ...f, images: f.images.filter((_, i) => i !== idx) }));
  const makeCover = (idx: number) =>
    setForm((f) => {
      const images = [...f.images];
      const [img] = images.splice(idx, 1);
      images.unshift(img);
      return { ...f, images };
    });

  const addTag = () => {
    const tag = tagInput.trim();
    if (!tag || form.tags.includes(tag)) {
      setTagInput("");
      return;
    }
    setForm((f) => ({ ...f, tags: [...f.tags, tag] }));
    setTagInput("");
  };
  const removeTag = (tag: string) => setForm((f) => ({ ...f, tags: f.tags.filter((t) => t !== tag) }));

  const addIngredientRow = () => {
    const unused = ingredients.find((ing) => !form.ingredients.some((r) => r.ingredientId === ing.id));
    if (!unused) return;
    setForm((f) => ({ ...f, ingredients: [...f.ingredients, { ingredientId: unused.id, quantity: 1 }] }));
  };

  const handleSave = async () => {
    if (!form.name.trim()) {
      toast.error("Item name is required.");
      return;
    }
    setSaving(true);
    try {
      const saved = await fetchJson<{ item: MenuItem }>(form.id ? `/api/menu/items/${form.id}` : "/api/menu/items", {
        method: form.id ? "PATCH" : "POST",
        body: JSON.stringify(form),
      });
      toast.success(form.id ? "Item updated" : "Item added");
      router.push(`/admin/menu/${saved.item.id}`);
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't save this item.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!form.id || !confirm(`Delete "${form.name}"? This can't be undone.`)) return;
    setDeleting(true);
    try {
      await fetchJson(`/api/menu/items/${form.id}`, { method: "DELETE" });
      toast.success("Item deleted");
      router.push("/admin/menu");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't delete this item.");
      setDeleting(false);
    }
  };

  return (
    <AppShell section="Menu Items">
      <div className="mx-auto max-w-[900px] space-y-6 p-6 lg:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <button onClick={() => router.push("/admin/menu")} className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-muted-foreground hover:text-foreground">
              <ArrowLeft className="h-3.5 w-3.5" />
              Menu
            </button>
            <h1 className="mt-1 text-[24px] font-semibold tracking-tight">{isNew ? "Add menu item" : form.name || "Edit item"}</h1>
          </div>
          <div className="flex items-center gap-2">
            {!isNew && (
              <Button variant="outline" onClick={handleDelete} disabled={deleting || saving}>
                <Trash2 className="mr-1.5 h-3.5 w-3.5" />
                {deleting ? "Deleting…" : "Delete"}
              </Button>
            )}
            <Button onClick={handleSave} disabled={saving || loading}>
              {saving ? "Saving…" : "Save item"}
            </Button>
          </div>
        </div>

        {loading ? (
          <div className="space-y-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-28 animate-pulse rounded-xl border border-border bg-surface-muted" />
            ))}
          </div>
        ) : (
          <>
            <Card className="p-5">
              <Label>Photos</Label>
              <p className="mt-0.5 text-[11.5px] text-muted-foreground">Up to {MAX_IMAGES}. The starred one is the cover shown on the menu list and public page.</p>
              <div className="mt-3 flex flex-wrap gap-2.5">
                {form.images.map((img, idx) => (
                  <div key={idx} className="group relative h-24 w-24 shrink-0 overflow-hidden rounded-lg border border-border">
                    {/* eslint-disable-next-line @next/next/no-img-element -- base64 preview, not a static asset */}
                    <img src={img} alt="" className="h-full w-full object-cover" />
                    <div className="absolute inset-0 flex items-start justify-between bg-black/0 p-1 opacity-0 transition-opacity group-hover:bg-black/30 group-hover:opacity-100">
                      <button type="button" onClick={() => makeCover(idx)} title="Make cover" className={cn("grid h-6 w-6 place-items-center rounded-md bg-background/90", idx === 0 && "text-amber-500")}>
                        <Star className={cn("h-3.5 w-3.5", idx === 0 && "fill-amber-400 text-amber-400")} />
                      </button>
                      <button type="button" onClick={() => removeImage(idx)} className="grid h-6 w-6 place-items-center rounded-md bg-background/90 text-destructive">
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    {idx === 0 && <span className="absolute bottom-1 left-1 rounded bg-background/90 px-1 text-[9px] font-semibold">Cover</span>}
                  </div>
                ))}
                {form.images.length < MAX_IMAGES && (
                  <label className="grid h-24 w-24 shrink-0 cursor-pointer place-items-center rounded-lg border border-dashed border-border bg-surface-muted text-muted-foreground hover:border-border-strong">
                    <div className="text-center">
                      <ImageOff className="mx-auto h-4 w-4" />
                      <span className="mt-1 block text-[10px]">Add photo</span>
                    </div>
                    <input type="file" accept="image/*" multiple className="hidden" onChange={handleAddImages} />
                  </label>
                )}
              </div>
            </Card>

            <Card className="space-y-4 p-5">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="space-y-1.5 md:col-span-2">
                  <Label>Name</Label>
                  <Input value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} placeholder="Cappuccino" />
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
                <div className="space-y-1.5">
                  <Label>Price (₹)</Label>
                  <Input type="number" min={0} value={form.price} onChange={(e) => setForm((f) => ({ ...f, price: Number(e.target.value) || 0 }))} />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label>Description</Label>
                <RichTextEditor value={form.description} onChange={(html) => setForm((f) => ({ ...f, description: html }))} placeholder="Optional — shown on the public menu" />
              </div>

              <div className="space-y-1.5">
                <Label>Tags</Label>
                <div className="flex flex-wrap items-center gap-1.5">
                  {form.tags.map((tag) => (
                    <Badge key={tag} variant="secondary" className="gap-1 pr-1">
                      {tag}
                      <button type="button" onClick={() => removeTag(tag)} className="rounded-full hover:bg-foreground/10">
                        <X className="h-2.5 w-2.5" />
                      </button>
                    </Badge>
                  ))}
                  <Input
                    value={tagInput}
                    onChange={(e) => setTagInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === ",") {
                        e.preventDefault();
                        addTag();
                      }
                    }}
                    onBlur={addTag}
                    placeholder="Bestseller, Spicy…"
                    className="h-7 w-32 text-[12px]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="flex items-center justify-between rounded-lg border border-border px-3 py-2.5 sm:col-span-1">
                  <div className="flex items-center gap-2 text-[12.5px] font-medium">
                    <Leaf className="h-3.5 w-3.5 text-success" />
                    Veg
                  </div>
                  <Switch checked={form.isVeg} onCheckedChange={(v) => setForm((f) => ({ ...f, isVeg: v }))} />
                </div>
                <div className="flex items-center justify-between rounded-lg border border-border px-3 py-2.5 sm:col-span-1">
                  <div className="text-[12.5px] font-medium">Available</div>
                  <Switch checked={form.isAvailable} onCheckedChange={(v) => setForm((f) => ({ ...f, isAvailable: v }))} />
                </div>
                <div className="space-y-1.5 sm:col-span-1">
                  <Label className="text-[11.5px] text-muted-foreground">Prep time (min)</Label>
                  <Input
                    type="number"
                    min={0}
                    value={form.prepTimeMinutes ?? ""}
                    onChange={(e) => setForm((f) => ({ ...f, prepTimeMinutes: e.target.value ? Number(e.target.value) : null }))}
                    placeholder="e.g. 10"
                  />
                </div>
              </div>
            </Card>

            <Card className="p-5">
              <div className="flex items-center justify-between">
                <Label>Ingredients</Label>
                <Button type="button" variant="outline" className="h-7 px-2 text-[11.5px]" onClick={addIngredientRow} disabled={ingredients.length === 0}>
                  <Plus className="mr-1 h-3 w-3" />
                  Add
                </Button>
              </div>
              {ingredients.length === 0 ? (
                <p className="mt-2 text-[11.5px] text-muted-foreground">No ingredients in inventory yet — add some from the Inventory page first.</p>
              ) : form.ingredients.length === 0 ? (
                <p className="mt-2 text-[11.5px] text-muted-foreground">No ingredients linked. Optional — used for food-cost tracking later.</p>
              ) : (
                <div className="mt-3 space-y-1.5">
                  {form.ingredients.map((row, idx) => {
                    const ing = ingredients.find((i) => i.id === row.ingredientId);
                    return (
                      <div key={idx} className="flex items-center gap-1.5">
                        <Select value={row.ingredientId} onValueChange={(v) => setForm((f) => ({ ...f, ingredients: f.ingredients.map((r, i) => (i === idx ? { ...r, ingredientId: v } : r)) }))}>
                          <SelectTrigger className="h-8 flex-1">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {ingredients.map((i) => (
                              <SelectItem key={i.id} value={i.id}>
                                {i.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <Input
                          type="number"
                          min={0}
                          step="0.01"
                          value={row.quantity}
                          onChange={(e) => setForm((f) => ({ ...f, ingredients: f.ingredients.map((r, i) => (i === idx ? { ...r, quantity: Number(e.target.value) || 0 } : r)) }))}
                          className="h-8 w-20"
                        />
                        <span className="w-8 shrink-0 text-[11px] text-muted-foreground">{ing?.unit}</span>
                        <button
                          type="button"
                          onClick={() => setForm((f) => ({ ...f, ingredients: f.ingredients.filter((_, i) => i !== idx) }))}
                          className="grid h-8 w-8 shrink-0 place-items-center rounded-md text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </Card>
          </>
        )}
      </div>
    </AppShell>
  );
}

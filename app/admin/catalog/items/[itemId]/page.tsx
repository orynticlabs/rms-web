"use client";

// Dedicated Add/Edit Item page for the new Catalog backend (rms-server), replacing the old
// `ProductDialog` modal in app/admin/catalog/page.tsx. Layout follows this app's own design
// tokens (orycms/styles.css — rounded-xl/bg-surface/border-border, the same card language used
// across every other /admin screen), structured as a two-column editor: primary content (name,
// photos, description, pricing, variants, modifiers) on the left, and a sticky "settings rail"
// (status, organization, kitchen & tax) on the right — the same shape a restaurant's other admin
// tools (Toast, Square, Shopify's product editor) use for exactly this job: lots of fields, but a
// clear line between "what this dish is" and "how it's organized/priced/routed".
//
// KDS station routing is deliberately NOT duplicated here — it already has a dedicated, working
// screen at /admin/kds (listProductStations/assignProductStation in pos-api.ts). This page links
// to it instead of reimplementing it.

import { useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  ArrowLeft,
  Bike,
  ChefHat,
  CircleDot,
  ExternalLink,
  Flame,
  Globe,
  ImageOff,
  Leaf,
  Loader2,
  Monitor,
  Plus,
  Receipt,
  ShoppingBag,
  Sparkles,
  Star,
  Tag,
  Trash2,
  UtensilsCrossed,
  X,
} from "lucide-react";
import { AppShell } from "@/components/dashboard/AppShell";
import { ImageCropDialog } from "@/components/catalog/ImageCropDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import {
  listCategories,
  listModifierGroups,
  listTaxRules,
  getProduct,
  createProduct,
  updateProduct,
  deleteProduct,
  addVariant,
  deleteVariant,
  attachModifierGroup,
  detachModifierGroup,
  setChannelPrice,
  removeChannelPrice,
  uploadCatalogImage,
  deleteCatalogImage,
  type Category,
  type ModifierGroup,
  type TaxRule,
  type Product,
  type ProductVariant,
  type FoodType,
  type SpiceLevel,
  type ProductChannel,
  aiDescribeMenuItem,
} from "@/lib/pos-api";

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const MAX_IMAGES = 6;
const ALLOWED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

const FOOD_TYPES: { value: FoodType; label: string }[] = [
  { value: "veg", label: "Veg" },
  { value: "non_veg", label: "Non-veg" },
  { value: "egg", label: "Egg" },
  { value: "vegan", label: "Vegan" },
];

const SPICE_LEVELS: { value: SpiceLevel; label: string }[] = [
  { value: "none", label: "None" },
  { value: "mild", label: "Mild" },
  { value: "medium", label: "Medium" },
  { value: "hot", label: "Hot" },
];

const CHANNELS: { value: ProductChannel; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { value: "dine_in", label: "Dine-in", icon: UtensilsCrossed },
  { value: "takeaway", label: "Takeaway", icon: ShoppingBag },
  { value: "delivery", label: "Delivery", icon: Bike },
  { value: "pos", label: "POS", icon: Monitor },
  { value: "online", label: "Online", icon: Globe },
];

const money = (n: string | number) => `₹${Number(n).toFixed(2)}`;

// Same-origin call to this app's own Next.js API (not rms-server) — /api/menu/ai/describe is
// schema-agnostic (just dish name + notes in, a description out), already gated + rate-limited,
// and already used by the old-schema menu editor's "AI summarize" button — reused as-is here
// rather than building a second AI endpoint on rms-server for the identical job.
async function summarizeDescription(name: string, notes: string): Promise<string> {
  return (await aiDescribeMenuItem(name, notes)).description;
}

/** The app's de-facto card shell — `rounded-xl border border-border bg-surface`, the same literal
 * classes every other /admin page repeats (insights, customers, settings, …). `tone="rail"` sits
 * one step quieter (bg-surface-muted, tighter padding) for the right-hand settings column, so the
 * two columns read as "content" vs. "metadata" instead of N identical boxes down the page. */
function Panel({
  title,
  description,
  icon: Icon,
  tone = "content",
  children,
}: {
  title: string;
  description?: string;
  icon?: React.ComponentType<{ className?: string }>;
  tone?: "content" | "rail";
  children: React.ReactNode;
}) {
  return (
    <div className={cn("rounded-xl border border-border", tone === "content" ? "bg-surface p-5" : "bg-surface-muted/60 p-4")}>
      <div className="mb-3.5 flex items-center gap-2">
        {Icon && <Icon className="h-3.5 w-3.5 text-muted-foreground" />}
        <h3 className={cn("font-semibold", tone === "content" ? "text-[13.5px]" : "text-[12.5px]")}>{title}</h3>
      </div>
      {description && <p className="-mt-2 mb-3.5 text-[11.5px] text-muted-foreground">{description}</p>}
      <div className={cn(tone === "content" ? "space-y-4" : "space-y-3.5")}>{children}</div>
    </div>
  );
}

function TagInput({ label, values, onChange, placeholder }: { label: string; values: string[]; onChange: (next: string[]) => void; placeholder?: string }) {
  const [input, setInput] = useState("");
  const add = () => {
    const v = input.trim();
    if (!v || values.includes(v)) {
      setInput("");
      return;
    }
    onChange([...values, v]);
    setInput("");
  };
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      {values.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {values.map((v) => (
            <Badge key={v} variant="secondary" className="gap-1 text-[11px]">
              {v}
              <button onClick={() => onChange(values.filter((x) => x !== v))}>
                <X className="h-3 w-3" />
              </button>
            </Badge>
          ))}
        </div>
      )}
      <div className="flex gap-1.5">
        <Input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              add();
            }
          }}
          placeholder={placeholder ?? "Type and press Enter"}
          className="h-8 flex-1 text-[12.5px]"
        />
        <Button type="button" size="sm" variant="outline" onClick={add}>
          Add
        </Button>
      </div>
    </div>
  );
}

export default function CatalogItemPage() {
  const router = useRouter();
  const params = useParams<{ itemId: string }>();
  const isNew = params.itemId === "new";

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  // Network-upload-in-flight only (the actual fetch to uploadCatalogImage). The dropzone's overall
  // busy state is derived below from this + the crop queue, rather than a hand-maintained flag —
  // a manually set/reset boolean previously got stuck permanently true whenever a SECOND queued
  // photo's crop step was reached but not obviously surfaced, since nothing forced it back to
  // false except every exit path remembering to do so individually.
  const [uploadNetworkBusy, setUploadNetworkBusy] = useState(false);
  const [aiDescribing, setAiDescribing] = useState(false);
  const uploadedFileIds = useRef(new Map<string, string>());
  // Files picked for upload, worked through one at a time via ImageCropDialog — cropQueue holds
  // what's left after the one currently shown in the dialog (cropFile).
  const [cropQueue, setCropQueue] = useState<File[]>([]);
  const [cropFile, setCropFile] = useState<File | null>(null);
  const uploadingImages = uploadNetworkBusy || Boolean(cropFile) || cropQueue.length > 0;

  const [categories, setCategories] = useState<Category[]>([]);
  const [modifierGroups, setModifierGroups] = useState<ModifierGroup[]>([]);
  const [taxRules, setTaxRules] = useState<TaxRule[]>([]);
  const [existing, setExisting] = useState<Product | null>(null);

  const [name, setName] = useState("");
  const [categoryId, setCategoryId] = useState("none");
  const [description, setDescription] = useState("");
  const [images, setImages] = useState<string[]>([]);
  const [basePrice, setBasePrice] = useState("0");
  const [costPrice, setCostPrice] = useState("");
  const [discountPrice, setDiscountPrice] = useState("");
  const [isVeg, setIsVeg] = useState(true);
  const [foodType, setFoodType] = useState<FoodType>("veg");
  const [spiceLevel, setSpiceLevel] = useState<SpiceLevel | "">("");
  const [calories, setCalories] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [dietaryTags, setDietaryTags] = useState<string[]>([]);
  const [highlightIngredients, setHighlightIngredients] = useState<string[]>([]);
  const [allergens, setAllergens] = useState<string[]>([]);
  const [sku, setSku] = useState("");
  const [itemType, setItemType] = useState("");
  const [kitchenNotes, setKitchenNotes] = useState("");
  const [prepTimeMinutes, setPrepTimeMinutes] = useState("");
  const [taxRuleId, setTaxRuleId] = useState<string>("none");
  const [isAvailable, setIsAvailable] = useState(true);
  const [enabledChannels, setEnabledChannels] = useState<Set<ProductChannel>>(new Set(CHANNELS.map((c) => c.value)));
  const [channelPriceOverrides, setChannelPriceOverrides] = useState<Record<string, string>>({});
  const [variants, setVariants] = useState<ProductVariant[]>([]);
  const [newVariantLabel, setNewVariantLabel] = useState("");
  const [newVariantPrice, setNewVariantPrice] = useState("");
  const [attachedGroupIds, setAttachedGroupIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [cats, groups, rules] = await Promise.all([listCategories(), listModifierGroups(), listTaxRules()]);
        if (cancelled) return;
        setCategories(cats);
        setModifierGroups(groups);
        setTaxRules(rules);
        if (!cancelled && isNew) setCategoryId(cats[0]?.id ?? "none");

        if (!isNew) {
          const p = await getProduct(params.itemId);
          if (cancelled) return;
          setExisting(p);
          setName(p.name);
          setCategoryId(p.categoryId ?? "none");
          setDescription(p.description ?? "");
          setImages(p.images);
          setBasePrice(p.basePrice);
          setCostPrice(p.costPrice ?? "");
          setDiscountPrice(p.discountPrice ?? "");
          setIsVeg(p.isVeg);
          setFoodType(p.foodType);
          setSpiceLevel(p.spiceLevel ?? "");
          setCalories(p.calories != null ? String(p.calories) : "");
          setTags(p.tags);
          setDietaryTags(p.dietaryTags);
          setHighlightIngredients(p.highlightIngredients);
          setAllergens(p.allergens);
          setSku(p.sku ?? "");
          setItemType(p.itemType ?? "");
          setKitchenNotes(p.kitchenNotes ?? "");
          setPrepTimeMinutes(p.prepTimeMinutes != null ? String(p.prepTimeMinutes) : "");
          setTaxRuleId(p.taxRuleId ?? "none");
          setIsAvailable(p.isAvailable);
          setEnabledChannels(new Set(p.channels));
          setChannelPriceOverrides(Object.fromEntries(p.channelPrices.map((cp) => [cp.channel, cp.price])));
          setVariants(p.variants);
          setAttachedGroupIds(new Set(p.modifierGroups.map((mg) => mg.group.id)));
        }
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Couldn't load this item.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.itemId]);

  // Picking files only queues them for the crop dialog — nothing uploads yet. Oversized files are
  // NOT rejected here (per the "compress, don't reject" requirement): size is only enforced after
  // crop + compression, in handleCropConfirm, since compression happens there.
  const handleAddImages = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";
    const room = MAX_IMAGES - images.length - cropQueue.length - (cropFile ? 1 : 0);
    if (room <= 0) {
      toast.error(`Up to ${MAX_IMAGES} images per item.`);
      return;
    }
    const accepted: File[] = [];
    for (const file of files.slice(0, room)) {
      if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
        toast.error(`${file.name}: please use a JPG, PNG or WEBP image.`);
        continue;
      }
      accepted.push(file);
    }
    if (accepted.length === 0) return;
    if (cropFile) {
      setCropQueue((prev) => [...prev, ...accepted]);
    } else {
      setCropFile(accepted[0]);
      setCropQueue((prev) => [...prev, ...accepted.slice(1)]);
    }
  };

  // Pulls the next queued file into the dialog once the current one closes — kept as a plain
  // effect reacting to state, rather than one setState's updater calling another's setter (that
  // pattern is unsafe to double-invoke, which React's dev-mode Strict Mode does deliberately).
  useEffect(() => {
    if (cropFile === null && cropQueue.length > 0) {
      setCropFile(cropQueue[0]);
      setCropQueue((prev) => prev.slice(1));
    }
  }, [cropFile, cropQueue]);

  const advanceCropQueue = () => {
    setCropFile(null);
  };

  const handleCropCancel = () => {
    advanceCropQueue();
  };

  const handleCropConfirm = async (processed: File) => {
    if (processed.size > MAX_IMAGE_BYTES) {
      toast.error(`${processed.name} is still over 5MB after compression — try a tighter crop.`);
      advanceCropQueue();
      return;
    }
    setUploadNetworkBusy(true);
    try {
      const { url, fileId } = await uploadCatalogImage(processed);
      uploadedFileIds.current.set(url, fileId);
      setImages((prev) => (prev.length >= MAX_IMAGES ? prev : [...prev, url]));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : `Couldn't upload ${processed.name}.`);
    } finally {
      setUploadNetworkBusy(false);
      advanceCropQueue();
    }
  };

  const removeImage = (idx: number) => {
    const removed = images[idx];
    if (removed) {
      const fileId = uploadedFileIds.current.get(removed);
      deleteCatalogImage(fileId ? { fileId } : { url: removed }).catch(() => {});
    }
    setImages((prev) => prev.filter((_, i) => i !== idx));
  };

  const makeCover = (idx: number) =>
    setImages((prev) => {
      const next = [...prev];
      const [img] = next.splice(idx, 1);
      next.unshift(img);
      return next;
    });

  const handleAiDescribe = async () => {
    if (!name.trim()) {
      toast.error("Add the item name first.");
      return;
    }
    setAiDescribing(true);
    try {
      const generated = await summarizeDescription(name.trim(), description);
      setDescription(generated);
      toast.success("Description written");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't write a description.");
    } finally {
      setAiDescribing(false);
    }
  };

  const toggleChannel = (channel: ProductChannel, checked: boolean) =>
    setEnabledChannels((prev) => {
      const next = new Set(prev);
      if (checked) next.add(channel);
      else next.delete(channel);
      return next;
    });

  const handleAddVariant = async () => {
    if (!newVariantLabel.trim() || !existing) return;
    try {
      const v = await addVariant(existing.id, { label: newVariantLabel.trim(), price: Number(newVariantPrice) || 0 });
      setVariants((prev) => [...prev, v]);
      setNewVariantLabel("");
      setNewVariantPrice("");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't add this variant.");
    }
  };

  const handleRemoveVariant = async (variantId: string) => {
    if (!existing) {
      setVariants((prev) => prev.filter((v) => v.id !== variantId));
      return;
    }
    try {
      await deleteVariant(variantId);
      setVariants((prev) => prev.filter((v) => v.id !== variantId));
    } catch {
      toast.error("Couldn't remove this variant.");
    }
  };

  const handleSave = async () => {
    if (!name.trim()) {
      toast.error("Item name is required.");
      return;
    }
    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        categoryId: categoryId === "none" ? null : categoryId,
        description,
        images,
        basePrice: Number(basePrice) || 0,
        costPrice: costPrice === "" ? null : Number(costPrice),
        discountPrice: discountPrice === "" ? null : Number(discountPrice),
        isVeg,
        foodType,
        spiceLevel: spiceLevel === "" ? null : spiceLevel,
        calories: calories === "" ? null : Number(calories),
        tags,
        dietaryTags,
        highlightIngredients,
        allergens,
        sku: sku.trim() || null,
        itemType: itemType.trim() || null,
        kitchenNotes: kitchenNotes.trim() || null,
        prepTimeMinutes: prepTimeMinutes === "" ? null : Number(prepTimeMinutes),
        taxRuleId: taxRuleId === "none" ? null : taxRuleId,
        isAvailable,
        channels: Array.from(enabledChannels),
      };

      const saved = existing ? await updateProduct(existing.id, payload) : await createProduct(payload);

      if (!existing) {
        for (const v of variants) await addVariant(saved.id, { label: v.label, price: Number(v.price) });
        for (const groupId of attachedGroupIds) await attachModifierGroup(saved.id, groupId);
      } else {
        const existingGroupIds = new Set(existing.modifierGroups.map((mg) => mg.group.id));
        for (const groupId of attachedGroupIds) if (!existingGroupIds.has(groupId)) await attachModifierGroup(existing.id, groupId);
        for (const groupId of existingGroupIds) if (!attachedGroupIds.has(groupId)) await detachModifierGroup(existing.id, groupId);
      }

      const existingOverrides = new Set((existing?.channelPrices ?? []).map((cp) => cp.channel));
      const nextOverrideChannels = new Set(Object.keys(channelPriceOverrides).filter((c) => channelPriceOverrides[c] !== ""));
      for (const channel of nextOverrideChannels) {
        await setChannelPrice(saved.id, channel as ProductChannel, Number(channelPriceOverrides[channel]) || 0);
      }
      for (const channel of existingOverrides) {
        if (!nextOverrideChannels.has(channel)) await removeChannelPrice(saved.id, channel as ProductChannel);
      }

      toast.success(existing ? "Item updated" : "Item added");
      router.push("/admin/catalog");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't save this item.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!existing || !confirm(`Delete "${existing.name}"? This can't be undone.`)) return;
    setDeleting(true);
    try {
      await deleteProduct(existing.id);
      toast.success("Item deleted");
      router.push("/admin/catalog");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't delete this item.");
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <AppShell section="Menu Items">
        <div className="flex h-full items-center justify-center p-10">
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        </div>
      </AppShell>
    );
  }

  const categoryName = categories.find((c) => c.id === categoryId)?.name;

  return (
    <AppShell section="Menu Items">
      {/* Contextual top bar, not AppShell's list-page PageHeader — an editor needs the dish itself
          (photo + name) front and center, with status and save/cancel always in view. */}
      <div className="sticky top-0 z-10 border-b border-border bg-background/95 px-6 py-3.5 backdrop-blur supports-[backdrop-filter]:bg-background/80 lg:px-8">
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <button
              onClick={() => router.push("/admin/catalog")}
              className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-muted-foreground hover:bg-surface-muted hover:text-foreground"
              aria-label="Back to Catalog"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <div className="h-10 w-10 shrink-0 overflow-hidden rounded-lg border border-border bg-surface-muted">
              {images[0] ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={images[0]} alt="" className="h-full w-full object-cover" />
              ) : (
                <div className="grid h-full w-full place-items-center">
                  <ImageOff className="h-4 w-4 text-muted-foreground" />
                </div>
              )}
            </div>
            <div className="min-w-0">
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Item name"
                className="w-full min-w-[160px] bg-transparent text-[16.5px] font-semibold tracking-tight outline-none placeholder:text-muted-foreground"
              />
              <div className="truncate text-[11px] text-muted-foreground">
                {categoryName ?? "No category"} · {money(basePrice || 0)}
                {sku && ` · SKU ${sku}`}
              </div>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <Badge variant={isAvailable ? "secondary" : "outline"} className="gap-1">
              <CircleDot className={cn("h-2.5 w-2.5", isAvailable ? "text-success" : "text-muted-foreground")} />
              {isAvailable ? "Available" : "86'd"}
            </Badge>
            {existing && (
              <Button variant="outline" size="sm" onClick={handleDelete} disabled={deleting}>
                <Trash2 className="mr-1.5 h-3.5 w-3.5" />
                {deleting ? "Deleting…" : "Delete"}
              </Button>
            )}
            <Button variant="outline" size="sm" onClick={() => router.push("/admin/catalog")}>
              Cancel
            </Button>
            <Button size="sm" onClick={handleSave} disabled={saving}>
              {saving ? "Saving…" : "Save"}
            </Button>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-[1200px] px-6 py-6 lg:px-8">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_300px]">
          {/* Content column */}
          <div className="min-w-0 space-y-5">
            <Panel title="About this item">
              <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
                {images.map((url, idx) => (
                  <div key={url} className="group relative aspect-square overflow-hidden rounded-lg border border-border">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={url} alt="" className="h-full w-full object-cover" />
                    {idx === 0 && (
                      <span className="absolute left-1.5 top-1.5 inline-flex items-center gap-1 rounded-full bg-foreground/80 px-1.5 py-0.5 text-[10px] font-medium text-background">
                        <Star className="h-2.5 w-2.5" /> Cover
                      </span>
                    )}
                    <div className="absolute inset-0 hidden items-center justify-center gap-1.5 bg-black/40 group-hover:flex">
                      {idx !== 0 && (
                        <button onClick={() => makeCover(idx)} className="rounded-md bg-white/90 p-1.5 text-foreground hover:bg-white">
                          <Star className="h-3.5 w-3.5" />
                        </button>
                      )}
                      <button onClick={() => removeImage(idx)} className="rounded-md bg-white/90 p-1.5 text-destructive hover:bg-white">
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
                {images.length < MAX_IMAGES && (
                  <label className="flex aspect-square cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-border text-muted-foreground hover:border-foreground/40 hover:text-foreground">
                    {uploadingImages ? <Loader2 className="h-5 w-5 animate-spin" /> : <ImageOff className="h-5 w-5" />}
                    <span className="text-[11px]">Add photo</span>
                    <input type="file" accept="image/jpeg,image/png,image/webp" multiple className="hidden" onChange={handleAddImages} disabled={uploadingImages} />
                  </label>
                )}
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label>Description</Label>
                  <button
                    type="button"
                    onClick={handleAiDescribe}
                    disabled={aiDescribing}
                    className="inline-flex items-center gap-1 text-[11.5px] font-medium text-muted-foreground hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {aiDescribing ? <Loader2 className="h-3 w-3 animate-spin" /> : <Sparkles className="h-3 w-3" />}
                    {aiDescribing ? "Writing…" : "Summarize with NeevCloud AI"}
                  </button>
                </div>
                <Textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="A short description shown to guests" rows={3} />
                <p className="text-[10.5px] text-muted-foreground">Powered by NeevCloud AI — writes a short description from the item name (and any notes you&apos;ve already typed).</p>
              </div>
            </Panel>

            <Panel title="Pricing &amp; channels">
              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1.5">
                  <Label>Base price (₹)</Label>
                  <Input type="number" min={0} value={basePrice} onChange={(e) => setBasePrice(e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label>Cost price (₹)</Label>
                  <Input type="number" min={0} value={costPrice} onChange={(e) => setCostPrice(e.target.value)} placeholder="Optional" />
                </div>
                <div className="space-y-1.5">
                  <Label>Discount price (₹)</Label>
                  <Input type="number" min={0} value={discountPrice} onChange={(e) => setDiscountPrice(e.target.value)} placeholder="Optional" />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label>Channel availability &amp; price overrides</Label>
                <p className="text-[11px] text-muted-foreground">Toggle a channel to sell this item there. Set a price only to override the base price for that channel.</p>
                <div className="space-y-1">
                  {CHANNELS.map((c) => {
                    const Icon = c.icon;
                    const on = enabledChannels.has(c.value);
                    return (
                      <div key={c.value} className={cn("flex items-center gap-3 rounded-lg px-2.5 py-1.5", on ? "bg-surface-muted/70" : "")}>
                        <Switch checked={on} onCheckedChange={(checked) => toggleChannel(c.value, checked)} />
                        <Icon className={cn("h-3.5 w-3.5 shrink-0", on ? "text-foreground" : "text-muted-foreground")} />
                        <span className={cn("w-20 text-[12.5px]", !on && "text-muted-foreground")}>{c.label}</span>
                        <Input
                          type="number"
                          min={0}
                          value={channelPriceOverrides[c.value] ?? ""}
                          onChange={(e) => setChannelPriceOverrides((prev) => ({ ...prev, [c.value]: e.target.value }))}
                          placeholder={`Same as base (${money(basePrice || 0)})`}
                          disabled={!on}
                          className="h-7 flex-1 text-[12px]"
                        />
                      </div>
                    );
                  })}
                </div>
              </div>
            </Panel>

            <Panel title="Classification">
              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1.5">
                  <Label>Food type</Label>
                  <Select
                    value={foodType}
                    onValueChange={(v) => {
                      const next = v as FoodType;
                      setFoodType(next);
                      // Keep the quick Veg toggle (and the catalog list's red/green dot, which
                      // reads isVeg) in sync with the detailed food type — picking "Non-veg" or
                      // "Egg" here used to leave isVeg untouched, so a newly created non-veg item
                      // could still show green until someone remembered to flip the toggle too.
                      setIsVeg(next === "veg" || next === "vegan");
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {FOOD_TYPES.map((f) => (
                        <SelectItem key={f.value} value={f.value}>
                          {f.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Spice level</Label>
                  <Select value={spiceLevel || "unset"} onValueChange={(v) => setSpiceLevel(v === "unset" ? "" : (v as SpiceLevel))}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="unset">Not set</SelectItem>
                      {SPICE_LEVELS.map((s) => (
                        <SelectItem key={s.value} value={s.value}>
                          {s.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Calories</Label>
                  <Input type="number" min={0} value={calories} onChange={(e) => setCalories(e.target.value)} placeholder="Optional" />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <TagInput label="Tags" values={tags} onChange={setTags} placeholder="e.g. bestseller" />
                <TagInput label="Dietary tags" values={dietaryTags} onChange={setDietaryTags} placeholder="e.g. gluten-free, keto" />
                <TagInput label="Highlight ingredients" values={highlightIngredients} onChange={setHighlightIngredients} placeholder="e.g. mozzarella" />
                <TagInput label="Allergens" values={allergens} onChange={setAllergens} placeholder="e.g. nuts, dairy" />
              </div>
            </Panel>

            <Panel title="Variants" description="e.g. Half / Full, Small / Medium / Large">
              {variants.map((v) => (
                <div key={v.id} className="flex items-center justify-between rounded-md border border-border px-2.5 py-1.5 text-[12.5px]">
                  <span>
                    {v.label} — {money(v.price)}
                  </span>
                  <button onClick={() => handleRemoveVariant(v.id)}>
                    <X className="h-3.5 w-3.5 text-muted-foreground hover:text-destructive" />
                  </button>
                </div>
              ))}
              {existing ? (
                <div className="flex gap-1.5">
                  <Input value={newVariantLabel} onChange={(e) => setNewVariantLabel(e.target.value)} placeholder="Label, e.g. Full" className="flex-1" />
                  <Input type="number" value={newVariantPrice} onChange={(e) => setNewVariantPrice(e.target.value)} placeholder="Price" className="w-24" />
                  <Button type="button" variant="outline" onClick={handleAddVariant}>
                    <Plus className="h-3.5 w-3.5" />
                  </Button>
                </div>
              ) : (
                <p className="text-[11px] text-muted-foreground">Save the item first, then add variants.</p>
              )}
            </Panel>

            {modifierGroups.length > 0 && (
              <Panel title="Modifier groups">
                {modifierGroups.map((g) => (
                  <label key={g.id} className="flex items-center gap-2 text-[12.5px]">
                    <Checkbox
                      checked={attachedGroupIds.has(g.id)}
                      onCheckedChange={(checked) =>
                        setAttachedGroupIds((prev) => {
                          const next = new Set(prev);
                          if (checked) next.add(g.id);
                          else next.delete(g.id);
                          return next;
                        })
                      }
                    />
                    {g.name}
                  </label>
                ))}
              </Panel>
            )}
          </div>

          {/* Settings rail */}
          <div className="space-y-4 lg:sticky lg:top-[88px] lg:self-start">
            <Panel title="Status" icon={CircleDot} tone="rail">
              <div className="flex items-center justify-between">
                <span className="text-[12.5px] font-medium">Available for sale</span>
                <Switch checked={isAvailable} onCheckedChange={setIsAvailable} />
              </div>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-[12.5px] font-medium">
                  <Leaf className="h-3.5 w-3.5 text-success" />
                  Veg
                </span>
                <Switch checked={isVeg} onCheckedChange={setIsVeg} />
              </div>
              {spiceLevel && (
                <div className="flex items-center justify-between text-[11.5px] text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5">
                    <Flame className="h-3.5 w-3.5" />
                    Spice
                  </span>
                  <span className="font-medium text-foreground">{SPICE_LEVELS.find((s) => s.value === spiceLevel)?.label}</span>
                </div>
              )}
            </Panel>

            <Panel title="Organization" icon={Tag} tone="rail">
              <div className="space-y-1.5">
                <Label className="text-[11px]">Category</Label>
                <Select value={categoryId} onValueChange={setCategoryId}>
                  <SelectTrigger className="h-8 text-[12.5px]">
                    <SelectValue />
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
                {categories.length === 0 && (
                  <p className="text-[10.5px] text-muted-foreground">
                    No categories yet — add one from the Catalog page&apos;s &quot;Categories&quot; button, then come back to assign it.
                  </p>
                )}
              </div>
              <div className="space-y-1.5">
                <Label className="text-[11px]">SKU</Label>
                <Input value={sku} onChange={(e) => setSku(e.target.value)} placeholder="Optional" className="h-8 text-[12.5px]" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-[11px]">Item type</Label>
                <Input value={itemType} onChange={(e) => setItemType(e.target.value)} placeholder="e.g. food, beverage, combo" className="h-8 text-[12.5px]" />
              </div>
            </Panel>

            <Panel title="Kitchen &amp; tax" icon={ChefHat} tone="rail">
              <div className="space-y-1.5">
                <Label className="text-[11px]">Prep time (minutes)</Label>
                <Input type="number" min={0} value={prepTimeMinutes} onChange={(e) => setPrepTimeMinutes(e.target.value)} placeholder="Optional" className="h-8 text-[12.5px]" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-[11px]">Kitchen notes</Label>
                <Textarea value={kitchenNotes} onChange={(e) => setKitchenNotes(e.target.value)} placeholder="Notes for kitchen staff only" rows={2} className="text-[12.5px]" />
              </div>
              <div className="space-y-1.5">
                <Label className="inline-flex items-center gap-1 text-[11px]">
                  <Receipt className="h-3 w-3" /> Tax rule
                </Label>
                <Select value={taxRuleId} onValueChange={setTaxRuleId}>
                  <SelectTrigger className="h-8 text-[12.5px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">None</SelectItem>
                    {taxRules.map((r) => (
                      <SelectItem key={r.id} value={r.id}>
                        {r.name} ({r.cgstRatePercent}% + {r.sgstRatePercent}%)
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-[10.5px] text-muted-foreground">Not yet applied to billing — billing uses one tenant-wide default rate today.</p>
              </div>
              {existing && (
                <a href="/admin/kds" className="inline-flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground">
                  Manage KDS station routing
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </Panel>
          </div>
        </div>
      </div>

      <ImageCropDialog file={cropFile} maxBytes={MAX_IMAGE_BYTES} onCancel={handleCropCancel} onConfirm={handleCropConfirm} />
    </AppShell>
  );
}

"use client";

// New order-taking screen — the first admin UI for Module 02's POS backend
// (restaurant-cafe-backend). Deliberately NOT built on orycms/lib/client-api.ts: this screen's
// data (catalog, floor-plan tables, orders) lives only in the new NestJS backend, which has no
// matching rows for the old restaurant_cafe_management_os schema. See the plan's "Module 02:
// Complete POS System" and its "Correction" note for why this page exists on its own nav slot
// (/admin/pos) instead of replacing /admin/orders or /admin/tables.
//
// Visual language borrowed from app/admin/menu (image + veg-dot product cards, tag chips) so POS
// and the Menu Items admin feel like one product, even though they're two separate backends.

import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { ImageOff, Minus, Plus, ShoppingCart, Trash2, Users, Utensils } from "lucide-react";
import { AppShell } from "@/components/dashboard/AppShell";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import {
  listOutlets,
  listCategories,
  listProductsInCategory,
  listTables,
  createOrder,
  type Outlet,
  type Category,
  type Product,
  type DiningTable,
} from "@/lib/pos-api";
import { useVoiceAnnouncer } from "@/hooks";
import type { AnnounceableOrder } from "@/lib/voice-announcer";

interface CartLine {
  key: string;
  product: Product;
  variantId?: string;
  variantLabel?: string;
  modifierIds: string[];
  modifierNames: string[];
  unitPrice: number;
  quantity: number;
}

const money = (n: number) => `₹${n.toFixed(2)}`;

export default function PosPage() {
  const [outlet, setOutlet] = useState<Outlet | null>(null);
  const [outlets, setOutlets] = useState<Outlet[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [activeCategoryId, setActiveCategoryId] = useState<string | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [orderType, setOrderType] = useState<"dine_in" | "takeaway">("dine_in");
  const [tables, setTables] = useState<DiningTable[]>([]);
  const [tableId, setTableId] = useState<string | null>(null);
  const [cart, setCart] = useState<CartLine[]>([]);
  const [configuring, setConfiguring] = useState<Product | null>(null);
  const [placing, setPlacing] = useState(false);
  const { announceNewOrder } = useVoiceAnnouncer();

  // Bootstrap: outlet -> categories + tables, once a JWT session exists (see login page's
  // best-effort desktopLogin()). A missing/expired token surfaces here as a clear error instead
  // of a silent empty screen.
  useEffect(() => {
    void (async () => {
      try {
        const fetchedOutlets = await listOutlets();
        if (fetchedOutlets.length === 0) {
          setError("No outlets found for this tenant yet.");
          return;
        }
        const current = fetchedOutlets.find((o) => o.isDefault) ?? fetchedOutlets[0];
        setOutlets(fetchedOutlets);
        setOutlet(current);

        const [fetchedCategories, fetchedTables] = await Promise.all([
          listCategories(),
          listTables(current.id),
        ]);
        setCategories(fetchedCategories);
        setTables(fetchedTables);
        setActiveCategoryId(fetchedCategories[0]?.id ?? null);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Couldn't connect to the backend. Sign out and back in, then try again.",
        );
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  useEffect(() => {
    if (!activeCategoryId) {
      setProducts([]);
      return;
    }
    setLoadingProducts(true);
    listProductsInCategory(activeCategoryId)
      .then(setProducts)
      .catch((err) => toast.error(err instanceof Error ? err.message : "Couldn't load items."))
      .finally(() => setLoadingProducts(false));
  }, [activeCategoryId]);

  const subtotal = useMemo(
    () => cart.reduce((sum, line) => sum + line.unitPrice * line.quantity, 0),
    [cart],
  );
  const itemCount = useMemo(() => cart.reduce((sum, line) => sum + line.quantity, 0), [cart]);

  const addSimpleProduct = (product: Product) => {
    const key = product.id;
    setCart((prev) => {
      const existing = prev.find((l) => l.key === key);
      if (existing) {
        return prev.map((l) => (l.key === key ? { ...l, quantity: l.quantity + 1 } : l));
      }
      return [
        ...prev,
        {
          key,
          product,
          modifierIds: [],
          modifierNames: [],
          unitPrice: Number(product.basePrice),
          quantity: 1,
        },
      ];
    });
  };

  const handleProductClick = (product: Product) => {
    if (!product.isAvailable) return;
    const hasVariants = product.variants.length > 0;
    const hasModifiers = product.modifierGroups.length > 0;
    if (!hasVariants && !hasModifiers) {
      addSimpleProduct(product);
      return;
    }
    setConfiguring(product);
  };

  const updateQuantity = (key: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((l) => (l.key === key ? { ...l, quantity: l.quantity + delta } : l))
        .filter((l) => l.quantity > 0),
    );
  };

  const removeLine = (key: string) => setCart((prev) => prev.filter((l) => l.key !== key));

  const handlePlaceOrder = async () => {
    if (!outlet) return;
    if (cart.length === 0) {
      toast.error("Add at least one item first.");
      return;
    }
    if (orderType === "dine_in" && !tableId) {
      toast.error("Select a table for a dine-in order.");
      return;
    }
    setPlacing(true);
    try {
      const order = await createOrder(outlet.id, {
        orderType,
        tableId: orderType === "dine_in" ? tableId! : undefined,
        items: cart.map((l) => ({
          productId: l.product.id,
          variantId: l.variantId,
          modifierIds: l.modifierIds.length ? l.modifierIds : undefined,
          quantity: l.quantity,
        })),
      });
      toast.success(`Order placed — ${money(Number(order.subtotal))}`);
      const tableLabel = orderType === "dine_in" ? (tables.find((t) => t.id === tableId)?.label ?? null) : null;
      const announceable: AnnounceableOrder = {
        shortId: order.id.slice(0, 6).toUpperCase(),
        tableLabel,
        orderType: orderType === "dine_in" ? "dine-in" : "takeaway",
        items: cart.map((l) => ({ name: l.product.name, quantity: l.quantity })),
      };
      announceNewOrder(announceable, "pos");
      setCart([]);
      setTableId(null);
      // Table occupancy may have just flipped (dine-in auto-opens a session) — refresh so the
      // table picker reflects it on the next order instead of showing stale availability.
      if (orderType === "dine_in") {
        listTables(outlet.id).then(setTables).catch(() => {});
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't place the order.");
    } finally {
      setPlacing(false);
    }
  };

  if (loading) {
    return (
      <AppShell section="POS">
        <div className="flex h-full min-h-0 flex-col gap-4 p-6 lg:p-8">
          <div className="h-8 w-48 animate-pulse rounded-md bg-surface-muted" />
          <div className="flex min-h-0 flex-1 gap-4">
            <div className="grid flex-1 grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="h-40 animate-pulse rounded-xl border border-border bg-surface-muted" />
              ))}
            </div>
            <div className="h-full w-[320px] shrink-0 animate-pulse rounded-xl border border-border bg-surface-muted" />
          </div>
        </div>
      </AppShell>
    );
  }

  if (error) {
    return (
      <AppShell section="POS">
        <div className="flex h-full flex-col items-center justify-center gap-2 p-6 text-center">
          <div className="grid h-11 w-11 place-items-center rounded-xl border border-border bg-surface">
            <Utensils className="h-5 w-5 text-muted-foreground" />
          </div>
          <p className="mt-2 text-[13.5px] font-medium">{error}</p>
          <p className="max-w-sm text-[12.5px] text-muted-foreground">
            This screen talks to restaurant-cafe-backend directly — make sure it&apos;s running and
            that you&apos;re signed in.
          </p>
        </div>
      </AppShell>
    );
  }

  const availableTables = tables.filter(
    (t) => t.displayStatus === "available" || t.id === tableId,
  );

  return (
    <AppShell section="POS">
      <div className="flex h-full min-h-0 flex-col gap-4 p-6 lg:p-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <PageHeader
            eyebrow="Service"
            title="POS"
            description={outlet ? `Taking orders for ${outlet.name}.` : undefined}
          />
          {outlets.length > 1 && outlet && (
            <Select
              value={outlet.id}
              onValueChange={(id) => {
                const next = outlets.find((o) => o.id === id);
                if (!next) return;
                setOutlet(next);
                setCart([]);
                setTableId(null);
                listTables(next.id).then(setTables).catch(() => {});
              }}
            >
              <SelectTrigger className="w-[200px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {outlets.map((o) => (
                  <SelectItem key={o.id} value={o.id}>
                    {o.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>

        <div className="flex min-h-0 flex-1 gap-4">
          {/* Catalog */}
          <div className="flex min-w-0 flex-1 flex-col gap-3">
            <div className="flex flex-wrap gap-1.5 rounded-lg border border-border bg-surface-muted p-1">
              {categories.map((c) => (
                <button
                  key={c.id}
                  onClick={() => setActiveCategoryId(c.id)}
                  className={cn(
                    "h-8 rounded-md px-3 text-[12.5px] font-medium transition-colors",
                    activeCategoryId === c.id ? "bg-surface shadow-xs" : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {c.name}
                </button>
              ))}
            </div>

            {categories.length === 0 && (
              <div className="rounded-xl border border-dashed border-border bg-surface/30 px-8 py-14 text-center">
                <div className="text-[13.5px] font-medium">No categories yet</div>
                <p className="mt-1 text-[12px] text-muted-foreground">Add some in Catalog admin first.</p>
              </div>
            )}

            <div className="grid flex-1 auto-rows-min grid-cols-2 gap-3 overflow-y-auto pb-4 sm:grid-cols-3 lg:grid-cols-4">
              {loadingProducts &&
                Array.from({ length: 8 }).map((_, i) => (
                  <div key={i} className="h-40 animate-pulse rounded-xl border border-border bg-surface-muted" />
                ))}
              {!loadingProducts && products.length === 0 && categories.length > 0 && (
                <p className="col-span-full py-10 text-center text-[12.5px] text-muted-foreground">No items in this category yet.</p>
              )}
              {!loadingProducts &&
                products.map((product) => {
                  const fromPrice =
                    product.variants.length > 0
                      ? Math.min(...product.variants.map((v) => Number(v.price)))
                      : Number(product.basePrice);
                  const inCart = cart.filter((l) => l.product.id === product.id).reduce((s, l) => s + l.quantity, 0);
                  return (
                    <button
                      key={product.id}
                      disabled={!product.isAvailable}
                      onClick={() => handleProductClick(product)}
                      className={cn(
                        "group relative flex flex-col overflow-hidden rounded-xl border bg-surface text-left transition-all",
                        product.isAvailable ? "border-border hover:border-border-strong hover:shadow-sm" : "cursor-not-allowed border-border opacity-50",
                      )}
                    >
                      <div className="relative h-20 w-full shrink-0 border-b border-border bg-surface-muted">
                        {product.images[0] ? (
                          // eslint-disable-next-line @next/next/no-img-element -- remote/base64 image, not a static asset
                          <img src={product.images[0]} alt={product.name} className="h-full w-full object-cover" />
                        ) : (
                          <div className="grid h-full w-full place-items-center text-muted-foreground">
                            <ImageOff className="h-5 w-5" />
                          </div>
                        )}
                        <span
                          className={cn("absolute left-1.5 top-1.5 inline-flex h-3.5 w-3.5 items-center justify-center rounded-[3px] border-2 bg-background", product.isVeg ? "border-success" : "border-destructive")}
                          title={product.isVeg ? "Veg" : "Non-veg"}
                        >
                          <span className={cn("h-1 w-1 rounded-full", product.isVeg ? "bg-success" : "bg-destructive")} />
                        </span>
                        {inCart > 0 && (
                          <span className="absolute right-1.5 top-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-foreground px-1 text-[10px] font-semibold text-background">
                            {inCart}
                          </span>
                        )}
                        {!product.isAvailable && (
                          <Badge variant="secondary" className="absolute bottom-1.5 left-1.5 text-[9.5px]">
                            Unavailable
                          </Badge>
                        )}
                      </div>
                      <div className="flex flex-1 flex-col gap-1 p-2.5">
                        <span className="line-clamp-2 text-[12.5px] font-medium leading-tight">{product.name}</span>
                        {product.tags.length > 0 && (
                          <div className="flex flex-wrap gap-1">
                            {product.tags.slice(0, 2).map((t) => (
                              <span key={t} className="rounded border border-border bg-surface-muted px-1 py-0 text-[9.5px] text-muted-foreground">
                                {t}
                              </span>
                            ))}
                          </div>
                        )}
                        <span className="mt-auto text-[12px] font-semibold num">
                          {product.variants.length > 0 ? "From " : ""}
                          {money(fromPrice)}
                        </span>
                      </div>
                    </button>
                  );
                })}
            </div>
          </div>

          {/* Cart */}
          <div className="flex w-[320px] shrink-0 flex-col gap-3 rounded-xl border border-border bg-surface p-4">
            <div className="flex rounded-lg border border-border bg-surface-muted p-0.5 text-[12.5px]">
              <button
                onClick={() => setOrderType("dine_in")}
                className={cn("flex-1 h-8 rounded-md font-medium transition-colors", orderType === "dine_in" ? "bg-surface shadow-xs" : "text-muted-foreground hover:text-foreground")}
              >
                Dine-in
              </button>
              <button
                onClick={() => setOrderType("takeaway")}
                className={cn("flex-1 h-8 rounded-md font-medium transition-colors", orderType === "takeaway" ? "bg-surface shadow-xs" : "text-muted-foreground hover:text-foreground")}
              >
                Takeaway
              </button>
            </div>

            {orderType === "dine_in" && (
              <Select value={tableId ?? undefined} onValueChange={setTableId}>
                <SelectTrigger>
                  <div className="flex items-center gap-1.5">
                    <Users className="h-3.5 w-3.5 text-muted-foreground" />
                    <SelectValue placeholder="Select a table" />
                  </div>
                </SelectTrigger>
                <SelectContent>
                  {availableTables.map((t) => (
                    <SelectItem key={t.id} value={t.id}>
                      {t.name ?? t.label} {t.displayStatus !== "available" ? `(${t.displayStatus})` : ""}
                    </SelectItem>
                  ))}
                  {availableTables.length === 0 && (
                    <div className="px-2 py-1.5 text-[12px] text-muted-foreground">No tables available</div>
                  )}
                </SelectContent>
              </Select>
            )}

            <div className="flex items-center justify-between border-b border-border pb-2">
              <span className="flex items-center gap-1.5 text-[12.5px] font-semibold">
                <ShoppingCart className="h-3.5 w-3.5" />
                Cart
              </span>
              {itemCount > 0 && <span className="rounded-full bg-surface-muted px-2 py-0.5 text-[11px] font-medium num">{itemCount} item{itemCount > 1 ? "s" : ""}</span>}
            </div>

            <div className="flex-1 space-y-1 overflow-y-auto">
              {cart.length === 0 && (
                <div className="flex h-full flex-col items-center justify-center gap-1.5 py-8 text-center">
                  <ShoppingCart className="h-5 w-5 text-muted-foreground/50" />
                  <p className="text-[12px] text-muted-foreground">No items added yet.</p>
                </div>
              )}
              {cart.map((line) => (
                <div key={line.key} className="flex items-start justify-between gap-2 rounded-lg px-1 py-2 text-[12.5px] hover:bg-surface-muted/50">
                  <div className="min-w-0">
                    <div className="font-medium leading-tight">
                      {line.product.name}
                      {line.variantLabel ? ` (${line.variantLabel})` : ""}
                    </div>
                    {line.modifierNames.length > 0 && (
                      <div className="mt-0.5 text-[11px] text-muted-foreground">+ {line.modifierNames.join(", ")}</div>
                    )}
                    <div className="mt-0.5 text-[11px] text-muted-foreground num">{money(line.unitPrice)} each</div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <button onClick={() => updateQuantity(line.key, -1)} className="grid h-6 w-6 place-items-center rounded-md text-muted-foreground hover:bg-surface-muted hover:text-foreground">
                      <Minus className="h-3 w-3" />
                    </button>
                    <span className="w-4 text-center num">{line.quantity}</span>
                    <button onClick={() => updateQuantity(line.key, 1)} className="grid h-6 w-6 place-items-center rounded-md text-muted-foreground hover:bg-surface-muted hover:text-foreground">
                      <Plus className="h-3 w-3" />
                    </button>
                    <button onClick={() => removeLine(line.key)} className="grid h-6 w-6 place-items-center rounded-md text-muted-foreground hover:bg-destructive/10 hover:text-destructive">
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between border-t border-border pt-2.5 text-[14px] font-semibold">
              <span>Subtotal</span>
              <span className="num">{money(subtotal)}</span>
            </div>

            <Button className="h-10" onClick={handlePlaceOrder} disabled={placing || cart.length === 0}>
              {placing ? "Placing…" : cart.length === 0 ? "Place order" : `Place order — ${money(subtotal)}`}
            </Button>
          </div>
        </div>
      </div>

      {configuring && (
        <ProductConfigDialog
          product={configuring}
          onClose={() => setConfiguring(null)}
          onAdd={(line) => {
            setCart((prev) => [...prev, line]);
            setConfiguring(null);
          }}
        />
      )}
    </AppShell>
  );
}

function ProductConfigDialog({
  product,
  onClose,
  onAdd,
}: {
  product: Product;
  onClose: () => void;
  onAdd: (line: CartLine) => void;
}) {
  const [variantId, setVariantId] = useState<string | undefined>(product.variants[0]?.id);
  const [selectedModifiers, setSelectedModifiers] = useState<Record<string, string[]>>({});
  const [quantity, setQuantity] = useState(1);

  const toggleModifier = (groupId: string, modifierId: string, group: Product["modifierGroups"][number]["group"]) => {
    setSelectedModifiers((prev) => {
      const current = prev[groupId] ?? [];
      if (group.isMultiSelect) {
        const next = current.includes(modifierId)
          ? current.filter((id) => id !== modifierId)
          : current.length >= group.maxSelect
            ? current
            : [...current, modifierId];
        return { ...prev, [groupId]: next };
      }
      return { ...prev, [groupId]: [modifierId] };
    });
  };

  const variant = product.variants.find((v) => v.id === variantId);
  const basePrice = variant ? Number(variant.price) : Number(product.basePrice);
  const allModifiers = product.modifierGroups.flatMap((link) => link.group.modifiers);
  const chosenModifierIds = Object.values(selectedModifiers).flat();
  const modifierTotal = chosenModifierIds.reduce((sum, id) => {
    const mod = allModifiers.find((m) => m.id === id);
    return sum + (mod ? Number(mod.priceDelta) : 0);
  }, 0);

  const handleAdd = () => {
    const modifierNames = chosenModifierIds
      .map((id) => allModifiers.find((m) => m.id === id)?.name)
      .filter((n): n is string => Boolean(n));
    onAdd({
      key: `${product.id}:${variantId ?? "base"}:${chosenModifierIds.sort().join(",")}`,
      product,
      variantId,
      variantLabel: variant?.label,
      modifierIds: chosenModifierIds,
      modifierNames,
      unitPrice: basePrice + modifierTotal,
      quantity,
    });
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-[440px]">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <div className="h-14 w-14 shrink-0 overflow-hidden rounded-lg border border-border bg-surface-muted">
              {product.images[0] ? (
                // eslint-disable-next-line @next/next/no-img-element -- remote/base64 image, not a static asset
                <img src={product.images[0]} alt={product.name} className="h-full w-full object-cover" />
              ) : (
                <div className="grid h-full w-full place-items-center text-muted-foreground">
                  <ImageOff className="h-4 w-4" />
                </div>
              )}
            </div>
            <div>
              <DialogTitle>{product.name}</DialogTitle>
              {product.description && <p className="mt-0.5 line-clamp-2 text-[12px] font-normal text-muted-foreground">{product.description}</p>}
            </div>
          </div>
        </DialogHeader>

        <div className="max-h-[50vh] space-y-4 overflow-y-auto">
          {product.variants.length > 0 && (
            <div>
              <Label className="text-[12.5px]">Choose one</Label>
              <RadioGroup value={variantId} onValueChange={setVariantId} className="mt-2 space-y-1.5">
                {product.variants.map((v) => (
                  <label
                    key={v.id}
                    htmlFor={v.id}
                    className={cn("flex cursor-pointer items-center justify-between rounded-lg border px-3 py-2", variantId === v.id ? "border-foreground/30 bg-foreground/5" : "border-border")}
                  >
                    <div className="flex items-center gap-1.5">
                      <RadioGroupItem value={v.id} id={v.id} />
                      <span className="text-[13px]">{v.label}</span>
                    </div>
                    <span className="text-[12.5px] text-muted-foreground num">{money(Number(v.price))}</span>
                  </label>
                ))}
              </RadioGroup>
            </div>
          )}

          {product.modifierGroups.map(({ group }) => (
            <div key={group.id}>
              <Label className="text-[12.5px]">
                {group.name}
                {group.isMultiSelect ? ` (up to ${group.maxSelect})` : ""}
              </Label>
              <div className="mt-2 space-y-1.5">
                {group.modifiers.map((m) => {
                  const checked = (selectedModifiers[group.id] ?? []).includes(m.id);
                  return (
                    <label
                      key={m.id}
                      htmlFor={m.id}
                      className={cn("flex cursor-pointer items-center justify-between rounded-lg border px-3 py-2", checked ? "border-foreground/30 bg-foreground/5" : "border-border")}
                    >
                      <div className="flex items-center gap-1.5">
                        <Checkbox
                          id={m.id}
                          checked={checked}
                          onCheckedChange={() => toggleModifier(group.id, m.id, group)}
                        />
                        <span className="text-[13px]">{m.name}</span>
                      </div>
                      <span className="text-[12.5px] text-muted-foreground num">+{money(Number(m.priceDelta))}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        <div className="flex items-center justify-between rounded-lg border border-border px-3 py-2">
          <span className="text-[12.5px] font-medium">Quantity</span>
          <div className="flex items-center gap-2">
            <button onClick={() => setQuantity((q) => Math.max(1, q - 1))} className="grid h-7 w-7 place-items-center rounded-md border border-border text-muted-foreground hover:bg-surface-muted hover:text-foreground">
              <Minus className="h-3 w-3" />
            </button>
            <span className="w-5 text-center text-[13px] num">{quantity}</span>
            <button onClick={() => setQuantity((q) => q + 1)} className="grid h-7 w-7 place-items-center rounded-md border border-border text-muted-foreground hover:bg-surface-muted hover:text-foreground">
              <Plus className="h-3 w-3" />
            </button>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={handleAdd}>Add — {money((basePrice + modifierTotal) * quantity)}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

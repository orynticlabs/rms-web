"use client";

// The public menu + ordering page, dressed in the restaurant's own OryCMS theme (colours, fonts,
// logo, hours, contact — orycms/lib/menu-brand.ts) so it feels like part of their website, not a
// generic form. Everything is styled with the theme's --t-* variables (themeCssVars), the same
// ones the website sections use.
//
// Ordering: cart + checkout here POST to /api/public/orders, which re-prices every line
// server-side and re-checks the plan for dine-in. `allowDineIn` (plan) and `table` (the scanned
// table QR, resolved server-side in page.tsx) only decide what to offer here.
//
// At a table, every order joins the table's running tab (orycms/lib/table-sessions.ts): the
// TableBar shows the tab's items + total to everyone at the table, plus "Call waiter" and
// "Request bill", which staff see on the Floor Plan.

import { useEffect, useMemo, useRef, useState } from "react";
import { BellRing, Check, Clock, Globe, ImageOff, MapPin, MessageCircle, Minus, Phone, Plus, Receipt, Search, ShoppingBag, X } from "lucide-react";
import { themeCssVars, useThemeFonts } from "@/components/themes/ThemeRenderer";
import { PlatformCredit } from "@/components/themes/PlatformCredit";
import { BrandMark, contactOf, formatPrice, hoursOf, telHref, whatsappHref } from "@/theme-packages/food-hospitality/cafe-hearth/sections/shared";
import type { MenuBrand } from "@/lib/menu-brand";
import { toPublicMenuItems, type PublicMenuItem, type StorefrontPayload } from "@/lib/public-api";


/** The table this menu was opened from (a table QR code), resolved server-side. */
export interface TableContext {
  label: string;
  /** null for legacy ?table=<label> links — those can order but have no tab actions. */
  qrToken: string | null;
  paused: boolean;
}

interface Tab {
  orderCount: number;
  total: number;
  items: { name: string; quantity: number; amount: number }[];
  billRequested: boolean;
  waiterCalled: boolean;
}

/** Remembered on this device only, so a second round at the table doesn't mean retyping. */
const GUEST_KEY = "orycms-menu-guest";
function loadGuest(): { name: string; phone: string } {
  try {
    const v = JSON.parse(localStorage.getItem(GUEST_KEY) ?? "null");
    return v && typeof v.name === "string" && typeof v.phone === "string" ? v : { name: "", phone: "" };
  } catch {
    return { name: "", phone: "" };
  }
}
function saveGuest(name: string, phone: string) {
  try {
    localStorage.setItem(GUEST_KEY, JSON.stringify({ name, phone }));
  } catch {
    /* private mode — fine */
  }
}

const heading = { fontFamily: "var(--t-font-heading)" } as const;
const accentBtn = {
  backgroundImage: "var(--t-accent-bg)",
  borderRadius: "var(--t-radius-btn)",
  color: "#fff",
} as const;
const slug = (s: string) => `cat-${s.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;

function VegMark({ veg }: { veg: boolean }) {
  return (
    <span
      title={veg ? "Vegetarian" : "Non-vegetarian"}
      className="inline-grid h-3.5 w-3.5 shrink-0 place-items-center rounded-[3px] border-[1.5px]"
      style={{ borderColor: veg ? "#2E7D32" : "#8D4A1F" }}
    >
      <span className="h-1.5 w-1.5 rounded-full" style={{ background: veg ? "#2E7D32" : "#8D4A1F" }} />
    </span>
  );
}

const MENU_POLL_MS = 20_000;

export function PublicMenu({
  brand,
  items: initialItems,
  outletId,
  allowDineIn,
  table,
}: {
  brand: MenuBrand;
  items: PublicMenuItem[];
  outletId: string;
  allowDineIn: boolean;
  table: TableContext | null;
}) {
  const { settings } = brand;
  // A paused QR code can't order to its table — the guest can still browse and order takeaway.
  const tableLabel = table && !table.paused ? table.label : null;
  const [tabVersion, setTabVersion] = useState(0);

  // So an admin's edit (price, availability, a new item) shows up on an already-open customer
  // tab without them reloading — the page itself is server-rendered once per visit, so without
  // this the menu would otherwise be frozen at whatever it looked like when the page loaded.
  const [items, setItems] = useState(initialItems);
  useEffect(() => {
    let cancelled = false;
    const poll = async () => {
      try {
        const res = await fetch(`/api/backend/public/outlets/${outletId}/menu`, { cache: "no-store" });
        const body = (await res.json().catch(() => null)) as { success?: boolean; data?: StorefrontPayload } | null;
        if (!cancelled && body?.success && body.data) setItems(toPublicMenuItems(body.data));
      } catch {
        // Silent — the customer keeps using whatever menu is already loaded; next poll retries.
      }
    };
    const interval = setInterval(poll, MENU_POLL_MS);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [outletId]);
  useThemeFonts([settings.typography.headingFont, settings.typography.bodyFont, settings.typography.accentFont ?? ""]);
  const contact = contactOf(settings);
  const hours = hoursOf(settings);
  const price = (n: number) => formatPrice(settings, n);

  const [query, setQuery] = useState("");
  const [vegOnly, setVegOnly] = useState(false);
  const [activeCat, setActiveCat] = useState<string | null>(null);
  const [cart, setCart] = useState<Record<string, number>>({});
  const [checkoutOpen, setCheckoutOpen] = useState(false);

  // Filter, then group by category in menu order.
  const q = query.trim().toLowerCase();
  const groups = useMemo(() => {
    const map = new Map<string, PublicMenuItem[]>();
    for (const item of items) {
      if (vegOnly && !item.isVeg) continue;
      if (q && !item.name.toLowerCase().includes(q) && !item.tags.some((t) => t.toLowerCase().includes(q))) continue;
      const key = item.categoryName ?? "More";
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(item);
    }
    return Array.from(map.entries());
  }, [items, vegOnly, q]);

  // Highlight the category chip for the section in view.
  const sectionRefs = useRef<Map<string, HTMLElement>>(new Map());
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (visible) setActiveCat(visible.target.getAttribute("data-cat"));
      },
      { rootMargin: "-130px 0px -60% 0px" },
    );
    sectionRefs.current.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [groups]);

  const itemById = useMemo(() => new Map(items.map((i) => [i.id, i])), [items]);
  const cartLines = Object.entries(cart).filter(([, qty]) => qty > 0);
  const cartCount = cartLines.reduce((n, [, qty]) => n + qty, 0);
  const cartTotal = cartLines.reduce((sum, [id, qty]) => sum + (itemById.get(id)?.price ?? 0) * qty, 0);
  const setQty = (id: string, qty: number) => setCart((c) => ({ ...c, [id]: Math.max(0, Math.min(20, qty)) }));

  const mapsHref = contact.address ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(contact.address)}` : null;
  const waHref = whatsappHref(contact.whatsapp || contact.phone, `Hi ${settings.brand.name}!`);

  return (
    <div
      className="min-h-screen"
      style={{
        ...themeCssVars(settings),
        background: "var(--t-background)",
        color: "var(--t-foreground)",
        fontFamily: "var(--t-font-body)",
      }}
    >
      {/* Brand header — compact, so the menu itself starts above the fold */}
      <header className="relative overflow-hidden" style={{ background: "var(--t-dark)", color: "#fff" }}>
        <div className="pointer-events-none absolute inset-0 opacity-20" style={{ backgroundImage: "var(--t-accent-bg)" }} />
        <div className="relative mx-auto flex max-w-[860px] flex-wrap items-center gap-x-4 gap-y-3 px-4 py-4 sm:px-5 sm:py-5">
          {typeof settings.brand.logoImage === "string" && settings.brand.logoImage ? (
            // Wide logos are common — a white tile that keeps the logo's own shape.
            // eslint-disable-next-line @next/next/no-img-element -- base64 business logo
            <img src={settings.brand.logoImage} alt="" className="h-12 w-auto max-w-[96px] shrink-0 rounded-xl bg-white object-contain p-1.5" />
          ) : (
            <BrandMark settings={settings} className="h-12 w-12 bg-white" />
          )}
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-[22px] font-semibold leading-tight sm:text-[26px]" style={heading}>
              {settings.brand.name}
            </h1>
            <p className="truncate text-[12.5px] text-white/70">
              {settings.brand.tagline || "Menu"}
              {hours[0] ? ` · ${hours[0].days ? `${hours[0].days} ` : ""}${hours[0].time}` : ""}
            </p>
          </div>
          <div className="flex w-full gap-1.5 overflow-x-auto text-[12px] [scrollbar-width:none] sm:w-auto">
            {[
              contact.phone && {
                href: telHref(contact.phone) ?? undefined,
                label: "Call",
                Icon: Phone,
                external: false,
              },
              waHref && {
                href: waHref,
                label: "WhatsApp",
                Icon: MessageCircle,
                external: true,
              },
              mapsHref && {
                href: mapsHref,
                label: "Directions",
                Icon: MapPin,
                external: true,
              },
              brand.sitePath && {
                href: brand.sitePath,
                label: "Website",
                Icon: Globe,
                external: false,
              },
            ]
              .filter(
                (
                  a,
                ): a is {
                  href: string | undefined;
                  label: string;
                  Icon: typeof Phone;
                  external: boolean;
                } => !!a,
              )
              .map(({ href, label, Icon, external }) => (
                <a
                  key={label}
                  href={href}
                  {...(external ? { target: "_blank", rel: "noreferrer" } : {})}
                  className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full bg-white/15 px-3 font-medium text-white no-underline hover:bg-white/25"
                >
                  <Icon className="h-3.5 w-3.5" /> {label}
                </a>
              ))}
          </div>
        </div>
      </header>

      {table?.paused && (
        <div className="px-5 py-2.5 text-center text-[13px] font-semibold" style={{ background: "#FEF3C7", color: "#92400E" }}>
          This table&apos;s QR code is paused — please ask a staff member to take your order.
        </div>
      )}
      {tableLabel && <TableBar outletId={outletId} table={table!} price={price} version={tabVersion} />}

      {/* Sticky search + categories */}
      {items.length > 0 && (
        <div
          className="sticky top-0 z-30 border-b backdrop-blur"
          style={{
            borderColor: "var(--t-border)",
            background: "color-mix(in srgb, var(--t-background) 92%, transparent)",
          }}
        >
          <div className="mx-auto max-w-[860px] px-5 pt-3">
            <div className="flex items-center gap-2">
              <label className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2" style={{ color: "var(--t-muted)" }} />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search the menu"
                  className="h-10 w-full rounded-full border bg-transparent pl-9 pr-3 text-[14px] outline-none focus:ring-2"
                  style={{
                    borderColor: "var(--t-border)",
                    ["--tw-ring-color" as string]: "color-mix(in srgb, var(--t-primary) 30%, transparent)",
                  }}
                />
              </label>
              <button
                onClick={() => setVegOnly((v) => !v)}
                className="inline-flex h-10 shrink-0 items-center gap-2 rounded-full border px-3 text-[13px] font-medium"
                style={{
                  borderColor: vegOnly ? "#2E7D32" : "var(--t-border)",
                  color: vegOnly ? "#2E7D32" : "var(--t-foreground)",
                  background: vegOnly ? "#2E7D3214" : "transparent",
                }}
                aria-pressed={vegOnly}
              >
                <VegMark veg /> Veg only
              </button>
            </div>
            <nav className="-mx-5 mt-2.5 flex gap-1.5 overflow-x-auto px-5 pb-3 [scrollbar-width:none]" aria-label="Categories">
              {groups.map(([cat]) => {
                const active = activeCat === cat;
                return (
                  <a
                    key={cat}
                    href={`#${slug(cat)}`}
                    className="shrink-0 rounded-full px-3.5 py-1.5 text-[13px] font-medium transition-colors"
                    style={
                      active
                        ? accentBtn
                        : {
                            background: "var(--t-surface)",
                            color: "var(--t-foreground)",
                            borderRadius: "var(--t-radius-btn)",
                          }
                    }
                  >
                    {cat}
                  </a>
                );
              })}
            </nav>
          </div>
        </div>
      )}

      {/* Menu */}
      <main className="mx-auto max-w-[860px] px-5 pb-32 pt-6">
        {items.length === 0 ? (
          <div className="mx-auto max-w-sm py-16 text-center">
            <div
              className="mx-auto grid h-14 w-14 place-items-center rounded-full"
              style={{
                background: "var(--t-surface)",
                color: "var(--t-primary)",
              }}
            >
              <ShoppingBag className="h-6 w-6" />
            </div>
            <h2 className="mt-4 text-[20px] font-semibold" style={heading}>
              Menu coming soon
            </h2>
            <p className="mt-1.5 text-[14px]" style={{ color: "var(--t-muted)" }}>
              We&apos;re putting our menu together. {contact.phone ? "Call us to order in the meantime." : "Check back soon."}
            </p>
          </div>
        ) : groups.length === 0 ? (
          <p className="py-16 text-center text-[14px]" style={{ color: "var(--t-muted)" }}>
            Nothing matches{q ? ` “${query.trim()}”` : ""}
            {vegOnly ? " in veg" : ""}.{" "}
            <button
              className="font-semibold underline underline-offset-2"
              style={{ color: "var(--t-primary)" }}
              onClick={() => {
                setQuery("");
                setVegOnly(false);
              }}
            >
              Clear filters
            </button>
          </p>
        ) : (
          <div className="space-y-10">
            {groups.map(([cat, catItems]) => (
              <section
                key={cat}
                id={slug(cat)}
                data-cat={cat}
                ref={(el) => {
                  if (el) sectionRefs.current.set(cat, el);
                  else sectionRefs.current.delete(cat);
                }}
                className="scroll-mt-[130px]"
              >
                <h2 className="text-[22px] font-semibold" style={heading}>
                  {cat}
                  <span
                    className="ml-2 align-middle text-[13px] font-normal"
                    style={{
                      color: "var(--t-muted)",
                      fontFamily: "var(--t-font-body)",
                    }}
                  >
                    {catItems.length}
                  </span>
                </h2>
                <div className="mt-3 divide-y" style={{ borderColor: "var(--t-border)" }}>
                  {catItems.map((item) => {
                    const qty = cart[item.id] ?? 0;
                    return (
                      <article key={item.id} className="flex gap-4 py-4" style={{ borderColor: "var(--t-border)" }}>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <VegMark veg={item.isVeg} />
                            {item.tags.slice(0, 2).map((t) => (
                              <span
                                key={t}
                                className="rounded-full px-2 py-0.5 text-[10.5px] font-semibold"
                                style={{
                                  background: "var(--t-surface)",
                                  color: "var(--t-primary)",
                                }}
                              >
                                {t}
                              </span>
                            ))}
                          </div>
                          <h3 className="mt-1.5 text-[16px] font-semibold leading-snug">{item.name}</h3>
                          <div className="mt-0.5 flex items-center gap-2 text-[14px] font-semibold">
                            {price(item.price)}
                            {item.prepTimeMinutes ? (
                              <span className="inline-flex items-center gap-1 text-[12px] font-normal" style={{ color: "var(--t-muted)" }}>
                                <Clock className="h-3 w-3" /> {item.prepTimeMinutes} min
                              </span>
                            ) : null}
                          </div>
                          {item.description && (
                            <div
                              className="rich-text mt-1.5 line-clamp-2 text-[13px] leading-relaxed"
                              style={{ color: "var(--t-muted)" }}
                              // Sanitized on write — orycms/lib/menu-html.ts
                              dangerouslySetInnerHTML={{
                                __html: item.description,
                              }}
                            />
                          )}
                        </div>

                        <div className="relative w-[112px] shrink-0">
                          <div className="grid h-[104px] w-[112px] place-items-center overflow-hidden rounded-2xl" style={{ background: "var(--t-surface)" }}>
                            {item.images[0] ? (
                              // eslint-disable-next-line @next/next/no-img-element -- base64 data URL
                              <img src={item.images[0]} alt={item.name} className="h-full w-full object-cover" loading="lazy" />
                            ) : (
                              <ImageOff className="h-5 w-5" style={{ color: "var(--t-muted)" }} />
                            )}
                          </div>
                          <div className="absolute -bottom-3 left-1/2 -translate-x-1/2">
                            {qty === 0 ? (
                              <button
                                onClick={() => setQty(item.id, 1)}
                                className="inline-flex h-8 items-center gap-1 px-5 text-[13px] font-bold shadow-md"
                                style={accentBtn}
                                aria-label={`Add ${item.name}`}
                              >
                                ADD <Plus className="h-3.5 w-3.5" />
                              </button>
                            ) : (
                              <div className="inline-flex h-8 items-center gap-1 px-1 shadow-md" style={accentBtn}>
                                <button onClick={() => setQty(item.id, qty - 1)} className="grid h-7 w-7 place-items-center" aria-label="Remove one">
                                  <Minus className="h-3.5 w-3.5" />
                                </button>
                                <span className="w-5 text-center text-[13px] font-bold">{qty}</span>
                                <button onClick={() => setQty(item.id, qty + 1)} className="grid h-7 w-7 place-items-center" aria-label="Add one">
                                  <Plus className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        )}
      </main>

      {/* Footer: hours + contact */}
      {(hours.length > 0 || contact.address || contact.phone) && (
        <footer
          className="border-t"
          style={{
            borderColor: "var(--t-border)",
            background: "var(--t-surface)",
          }}
        >
          <div className="mx-auto grid max-w-[860px] gap-6 px-5 py-8 pb-28 text-[13px] sm:grid-cols-2">
            {hours.length > 0 && (
              <div>
                <h3 className="text-[15px] font-semibold" style={heading}>
                  Opening hours
                </h3>
                <ul className="mt-2 space-y-1" style={{ color: "var(--t-muted)" }}>
                  {hours.map((h, i) => (
                    <li key={i} className="flex justify-between gap-4">
                      <span>{h.days}</span>
                      <span>{h.time}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {(contact.address || contact.phone) && (
              <div>
                <h3 className="text-[15px] font-semibold" style={heading}>
                  Find us
                </h3>
                {contact.address && (
                  <p className="mt-2" style={{ color: "var(--t-muted)" }}>
                    {contact.address}
                  </p>
                )}
                {contact.phone && (
                  <a href={telHref(contact.phone) ?? undefined} className="mt-1 inline-block font-semibold" style={{ color: "var(--t-primary)" }}>
                    {contact.phone}
                  </a>
                )}
              </div>
            )}
          </div>
        </footer>
      )}
      <PlatformCredit businessName={settings.brand.name} />

      {/* Cart bar */}
      {cartCount > 0 && !checkoutOpen && (
        <div className="fixed inset-x-0 bottom-0 z-40 p-3 sm:p-4">
          <button
            onClick={() => setCheckoutOpen(true)}
            className="mx-auto flex w-full max-w-[820px] items-center justify-between px-5 py-3.5 text-left shadow-[0_10px_30px_rgba(0,0,0,0.25)]"
            style={accentBtn}
          >
            <span>
              <span className="block text-[12px] font-medium opacity-85">
                {cartCount} item{cartCount > 1 ? "s" : ""}
              </span>
              <span className="text-[16px] font-bold">{price(cartTotal)}</span>
            </span>
            <span className="inline-flex items-center gap-2 text-[14px] font-bold">
              View cart <ShoppingBag className="h-4 w-4" />
            </span>
          </button>
        </div>
      )}

      {checkoutOpen && (
        <Checkout
          outletId={outletId}
          lines={cartLines.map(([id, qty]) => ({ item: itemById.get(id)!, qty })).filter((l) => l.item)}
          total={cartTotal}
          price={price}
          allowDineIn={allowDineIn}
          tableLabel={tableLabel}
          qrToken={table && !table.paused ? table.qrToken : null}
          onQty={setQty}
          onClose={() => setCheckoutOpen(false)}
          onPlaced={() => {
            setCart({});
            setTabVersion((v) => v + 1);
          }}
        />
      )}
    </div>
  );
}

function Checkout({
  outletId,
  lines,
  total,
  price,
  allowDineIn,
  tableLabel,
  qrToken,
  onQty,
  onClose,
  onPlaced,
}: {
  outletId: string;
  lines: { item: PublicMenuItem; qty: number }[];
  total: number;
  price: (n: number) => string;
  allowDineIn: boolean;
  tableLabel: string | null;
  qrToken: string | null;
  onQty: (id: string, qty: number) => void;
  onClose: () => void;
  onPlaced: () => void;
}) {
  const [customerName, setCustomerName] = useState(() => loadGuest().name);
  const [customerPhone, setCustomerPhone] = useState(() => loadGuest().phone);
  // Scanned from a table QR code → dine-in at that table, no choice to make.
  const [orderType, setOrderType] = useState<"takeaway" | "dine-in">(tableLabel ? "dine-in" : "takeaway");
  const [notes, setNotes] = useState("");
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [placed, setPlaced] = useState<{ total: number } | null>(null);

  const field = "h-11 w-full rounded-xl border bg-transparent px-3 text-[14px] outline-none focus:ring-2";
  const fieldStyle = {
    borderColor: "var(--t-border)",
    ["--tw-ring-color" as string]: "color-mix(in srgb, var(--t-primary) 30%, transparent)",
  };

  const place = async () => {
    if (!customerName.trim() || !customerPhone.trim()) return setError("Please add your name and phone number.");
    setError(null);
    setPlacing(true);
    try {
      const res = await fetch(`/api/backend/public/outlets/${outletId}/orders`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName,
          customerPhone,
          orderType: "takeaway",
          qrToken: orderType === "dine-in" ? qrToken : null,
          notes,
          items: lines.map((l) => ({ productId: l.item.id, variantId: l.item.variantId, quantity: l.qty })),
        }),
      });
      const body = (await res.json().catch(() => null)) as {
        success?: boolean;
        data?: { subtotal: string | number };
        error?: { message: string };
      } | null;
      if (!res.ok || !body?.success || !body.data) throw new Error(body?.error?.message ?? "Couldn't place your order.");
      setPlaced({ total: Number(body.data.subtotal) });
      saveGuest(customerName.trim(), customerPhone.trim());
      onPlaced();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't place your order.");
    } finally {
      setPlacing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Your order"
        className="max-h-[92vh] w-full max-w-[460px] overflow-y-auto rounded-t-[28px] p-5 sm:rounded-[28px]"
        style={{
          background: "var(--t-background)",
          color: "var(--t-foreground)",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {placed ? (
          <div className="py-8 text-center">
            <div className="mx-auto grid h-14 w-14 place-items-center rounded-full" style={{ ...accentBtn, borderRadius: 999 }}>
              <Check className="h-7 w-7" />
            </div>
            <h3 className="mt-4 text-[24px] font-semibold" style={heading}>
              Order placed!
            </h3>
            <p className="mt-1.5 text-[14px]" style={{ color: "var(--t-muted)" }}>
              Total {price(placed.total)}. {tableLabel ? `We'll bring it to Table ${tableLabel}.` : "We'll have it ready soon."}
            </p>
            <button onClick={onClose} className="mt-6 h-11 w-full text-[14px] font-bold" style={accentBtn}>
              Back to menu
            </button>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between">
              <h3 className="text-[22px] font-semibold" style={heading}>
                Your order
              </h3>
              <button onClick={onClose} className="grid h-9 w-9 place-items-center rounded-full" style={{ background: "var(--t-surface)" }} aria-label="Close">
                <X className="h-4 w-4" />
              </button>
            </div>

            <ul className="mt-3 divide-y" style={{ borderColor: "var(--t-border)" }}>
              {lines.map(({ item, qty }) => (
                <li key={item.id} className="flex items-center justify-between gap-3 py-2.5" style={{ borderColor: "var(--t-border)" }}>
                  <div className="flex min-w-0 items-center gap-2">
                    <VegMark veg={item.isVeg} />
                    <span className="truncate text-[14px]">{item.name}</span>
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <div className="inline-flex items-center rounded-full border" style={{ borderColor: "var(--t-border)" }}>
                      <button onClick={() => onQty(item.id, qty - 1)} className="grid h-7 w-7 place-items-center" aria-label="Remove one">
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="w-5 text-center text-[13px] font-semibold">{qty}</span>
                      <button onClick={() => onQty(item.id, qty + 1)} className="grid h-7 w-7 place-items-center" aria-label="Add one">
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>
                    <span className="w-16 text-right text-[14px] font-semibold">{price(item.price * qty)}</span>
                  </div>
                </li>
              ))}
            </ul>
            <div className="flex items-center justify-between border-t pt-3 text-[16px] font-bold" style={{ borderColor: "var(--t-border)" }}>
              <span>Total</span>
              <span>{price(total)}</span>
            </div>

            <div className="mt-4 space-y-3">
              {tableLabel ? (
                <div
                  className="rounded-xl px-3 py-2.5 text-[13.5px] font-semibold"
                  style={{
                    background: "var(--t-surface)",
                    color: "var(--t-primary)",
                  }}
                >
                  Dine-in · Table {tableLabel}
                </div>
              ) : allowDineIn ? (
                <div className="grid grid-cols-2 gap-2">
                  {(["takeaway", "dine-in"] as const).map((t) => (
                    <button
                      key={t}
                      onClick={() => setOrderType(t)}
                      className="h-10 border text-[13px] font-semibold capitalize"
                      style={
                        orderType === t
                          ? { ...accentBtn, borderColor: "transparent" }
                          : {
                              borderColor: "var(--t-border)",
                              borderRadius: "var(--t-radius-btn)",
                            }
                      }
                    >
                      {t}
                    </button>
                  ))}
                </div>
              ) : (
                <div className="rounded-xl px-3 py-2.5 text-[13.5px] font-medium" style={{ background: "var(--t-surface)" }}>
                  Takeaway order
                </div>
              )}
              <input
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Your name"
                maxLength={60}
                className={field}
                style={fieldStyle}
              />
              <input
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="Phone (+91…)"
                type="tel"
                maxLength={20}
                className={field}
                style={fieldStyle}
              />
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={2}
                maxLength={500}
                placeholder="Anything for the kitchen? (optional)"
                className={`${field} h-auto py-2.5`}
                style={fieldStyle}
              />
              {error && (
                <p role="alert" className="text-[13px] font-medium text-[#B42318]">
                  {error}
                </p>
              )}
            </div>

            <button
              onClick={place}
              disabled={placing || lines.length === 0}
              className="mt-4 h-12 w-full text-[15px] font-bold disabled:opacity-60"
              style={accentBtn}
            >
              {placing ? "Placing order…" : `Place order · ${price(total)}`}
            </button>
          </>
        )}
      </div>
    </div>
  );
}

/**
 * The table's running tab, shared by everyone at the table: what's been ordered so far and the
 * total, plus "Call waiter" / "Request bill" (flags staff see on the Floor Plan). Only for table
 * QR codes — the token is what proves the guest is at this table.
 */
function TableBar({ outletId, table, price, version }: { outletId: string; table: TableContext; price: (n: number) => string; version: number }) {
  const [tab, setTab] = useState<Tab | null>(null);
  const [open, setOpen] = useState(false);
  const [sending, setSending] = useState<"bill" | "waiter" | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = async () => {
    if (!table.qrToken) return;
    const res = await fetch(`/api/backend/public/qr/${encodeURIComponent(table.qrToken)}/tab`, { cache: "no-store" }).catch(() => null);
    const body = (await res?.json().catch(() => null)) as { success?: boolean; data?: { tab: Tab | null } } | null;
    if (body?.success) setTab(body.data?.tab ?? null);
  };

  useEffect(() => {
    void load();
    // Others at the table may order from their own phones — keep the tab current.
    const interval = setInterval(() => void load(), 20_000);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [version]);

  const call = async (kind: "bill" | "waiter") => {
    setSending(kind);
    setNotice(null);
    try {
      const res = await fetch(`/api/backend/public/qr/${encodeURIComponent(table.qrToken ?? "")}/requests`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind }),
      });
      const body = (await res.json().catch(() => null)) as { success?: boolean; error?: { message?: string } } | null;
      if (!res.ok || !body?.success) throw new Error(body?.error?.message ?? "Couldn't reach the staff — please wave to someone.");
      setNotice(kind === "bill" ? "Bill requested — someone will be right over." : "A waiter is on the way.");
      void load();
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "Couldn't reach the staff.");
    } finally {
      setSending(null);
    }
  };

  const pill = "inline-flex h-9 items-center gap-1.5 px-3 text-[12.5px] font-semibold disabled:opacity-60";
  return (
    <div style={{ background: "var(--t-surface)" }}>
      <div className="mx-auto flex max-w-[860px] flex-wrap items-center gap-2 px-4 py-2.5 sm:px-5">
        <div className="mr-auto min-w-0">
          <div className="text-[14px] font-semibold" style={{ color: "var(--t-primary)" }}>
            Table {table.label}
          </div>
          <div className="text-[12px]" style={{ color: "var(--t-muted)" }}>
            {tab ? `${tab.orderCount} order${tab.orderCount === 1 ? "" : "s"} · ${price(tab.total)} so far` : "Order here — we'll bring it to your table"}
          </div>
        </div>
        {table.qrToken && tab && (
          <>
            <button onClick={() => setOpen(true)} className={pill} style={{ border: "1px solid var(--t-border)", borderRadius: "var(--t-radius-btn)" }}>
              <Receipt className="h-3.5 w-3.5" /> View bill
            </button>
            <button
              onClick={() => call("waiter")}
              disabled={!!sending || tab.waiterCalled}
              className={pill}
              style={{ border: "1px solid var(--t-border)", borderRadius: "var(--t-radius-btn)" }}
            >
              <BellRing className="h-3.5 w-3.5" /> {tab.waiterCalled ? "Waiter called" : "Call waiter"}
            </button>
            <button onClick={() => call("bill")} disabled={!!sending || tab.billRequested} className={pill} style={accentBtn}>
              <Receipt className="h-3.5 w-3.5" /> {tab.billRequested ? "Bill requested" : "Request bill"}
            </button>
          </>
        )}
      </div>
      {notice && (
        <div className="mx-auto max-w-[860px] px-4 pb-2.5 text-[12.5px] font-medium sm:px-5" style={{ color: "var(--t-primary)" }}>
          {notice}
        </div>
      )}

      {open && tab && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center" onClick={() => setOpen(false)}>
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Table ${table.label} bill`}
            className="max-h-[85vh] w-full max-w-[440px] overflow-y-auto rounded-t-[28px] p-5 sm:rounded-[28px]"
            style={{ background: "var(--t-background)", color: "var(--t-foreground)" }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-[22px] font-semibold" style={heading}>
                Table {table.label}
              </h3>
              <button onClick={() => setOpen(false)} className="grid h-9 w-9 place-items-center rounded-full" style={{ background: "var(--t-surface)" }} aria-label="Close">
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-[12.5px]" style={{ color: "var(--t-muted)" }}>
              Everything ordered at this table so far
            </p>
            <ul className="mt-3 divide-y" style={{ borderColor: "var(--t-border)" }}>
              {tab.items.map((i) => (
                <li key={i.name} className="flex justify-between gap-3 py-2 text-[14px]" style={{ borderColor: "var(--t-border)" }}>
                  <span>
                    {i.quantity}× {i.name}
                  </span>
                  <span className="font-semibold">{price(i.amount)}</span>
                </li>
              ))}
            </ul>
            <div className="mt-2 flex justify-between border-t pt-3 text-[17px] font-bold" style={{ borderColor: "var(--t-border)" }}>
              <span>Total</span>
              <span>{price(tab.total)}</span>
            </div>
            <button
              onClick={() => call("bill")}
              disabled={!!sending || tab.billRequested}
              className="mt-4 h-12 w-full text-[15px] font-bold disabled:opacity-60"
              style={accentBtn}
            >
              {tab.billRequested ? "Bill requested — on its way" : "Request bill"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// Server-side reads of the one backend's PUBLIC storefront endpoints (no session), for the
// customer-facing pages (app/site/[slug], app/menu/[outletId]). Browser code uses the same
// endpoints through the same-origin /api/backend proxy instead.

import type { MenuItem } from "./menu-types";

const BACKEND_URL = process.env.BACKEND_URL ?? "http://localhost:3010";

export interface PublicProduct {
  id: string;
  categoryId: string | null;
  name: string;
  description: string | null;
  images: string[];
  basePrice: string | number;
  discountPrice: string | number | null;
  isVeg: boolean;
  foodType: string | null;
  tags: string[];
  prepTimeMinutes: number | null;
  variants: { id: string; label: string; price: string | number }[];
}

export interface StorefrontPayload {
  outlet: {
    id: string;
    tenantId: string;
    businessName: string;
    name: string;
    address: string | null;
    city: string | null;
    state: string | null;
    pincode: string | null;
    phone: string | null;
    businessEmail: string | null;
    businessHours: string | null;
    logoUrl: string | null;
    currency: string;
    themeId: string | null;
    storefrontSlug: string | null;
  };
  categories: { id: string; name: string; sortOrder: number }[];
  products: PublicProduct[];
}

export type PublicMenuItem = Omit<MenuItem, "ingredients"> & { variantId: string | null };

async function get<T>(path: string): Promise<T | null> {
  const res = await fetch(`${BACKEND_URL}${path}`, { cache: "no-store" }).catch(() => null);
  if (!res || !res.ok) return null;
  const body = (await res.json().catch(() => null)) as { success?: boolean; data?: T } | null;
  return body?.success && body.data ? body.data : null;
}

export const getPublicSite = (slug: string) => get<StorefrontPayload>(`/public/sites/${encodeURIComponent(slug)}`);
export const getPublicMenu = (outletId: string) => get<StorefrontPayload>(`/public/outlets/${encodeURIComponent(outletId)}/menu`);
export const resolvePublicQr = (token: string) =>
  get<{ outletId: string; table: { id: string; label: string; name: string | null } }>(`/public/qr/${encodeURIComponent(token)}`);

/** Backend products → the menu-item shape the public menu + themes render. Variant products
 * order their first (default) variant at that variant's price. */
export function toPublicMenuItems(payload: StorefrontPayload): PublicMenuItem[] {
  const catName = new Map(payload.categories.map((c) => [c.id, c.name]));
  return payload.products.map((p) => {
    const variant = p.variants[0] ?? null;
    const price = Number(variant ? variant.price : (p.discountPrice ?? p.basePrice));
    return {
      id: p.id,
      categoryId: p.categoryId,
      categoryName: p.categoryId ? (catName.get(p.categoryId) ?? null) : null,
      name: variant && p.variants.length > 1 ? `${p.name} (${variant.label})` : p.name,
      description: p.description ?? "",
      price,
      images: p.images,
      tags: p.tags,
      prepTimeMinutes: p.prepTimeMinutes,
      isVeg: p.foodType ? p.foodType === "veg" || p.foodType === "vegan" : p.isVeg,
      isAvailable: true,
      variantId: variant?.id ?? null,
    };
  });
}

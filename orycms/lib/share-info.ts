import { contactOf } from "@/theme-packages/food-hospitality/cafe-hearth/sections/shared";
import { backendApi } from "./backend-api";
import { getMenuBrand } from "./menu-brand";
import type { StorefrontPayload } from "./public-api";
import type { QrBrand } from "./qr-print";
import { defaultOutlet } from "./theme-plans";

// What the admin "Share menu" dialog and table-QR printing need: the outlet's public menu link
// plus its brand, so the QR card and poster match the menu customers land on. Built from the same
// public payload the menu page itself renders, so the two can't disagree.
export async function getShareInfo(): Promise<QrBrand> {
  const outlet = await defaultOutlet();
  if (!outlet) throw new Error("No outlet found for this restaurant.");
  const payload = await backendApi<StorefrontPayload>(`/public/outlets/${outlet.id}/menu`);
  const brand = getMenuBrand(payload);
  const s = brand?.settings;
  return {
    menuPath: `/menu/${outlet.id}`,
    sitePath: brand?.sitePath ?? null,
    businessName: s?.brand.name ?? payload.outlet.businessName,
    tagline: s?.brand.tagline ?? "",
    logo: typeof s?.brand.logoImage === "string" ? s.brand.logoImage : null,
    logoText: s?.brand.logoText ?? "",
    colors: { primary: s?.colors.primary ?? "#111111", dark: s?.colors.dark ?? s?.colors.foreground ?? "#111111", surface: s?.colors.surface ?? "#f5f5f5" },
    headingFont: s?.typography.headingFont ?? null,
    phone: s ? (contactOf(s).phone ?? null) : null,
  };
}

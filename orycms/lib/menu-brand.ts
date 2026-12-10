import { resolveStorefront } from "./storefront-config";
import { getSiteByTenant } from "./storefront";
import { cacheGet, cacheSet, menuBrandCacheKey as brandCacheKey } from "./cache";
import type { ThemeSettings } from "@/themes";

// The public menu (app/menu/[tenantId]) and the admin "Share menu" dialog wear the restaurant's
// own OryCMS theme: same colours, fonts, logo, hours and contact as its website. Resolved through
// resolveStorefront so the two can never disagree; a tenant who hasn't picked a theme yet gets
// Hearth's defaults with their own business details on top.

const FALLBACK_THEME = "cafe-hearth";
const TTL_SECONDS = 60;

export interface MenuBrand {
  settings: ThemeSettings;
  /** The tenant's live website, for a "Visit our website" link — null until it's generated. */
  sitePath: string | null;
}

export async function getMenuBrand(tenantId: string): Promise<MenuBrand | null> {
  const cached = await cacheGet<MenuBrand>(brandCacheKey(tenantId));
  if (cached) return cached;

  const site = await getSiteByTenant(tenantId).catch(() => null);
  const storefront = await resolveStorefront(tenantId, site?.themeId ?? FALLBACK_THEME).catch(() => null);
  if (!storefront) return null;

  // Only what the menu page needs — not the whole page/section config or the menu itself.
  const { menu: _menu, ...settings } = storefront.config.settings as ThemeSettings & { menu?: unknown };
  const brand: MenuBrand = {
    settings: settings as ThemeSettings,
    sitePath: site?.status === "ready" ? `/site/${site.slug}` : null,
  };
  // Short TTL so a business-profile or menu edit shows up on the menu page quickly.
  await cacheSet(brandCacheKey(tenantId), brand, TTL_SECONDS);
  return brand;
}

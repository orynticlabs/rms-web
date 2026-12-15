import { resolveStorefront } from "./storefront-config";
import type { StorefrontPayload } from "./public-api";
import type { ThemeSettings } from "@/themes";

// The public menu (app/menu/[outletId]) and the admin "Share menu" dialog wear the restaurant's
// own theme: same colours, fonts, logo, hours and contact as its website. Resolved through
// resolveStorefront so the two can never disagree; an outlet that hasn't picked a theme yet gets
// Hearth's defaults with its own business details on top.

const FALLBACK_THEME = "cafe-hearth";

export interface MenuBrand {
  settings: ThemeSettings;
  /** The outlet's live website, for a "Visit our website" link — null until it's generated. */
  sitePath: string | null;
}

export function getMenuBrand(payload: StorefrontPayload): MenuBrand | null {
  const storefront = resolveStorefront(payload, FALLBACK_THEME);
  if (!storefront) return null;
  // Only what the menu page needs — not the whole page/section config or the menu itself.
  const { menu: _menu, ...settings } = storefront.config.settings as ThemeSettings & { menu?: unknown };
  return {
    settings: settings as ThemeSettings,
    sitePath: payload.outlet.storefrontSlug ? `/site/${payload.outlet.storefrontSlug}` : null,
  };
}

// Static, typed theme registry — installed from OryCMS (orynticlabs-web), trimmed to the
// Food & Hospitality packages relevant to this product. Mirrors ../../orynticlabs-web/orycms/themes/theme.registry.ts.
//
// Only React components compiled into this app can render. A theme package is "installed" by
// adding it under orycms/theme-packages/ and listing it below.

import * as cafeHearth from "@/theme-packages/food-hospitality/cafe-hearth";
import * as cafeBloom from "@/theme-packages/food-hospitality/cafe-bloom";
import * as restroNoir from "@/theme-packages/food-hospitality/restro-noir";
import * as brunchClub from "@/theme-packages/food-hospitality/brunch-club";
import * as sugarBloom from "@/theme-packages/food-hospitality/sugar-bloom";
import * as stackHouse from "@/theme-packages/food-hospitality/stack-house";
import * as fornoNapoli from "@/theme-packages/food-hospitality/forno-napoli";
import * as chaiAdda from "@/theme-packages/food-hospitality/chai-adda";
import * as masalaJunction from "@/theme-packages/food-hospitality/masala-junction";
import * as wokStreet from "@/theme-packages/food-hospitality/wok-street";
import * as greenBowl from "@/theme-packages/food-hospitality/green-bowl";
import * as scoopShop from "@/theme-packages/food-hospitality/scoop-shop";
import * as dailyGrind from "@/theme-packages/food-hospitality/daily-grind";
import * as smokeEmber from "@/theme-packages/food-hospitality/smoke-ember";
import type { RegisteredTheme, ThemeComponentRegistry, ThemeConfig, ThemeManifest } from "./theme.types";

interface ThemePackage {
  manifest: ThemeManifest;
  config: ThemeConfig;
  components: ThemeComponentRegistry;
}

export const THEME_PACKAGES: ThemePackage[] = [
  cafeHearth,
  cafeBloom,
  restroNoir,
  brunchClub,
  sugarBloom,
  stackHouse,
  fornoNapoli,
  chaiAdda,
  masalaJunction,
  wokStreet,
  greenBowl,
  scoopShop,
  dailyGrind,
  smokeEmber,
];

/** Approved section components, keyed by the manifest's `componentRegistry`. */
// Variants (e.g. Café Bloom reusing Café Hearth sections) reuse another package's registry,
// so first registration wins.
export const COMPONENT_REGISTRIES: Record<string, ThemeComponentRegistry> = Object.fromEntries(
  [...THEME_PACKAGES].reverse().map((p) => [p.manifest.componentRegistry, p.components]),
);

/**
 * Is `themeId` (a manifest `id`, e.g. "chai-adda") actually renderable in this build? NOT the
 * same check as `COMPONENT_REGISTRIES[themeId]` — every Café Studio theme shares one
 * `componentRegistry` ("cafe-studio") distinct from its own `id`, so indexing COMPONENT_REGISTRIES
 * directly by a theme's `id` silently returns undefined for every one of them except the handful
 * where `id` happens to equal `componentRegistry`. Resolve the manifest by `id` first, then check
 * ITS componentRegistry.
 */
export function isThemeInstalled(themeId: string): boolean {
  const pkg = THEME_PACKAGES.find((p) => p.manifest.id === themeId);
  return !!pkg && !!COMPONENT_REGISTRIES[pkg.manifest.componentRegistry];
}

export function packageThemes(): RegisteredTheme[] {
  return THEME_PACKAGES.map((p) => ({
    manifest: p.manifest,
    config: p.config,
    source: "package",
    registeredAt: "2026-10-30T00:00:00.000Z",
    updatedAt: "2026-10-30T00:00:00.000Z",
  }));
}

/**
 * Configuration to render a theme with: its own (stored with its version), or for a registered
 * manifest without one, the package configuration of the component registry it reuses.
 */
export function resolveThemeConfig(theme: RegisteredTheme): ThemeConfig | null {
  if (theme.config) return theme.config;
  const base = THEME_PACKAGES.find((p) => p.manifest.componentRegistry === theme.manifest.componentRegistry)?.config;
  return base ? { ...base, themeId: theme.manifest.id } : null;
}

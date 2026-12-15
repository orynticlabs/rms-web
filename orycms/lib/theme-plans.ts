import { getSiteByTenant } from "./storefront";
import { THEME_PACKAGES } from "@/themes";

// The admin "Website Themes" library — every installed theme package, with the tenant's
// currently selected one marked. Theme plan assignment (which used to come from OryCMS's Theme
// Hub on the shared Neon DB) and the catalog theme studio (where selection used to happen) are
// both gone: every installed theme is available to every tenant, and selection happens locally
// via orycms/lib/storefront.ts#selectTheme.

export interface ThemeLibraryEntry {
  themeId: string;
  name: string;
  description: string;
  current: boolean;
}

export interface ThemeLibrary {
  themes: ThemeLibraryEntry[];
  /** True once this tenant's public URL has been successfully generated
   * (storefront_sites.status === "ready") — theme selection is locked to `current` at that point.
   * Mirrors the same check POST /api/themes/select enforces server-side; this is just so the UI
   * can show "Locked"/explain why without guessing. */
  locked: boolean;
}

export async function getThemeLibrary(tenantId: string): Promise<ThemeLibrary> {
  const site = await getSiteByTenant(tenantId).catch(() => null);
  const themes = THEME_PACKAGES.map(({ manifest }): ThemeLibraryEntry => ({
    themeId: manifest.id,
    name: manifest.name,
    description: manifest.description,
    current: site?.themeId === manifest.id,
  }));
  return { themes, locked: site?.status === "ready" };
}

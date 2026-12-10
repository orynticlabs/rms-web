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
}

export async function getThemeLibrary(userId: string): Promise<ThemeLibrary> {
  const site = await getSiteByTenant(userId).catch(() => null);
  const themes = THEME_PACKAGES.map(({ manifest }): ThemeLibraryEntry => ({
    themeId: manifest.id,
    name: manifest.name,
    description: manifest.description,
    current: site?.themeId === manifest.id,
  }));
  return { themes };
}

import { THEME_PACKAGES } from "@/themes";
import { listOutlets, selectTheme, type Outlet } from "./pos-api";

// The admin "Website Themes" library — every installed theme package (shipped with this app),
// with the outlet's currently selected one marked. Selection + the lock live on the outlet in the
// one backend (POST /outlets/:id/theme returns 409 THEME_LOCKED once the public URL exists).

export interface ThemeLibraryEntry {
  themeId: string;
  name: string;
  description: string;
  current: boolean;
}

export interface ThemeLibrary {
  outletId: string | null;
  themes: ThemeLibraryEntry[];
  /** True once the outlet's public URL has been generated (storefrontStatus "ready"). */
  locked: boolean;
}

export const defaultOutlet = async (): Promise<Outlet | null> => {
  const outlets = await listOutlets();
  return outlets.find((o) => o.isDefault) ?? outlets[0] ?? null;
};

export async function getThemeLibrary(): Promise<ThemeLibrary> {
  const outlet = await defaultOutlet();
  const themes = THEME_PACKAGES.map(({ manifest }): ThemeLibraryEntry => ({
    themeId: manifest.id,
    name: manifest.name,
    description: manifest.description,
    current: outlet?.themeId === manifest.id,
  }));
  return { outletId: outlet?.id ?? null, themes, locked: outlet?.storefrontStatus === "ready" && Boolean(outlet.storefrontSlug) };
}

export async function chooseTheme(themeId: string): Promise<void> {
  const outlet = await defaultOutlet();
  if (!outlet) throw new Error("No outlet found for this restaurant.");
  await selectTheme(outlet.id, themeId);
}

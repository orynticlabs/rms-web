import { requireUser, ok } from "@/lib/api";
import { getMenuBrand } from "@/lib/menu-brand";
import { contactOf } from "@/theme-packages/food-hospitality/cafe-hearth/sections/shared";

// What the admin "Share menu" dialog needs: the public menu link plus the restaurant's brand,
// so the QR card and printable poster match the menu customers land on.
export async function GET() {
  const gate = await requireUser();
  if (gate.error) return gate.error;
  const brand = await getMenuBrand(gate.user.id);
  const s = brand?.settings;
  return ok({
    menuPath: `/menu/${gate.user.id}`,
    sitePath: brand?.sitePath ?? null,
    businessName: s?.brand.name ?? "Our menu",
    tagline: s?.brand.tagline ?? "",
    logo: typeof s?.brand.logoImage === "string" ? s.brand.logoImage : null,
    logoText: s?.brand.logoText ?? "",
    colors: { primary: s?.colors.primary ?? "#111111", dark: s?.colors.dark ?? s?.colors.foreground ?? "#111111", surface: s?.colors.surface ?? "#f5f5f5" },
    headingFont: s?.typography.headingFont ?? null,
    phone: s ? (contactOf(s).phone ?? null) : null,
  });
}

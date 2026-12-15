// Menu item shapes shared by the public menu and the website themes (pure types + mapping).

export interface MenuItemIngredient {
  ingredientId: string;
  name: string;
  unit: string;
  quantity: number;
}

export interface MenuItem {
  id: string;
  categoryId: string | null;
  categoryName: string | null;
  name: string;
  /** Sanitized HTML from orycms/components/ui/rich-text-editor.tsx — see menu-html.ts. */
  description: string;
  price: number;
  /** Base64 data URLs — same storage approach as the business profile logo. First is the cover image. */
  images: string[];
  tags: string[];
  prepTimeMinutes: number | null;
  isVeg: boolean;
  isAvailable: boolean;
  ingredients: MenuItemIngredient[];
}

export interface ThemeMenuItem {
  name: string;
  category: string;
  description?: string;
  price: number;
  image: string;
  diet: "Veg" | "Non-veg";
  badge?: string;
  featured?: boolean;
}

const FEATURED_TAG_RE = /bestseller|featured|chef'?s?\s*special/i;

export function toThemeMenuItems(items: Omit<MenuItem, "ingredients">[]): ThemeMenuItem[] {
  return items.map((item) => ({
    name: item.name,
    category: item.categoryName ?? "Menu",
    description: item.description.replace(/<[^>]+>/g, "").trim() || undefined,
    price: item.price,
    image: item.images[0] ?? "",
    diet: item.isVeg ? "Veg" : "Non-veg",
    badge: item.tags[0],
    featured: item.tags.some((t) => FEATURED_TAG_RE.test(t)),
  }));
}

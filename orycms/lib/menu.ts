import type { PoolClient } from "pg";
import { withTenant } from "./tenant-db";
import { sanitizeMenuDescription } from "./menu-html";
import { cacheDel, publicMenuCacheKey } from "./cache";

// restaurant_cafe_management_os.{menu_categories,menu_items,menu_item_ingredients} — see
// scripts/migrations/002_menu_and_inventory.sql, 003_menu_item_media_and_tags.sql, and
// AGENTS.md "Per-product schema + RLS".

export interface MenuCategory {
  id: string;
  name: string;
  sortOrder: number;
}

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

export interface MenuItemInput {
  id?: string;
  categoryId: string | null;
  name: string;
  description: string;
  price: number;
  images: string[];
  tags: string[];
  prepTimeMinutes: number | null;
  isVeg: boolean;
  isAvailable: boolean;
  ingredients: { ingredientId: string; quantity: number }[];
}

export async function listCategories(tenantId: string): Promise<MenuCategory[]> {
  return withTenant(tenantId, async (client) => {
    const res = await client.query(
      `SELECT id, name, sort_order AS "sortOrder"
         FROM restaurant_cafe_management_os.menu_categories
        WHERE tenant_id = $1
        ORDER BY sort_order, name`,
      [tenantId],
    );
    return res.rows;
  });
}

export async function upsertCategory(tenantId: string, input: { id?: string; name: string; sortOrder: number }): Promise<MenuCategory> {
  return withTenant(tenantId, async (client) => {
    const res = input.id
      ? await client.query(
          `UPDATE restaurant_cafe_management_os.menu_categories
              SET name = $2, sort_order = $3, updated_at = now()
            WHERE id = $1 AND tenant_id = $4
          RETURNING id, name, sort_order AS "sortOrder"`,
          [input.id, input.name.trim(), input.sortOrder, tenantId],
        )
      : await client.query(
          `INSERT INTO restaurant_cafe_management_os.menu_categories (tenant_id, name, sort_order)
           VALUES ($1, $2, $3)
           RETURNING id, name, sort_order AS "sortOrder"`,
          [tenantId, input.name.trim(), input.sortOrder],
        );
    await cacheDel(publicMenuCacheKey(tenantId));
    return res.rows[0];
  });
}

export async function deleteCategory(tenantId: string, id: string): Promise<void> {
  await withTenant(tenantId, (client) =>
    client.query(`DELETE FROM restaurant_cafe_management_os.menu_categories WHERE id = $1 AND tenant_id = $2`, [id, tenantId]),
  );
  await cacheDel(publicMenuCacheKey(tenantId));
}

const ITEM_SELECT = `
  SELECT mi.id, mi.category_id AS "categoryId", mc.name AS "categoryName", mi.name, mi.description,
         mi.price::float AS price, mi.images, mi.tags, mi.prep_time_minutes AS "prepTimeMinutes",
         mi.is_veg AS "isVeg", mi.is_available AS "isAvailable",
         COALESCE(
           (SELECT json_agg(json_build_object('ingredientId', i.id, 'name', i.name, 'unit', i.unit, 'quantity', mii.quantity::float))
              FROM restaurant_cafe_management_os.menu_item_ingredients mii
              JOIN restaurant_cafe_management_os.ingredients i ON i.id = mii.ingredient_id
             WHERE mii.menu_item_id = mi.id),
           '[]'
         ) AS ingredients
    FROM restaurant_cafe_management_os.menu_items mi
    LEFT JOIN restaurant_cafe_management_os.menu_categories mc ON mc.id = mi.category_id
`;

export async function listMenuItems(tenantId: string): Promise<MenuItem[]> {
  return withTenant(tenantId, async (client) => {
    const res = await client.query(`${ITEM_SELECT} WHERE mi.tenant_id = $1 ORDER BY mc.sort_order NULLS LAST, mi.name`, [tenantId]);
    return res.rows;
  });
}

export async function getMenuItem(tenantId: string, id: string): Promise<MenuItem | null> {
  return withTenant(tenantId, async (client) => {
    const res = await client.query(`${ITEM_SELECT} WHERE mi.id = $1 AND mi.tenant_id = $2`, [id, tenantId]);
    return res.rows[0] ?? null;
  });
}

/** Only available items — what the public menu (app/menu/[tenantId]) renders. No ingredients. */
export async function listPublicMenuItems(tenantId: string): Promise<Omit<MenuItem, "ingredients">[]> {
  return withTenant(tenantId, async (client) => {
    const res = await client.query(
      `SELECT mi.id, mi.category_id AS "categoryId", mc.name AS "categoryName", mi.name, mi.description,
              mi.price::float AS price, mi.images, mi.tags, mi.prep_time_minutes AS "prepTimeMinutes",
              mi.is_veg AS "isVeg", mi.is_available AS "isAvailable"
         FROM restaurant_cafe_management_os.menu_items mi
         LEFT JOIN restaurant_cafe_management_os.menu_categories mc ON mc.id = mi.category_id
        WHERE mi.tenant_id = $1 AND mi.is_available = true
        ORDER BY mc.sort_order NULLS LAST, mi.name`,
      [tenantId],
    );
    return res.rows;
  });
}

async function replaceIngredients(client: PoolClient, tenantId: string, menuItemId: string, ingredients: { ingredientId: string; quantity: number }[]) {
  await client.query(`DELETE FROM restaurant_cafe_management_os.menu_item_ingredients WHERE menu_item_id = $1 AND tenant_id = $2`, [menuItemId, tenantId]);
  for (const ing of ingredients) {
    if (!ing.ingredientId || !(ing.quantity > 0)) continue;
    await client.query(
      `INSERT INTO restaurant_cafe_management_os.menu_item_ingredients (tenant_id, menu_item_id, ingredient_id, quantity) VALUES ($1,$2,$3,$4)`,
      [tenantId, menuItemId, ing.ingredientId, ing.quantity],
    );
  }
}

export async function upsertMenuItem(tenantId: string, input: MenuItemInput): Promise<MenuItem> {
  return withTenant(tenantId, async (client) => {
    // Sanitized here, not in the route handler, so every write path (including future ones)
    // gets it for free — see menu-html.ts for why this can't be skipped.
    const description = sanitizeMenuDescription(input.description);
    const row = input.id
      ? (
          await client.query(
            `UPDATE restaurant_cafe_management_os.menu_items
                SET category_id = $2, name = $3, description = $4, price = $5, images = $6,
                    tags = $7, prep_time_minutes = $8, is_veg = $9, is_available = $10, updated_at = now()
              WHERE id = $1 AND tenant_id = $11
            RETURNING id`,
            [input.id, input.categoryId, input.name.trim(), description, input.price, input.images, input.tags, input.prepTimeMinutes, input.isVeg, input.isAvailable, tenantId],
          )
        ).rows[0]
      : (
          await client.query(
            `INSERT INTO restaurant_cafe_management_os.menu_items
               (tenant_id, category_id, name, description, price, images, tags, prep_time_minutes, is_veg, is_available)
             VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
             RETURNING id`,
            [tenantId, input.categoryId, input.name.trim(), description, input.price, input.images, input.tags, input.prepTimeMinutes, input.isVeg, input.isAvailable],
          )
        ).rows[0];

    await replaceIngredients(client, tenantId, row.id, input.ingredients);

    const res = await client.query(`${ITEM_SELECT} WHERE mi.id = $1 AND mi.tenant_id = $2`, [row.id, tenantId]);
    return res.rows[0];
  }).then(async (item) => {
    await cacheDel(publicMenuCacheKey(tenantId));
    return item;
  });
}

export async function deleteMenuItem(tenantId: string, id: string): Promise<void> {
  await withTenant(tenantId, (client) => client.query(`DELETE FROM restaurant_cafe_management_os.menu_items WHERE id = $1 AND tenant_id = $2`, [id, tenantId]));
  await cacheDel(publicMenuCacheKey(tenantId));
}

/** The one-click toggle the admin list uses — no dialog/page in between. */
export async function setMenuItemAvailability(tenantId: string, id: string, isAvailable: boolean): Promise<void> {
  await withTenant(tenantId, (client) =>
    client.query(`UPDATE restaurant_cafe_management_os.menu_items SET is_available = $3, updated_at = now() WHERE id = $1 AND tenant_id = $2`, [
      id,
      tenantId,
      isAvailable,
    ]),
  );
  await cacheDel(publicMenuCacheKey(tenantId));
}

/** Theme-content shape every installed food-hospitality theme's MenuGrid/menu page reads from
 * `config.settings.menu` (see orycms/theme-packages/food-hospitality/cafe-hearth/sections/shared.tsx
 * — _studio-based themes import that exact same contract, so this one mapping covers all 14
 * installed themes). Used by app/site/[slug] to make the themed storefront show the real,
 * live menu instead of static theme-editor copy — see AGENTS.md "Orders & live menu sync". */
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

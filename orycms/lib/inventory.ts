import type { PoolClient } from "pg";
import { withTenant } from "./tenant-db";

// restaurant_cafe_management_os.{ingredient_categories,ingredients,stock_movements} — see
// scripts/migrations/002_menu_and_inventory.sql and 020_ingredient_categories_and_stock.sql, and
// AGENTS.md "Per-product schema + RLS". The ingredient master menu items' recipes
// (orycms/lib/menu.ts) link against. Stock is real-time: orycms/lib/orders.ts calls
// deductStockWith/restockWith inside the SAME transaction as placing/cancelling an order, so a
// recipe's ingredients are taken out of stock (or given back) the instant an order moves, not
// only when someone edits the ingredient by hand.

export interface IngredientCategory {
  id: string;
  name: string;
  sortOrder: number;
}

export interface Ingredient {
  id: string;
  name: string;
  unit: string;
  stockQuantity: number;
  minStockQuantity: number;
  categoryId: string | null;
  categoryName: string | null;
}

export interface IngredientInput {
  id?: string;
  name: string;
  unit: string;
  stockQuantity: number;
  minStockQuantity: number;
  categoryId: string | null;
}

export async function listIngredientCategories(tenantId: string): Promise<IngredientCategory[]> {
  return withTenant(tenantId, async (client) => {
    const res = await client.query(
      `SELECT id, name, sort_order AS "sortOrder"
         FROM restaurant_cafe_management_os.ingredient_categories
        WHERE tenant_id = $1
        ORDER BY sort_order, name`,
      [tenantId],
    );
    return res.rows;
  });
}

export async function upsertIngredientCategory(tenantId: string, input: { id?: string; name: string; sortOrder: number }): Promise<IngredientCategory> {
  return withTenant(tenantId, async (client) => {
    const res = input.id
      ? await client.query(
          `UPDATE restaurant_cafe_management_os.ingredient_categories
              SET name = $2, sort_order = $3, updated_at = now()
            WHERE id = $1 AND tenant_id = $4
          RETURNING id, name, sort_order AS "sortOrder"`,
          [input.id, input.name.trim(), input.sortOrder, tenantId],
        )
      : await client.query(
          `INSERT INTO restaurant_cafe_management_os.ingredient_categories (tenant_id, name, sort_order)
           VALUES ($1, $2, $3)
           RETURNING id, name, sort_order AS "sortOrder"`,
          [tenantId, input.name.trim(), input.sortOrder],
        );
    return res.rows[0];
  });
}

export async function deleteIngredientCategory(tenantId: string, id: string): Promise<void> {
  await withTenant(tenantId, (client) =>
    client.query(`DELETE FROM restaurant_cafe_management_os.ingredient_categories WHERE id = $1 AND tenant_id = $2`, [id, tenantId]),
  );
}

const SELECT = `
  SELECT i.id, i.name, i.unit, i.stock_quantity::float AS "stockQuantity", i.min_stock_quantity::float AS "minStockQuantity",
         i.category_id AS "categoryId", c.name AS "categoryName"
    FROM restaurant_cafe_management_os.ingredients i
    LEFT JOIN restaurant_cafe_management_os.ingredient_categories c ON c.id = i.category_id
`;

export async function listIngredients(tenantId: string): Promise<Ingredient[]> {
  return withTenant(tenantId, async (client) => {
    const res = await client.query(`${SELECT} WHERE i.tenant_id = $1 ORDER BY c.sort_order NULLS LAST, i.name`, [tenantId]);
    return res.rows;
  });
}

export async function upsertIngredient(tenantId: string, input: IngredientInput): Promise<Ingredient> {
  return withTenant(tenantId, async (client) => {
    const res = input.id
      ? await client.query(
          `UPDATE restaurant_cafe_management_os.ingredients
              SET name = $2, unit = $3, stock_quantity = $4, min_stock_quantity = $5, category_id = $6, updated_at = now()
            WHERE id = $1 AND tenant_id = $7
          RETURNING id`,
          [input.id, input.name.trim(), input.unit.trim() || "pcs", input.stockQuantity, input.minStockQuantity, input.categoryId, tenantId],
        )
      : await client.query(
          `INSERT INTO restaurant_cafe_management_os.ingredients (tenant_id, name, unit, stock_quantity, min_stock_quantity, category_id)
           VALUES ($1,$2,$3,$4,$5,$6)
           RETURNING id`,
          [tenantId, input.name.trim(), input.unit.trim() || "pcs", input.stockQuantity, input.minStockQuantity, input.categoryId],
        );
    const row = await client.query(`${SELECT} WHERE i.id = $1`, [res.rows[0].id]);
    return row.rows[0];
  });
}

export async function deleteIngredient(tenantId: string, id: string): Promise<void> {
  await withTenant(tenantId, (client) => client.query(`DELETE FROM restaurant_cafe_management_os.ingredients WHERE id = $1 AND tenant_id = $2`, [id, tenantId]));
}

/**
 * Takes the ingredients a just-placed order's lines use out of stock, inside the SAME
 * transaction/client as the order insert (orycms/lib/orders.ts#placeOrder) — real-time means
 * this runs the instant an order is placed, not on a delay or a separate write. Records each
 * deduction in stock_movements so a later cancellation can restore the EXACT amount taken,
 * regardless of any recipe change in between. Silently skips ingredients with no recipe link —
 * not every menu item has one, and that's fine (food-cost tracking is opt-in per AGENTS.md).
 */
export async function deductStockWith(client: PoolClient, tenantId: string, orderId: string, lines: { menuItemId: string; quantity: number }[]): Promise<void> {
  const menuItemIds = lines.map((l) => l.menuItemId);
  if (menuItemIds.length === 0) return;

  const recipes = await client.query(
    `SELECT menu_item_id AS "menuItemId", ingredient_id AS "ingredientId", quantity::float AS quantity
       FROM restaurant_cafe_management_os.menu_item_ingredients
      WHERE tenant_id = $1 AND menu_item_id = ANY($2::uuid[])`,
    [tenantId, menuItemIds],
  );
  if (recipes.rowCount === 0) return;

  const orderQtyByItem = new Map(lines.map((l) => [l.menuItemId, l.quantity]));
  const totalByIngredient = new Map<string, number>();
  for (const r of recipes.rows as { menuItemId: string; ingredientId: string; quantity: number }[]) {
    const orderQty = orderQtyByItem.get(r.menuItemId) ?? 0;
    totalByIngredient.set(r.ingredientId, (totalByIngredient.get(r.ingredientId) ?? 0) + r.quantity * orderQty);
  }

  for (const [ingredientId, amount] of totalByIngredient) {
    if (amount <= 0) continue;
    await client.query(
      `UPDATE restaurant_cafe_management_os.ingredients SET stock_quantity = stock_quantity - $3, updated_at = now() WHERE id = $1 AND tenant_id = $2`,
      [ingredientId, tenantId, amount],
    );
    await client.query(
      `INSERT INTO restaurant_cafe_management_os.stock_movements (tenant_id, ingredient_id, order_id, quantity, reason) VALUES ($1,$2,$3,$4,'order')`,
      [tenantId, ingredientId, orderId, -amount],
    );
  }
}

/** Reverses exactly what deductStockWith took for this order (from the stock_movements ledger,
 * not a re-derived recipe lookup) — called when an order is cancelled. A no-op if nothing was
 * ever deducted for it (no recipe-linked items) or it's already been restocked once. */
export async function restockWith(client: PoolClient, tenantId: string, orderId: string): Promise<void> {
  const already = await client.query(
    `SELECT 1 FROM restaurant_cafe_management_os.stock_movements WHERE tenant_id = $1 AND order_id = $2 AND reason = 'cancellation' LIMIT 1`,
    [tenantId, orderId],
  );
  if ((already.rowCount ?? 0) > 0) return; // already restocked once — never double-restore

  const movements = await client.query(
    `SELECT ingredient_id AS "ingredientId", quantity::float AS quantity
       FROM restaurant_cafe_management_os.stock_movements
      WHERE tenant_id = $1 AND order_id = $2 AND reason = 'order'`,
    [tenantId, orderId],
  );
  if (movements.rowCount === 0) return;

  for (const m of movements.rows as { ingredientId: string; quantity: number }[]) {
    await client.query(
      `UPDATE restaurant_cafe_management_os.ingredients SET stock_quantity = stock_quantity - $3, updated_at = now() WHERE id = $1 AND tenant_id = $2`,
      [m.ingredientId, tenantId, m.quantity], // quantity is already negative, so subtracting it adds it back
    );
  }
  await client.query(
    `INSERT INTO restaurant_cafe_management_os.stock_movements (tenant_id, ingredient_id, order_id, quantity, reason)
     SELECT tenant_id, ingredient_id, order_id, -quantity, 'cancellation' FROM restaurant_cafe_management_os.stock_movements
      WHERE tenant_id = $1 AND order_id = $2 AND reason = 'order'`,
    [tenantId, orderId],
  );
}

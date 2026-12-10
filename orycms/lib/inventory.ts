import { withTenant } from "./tenant-db";

// restaurant_cafe_management_os.ingredients — see scripts/migrations/002_menu_and_inventory.sql
// and AGENTS.md "Per-product schema + RLS". The ingredient master menu items' recipes
// (orycms/lib/menu.ts) link against.

export interface Ingredient {
  id: string;
  name: string;
  unit: string;
  stockQuantity: number;
  minStockQuantity: number;
}

export interface IngredientInput {
  id?: string;
  name: string;
  unit: string;
  stockQuantity: number;
  minStockQuantity: number;
}

const SELECT = `SELECT id, name, unit, stock_quantity::float AS "stockQuantity", min_stock_quantity::float AS "minStockQuantity"
                   FROM restaurant_cafe_management_os.ingredients`;

export async function listIngredients(tenantId: string): Promise<Ingredient[]> {
  return withTenant(tenantId, async (client) => {
    const res = await client.query(`${SELECT} WHERE tenant_id = $1 ORDER BY name`, [tenantId]);
    return res.rows;
  });
}

export async function upsertIngredient(tenantId: string, input: IngredientInput): Promise<Ingredient> {
  return withTenant(tenantId, async (client) => {
    const res = input.id
      ? await client.query(
          `UPDATE restaurant_cafe_management_os.ingredients
              SET name = $2, unit = $3, stock_quantity = $4, min_stock_quantity = $5, updated_at = now()
            WHERE id = $1 AND tenant_id = $6
          RETURNING id, name, unit, stock_quantity::float AS "stockQuantity", min_stock_quantity::float AS "minStockQuantity"`,
          [input.id, input.name.trim(), input.unit.trim() || "pcs", input.stockQuantity, input.minStockQuantity, tenantId],
        )
      : await client.query(
          `INSERT INTO restaurant_cafe_management_os.ingredients (tenant_id, name, unit, stock_quantity, min_stock_quantity)
           VALUES ($1,$2,$3,$4,$5)
           RETURNING id, name, unit, stock_quantity::float AS "stockQuantity", min_stock_quantity::float AS "minStockQuantity"`,
          [tenantId, input.name.trim(), input.unit.trim() || "pcs", input.stockQuantity, input.minStockQuantity],
        );
    return res.rows[0];
  });
}

export async function deleteIngredient(tenantId: string, id: string): Promise<void> {
  await withTenant(tenantId, (client) => client.query(`DELETE FROM restaurant_cafe_management_os.ingredients WHERE id = $1 AND tenant_id = $2`, [id, tenantId]));
}

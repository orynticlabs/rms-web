-- Ingredient categories (flat — e.g. Dairy, Vegetables, Spices, Packaging) and a stock ledger
-- so inventory reflects real consumption automatically as orders are placed/cancelled, not only
-- manual edits. See orycms/lib/inventory.ts and orycms/lib/orders.ts (deductStockForOrder /
-- restockForOrder).

CREATE TABLE IF NOT EXISTS "restaurant_cafe_management_os"."ingredient_categories" (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id   text NOT NULL,
  name        text NOT NULL,
  sort_order  integer NOT NULL DEFAULT 0,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, name)
);

ALTER TABLE "restaurant_cafe_management_os"."ingredients"
  ADD COLUMN IF NOT EXISTS category_id uuid REFERENCES "restaurant_cafe_management_os"."ingredient_categories"(id) ON DELETE SET NULL;

-- One row per order's worth of stock taken (or given back, on cancellation) — lets a cancelled
-- order restore exactly what it deducted even if the ingredient's recipe or stock has since
-- changed, instead of re-deriving quantities from the (possibly now-different) current recipe.
CREATE TABLE IF NOT EXISTS "restaurant_cafe_management_os"."stock_movements" (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id     text NOT NULL,
  ingredient_id uuid NOT NULL REFERENCES "restaurant_cafe_management_os"."ingredients"(id) ON DELETE CASCADE,
  order_id      uuid REFERENCES "restaurant_cafe_management_os"."orders"(id) ON DELETE SET NULL,
  -- Negative = consumed (order placed), positive = restored (order cancelled) or a manual
  -- restock. 'order' / 'cancellation' / 'manual' covers every write path today.
  quantity      numeric NOT NULL,
  reason        text NOT NULL DEFAULT 'order',
  created_at    timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS stock_movements_ingredient_id_idx ON "restaurant_cafe_management_os"."stock_movements"(ingredient_id);
CREATE INDEX IF NOT EXISTS stock_movements_order_id_idx ON "restaurant_cafe_management_os"."stock_movements"(order_id);

DO $$
DECLARE
  t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['ingredient_categories', 'stock_movements']
  LOOP
    EXECUTE format('ALTER TABLE "restaurant_cafe_management_os".%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('ALTER TABLE "restaurant_cafe_management_os".%I FORCE ROW LEVEL SECURITY', t);
    EXECUTE format('DROP POLICY IF EXISTS tenant_isolation ON "restaurant_cafe_management_os".%I', t);
    EXECUTE format(
      'CREATE POLICY tenant_isolation ON "restaurant_cafe_management_os".%I USING (tenant_id = public.app_current_tenant_id()) WITH CHECK (tenant_id = public.app_current_tenant_id())',
      t
    );
  END LOOP;
END $$;

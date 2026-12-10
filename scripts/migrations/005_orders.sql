-- Orders placed from the public storefront, synced into admin order management — see AGENTS.md
-- "Per-product schema + RLS (local Postgres)" and orycms/lib/orders.ts.
--
-- order_items snapshots name/price at order time (not a live FK-only read) so editing a menu
-- item's price later never rewrites history on past orders — standard practice, same reasoning
-- as any e-commerce order-line-item table.

CREATE TABLE IF NOT EXISTS "restaurant_cafe_management_os"."orders" (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id       text NOT NULL,
  customer_name   text NOT NULL,
  customer_phone  text NOT NULL,
  order_type      text NOT NULL DEFAULT 'takeaway', -- takeaway | dine-in
  -- new -> preparing -> ready -> completed, or cancelled from any state
  status          text NOT NULL DEFAULT 'new',
  notes           text NOT NULL DEFAULT '',
  total           numeric NOT NULL DEFAULT 0,
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "restaurant_cafe_management_os"."order_items" (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id     text NOT NULL,
  order_id      uuid NOT NULL REFERENCES "restaurant_cafe_management_os"."orders"(id) ON DELETE CASCADE,
  menu_item_id  uuid REFERENCES "restaurant_cafe_management_os"."menu_items"(id) ON DELETE SET NULL,
  name          text NOT NULL,
  price         numeric NOT NULL,
  quantity      integer NOT NULL DEFAULT 1
);

DO $$
DECLARE
  t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['orders', 'order_items']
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

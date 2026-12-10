-- Menu + inventory tables in restaurant_cafe_management_os (local Postgres) — see AGENTS.md
-- "Per-product schema + RLS (local Postgres)". Same tenant_id + RLS pattern as
-- 001_business_profile.sql; apply the same way:
--   psql "$LOCAL_DATABASE_URL" -f scripts/migrations/002_menu_and_inventory.sql

CREATE TABLE IF NOT EXISTS "restaurant_cafe_management_os"."menu_categories" (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id   text NOT NULL,
  name        text NOT NULL,
  sort_order  integer NOT NULL DEFAULT 0,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, name)
);

CREATE TABLE IF NOT EXISTS "restaurant_cafe_management_os"."ingredients" (
  id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id          text NOT NULL,
  name               text NOT NULL,
  -- Free-text unit (kg, g, l, ml, pcs, ...) rather than an enum — small restaurant/café
  -- ingredient lists use whatever unit makes sense per item; no need to constrain it yet.
  unit               text NOT NULL DEFAULT 'pcs',
  stock_quantity     numeric NOT NULL DEFAULT 0,
  min_stock_quantity numeric NOT NULL DEFAULT 0,
  created_at         timestamptz NOT NULL DEFAULT now(),
  updated_at         timestamptz NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, name)
);

CREATE TABLE IF NOT EXISTS "restaurant_cafe_management_os"."menu_items" (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id     text NOT NULL,
  category_id   uuid REFERENCES "restaurant_cafe_management_os"."menu_categories"(id) ON DELETE SET NULL,
  name          text NOT NULL,
  description   text NOT NULL DEFAULT '',
  price         numeric NOT NULL DEFAULT 0,
  -- Base64 data URL, same pattern as catalog_onboarding_requests.business_logo in ../catalog —
  -- no file storage/CDN infra exists here yet, so this avoids standing up one just for this.
  image         text,
  is_veg        boolean NOT NULL DEFAULT true,
  -- The "easy to handle availability" ask: one flag, flipped from the admin list with no modal
  -- in between — see app/admin/menu/page.tsx. This is what the public menu filters on.
  is_available  boolean NOT NULL DEFAULT true,
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now()
);

-- Recipe/BOM: which ingredients (and how much of each) a menu item uses. tenant_id is
-- denormalized here too (not just reachable via menu_item_id) because every table under RLS
-- needs its own tenant_id column — a policy can't follow a foreign key to check one on another
-- table.
CREATE TABLE IF NOT EXISTS "restaurant_cafe_management_os"."menu_item_ingredients" (
  tenant_id     text NOT NULL,
  menu_item_id  uuid NOT NULL REFERENCES "restaurant_cafe_management_os"."menu_items"(id) ON DELETE CASCADE,
  ingredient_id uuid NOT NULL REFERENCES "restaurant_cafe_management_os"."ingredients"(id) ON DELETE CASCADE,
  quantity      numeric NOT NULL DEFAULT 0,
  PRIMARY KEY (menu_item_id, ingredient_id)
);

DO $$
DECLARE
  t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['menu_categories', 'ingredients', 'menu_items', 'menu_item_ingredients']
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

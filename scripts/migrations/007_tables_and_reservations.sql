-- Tables & floor, QR table ordering and the reservation request log — see AGENTS.md
-- "Per-product schema + RLS (local Postgres)", orycms/lib/tables.ts and
-- orycms/lib/reservations.ts.
--
-- dining_tables.label is the same value printed in a table's QR code
-- (/menu/<tenantId>?table=<label>) and stored on orders.table_label, so live table status is
-- derived by joining on it: a table with an active dine-in order is occupied. `status` only
-- holds what an order can't tell us — reserved / cleaning — set by staff from the floor plan.

CREATE TABLE IF NOT EXISTS "restaurant_cafe_management_os"."dining_tables" (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id   text NOT NULL,
  label       text NOT NULL,
  seats       integer NOT NULL DEFAULT 4 CHECK (seats BETWEEN 1 AND 50),
  area        text NOT NULL DEFAULT 'Main',
  status      text NOT NULL DEFAULT 'free' CHECK (status IN ('free', 'reserved', 'cleaning')),
  sort_order  integer NOT NULL DEFAULT 0,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, label)
);

-- Booking requests from the website's reservation form (public, no account) or added by staff.
-- new -> confirmed -> seated, or declined / cancelled / no-show.
CREATE TABLE IF NOT EXISTS "restaurant_cafe_management_os"."reservations" (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id       text NOT NULL,
  customer_name   text NOT NULL,
  customer_phone  text NOT NULL,
  party_size      integer NOT NULL CHECK (party_size BETWEEN 1 AND 100),
  reserved_for    timestamptz NOT NULL,
  notes           text NOT NULL DEFAULT '',
  status          text NOT NULL DEFAULT 'new'
                  CHECK (status IN ('new', 'confirmed', 'seated', 'declined', 'cancelled', 'no-show')),
  source          text NOT NULL DEFAULT 'website' CHECK (source IN ('website', 'staff')),
  table_id        uuid REFERENCES "restaurant_cafe_management_os"."dining_tables"(id) ON DELETE SET NULL,
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS reservations_tenant_time_idx ON "restaurant_cafe_management_os"."reservations" (tenant_id, reserved_for);
CREATE INDEX IF NOT EXISTS orders_tenant_created_idx ON "restaurant_cafe_management_os"."orders" (tenant_id, created_at);

-- When the kitchen started/finished a ticket, for prep timers and average prep time.
ALTER TABLE "restaurant_cafe_management_os"."orders" ADD COLUMN IF NOT EXISTS preparing_at timestamptz;
ALTER TABLE "restaurant_cafe_management_os"."orders" ADD COLUMN IF NOT EXISTS ready_at timestamptz;

DO $$
DECLARE
  t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['dining_tables', 'reservations']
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

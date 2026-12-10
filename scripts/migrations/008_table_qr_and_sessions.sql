-- Table-based dine-in, the way POS systems run it — see AGENTS.md "Dine-in: tables, QR codes
-- and sessions", orycms/lib/table-qr.ts and orycms/lib/table-sessions.ts.
--
--   table_qr_codes   many per table. A QR encodes an unguessable token, not the table label, so
--                    renaming a table never breaks printed codes, and a lost/copied code can be
--                    paused or regenerated without touching the others.
--   table_sessions   the table's running tab. The first order from any of its QR codes (or staff
--                    seating guests) opens it; every later order from any phone at that table
--                    joins it; staff close + settle it. At most one open session per table.
--   orders           now linked to table / session / QR code.

CREATE TABLE IF NOT EXISTS "restaurant_cafe_management_os"."table_qr_codes" (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id        text NOT NULL,
  table_id         uuid NOT NULL REFERENCES "restaurant_cafe_management_os"."dining_tables"(id) ON DELETE CASCADE,
  token            text NOT NULL UNIQUE,
  label            text NOT NULL DEFAULT '',
  is_active        boolean NOT NULL DEFAULT true,
  scan_count       integer NOT NULL DEFAULT 0,
  last_scanned_at  timestamptz,
  created_at       timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS table_qr_codes_table_idx ON "restaurant_cafe_management_os"."table_qr_codes" (tenant_id, table_id);

CREATE TABLE IF NOT EXISTS "restaurant_cafe_management_os"."table_sessions" (
  id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id          text NOT NULL,
  table_id           uuid NOT NULL REFERENCES "restaurant_cafe_management_os"."dining_tables"(id) ON DELETE CASCADE,
  status             text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'closed')),
  source             text NOT NULL DEFAULT 'qr' CHECK (source IN ('qr', 'staff', 'reservation')),
  reservation_id     uuid REFERENCES "restaurant_cafe_management_os"."reservations"(id) ON DELETE SET NULL,
  guest_count        integer CHECK (guest_count BETWEEN 1 AND 100),
  opened_at          timestamptz NOT NULL DEFAULT now(),
  bill_requested_at  timestamptz,
  waiter_called_at   timestamptz,
  closed_at          timestamptz,
  payment_mode       text CHECK (payment_mode IN ('cash', 'upi', 'card', 'other')),
  settled_total      numeric
);
-- One running tab per table: concurrent first orders from two phones can't open two sessions.
CREATE UNIQUE INDEX IF NOT EXISTS table_sessions_one_open ON "restaurant_cafe_management_os"."table_sessions" (table_id) WHERE status = 'open';
CREATE INDEX IF NOT EXISTS table_sessions_tenant_idx ON "restaurant_cafe_management_os"."table_sessions" (tenant_id, status);

ALTER TABLE "restaurant_cafe_management_os"."orders"
  ADD COLUMN IF NOT EXISTS table_id   uuid REFERENCES "restaurant_cafe_management_os"."dining_tables"(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS session_id uuid REFERENCES "restaurant_cafe_management_os"."table_sessions"(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS qr_code_id uuid REFERENCES "restaurant_cafe_management_os"."table_qr_codes"(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS orders_session_idx ON "restaurant_cafe_management_os"."orders" (session_id);

DO $$
DECLARE
  t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['table_qr_codes', 'table_sessions']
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

-- Every existing table gets one QR code, so tables made before this migration keep working.
INSERT INTO "restaurant_cafe_management_os"."table_qr_codes" (tenant_id, table_id, token)
SELECT t.tenant_id, t.id, substr(replace(gen_random_uuid()::text, '-', ''), 1, 20)
  FROM "restaurant_cafe_management_os"."dining_tables" t
 WHERE NOT EXISTS (SELECT 1 FROM "restaurant_cafe_management_os"."table_qr_codes" q WHERE q.table_id = t.id);

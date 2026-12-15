-- Staff accounts with predefined roles — see orycms/lib/roles.ts for the 8 role slugs/labels.
--
-- Every tenant-scoped query in this app calls withTenant(tenantId, ...) using the signed-in
-- user's OWN id as tenantId (see AGENTS.md "Per-product schema + RLS" point 3) — that was true
-- because, until now, one user account WAS one restaurant. A staff account must see the SAME
-- restaurant's data as its owner, not its own empty one, so `tenant_id` here lets a user row
-- point at a different row (the owner's) as the actual scoping key:
--   - An owner's own row has tenant_id = NULL, meaning "I scope by my own id" (unchanged
--     behavior for every existing account — this migration doesn't move anyone).
--   - A staff row has tenant_id = the owner's users.id, so orycms/lib/session.ts resolves
--     SessionUser.tenantId = tenant_id ?? id, and every route uses THAT for withTenant(), not
--     the staff member's own id.
--
-- `role` is one of the 8 fixed slugs in orycms/lib/roles.ts; enforced by both a CHECK here and
-- the API layer, so a bad value can't land in the column even outside the app's own validation.

ALTER TABLE "restaurant_cafe_management_os"."users"
  ADD COLUMN IF NOT EXISTS tenant_id uuid REFERENCES "restaurant_cafe_management_os"."users"(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS role text NOT NULL DEFAULT 'owner';

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'users_role_check') THEN
    ALTER TABLE "restaurant_cafe_management_os"."users" ADD CONSTRAINT users_role_check CHECK (
      role IN ('owner', 'administrator', 'restaurant_manager', 'cashier_pos_operator', 'waiter_steward',
               'kitchen_staff_chef', 'inventory_purchase_manager', 'accountant')
    );
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS users_tenant_id_idx ON "restaurant_cafe_management_os"."users"(tenant_id);

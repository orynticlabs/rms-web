-- First real table in the restaurant_cafe_management_os schema — see AGENTS.md "Per-product
-- schema + RLS (local Postgres)". One row per tenant (catalog_users.id); the Settings page's
-- Business Profile section (app/admin/settings/page.tsx) reads/writes this through
-- orycms/lib/tenant-db.ts#withTenant, never a raw query.
--
-- Apply with: psql "$LOCAL_DATABASE_URL" -f scripts/migrations/001_business_profile.sql
-- (requires scripts/local-schema-setup.sql and scripts/local-role-setup.mjs to have run first.)

CREATE TABLE IF NOT EXISTS "restaurant_cafe_management_os"."business_profile" (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id     text NOT NULL UNIQUE,  -- catalog_users.id — see tenant-db.ts for why not catalog_user_products.tenant_id
  business_name text NOT NULL DEFAULT '',
  phone         text NOT NULL DEFAULT '',
  address       text NOT NULL DEFAULT '',
  city          text NOT NULL DEFAULT '',
  state         text NOT NULL DEFAULT '',
  pincode       text NOT NULL DEFAULT '',
  -- GST registration (optional — not every small café/cloud kitchen is GST-registered).
  gstin         text,
  -- FSSAI food business license/registration number (India) — required for any food business;
  -- 14-digit basic registration or state/central license number. Optional here since onboarding
  -- may not have collected it yet, but surfaced prominently in the UI as a compliance field.
  fssai_number  text,
  business_hours text NOT NULL DEFAULT '',
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE "restaurant_cafe_management_os"."business_profile" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "restaurant_cafe_management_os"."business_profile" FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS tenant_isolation ON "restaurant_cafe_management_os"."business_profile";
CREATE POLICY tenant_isolation ON "restaurant_cafe_management_os"."business_profile"
  USING (tenant_id = public.app_current_tenant_id())
  WITH CHECK (tenant_id = public.app_current_tenant_id());

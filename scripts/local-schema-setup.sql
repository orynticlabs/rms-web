-- One-time setup for the restaurant_cafe_management_os schema + RLS pattern on LOCAL Postgres.
-- Mirrors what was briefly on Neon (migration 12, reverted by migration 13) — see
-- AGENTS.md "Per-product schema + RLS (local Postgres)".

CREATE SCHEMA IF NOT EXISTS "restaurant_cafe_management_os";

CREATE OR REPLACE FUNCTION "public"."app_current_tenant_id"() RETURNS text
LANGUAGE sql STABLE AS $$
  SELECT NULLIF(current_setting('app.tenant_id', true), '')
$$;

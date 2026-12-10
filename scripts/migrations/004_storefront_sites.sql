-- One row per tenant once they've generated their public website — see AGENTS.md
-- "Per-product schema + RLS (local Postgres)" and orycms/lib/storefront.ts. `slug` is the
-- dedicated URL (/site/<slug>); `theme_id` + the fetched config from Neon
-- (catalog_storefronts/catalog_storefront_publications/_drafts, see orycms/lib/db.ts#getStorefrontTheme)
-- are what app/site/[slug] renders.
--
-- Deliberately NO RLS here, unlike every other table in this schema — this is a public routing
-- table (slug -> tenant_id), and the whole point of visiting /site/<slug> is to resolve that
-- mapping WITHOUT already knowing the tenant_id, which an app.tenant_id-scoped RLS policy can't
-- support (you can't look a row up by tenant_id if the policy requires tenant_id to already be
-- set). The tenant_id a slug maps to isn't sensitive — it's already exposed directly in
-- /menu/[tenantId] URLs. Every write still filters `WHERE tenant_id = $1` in application code
-- (orycms/lib/storefront.ts) as the safeguard instead.

CREATE TABLE IF NOT EXISTS "restaurant_cafe_management_os"."storefront_sites" (
  tenant_id       text PRIMARY KEY,
  slug            text NOT NULL UNIQUE,
  theme_id        text,
  -- pending: not generated yet. ready: generated, live at /site/<slug>. error: last attempt failed.
  status          text NOT NULL DEFAULT 'pending',
  error_message   text,
  provisioned_at  timestamptz,
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now()
);

-- Local, standalone identity for this app — replaces the shared Neon DB's catalog_users /
-- catalog_sessions / catalog_rate_limits (see AGENTS.md "Database" history: this product used to
-- borrow ../catalog's identity and plan entitlements; it no longer talks to that database at
-- all, so it needs its own users/sessions/rate-limit tables on the local server).
--
-- Deliberately NO RLS on any of these three tables, same reasoning as storefront_sites
-- (004_storefront_sites.sql): `users` and `sessions` ARE the identity layer rather than a
-- tenant's feature data — a login has to find a user row before any tenant_id is known, which
-- an app.tenant_id-scoped RLS policy can't support. `rate_limits` is keyed by an arbitrary
-- string (ip/email), not a tenant, for the same reason. Every query filters explicitly instead.

CREATE TABLE IF NOT EXISTS "restaurant_cafe_management_os"."users" (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name          text NOT NULL,
  email         text NOT NULL UNIQUE,
  password_hash text NOT NULL,
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "restaurant_cafe_management_os"."sessions" (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  token_hash    text NOT NULL UNIQUE,
  user_id       uuid NOT NULL REFERENCES "restaurant_cafe_management_os"."users"(id) ON DELETE CASCADE,
  user_agent    text,
  created_at    timestamptz NOT NULL DEFAULT now(),
  last_seen_at  timestamptz NOT NULL DEFAULT now(),
  expires_at    timestamptz NOT NULL,
  revoked_at    timestamptz
);
CREATE INDEX IF NOT EXISTS sessions_user_id_idx ON "restaurant_cafe_management_os"."sessions"(user_id);

CREATE TABLE IF NOT EXISTS "restaurant_cafe_management_os"."rate_limits" (
  key       text PRIMARY KEY,
  count     integer NOT NULL,
  reset_at  timestamptz NOT NULL
);

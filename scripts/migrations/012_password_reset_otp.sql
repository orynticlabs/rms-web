-- OTP-based password reset — replaces the old "reset on the catalog site" placeholder in the
-- login page (stale leftover from the shared-Neon-identity architecture; see AGENTS.md
-- "Database" history and 009_local_identity.sql). Accounts are local now, so reset has to be too.
--
-- Deliberately NO RLS, same reasoning as users/sessions (009_local_identity.sql) — this is the
-- identity layer, reached by email before any tenant_id is known.

CREATE TABLE IF NOT EXISTS "restaurant_cafe_management_os"."password_reset_otps" (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     uuid NOT NULL REFERENCES "restaurant_cafe_management_os"."users"(id) ON DELETE CASCADE,
  otp_hash    text NOT NULL,
  attempts    integer NOT NULL DEFAULT 0,
  consumed_at timestamptz,
  expires_at  timestamptz NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS password_reset_otps_user_id_idx ON "restaurant_cafe_management_os"."password_reset_otps"(user_id);

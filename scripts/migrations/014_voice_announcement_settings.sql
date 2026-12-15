-- One row per tenant, holding every control from the "Voice Order Announcements" settings card
-- (app/admin/settings/page.tsx) — see orycms/lib/voice-settings.ts for the matching types/defaults
-- and orycms/lib/voice-announcer.ts for what actually reads these at announce-time.

CREATE TABLE IF NOT EXISTS "restaurant_cafe_management_os"."voice_announcement_settings" (
  tenant_id              text PRIMARY KEY,
  enabled                boolean NOT NULL DEFAULT true,
  language               text NOT NULL DEFAULT 'english',   -- 'english' | 'hinglish' | 'hindi'
  voice_gender           text NOT NULL DEFAULT 'female',    -- 'male' | 'female'
  order_source           text NOT NULL DEFAULT 'all',       -- 'all' | 'dine_in' | 'online' | 'platforms'
  volume                 integer NOT NULL DEFAULT 80,       -- 0-100
  repeat_count           integer NOT NULL DEFAULT 1,        -- 1-3
  detail_level           text NOT NULL DEFAULT 'short',     -- 'full' | 'short'
  new_order_sound        text NOT NULL DEFAULT 'beep_voice',-- 'beep_voice' | 'voice_only'
  announce_cancellation  boolean NOT NULL DEFAULT true,
  announce_modification  boolean NOT NULL DEFAULT true,
  updated_at             timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE "restaurant_cafe_management_os"."voice_announcement_settings" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "restaurant_cafe_management_os"."voice_announcement_settings" FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS tenant_isolation ON "restaurant_cafe_management_os"."voice_announcement_settings";
CREATE POLICY tenant_isolation ON "restaurant_cafe_management_os"."voice_announcement_settings"
  USING (tenant_id = public.app_current_tenant_id())
  WITH CHECK (tenant_id = public.app_current_tenant_id());

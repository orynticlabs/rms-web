-- Extends business_profile (001_business_profile.sql) with the full Owner Settings fields:
-- legal name, contact email/website, PAN, business type, currency, timezone, and the uploaded
-- logo's ImageKit URL (see orycms/lib/imagekit.ts#uploadBusinessLogo — the logo file itself lives
-- in ImageKit, same as user avatars; this column is just the CDN URL, never a blob).
--
-- Deliberately flat on this one tenant-scoped row, same as every other business_profile field —
-- NOT a separate "outlets" table. An outlet-specific settings table (per the "keep business-level
-- settings separate from outlet-specific settings" requirement) is real future work once this app
-- actually has a multi-outlet model of its own (today it has none — see
-- orycms/hooks/use-voice-announcer.ts's own comment on the same gap). Adding one now would be
-- speculative schema with no real outlet concept to attach it to.

ALTER TABLE "restaurant_cafe_management_os"."business_profile"
  ADD COLUMN IF NOT EXISTS legal_business_name text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS business_email       text,
  ADD COLUMN IF NOT EXISTS website              text,
  ADD COLUMN IF NOT EXISTS pan                  text,
  ADD COLUMN IF NOT EXISTS business_type        text,
  ADD COLUMN IF NOT EXISTS currency             text NOT NULL DEFAULT 'INR',
  ADD COLUMN IF NOT EXISTS timezone             text NOT NULL DEFAULT 'Asia/Kolkata',
  ADD COLUMN IF NOT EXISTS business_logo_url    text;

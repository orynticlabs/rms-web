-- Adds a country field to the Profile page's personal details, defaulting to India (this
-- product's current market) for every existing and future row.

ALTER TABLE "restaurant_cafe_management_os"."users"
  ADD COLUMN IF NOT EXISTS country text NOT NULL DEFAULT 'India';

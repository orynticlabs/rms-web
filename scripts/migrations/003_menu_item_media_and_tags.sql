-- Multi-image + tags + prep time for menu items, and switches description to rich-text HTML
-- (no column type change needed — it was already TEXT; see orycms/lib/menu-html.ts for the
-- server-side sanitization that makes storing HTML from a multi-tenant admin safe to render
-- on the public menu page).

ALTER TABLE "restaurant_cafe_management_os"."menu_items"
  ADD COLUMN IF NOT EXISTS images text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS tags text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS prep_time_minutes integer;

-- Carry any existing single `image` value into the new array, then drop the old column.
UPDATE "restaurant_cafe_management_os"."menu_items"
   SET images = ARRAY[image]
 WHERE image IS NOT NULL AND images = '{}';

ALTER TABLE "restaurant_cafe_management_os"."menu_items" DROP COLUMN IF EXISTS image;

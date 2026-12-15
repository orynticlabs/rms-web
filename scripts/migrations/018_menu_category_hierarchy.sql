-- Menu categories become a tree (e.g. "Food" > "Starters" > "Veg Starters") instead of a flat
-- list. ON DELETE SET NULL: deleting a parent category promotes its children to top-level rather
-- than cascading the delete into them (orycms/lib/menu.ts#deleteCategory relies on this — no app
-- code needed to reparent).
ALTER TABLE "restaurant_cafe_management_os"."menu_categories"
  ADD COLUMN IF NOT EXISTS parent_id uuid REFERENCES "restaurant_cafe_management_os"."menu_categories"(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS menu_categories_parent_id_idx ON "restaurant_cafe_management_os"."menu_categories"(parent_id);

-- QR table self-ordering: which table a dine-in order came from (e.g. "12", "T-04", "Patio 2"),
-- taken from the table QR code's ?table= parameter on app/menu/[tenantId]. Free text rather
-- than a FK — there's no tables/floor-plan table yet; when one exists, add a nullable table_id
-- alongside this rather than replacing it. Only accepted on plans with QR table ordering — see
-- AGENTS.md "Storefront auto-configuration".
ALTER TABLE "restaurant_cafe_management_os"."orders" ADD COLUMN IF NOT EXISTS table_label text;

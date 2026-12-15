-- Deactivating a staff member (Staff & Roles side panel) suspends their login without deleting
-- their account or anything they created — distinct from DELETE /api/staff/:id, which is a
-- permanent removal. See orycms/lib/session.ts#getSessionUser and app/api/auth/login/route.ts
-- for where is_active is actually checked.

ALTER TABLE "restaurant_cafe_management_os"."users"
  ADD COLUMN IF NOT EXISTS is_active boolean NOT NULL DEFAULT true;

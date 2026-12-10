-- Adds the fields the Profile page (app/admin/profile) actually persists: phone, job title, bio
-- and a Cloudinary-hosted avatar URL. All nullable/additive on the existing identity table — no
-- RLS here either, same reasoning as 009_local_identity.sql (users IS the identity layer).

ALTER TABLE "restaurant_cafe_management_os"."users"
  ADD COLUMN IF NOT EXISTS phone      text,
  ADD COLUMN IF NOT EXISTS job_title  text,
  ADD COLUMN IF NOT EXISTS bio        text,
  ADD COLUMN IF NOT EXISTS avatar_url text;

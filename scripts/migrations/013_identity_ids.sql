-- Short, human-facing identifiers shown in the account profile — see
-- orycms/lib/identity-ids.ts for the charset/length rationale.
--   - users.user_id            — 5 numeric digits, one per sign-in account.
--   - business_profile.restaurant_id — 8 alphanumeric chars, one per tenant/restaurant.
-- Added nullable first because existing rows need backfilling (collision-checked, so it's done
-- by scripts/backfill-identity-ids.mjs, not a single SQL UPDATE) before the UNIQUE/NOT NULL
-- constraints below can apply. Run that script, then this file's second half, in order:
--   1. psql "$LOCAL_DATABASE_URL" -f scripts/migrations/013_identity_ids.sql   (adds the columns)
--   2. node --env-file=.env.local scripts/backfill-identity-ids.mjs           (fills existing rows)
--   3. re-run this same file                                                  (adds the constraints; IF NOT EXISTS makes it idempotent)

ALTER TABLE "restaurant_cafe_management_os"."users"
  ADD COLUMN IF NOT EXISTS user_id text;

ALTER TABLE "restaurant_cafe_management_os"."business_profile"
  ADD COLUMN IF NOT EXISTS restaurant_id text;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM "restaurant_cafe_management_os"."users" WHERE user_id IS NULL OR user_id !~ '^[0-9]+$')
     AND NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'users_user_id_key') THEN
    ALTER TABLE "restaurant_cafe_management_os"."users" ALTER COLUMN user_id SET NOT NULL;
    ALTER TABLE "restaurant_cafe_management_os"."users" ADD CONSTRAINT users_user_id_key UNIQUE (user_id);
  END IF;

  -- Separate from the block above (and its own existence check) so re-running this file after an
  -- earlier run already added the UNIQUE constraint still adds this CHECK — added later, once
  -- user_id became numeric-only, to enforce the "numeric digits only" rule at the DB level.
  IF NOT EXISTS (SELECT 1 FROM "restaurant_cafe_management_os"."users" WHERE user_id IS NULL OR user_id !~ '^[0-9]+$')
     AND NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'users_user_id_numeric_check') THEN
    ALTER TABLE "restaurant_cafe_management_os"."users" ADD CONSTRAINT users_user_id_numeric_check CHECK (user_id ~ '^[0-9]+$');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM "restaurant_cafe_management_os"."business_profile" WHERE restaurant_id IS NULL)
     AND NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'business_profile_restaurant_id_key') THEN
    ALTER TABLE "restaurant_cafe_management_os"."business_profile" ALTER COLUMN restaurant_id SET NOT NULL;
    ALTER TABLE "restaurant_cafe_management_os"."business_profile" ADD CONSTRAINT business_profile_restaurant_id_key UNIQUE (restaurant_id);
  END IF;
END $$;

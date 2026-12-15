// Backfills restaurant_cafe_management_os.users.user_id (5 numeric digits) and
// .business_profile.restaurant_id (8 alphanumeric chars) for every existing row, and creates a
// business_profile row (empty, restaurant_id only) for any user who hasn't saved one yet — see
// scripts/migrations/013_identity_ids.sql for why this needs its own script rather than a plain
// SQL UPDATE (collision-checked uniqueness, same charsets as orycms/lib/identity-ids.ts).
//
// Also regenerates any user_id that isn't purely numeric (e.g. from before user_id was made
// numeric-only) — safe to re-run any time; it's a no-op once every row is already numeric.
//
// Run with: node --env-file=.env.local scripts/backfill-identity-ids.mjs
// (first run only) Then re-run scripts/migrations/013_identity_ids.sql to add the NOT NULL/UNIQUE constraints.

import { randomInt } from "node:crypto";
import pg from "pg";

const { Pool } = pg;
const ALPHANUMERIC_CHARSET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const DIGIT_CHARSET = "0123456789";

function generateFromCharset(charset, length) {
  let id = "";
  for (let i = 0; i < length; i++) id += charset[randomInt(charset.length)];
  return id;
}

const connectionString = process.env.LOCAL_DATABASE_URL;
if (!connectionString) {
  console.error("LOCAL_DATABASE_URL is not set.");
  process.exit(1);
}

const pool = new Pool({ connectionString });

async function generateUnique(charset, length, exists) {
  for (let attempt = 0; attempt < 20; attempt++) {
    const id = generateFromCharset(charset, length);
    if (!(await exists(id))) return id;
  }
  throw new Error(`Could not generate a unique ${length}-char id after 20 attempts.`);
}

const userIdExists = async (id) =>
  (await pool.query(`SELECT 1 FROM restaurant_cafe_management_os.users WHERE user_id = $1`, [id])).rowCount > 0;
const restaurantIdExists = async (id) =>
  (await pool.query(`SELECT 1 FROM restaurant_cafe_management_os.business_profile WHERE restaurant_id = $1`, [id])).rowCount > 0;

// NULL (never backfilled) or non-numeric (backfilled before user_id was made numeric-only).
const users = (
  await pool.query(`SELECT id FROM restaurant_cafe_management_os.users WHERE user_id IS NULL OR user_id !~ '^[0-9]+$'`)
).rows;
for (const { id } of users) {
  const userId = await generateUnique(DIGIT_CHARSET, 5, userIdExists);
  await pool.query(`UPDATE restaurant_cafe_management_os.users SET user_id = $1 WHERE id = $2`, [userId, id]);
  console.log(`user ${id} -> user_id ${userId}`);
}

// Every user needs a business_profile row to hang a restaurant_id off, whether or not they've
// filled in the form yet (see orycms/lib/business-profile.ts#ensureBusinessProfileRow, which
// does the same insert for new users going forward — this just covers pre-existing ones).
const allUsers = (await pool.query(`SELECT id FROM restaurant_cafe_management_os.users`)).rows;
for (const { id } of allUsers) {
  const existing = await pool.query(
    `SELECT restaurant_id FROM restaurant_cafe_management_os.business_profile WHERE tenant_id = $1`,
    [id],
  );
  if (existing.rowCount > 0 && existing.rows[0].restaurant_id) continue;

  const restaurantId = await generateUnique(ALPHANUMERIC_CHARSET, 8, restaurantIdExists);
  if (existing.rowCount > 0) {
    await pool.query(`UPDATE restaurant_cafe_management_os.business_profile SET restaurant_id = $1 WHERE tenant_id = $2`, [restaurantId, id]);
  } else {
    await pool.query(
      `INSERT INTO restaurant_cafe_management_os.business_profile (tenant_id, restaurant_id) VALUES ($1, $2)`,
      [id, restaurantId],
    );
  }
  console.log(`tenant ${id} -> restaurant_id ${restaurantId}`);
}

await pool.end();
console.log("Backfill complete.");

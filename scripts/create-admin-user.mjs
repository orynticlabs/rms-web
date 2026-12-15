// Creates (or resets the password of) a local admin user in
// restaurant_cafe_management_os.users — this app's own identity table, now that it no longer
// borrows accounts from ../catalog (catalog_users on the shared Neon DB). There is no signup UI,
// same as before (account creation used to happen on the catalog site instead) — this script is
// the equivalent bootstrap step for a fully standalone app.
//
// Run with: node --env-file=.env.local scripts/create-admin-user.mjs <email> <password> ["Name"]

import { randomInt } from "node:crypto";
import bcrypt from "bcryptjs";
import pg from "pg";

const { Pool } = pg;

// Same charset/length as orycms/lib/identity-ids.ts#generateNumericId (can't import the TS lib
// from a plain .mjs script) — user_id is numeric-only by design, leading zeros kept.
const DIGIT_CHARSET = "0123456789";
function generateUserId(length) {
  let id = "";
  for (let i = 0; i < length; i++) id += DIGIT_CHARSET[randomInt(DIGIT_CHARSET.length)];
  return id;
}

const [email, password, name] = process.argv.slice(2);
if (!email || !password) {
  console.error('Usage: node --env-file=.env.local scripts/create-admin-user.mjs <email> <password> ["Name"]');
  process.exit(1);
}

const connectionString = process.env.TENANT_DATABASE_URL;
if (!connectionString) {
  console.error("TENANT_DATABASE_URL is not set.");
  process.exit(1);
}

const pool = new Pool({ connectionString });
const passwordHash = await bcrypt.hash(password, 10);

// user_id is only ever set on a fresh INSERT — the ON CONFLICT DO UPDATE branch (re-running this
// script to reset an existing user's password) deliberately doesn't touch it, so a generated id
// here that happens to collide only matters on a brand-new row, hence the plain retry loop.
let res;
for (let attempt = 0; attempt < 5; attempt++) {
  try {
    res = await pool.query(
      `INSERT INTO restaurant_cafe_management_os.users (name, email, password_hash, user_id)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (email) DO UPDATE SET password_hash = EXCLUDED.password_hash, name = EXCLUDED.name, updated_at = now()
       RETURNING id, user_id, name, email`,
      [name || email.split("@")[0], email.trim().toLowerCase(), passwordHash, generateUserId(5)],
    );
    break;
  } catch (err) {
    if (err.code !== "23505" || attempt === 4) throw err;
  }
}

await pool.end();
console.log(`User ready: ${res.rows[0].email} (${res.rows[0].id}, user_id ${res.rows[0].user_id})`);

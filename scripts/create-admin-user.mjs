// Creates (or resets the password of) a local admin user in
// restaurant_cafe_management_os.users — this app's own identity table, now that it no longer
// borrows accounts from ../catalog (catalog_users on the shared Neon DB). There is no signup UI,
// same as before (account creation used to happen on the catalog site instead) — this script is
// the equivalent bootstrap step for a fully standalone app.
//
// Run with: node --env-file=.env.local scripts/create-admin-user.mjs <email> <password> ["Name"]

import bcrypt from "bcryptjs";
import pg from "pg";

const { Pool } = pg;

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

const res = await pool.query(
  `INSERT INTO restaurant_cafe_management_os.users (name, email, password_hash)
   VALUES ($1, $2, $3)
   ON CONFLICT (email) DO UPDATE SET password_hash = EXCLUDED.password_hash, name = EXCLUDED.name, updated_at = now()
   RETURNING id, name, email`,
  [name || email.split("@")[0], email.trim().toLowerCase(), passwordHash],
);

await pool.end();
console.log(`User ready: ${res.rows[0].email} (${res.rows[0].id})`);

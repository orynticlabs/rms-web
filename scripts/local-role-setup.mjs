// Creates (or rotates the password of) the `restro_app` Postgres role used for all
// RLS-scoped queries against the restaurant_cafe_management_os schema — see
// AGENTS.md "Per-product schema + RLS (local Postgres)" and orycms/lib/tenant-db.ts.
//
// Run with: node --env-file=.env.local scripts/local-role-setup.mjs
// Requires LOCAL_DATABASE_URL (an admin/superuser connection) to already be set, and
// scripts/local-schema-setup.sql to have been applied first (creates the schema + the
// app_current_tenant_id() function this role needs EXECUTE on).
//
// Deliberately NOT run automatically by anything — rotating the password invalidates the
// previous TENANT_DATABASE_URL, so this is a one-time (or explicit, on-purpose) step.

import { randomBytes } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import pg from "pg";

const { Pool } = pg;
const ROLE = "restro_app";
const SCHEMA = "restaurant_cafe_management_os";
const ENV_PATH = ".env.local";
const ENV_KEY = "TENANT_DATABASE_URL";

const adminUrl = process.env.LOCAL_DATABASE_URL;
if (!adminUrl) {
  console.error("LOCAL_DATABASE_URL is not set.");
  process.exit(1);
}

const pool = new Pool({ connectionString: adminUrl, ssl: false });

// base64url charset is [A-Za-z0-9_-] only — safe to splice directly into DDL. ALTER/CREATE ROLE
// don't accept bind parameters for the PASSWORD clause.
const password = randomBytes(24).toString("base64url");

const exists = await pool.query("SELECT 1 FROM pg_roles WHERE rolname = $1", [ROLE]);
if (exists.rows.length === 0) {
  await pool.query(
    `CREATE ROLE ${ROLE} LOGIN PASSWORD '${password}' NOSUPERUSER NOBYPASSRLS NOCREATEDB NOCREATEROLE`,
  );
} else {
  await pool.query(`ALTER ROLE ${ROLE} WITH LOGIN PASSWORD '${password}' NOSUPERUSER NOBYPASSRLS NOCREATEDB NOCREATEROLE`);
}

await pool.query(`GRANT USAGE ON SCHEMA ${SCHEMA} TO ${ROLE}`);
await pool.query(`ALTER DEFAULT PRIVILEGES IN SCHEMA ${SCHEMA} GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO ${ROLE}`);
await pool.query(`ALTER DEFAULT PRIVILEGES IN SCHEMA ${SCHEMA} GRANT USAGE, SELECT ON SEQUENCES TO ${ROLE}`);
await pool.query(`GRANT EXECUTE ON FUNCTION public.app_current_tenant_id() TO ${ROLE}`);

await pool.end();

const url = `postgresql://${ROLE}:${password}@localhost:5432/postgres`;
const existingEnv = readFileSync(ENV_PATH, "utf8");
const withoutOld = existingEnv
  .split("\n")
  .filter((line) => !line.startsWith(`${ENV_KEY}=`))
  .join("\n")
  .replace(/\n+$/, "\n");
writeFileSync(ENV_PATH, `${withoutOld}${ENV_KEY}=${url}\n`);

console.log(`${ROLE} configured. ${ENV_KEY} written to ${ENV_PATH} (not printed here).`);

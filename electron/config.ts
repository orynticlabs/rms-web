import { app } from 'electron';
import { randomBytes } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

// Production config for the spawned backend + frontend — there's no project folder with a .env
// on an installed machine, so this lives in app.getPath('userData')/config.json instead. Postgres
// and Redis are assumed already installed/running on the target machine (not bundled — see the
// plan's "Desktop-only packaging" stage); everything here just needs editing if that machine's
// setup differs from the placeholder defaults below. Secrets (JWT/webhook) are generated fresh
// per install on first run rather than baked into shipped source — a hardcoded secret in the
// app bundle would let anyone forge valid tokens against every installed copy.
//
// restaurant-cafe-backend (rms-server, NestJS) and this frontend are two SEPARATE systems with
// their own separate Postgres databases and roles (see AGENTS.md "Per-product schema + RLS") —
// the backend never reads this frontend's LOCAL_DATABASE_URL/TENANT_DATABASE_URL, and this
// frontend never reads the backend's AUTH_RUNTIME_DATABASE_URL/BUSINESS_RUNTIME_DATABASE_URL.
// Every field below is named to match EXACTLY what each process's own code reads
// (restaurant-cafe-backend/src/prisma/*.ts for the AUTH_*/BUSINESS_* pair,
// orycms/lib/tenant-db.ts for LOCAL_*/TENANT_*) — previously this config sent the backend a
// `DATABASE_URL`/`RUNTIME_DATABASE_URL` pair that the backend's Prisma services never actually
// read (they read AUTH_RUNTIME_DATABASE_URL/BUSINESS_RUNTIME_DATABASE_URL instead) and reused
// that SAME value as this frontend's own LOCAL_DATABASE_URL, conflating the backend's auth
// database with the frontend's local schema database — fixed here to two genuinely separate pairs.

export interface BackendConfig {
  // restaurant-cafe-backend's own two Prisma databases (restro_app role — NOBYPASSRLS).
  AUTH_RUNTIME_DATABASE_URL: string;
  /** A per-tenant database template — restaurant-cafe-backend swaps the database name out of
   * this per tenant (src/prisma/prisma.service.ts#databaseNameFor), same host/role/credentials. */
  BUSINESS_RUNTIME_DATABASE_URL: string;
  REDIS_URL: string;
  JWT_ACCESS_SECRET: string;
  RESTAURANT_CAFE_WEBHOOK_SECRET: string;
  PORT: string;
  /** This frontend's own port in the packaged app — server-manager.ts spawns it on this port
   * and tells the backend to allow CORS from it; main.ts loads this same port as START_URL. */
  FRONTEND_PORT: string;

  // This frontend's own local app-data schema (restaurant_cafe_management_os) — a THIRD,
  // separate database from the two above. LOCAL_DATABASE_URL is the one-time DDL/superuser
  // connection (scripts/local-schema-setup.sql, local-role-setup.mjs); TENANT_DATABASE_URL is
  // the restro_app role every request actually runs as (orycms/lib/tenant-db.ts).
  LOCAL_DATABASE_URL: string;
  TENANT_DATABASE_URL: string;
}

function configPath(): string {
  return path.join(app.getPath('userData'), 'config.json');
}

function defaults(): BackendConfig {
  return {
    AUTH_RUNTIME_DATABASE_URL: 'postgresql://restro_app:CHANGE_ME@localhost:5432/restaurant_cafe_auth',
    BUSINESS_RUNTIME_DATABASE_URL: 'postgresql://restro_app:CHANGE_ME@localhost:5432/restaurant_cafe_business',
    REDIS_URL: 'redis://127.0.0.1:6379',
    JWT_ACCESS_SECRET: randomBytes(48).toString('base64url'),
    RESTAURANT_CAFE_WEBHOOK_SECRET: randomBytes(32).toString('base64url'),
    PORT: '3010',
    FRONTEND_PORT: '3002',
    LOCAL_DATABASE_URL: 'postgresql://postgres@localhost:5432/restaurant_cafe_management',
    TENANT_DATABASE_URL: 'postgresql://restro_app:CHANGE_ME@localhost:5432/restaurant_cafe_management',
  };
}

/** Reads config.json, creating it with fresh defaults on first launch if missing. Edit the file
 * directly (path shown in electron/README.md) to point at a real Postgres/Redis setup. */
export function loadBackendConfig(): BackendConfig {
  const file = configPath();
  if (existsSync(file)) {
    try {
      return { ...defaults(), ...JSON.parse(readFileSync(file, 'utf8')) };
    } catch {
      // Fall through to regenerating — a corrupt config.json shouldn't block launch.
    }
  }
  const config = defaults();
  writeFileSync(file, JSON.stringify(config, null, 2));
  return config;
}

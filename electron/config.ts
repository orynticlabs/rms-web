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
// One database: the backend (rms-server) owns it — Postgres database `postgres`, schema
// `restaurant_cafe_management_os`, every tenant isolated by tenant_id + RLS — and the frontend is
// UI-only (it reaches the backend through its same-origin /api/backend proxy and never connects
// to Postgres itself). Field names match exactly what rms-server reads (src/prisma/auth-prisma.service.ts).

export interface BackendConfig {
  /** The backend's runtime connection (restro_app role — NOBYPASSRLS, so RLS always applies). */
  RUNTIME_DATABASE_URL: string;
  REDIS_URL: string;
  JWT_ACCESS_SECRET: string;
  RESTAURANT_CAFE_WEBHOOK_SECRET: string;
  PORT: string;
  /** This frontend's own port in the packaged app — server-manager.ts spawns it on this port
   * and tells the backend to allow CORS from it; main.ts loads this same port as START_URL. */
  FRONTEND_PORT: string;
}

function configPath(): string {
  return path.join(app.getPath('userData'), 'config.json');
}

function defaults(): BackendConfig {
  return {
    RUNTIME_DATABASE_URL: 'postgresql://restro_app:CHANGE_ME@localhost:5432/postgres?schema=restaurant_cafe_management_os',
    REDIS_URL: 'redis://127.0.0.1:6379',
    JWT_ACCESS_SECRET: randomBytes(48).toString('base64url'),
    RESTAURANT_CAFE_WEBHOOK_SECRET: randomBytes(32).toString('base64url'),
    PORT: '3010',
    FRONTEND_PORT: '3002',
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

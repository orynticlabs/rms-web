// Builds restaurant-cafe-frontend (Next.js standalone) and restaurant-cafe-backend (NestJS),
// then copies both outputs into resources/{frontend,backend}/ so electron-builder can bundle
// them as extraResources — see electron/server-manager.ts (spawns these at runtime) and the
// plan's "Desktop-only packaging" stage. Run via `npm run electron:build`, before dist:mac/win.
//
// Deliberately does NOT copy restaurant-cafe-backend/.env — real dev secrets must never ship
// inside the installer. Production config lives in config.json (electron/config.ts), generated
// fresh per install.

import { execSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, rmSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const FRONTEND_ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const BACKEND_ROOT = path.join(FRONTEND_ROOT, "..", "rms-server");
const RESOURCES_ROOT = path.join(FRONTEND_ROOT, "resources");

function run(cmd, cwd) {
  console.log(`\n$ ${cmd}  (in ${cwd})`);
  execSync(cmd, { cwd, stdio: "inherit" });
}

function freshDir(dir) {
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
}

// ── Frontend: Next.js standalone build ──────────────────────────────────────
console.log("=== Building frontend (Next.js standalone) ===");
run("npm run build", FRONTEND_ROOT);

const standaloneDir = path.join(FRONTEND_ROOT, ".next", "standalone");
if (!existsSync(standaloneDir)) {
  throw new Error(`Expected ${standaloneDir} — check next.config.ts has output: "standalone".`);
}
// Next's documented standalone layout: public/ and .next/static/ must be copied in manually.
cpSync(path.join(FRONTEND_ROOT, "public"), path.join(standaloneDir, "public"), { recursive: true });
mkdirSync(path.join(standaloneDir, ".next"), { recursive: true });
cpSync(path.join(FRONTEND_ROOT, ".next", "static"), path.join(standaloneDir, ".next", "static"), { recursive: true });

const frontendResourceDir = path.join(RESOURCES_ROOT, "frontend");
freshDir(frontendResourceDir);
cpSync(standaloneDir, frontendResourceDir, { recursive: true });
console.log(`Frontend copied to ${frontendResourceDir}`);

// ── Backend: NestJS build ───────────────────────────────────────────────────
console.log("\n=== Building backend (NestJS) ===");
if (!existsSync(BACKEND_ROOT)) {
  throw new Error(`Expected rms-server at ${BACKEND_ROOT} (sibling directory).`);
}
run("npm run build", BACKEND_ROOT);
run("npx prisma generate --schema prisma/auth/schema.prisma", BACKEND_ROOT);
run("npx prisma generate --schema prisma/business/schema.prisma", BACKEND_ROOT);

const backendResourceDir = path.join(RESOURCES_ROOT, "backend");
freshDir(backendResourceDir);
for (const entry of ["dist", "generated", "node_modules", "package.json"]) {
  const src = path.join(BACKEND_ROOT, entry);
  if (existsSync(src)) cpSync(src, path.join(backendResourceDir, entry), { recursive: true });
}
console.log(`Backend copied to ${backendResourceDir} (full node_modules — not pruned to production yet, see plan for follow-up)`);

console.log("\nDone. Run `npm run dist:mac` or `npm run dist:win` next.");

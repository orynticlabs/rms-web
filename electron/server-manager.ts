import { type ChildProcess, spawn } from 'node:child_process';
import path from 'node:path';
import type { BackendConfig } from './config.js';

// Packaged-mode only (gated on app.isPackaged in main.ts) — spawns the backend and frontend
// servers using Electron's own bundled Node runtime (ELECTRON_RUN_AS_NODE), so no separate
// Node install needs bundling. Dev mode never touches this file — electron:dev still just loads
// whatever you already have running via `npm run dev` / backend `npm run start:dev`.

const HEALTH_POLL_INTERVAL_MS = 500;
const HEALTH_POLL_TIMEOUT_MS = 30_000;

let backendProcess: ChildProcess | null = null;
let frontendProcess: ChildProcess | null = null;

function spawnNode(scriptPath: string, env: NodeJS.ProcessEnv): ChildProcess {
  return spawn(process.execPath, [scriptPath], {
    env: { ...process.env, ...env, ELECTRON_RUN_AS_NODE: '1' },
    stdio: 'inherit',
  });
}

export function startServers(resourcesPath: string, backendConfig: BackendConfig): void {
  // The backend owns the one database (see config.ts).
  backendProcess = spawnNode(path.join(resourcesPath, 'backend', 'dist', 'main.js'), {
    RUNTIME_DATABASE_URL: backendConfig.RUNTIME_DATABASE_URL,
    REDIS_URL: backendConfig.REDIS_URL,
    JWT_ACCESS_SECRET: backendConfig.JWT_ACCESS_SECRET,
    RESTAURANT_CAFE_WEBHOOK_SECRET: backendConfig.RESTAURANT_CAFE_WEBHOOK_SECRET,
    PORT: backendConfig.PORT,
    CORS_ORIGIN: `http://localhost:${backendConfig.FRONTEND_PORT}`,
  });
  backendProcess.on('exit', (code) => {
    if (code !== null && code !== 0) console.error(`restaurant-cafe-backend exited with code ${code}`);
  });

  // The frontend is UI-only: it gets the backend's address and nothing else.
  frontendProcess = spawnNode(path.join(resourcesPath, 'frontend', 'server.js'), {
    PORT: backendConfig.FRONTEND_PORT,
    BACKEND_URL: `http://localhost:${backendConfig.PORT}`,
  });
  frontendProcess.on('exit', (code) => {
    if (code !== null && code !== 0) console.error(`restaurant-cafe-frontend exited with code ${code}`);
  });
}

export function stopServers(): void {
  for (const proc of [backendProcess, frontendProcess]) {
    if (!proc || proc.killed) continue;
    proc.kill('SIGTERM');
    const pid = proc.pid;
    setTimeout(() => {
      if (pid) {
        try {
          process.kill(pid, 0); // throws if the process is already gone
          process.kill(pid, 'SIGKILL');
        } catch {
          // Already exited — nothing to do.
        }
      }
    }, 3000);
  }
  backendProcess = null;
  frontendProcess = null;
}

async function pingOk(url: string): Promise<boolean> {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(2000) });
    return res.ok;
  } catch {
    return false;
  }
}

/** Resolves once both servers respond, rejects if they haven't by the timeout. */
export async function waitForServers(backendPort: string, frontendPort: string): Promise<void> {
  const deadline = Date.now() + HEALTH_POLL_TIMEOUT_MS;
  while (Date.now() < deadline) {
    const [backendUp, frontendUp] = await Promise.all([
      pingOk(`http://localhost:${backendPort}/health`),
      pingOk(`http://localhost:${frontendPort}/admin/login`),
    ]);
    if (backendUp && frontendUp) return;
    await new Promise((resolve) => setTimeout(resolve, HEALTH_POLL_INTERVAL_MS));
  }
  throw new Error(
    'Backend/frontend servers did not become ready in time — check that Postgres and Redis are running.',
  );
}

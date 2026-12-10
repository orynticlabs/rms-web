# Electron shell

Restaurant & Café OS is now a **desktop-only app**: Electron loads the existing Next.js admin
(`../app/admin`) in a window — same web app, same cookies, same pages, no separate build — and,
in the *installed* app, spawns both the frontend and `restaurant-cafe-backend` itself. There is
no supported public URL or "open it in your browser" path anymore; the installer is the product.
See `/Users/tushargupta/.claude/plans/replicated-singing-hopper.md` ("Desktop-only packaging"
stage) for the full design (secure preload bridge, the JWT round-trip to
`restaurant-cafe-backend`, what's deliberately not built yet: SQLite offline storage, hardware
integration, offline sync, bundling Postgres/Redis themselves).

## Development commands (unchanged — dev mode never spawns servers itself)

Run in two terminals (deliberately independent processes — restart either without the other):

```sh
npm run dev           # Next.js dev server, http://localhost:3002
npm run electron:dev   # compiles electron/*.ts -> electron-dist/, then launches the window
```

`electron:dev` expects `npm run dev` (and the backend's `npm run start:dev`) to already be
running — it does not start them for you. This is `!app.isPackaged` mode in `main.ts`; it's
completely separate code from what the installed app does.

`npm run electron:compile` alone just recompiles `electron/*.ts`, without launching anything.

To exercise the *production* spawn/health-check/shutdown path without a full installer build:
`FORCE_PACKAGED=1 FORCE_RESOURCES_PATH=<dir-with-backend/-and-frontend/-subfolders> npm run electron:dev` —
see `electron/main.ts`'s `isPackagedMode`/`resourcesPath`. Never set either in the real app.

## Building and packaging (production — the installed app spawns its own servers)

```sh
npm run electron:build   # scripts/prepackage.mjs: builds Next.js (standalone) + the backend
                           # (nest build), copies both into resources/{frontend,backend}/
npm run dist:mac          # -> dist/*.dmg (and dist/mac-arm64/*.app)
npm run dist:win          # -> dist/*Setup*.exe (NSIS, x64 — matches Prisma's "windows"
                           #    binaryTarget, which is x64; don't let electron-builder default
                           #    to this machine's own arch if you build from Apple Silicon)
```

Postgres and Redis are **not** bundled — the target machine needs them already
running (same assumption as dev). On first launch, the app writes
`config.json` (connection strings, a freshly generated JWT secret) into its own
`app.getPath('userData')` folder — edit that file if the target machine's Postgres/Redis differ
from the placeholder defaults in `electron/config.ts`.

**Known gap, not yet resolved in this environment**: the freshly-built, unsigned `.app` produced
by `dist:mac` crashed immediately (`SIGTRAP`/`EXC_BREAKPOINT`) when launched directly in this
session's sandboxed shell — diagnosed as specific to this sandbox (a plain, unmodified copy of
the same Electron binary also failed to get a real process-execution grant when copied to a new
path: `sandbox_extension_issue_file_to_process failed`). The actual spawn/health-check/shutdown
logic was separately verified working end-to-end via the `FORCE_PACKAGED` dev-mode path above
(real Postgres/Redis, real backend, real frontend, clean shutdown, no orphaned processes) — only
the *final packaged binary's* launch in this specific sandbox is unconfirmed. Test the real
`.dmg`/`.exe` on an actual machine (double-click, not a sandboxed terminal) before relying on
this gap being nothing.

## Environment variables

| Variable | Purpose |
|---|---|
| `ELECTRON_START_URL` | What the Electron window loads (`electron/main.ts`). Defaults to `http://localhost:3002`. Only needs setting to point at something other than your local dev server. |
| `NEXT_PUBLIC_BACKEND_URL` | In `../.env.local` — where `orycms/lib/backend-api.ts` calls the NestJS backend directly (cross-origin, Bearer JWT). Defaults to `http://localhost:3010`. |
| `FORCE_PACKAGED`, `FORCE_RESOURCES_PATH` | Dev-only debug overrides for testing the production spawn path — see above. |

Production config (installed app only) lives in `config.json` in the app's `userData` folder, not
environment variables — see `electron/config.ts` and "Building and packaging" above.

## What's secure by default, and why

`main.ts`'s `BrowserWindow` uses `contextIsolation: true`, `nodeIntegration: false`,
`sandbox: true` — the renderer (the Next.js pages) never gets direct Node/Electron access.
`preload.ts` exposes exactly one bridge, `window.restroDesktop`:
- `isDesktop`, `platform` — lets the web app detect it's running in Electron
  (`orycms/lib/desktop.ts`).
- `auth.{getToken,setToken,clearToken}` — persists only the JWT *refresh* token, via an IPC
  round-trip to `main.ts`, which encrypts it with Electron's `safeStorage` (OS keychain) before
  writing it to a file under `app.getPath('userData')`. The short-lived access token itself is
  never persisted — it lives in the renderer's memory (`orycms/lib/backend-api.ts`) and is
  re-derived from the refresh token on reload.

Don't widen the preload bridge beyond this without re-reading this section — every new exposed
method is something the renderer (and anything that can inject script into it) can call.

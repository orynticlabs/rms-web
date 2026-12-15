import { app, BrowserWindow, ipcMain, safeStorage } from 'electron';
import { fileURLToPath } from 'node:url';
import { readFile, writeFile, unlink } from 'node:fs/promises';
import path from 'node:path';
import { loadBackendConfig } from './config.js';
import { startServers, stopServers, waitForServers } from './server-manager.js';

// Electron shell — opens the existing Next.js admin in a desktop window, plus a secure IPC
// bridge for the Electron-side JWT (see restaurant-cafe-frontend/orycms/lib/desktop.ts and
// restaurant-cafe-backend's TokenController). SQLite offline storage, hardware integration
// (printers/scanners/cash drawers) and offline sync are still later, separately-scoped phases —
// see /Users/tushargupta/.claude/plans/replicated-singing-hopper.md "Phase 5". This file adds
// none of that yet.
//
// Two distinct run modes, split on `app.isPackaged`:
//  - Dev (`npm run electron:dev`): unchanged from before this stage — just loads whatever's
//    already running on ELECTRON_START_URL (you start `npm run dev` / backend `start:dev`
//    yourself, in separate terminals).
//  - Packaged (the installed app): this process spawns both servers itself (server-manager.ts)
//    using Electron's own bundled Node, waits for them to answer, then loads the real window —
//    see the plan's "Desktop-only packaging" stage for why. Postgres/Redis are NOT spawned —
//    assumed already running on the machine (see electron/config.ts).

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const START_URL = process.env.ELECTRON_START_URL ?? 'http://localhost:3002';
// Lets the packaged-mode spawn/health-check/shutdown path be exercised from `electron:dev`
// without a full installer build — e.g. `FORCE_PACKAGED=1 npm run electron:dev`. Never set in
// the actual packaged app; `app.isPackaged` alone decides that.
const isPackagedMode = app.isPackaged || process.env.FORCE_PACKAGED === '1';

function createWindow(): BrowserWindow {
  const win = new BrowserWindow({
    width: 1280,
    height: 800,
    // Packaged builds get their icon from electron-builder's "build.icon" config (package.json)
    // instead — this only matters for `npm run electron:dev`'s unpackaged window.
    icon: path.join(__dirname, '..', 'build', 'icon.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });
  return win;
}

async function launchPackaged(win: BrowserWindow): Promise<void> {
  await win.loadFile(path.join(__dirname, 'loading.html'));

  const backendConfig = loadBackendConfig();
  // Debug override for exercising this path via FORCE_PACKAGED without a real installer build —
  // see electron/README.md. The real packaged app always uses process.resourcesPath.
  const resourcesPath = process.env.FORCE_RESOURCES_PATH || process.resourcesPath;
  startServers(resourcesPath, backendConfig);

  try {
    await waitForServers(backendConfig.PORT, backendConfig.FRONTEND_PORT);
    await win.loadURL(`http://localhost:${backendConfig.FRONTEND_PORT}`);
  } catch (err) {
    console.error('Startup failed:', err);
    await win.loadFile(path.join(__dirname, 'startup-error.html'));
  }
}

/** Dev mode spawns nothing itself — `npm run dev` (frontend) and `npm run start:dev` (backend)
 * are started separately, in other terminals, per this file's own module comment. Before this
 * fix, a single `loadURL(START_URL)` with nothing running yet threw an unhandled
 * ERR_CONNECTION_REFUSED rejection straight to the terminal and left the window blank — the
 * exact crash reported when `electron:dev` was run before `npm run dev` had finished starting.
 * Shows the same waiting screen the packaged path uses and retries until the dev server answers,
 * instead of crashing on the first attempt. */
async function loadDevUrlWithRetry(win: BrowserWindow, url: string): Promise<void> {
  const deadline = Date.now() + 60_000;
  while (Date.now() < deadline) {
    try {
      await win.loadURL(url);
      return;
    } catch {
      if (win.isDestroyed()) return;
      await win.loadFile(path.join(__dirname, 'loading.html')).catch(() => {});
      await new Promise((resolve) => setTimeout(resolve, 1000));
    }
  }
  console.error(`Dev server at ${url} never came up — is "npm run dev" (and the backend's "npm run start:dev") running?`);
  if (!win.isDestroyed()) await win.loadFile(path.join(__dirname, 'startup-error.html'));
}

app.whenReady().then(async () => {
  registerAuthTokenHandlers();
  const win = createWindow();
  if (isPackagedMode) {
    await launchPackaged(win);
  } else {
    await loadDevUrlWithRetry(win, START_URL);
  }
});

app.on('window-all-closed', () => {
  if (isPackagedMode) stopServers();
  if (process.platform !== 'darwin') app.quit();
});

app.on('before-quit', () => {
  if (isPackagedMode) stopServers();
});

app.on('activate', async () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    const win = createWindow();
    if (isPackagedMode) await launchPackaged(win);
    else await loadDevUrlWithRetry(win, START_URL);
  }
});

// --- Desktop JWT storage ------------------------------------------------------------------
// The renderer (the Next.js admin, running with contextIsolation) never touches the token file
// or safeStorage directly — only through these three IPC handlers, called via the
// window.restroDesktop.auth bridge in preload.ts. Keeps the JWT refresh token out of
// localStorage/renderer-accessible storage, encrypted at rest with the OS keychain
// (safeStorage), same idea as a browser's own credential storage.
//
// `safeStorage.isEncryptionAvailable()` can genuinely be false — an unsigned dev build, no
// unlocked Keychain/credential vault available to this process, some Linux setups with no
// keyring daemon running. Before this fix, both handlers below silently treated that as "do
// nothing" (return null/false) with zero visible error — every "New Backend" screen then showed
// "Please sign in" forever, no matter how many times the user logged in, because the token
// genuinely never reached disk. A plain-text fallback is strictly worse security than encrypted
// storage, but it's still local-disk-only (never sent anywhere) and infinitely better than a
// session that can never actually persist — same tradeoff backend-api.ts's localStorage path
// already accepts for a plain browser tab.
const TOKEN_MAGIC = Buffer.from('RESTRO1:');

function tokenFilePath(): string {
  return path.join(app.getPath('userData'), 'auth-token.enc');
}

function registerAuthTokenHandlers(): void {
  ipcMain.handle('restro-desktop:get-token', async () => {
    try {
      const raw = await readFile(tokenFilePath());
      if (raw.subarray(0, TOKEN_MAGIC.length).equals(TOKEN_MAGIC)) {
        return raw.subarray(TOKEN_MAGIC.length).toString('utf8');
      }
      if (!safeStorage.isEncryptionAvailable()) return null;
      return safeStorage.decryptString(raw);
    } catch {
      return null;
    }
  });

  ipcMain.handle('restro-desktop:set-token', async (_event, token: string) => {
    try {
      if (safeStorage.isEncryptionAvailable()) {
        await writeFile(tokenFilePath(), safeStorage.encryptString(token));
      } else {
        console.warn('safeStorage encryption unavailable — persisting the desktop session token in plain text.');
        await writeFile(tokenFilePath(), Buffer.concat([TOKEN_MAGIC, Buffer.from(token, 'utf8')]));
      }
      return true;
    } catch (err) {
      console.error('Failed to persist desktop session token:', err);
      return false;
    }
  });

  ipcMain.handle('restro-desktop:clear-token', async () => {
    await unlink(tokenFilePath()).catch(() => {});
    return true;
  });
}

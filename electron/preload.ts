import { contextBridge, ipcRenderer } from 'electron';

// contextIsolation is on (main.ts), so the renderer (the Next.js admin UI) never gets direct
// Node/Electron access — only what's explicitly exposed here, through the sandboxed bridge.
//
// `auth` persists only the JWT *refresh* token (encrypted via main.ts's safeStorage-backed IPC
// handlers) — the short-lived access token stays in the renderer's own memory
// (orycms/lib/desktop.ts), re-derived from the refresh token on load. Nothing hardware-related
// yet (printers/scanners/cash drawers, SQLite offline sync) — that's a later, separately-scoped
// phase.
contextBridge.exposeInMainWorld('restroDesktop', {
  isDesktop: true,
  platform: process.platform,
  auth: {
    getToken: (): Promise<string | null> => ipcRenderer.invoke('restro-desktop:get-token'),
    setToken: (token: string): Promise<boolean> => ipcRenderer.invoke('restro-desktop:set-token', token),
    clearToken: (): Promise<boolean> => ipcRenderer.invoke('restro-desktop:clear-token'),
  },
});

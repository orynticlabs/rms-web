"use client";

// Centralized client for calling the NestJS backend (restaurant-cafe-backend) DIRECTLY —
// cross-origin (:3002 -> :3010) with a Bearer JWT, as opposed to orycms/lib/client-api.ts, which
// stays same-origin + cookie for every existing admin page. Kept as two separate small modules
// rather than one branching client: the auth mechanics genuinely differ (see the plan,
// "Stage: Electron <-> Next.js <-> NestJS integration").
//
// A dozen+ "(New Backend)" admin screens now depend on this client surviving normal browser
// navigation (reload, typing a URL, a new tab) — the refresh token persists to localStorage for
// a plain browser tab, same as the Electron bridge persists it to disk. The access token itself
// stays memory-only (short-lived, re-derived from the refresh token on load) — see
// orycms/lib/desktop.ts for where persistence comes from when the Electron bridge is present.

import { ApiError } from "./client-api";
import { getDesktopBridge } from "./desktop";

/** Same-origin proxy to rms-server (next.config.ts rewrite) — the only backend this UI talks to. */
export const BACKEND_URL = "/api/backend";

export interface BackendUser {
  id: string;
  tenantId: string;
  name: string;
  email: string;
}

interface TokenLoginResponse {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  deviceId: string;
  user: BackendUser;
}

interface TokenRefreshResponse {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  user: TokenLoginResponse["user"];
}

// Access token: memory-only, intentionally never persisted (short-lived, re-derived from the
// refresh token on load). Refresh token: persisted via the Electron bridge when present,
// otherwise localStorage — see the module comment above.
const REFRESH_TOKEN_STORAGE_KEY = "restro-desktop-refresh-token";
let accessToken: string | null = null;
// The access token's own JWT payload only carries `sub`/`tenantId` (see rms-server's
// TokenService.signAccessToken) — name/email never round-trip through it. This is the only place
// those fields exist client-side at all, since there's no guarded "me" endpoint yet (AuthController's
// GET /auth/me is cookie-only, not reachable via this Bearer client).
let currentUser: BackendUser | null = null;

async function getStoredRefreshToken(): Promise<string | null> {
  const bridge = getDesktopBridge();
  if (bridge) return bridge.auth.getToken();
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(REFRESH_TOKEN_STORAGE_KEY);
}

async function storeRefreshToken(token: string): Promise<void> {
  const bridge = getDesktopBridge();
  if (bridge) await bridge.auth.setToken(token);
  else if (typeof window !== "undefined") window.localStorage.setItem(REFRESH_TOKEN_STORAGE_KEY, token);
}

async function clearStoredRefreshToken(): Promise<void> {
  const bridge = getDesktopBridge();
  if (bridge) await bridge.auth.clearToken();
  else if (typeof window !== "undefined") window.localStorage.removeItem(REFRESH_TOKEN_STORAGE_KEY);
}

/** Call right after the existing cookie login succeeds (see app/admin/login/page.tsx) — a
 * second, additive login against the backend's own JWT strategy. Best-effort: callers should
 * never let a failure here block the real (cookie) login. */
export async function desktopLogin(
  email: string,
  password: string,
  deviceLabel?: string,
): Promise<void> {
  const res = await fetch(`${BACKEND_URL}/auth/token/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password, deviceKind: "desktop_pos", deviceLabel }),
  });
  const body = (await res.json().catch(() => null)) as
    | { success?: boolean; data?: TokenLoginResponse; error?: { code?: string; message: string } }
    | null;
  if (!res.ok || !body?.success || !body.data) {
    throw new ApiError(body?.error?.message ?? "Desktop login failed.", res.status, body?.error?.code);
  }
  accessToken = body.data.accessToken;
  currentUser = body.data.user;
  await storeRefreshToken(body.data.refreshToken);
}

/** Call from the existing logout handler (orycms/components/dashboard/Topbar.tsx) — clears the
 * desktop token regardless of whether the backend call succeeds. */
export async function desktopLogout(): Promise<void> {
  const refreshToken = await getStoredRefreshToken();
  accessToken = null;
  currentUser = null;
  await clearStoredRefreshToken();
  if (!refreshToken) return;
  await fetch(`${BACKEND_URL}/auth/token/logout`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refreshToken }),
  }).catch(() => {});
}

async function refreshAccessToken(): Promise<boolean> {
  const refreshToken = await getStoredRefreshToken();
  if (!refreshToken) return false;

  const res = await fetch(`${BACKEND_URL}/auth/token/refresh`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refreshToken }),
  });
  const body = (await res.json().catch(() => null)) as
    | { success?: boolean; data?: TokenRefreshResponse }
    | null;
  if (!res.ok || !body?.success || !body.data) {
    accessToken = null;
    await clearStoredRefreshToken();
    return false;
  }
  accessToken = body.data.accessToken;
  currentUser = body.data.user;
  await storeRefreshToken(body.data.refreshToken);
  return true;
}

/** Name/email/tenantId for whoever's desktop session is active, or null if there isn't one yet
 * (first ever load before `refreshAccessToken` has run — call `hasDesktopSession()`/trigger a
 * `backendApi` call first if you need this reliably on mount). */
export function getCurrentBackendUser(): BackendUser | null {
  return currentUser;
}

/** True once a desktop session exists (in-memory access token, or a refresh token to derive one
 * from) — lets a UI (e.g. the Topbar badge) show desktop-auth status without forcing a call. */
export async function hasDesktopSession(): Promise<boolean> {
  if (accessToken) return true;
  return (await getStoredRefreshToken()) !== null;
}

/** Shared ensure-token + 401-retry-once logic for both the JSON client (backendApi) and the
 * multipart upload client (backendApiUpload) below — `buildHeaders` lets each caller add its own
 * Content-Type (or omit it, for FormData, where the browser must set its own multipart boundary). */
async function authFetch(path: string, init: RequestInit | undefined, buildHeaders: () => HeadersInit): Promise<Response> {
  if (!accessToken) await refreshAccessToken();

  const doFetch = () =>
    fetch(`${BACKEND_URL}${path}`, { credentials: "include", ...init, headers: { ...buildHeaders(), ...init?.headers } });

  let res = await doFetch();
  if (res.status === 401 && (await refreshAccessToken())) {
    res = await doFetch();
  }
  return res;
}

async function parseEnvelope<T>(res: Response): Promise<T> {
  const body = (await res.json().catch(() => null)) as
    | { success?: boolean; data?: T; error?: { code?: string; message: string } }
    | null;
  if (!res.ok || !body?.success) {
    throw new ApiError(body?.error?.message ?? "Request failed.", res.status, body?.error?.code);
  }
  return body.data as T;
}

export async function backendApi<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await authFetch(path, init, () => ({
    "Content-Type": "application/json",
    ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
  }));
  return parseEnvelope<T>(res);
}

/** Same auth/retry contract as backendApi, for a multipart `FormData` body (file uploads) — never
 * sets Content-Type itself, so the browser can add the multipart boundary. */
export async function backendApiUpload<T>(path: string, form: FormData): Promise<T> {
  const res = await authFetch(path, { method: "POST", body: form }, () => (accessToken ? { Authorization: `Bearer ${accessToken}` } : ({} as HeadersInit)));
  return parseEnvelope<T>(res);
}

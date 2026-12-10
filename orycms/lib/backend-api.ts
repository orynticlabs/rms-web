"use client";

// Centralized client for calling the NestJS backend (restaurant-cafe-backend) DIRECTLY —
// cross-origin (:3002 -> :3010) with a Bearer JWT, as opposed to orycms/lib/client-api.ts, which
// stays same-origin + cookie for every existing admin page. Kept as two separate small modules
// rather than one branching client: the auth mechanics genuinely differ (see the plan,
// "Stage: Electron <-> Next.js <-> NestJS integration").
//
// Desktop-only in practice today: nothing in the existing admin pages needs this yet, but it
// works the same in a plain browser tab too (access token just lives in memory for that tab's
// lifetime, with no persisted refresh token — see orycms/lib/desktop.ts for where persistence
// comes from when the Electron bridge is present).

import { ApiError } from "./client-api";
import { getDesktopBridge } from "./desktop";

export const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL ?? "http://localhost:3010";

interface TokenLoginResponse {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  deviceId: string;
  user: { id: string; tenantId: string; name: string; email: string };
}

interface TokenRefreshResponse {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  user: TokenLoginResponse["user"];
}

// Access token: memory-only, intentionally never persisted (short-lived, re-derived from the
// refresh token on reload). Refresh token: persisted via the Electron bridge when present,
// otherwise also memory-only (so a plain browser tab still works for the lifetime of the tab,
// just doesn't survive a reload — acceptable, since no existing page depends on this client).
let accessToken: string | null = null;
let refreshTokenMemory: string | null = null;

async function getStoredRefreshToken(): Promise<string | null> {
  const bridge = getDesktopBridge();
  return bridge ? bridge.auth.getToken() : refreshTokenMemory;
}

async function storeRefreshToken(token: string): Promise<void> {
  const bridge = getDesktopBridge();
  if (bridge) await bridge.auth.setToken(token);
  else refreshTokenMemory = token;
}

async function clearStoredRefreshToken(): Promise<void> {
  const bridge = getDesktopBridge();
  if (bridge) await bridge.auth.clearToken();
  refreshTokenMemory = null;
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
  await storeRefreshToken(body.data.refreshToken);
}

/** Call from the existing logout handler (orycms/components/dashboard/Topbar.tsx) — clears the
 * desktop token regardless of whether the backend call succeeds. */
export async function desktopLogout(): Promise<void> {
  const refreshToken = await getStoredRefreshToken();
  accessToken = null;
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
  await storeRefreshToken(body.data.refreshToken);
  return true;
}

/** True once a desktop session exists (in-memory access token, or a refresh token to derive one
 * from) — lets a UI (e.g. the Topbar badge) show desktop-auth status without forcing a call. */
export async function hasDesktopSession(): Promise<boolean> {
  if (accessToken) return true;
  return (await getStoredRefreshToken()) !== null;
}

export async function backendApi<T>(path: string, init?: RequestInit): Promise<T> {
  if (!accessToken) await refreshAccessToken();

  const doFetch = () =>
    fetch(`${BACKEND_URL}${path}`, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
        ...init?.headers,
      },
    });

  let res = await doFetch();
  if (res.status === 401 && (await refreshAccessToken())) {
    res = await doFetch();
  }

  const body = (await res.json().catch(() => null)) as
    | { success?: boolean; data?: T; error?: { code?: string; message: string } }
    | null;
  if (!res.ok || !body?.success) {
    throw new ApiError(body?.error?.message ?? "Request failed.", res.status, body?.error?.code);
  }
  return body.data as T;
}

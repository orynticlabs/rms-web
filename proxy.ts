import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// Must match SESSION_COOKIE in rms-server/src/auth/session.service.ts — the one backend sets it
// on this origin through the /api/backend proxy. Kept a plain constant (no imports) so it stays
// edge-compatible.
const SESSION_COOKIE = "restro_session";

// <slug>.localhost(:port) -> /site/<slug>, so a tenant's dedicated local URL
// (http://matrix-cafe.localhost:3002) actually loads their themed storefront, matching what
// catalog's setup wizard previews (../catalog/src/lib/domain.ts, NEXT_PUBLIC_SUBDOMAIN_ROOT).
// *.localhost resolves to 127.0.0.1 automatically in every modern browser/OS — no DNS or hosts-
// file setup needed. This is dev-only: in production the real domain is orynticlabs.com, whose
// subdomain routing needs real DNS + a reverse proxy, which this app doesn't have — see
// API_INTEGRATION.md. Never applies to /api or /_next requests, or to a request that already has
// a file extension (static assets), so client-side fetches and assets keep working regardless of
// which host they were made from.
const SUBDOMAIN_RE = /^([a-z0-9-]+)\.localhost(?::\d+)?$/i;
const RESERVED_LABELS = new Set(["www", "admin", "api"]);

function isAssetOrApiPath(pathname: string): boolean {
  return pathname.startsWith("/_next") || pathname.startsWith("/api") || /\.[a-zA-Z0-9]+$/.test(pathname);
}

// Cheap, edge-safe check: cookie presence only (no DB call). This blocks the obvious case of an
// unauthenticated visit to /admin/*. The real validity check (not expired/revoked) happens
// server-side via /api/backend/auth/me, which the session provider calls on every page and redirects on
// if it fails — see orycms/hooks/use-orycms-session.tsx.
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const host = request.headers.get("host") ?? "";

  if (!isAssetOrApiPath(pathname)) {
    const subdomain = host.match(SUBDOMAIN_RE)?.[1];
    if (subdomain && !RESERVED_LABELS.has(subdomain)) {
      const url = request.nextUrl.clone();
      url.pathname = `/site/${subdomain}`;
      return NextResponse.rewrite(url);
    }
  }

  // Bare host, root path: send visitors to the admin shell. Was a next.config.ts redirect; moved
  // here so it only fires when the subdomain check above didn't already handle the request — see
  // next.config.ts's comment for why the two can't coexist as separate mechanisms.
  if (pathname === "/") {
    return NextResponse.redirect(new URL("/admin", request.url));
  }

  // Two guarded shells share this one cookie-presence check: the desktop admin (/admin) and the
  // mobile Waiter Panel (/waiter, app/waiter) — same backend/auth, separate frontends, see
  // app/waiter/layout.tsx. Each redirects to its own login page, not the other shell's.
  const guardedPrefix = pathname.startsWith("/admin") ? "/admin" : pathname.startsWith("/waiter") ? "/waiter" : null;
  if (!guardedPrefix || pathname === `${guardedPrefix}/login`) {
    return NextResponse.next();
  }
  if (!request.cookies.has(SESSION_COOKIE)) {
    const url = new URL(`${guardedPrefix}/login`, request.url);
    url.searchParams.set("from", pathname);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};

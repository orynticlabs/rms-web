import type { NextConfig } from "next";

// The "/" -> "/admin" redirect used to live here, but next.config.ts redirects are evaluated
// against the ORIGINAL request path, ignoring anything middleware already rewrote — so a
// *.localhost subdomain request for "/" (which middleware.ts rewrites to /site/<slug>) was
// still redirected straight to /admin, before the storefront ever got a chance to render.
// Moved into middleware.ts so subdomain detection runs first and this only applies when there
// isn't one.
// Per-feature cutover to the NestJS backend (restaurant-cafe-backend), without touching
// client-api.ts or any admin page: only the path prefixes listed here are proxied there, so
// an unmigrated route keeps falling through to this app's own app/api/** handler. See
// /Users/tushargupta/.claude/plans/replicated-singing-hopper.md for the migration plan.
// Browser requests stay same-origin (cookies keep working with no CORS/credentials change);
// BACKEND_URL points at the NestJS service directly since this proxy happens server-side.
const BACKEND_URL = process.env.BACKEND_URL ?? "http://localhost:3010";
const MIGRATED_API_PREFIXES: string[] = [
  // "auth", // Phase 1 — enable once verified end-to-end through this proxy.
];

const nextConfig: NextConfig = {
  // Self-contained server + pruned node_modules under .next/standalone — what the Electron
  // desktop packaging (electron/main.ts, scripts/prepackage.mjs) ships instead of the full dev
  // node_modules. Doesn't change `next dev` at all.
  output: "standalone",
  experimental: {
    optimizePackageImports: ["lucide-react", "recharts", "date-fns"],
  },
  async rewrites() {
    return MIGRATED_API_PREFIXES.map((prefix) => ({
      source: `/api/${prefix}/:path*`,
      destination: `${BACKEND_URL}/${prefix}/:path*`,
    }));
  },
};

export default nextConfig;

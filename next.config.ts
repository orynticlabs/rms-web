import type { NextConfig } from "next";

// The "/" -> "/admin" redirect used to live here, but next.config.ts redirects are evaluated
// against the ORIGINAL request path, ignoring anything middleware already rewrote — so a
// *.localhost subdomain request for "/" (which middleware.ts rewrites to /site/<slug>) was
// still redirected straight to /admin, before the storefront ever got a chance to render.
// Moved into middleware.ts so subdomain detection runs first and this only applies when there
// isn't one.
// rms-web is UI-only: every data call goes to the one backend (rms-server) through this
// same-origin proxy, so the browser and the Electron shell share one origin and one cookie session
// (no CORS). BACKEND_URL is server-side only.
const BACKEND_URL = process.env.BACKEND_URL ?? "http://localhost:3010";

const nextConfig: NextConfig = {
  // Self-contained server + pruned node_modules under .next/standalone — what the Electron
  // desktop packaging (electron/main.ts, scripts/prepackage.mjs) ships instead of the full dev
  // node_modules. Doesn't change `next dev` at all.
  output: "standalone",
  experimental: {
    optimizePackageImports: ["lucide-react", "recharts", "date-fns"],
  },
  async rewrites() {
    return [{ source: "/api/backend/:path*", destination: `${BACKEND_URL}/:path*` }];
  },
};

export default nextConfig;

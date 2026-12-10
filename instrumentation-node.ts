// Node-only half of instrumentation.ts, split into its own file so the edge runtime's build of
// instrumentation.ts never has to resolve `pg` (its `pg-connection-string` dependency needs
// `fs`, which doesn't exist on the edge). instrumentation.ts only reaches this file via a
// dynamic import() gated on NEXT_RUNTIME === "nodejs" — Next's documented pattern for keeping
// Node-only instrumentation code out of the edge bundle.

import { BOLD, DIM, GREEN, RED, RESET, YELLOW, color } from "@/lib/term-colors";

interface DbCheckResult {
  label: string;
  envVar: string;
  configured: boolean;
  ok: boolean;
  ms: number;
  detail?: string;
}

async function checkDb(label: string, envVar: string, useSsl: boolean): Promise<DbCheckResult> {
  const connectionString = process.env[envVar];
  if (!connectionString) return { label, envVar, configured: false, ok: false, ms: 0 };

  const { Pool } = await import("pg");
  // Neon requires TLS; a plain local Postgres (LOCAL_DATABASE_URL) typically doesn't have it
  // enabled at all, so forcing ssl there just fails every connection with "server does not
  // support SSL connections".
  const pool = new Pool({ connectionString, ssl: useSsl ? { rejectUnauthorized: false } : false, max: 1, connectionTimeoutMillis: 2500 });
  const start = performance.now();
  try {
    await pool.query("SELECT 1");
    return { label, envVar, configured: true, ok: true, ms: Math.round(performance.now() - start) };
  } catch (err) {
    return { label, envVar, configured: true, ok: false, ms: Math.round(performance.now() - start), detail: err instanceof Error ? err.message : String(err) };
  } finally {
    await pool.end().catch(() => {});
  }
}

async function checkRedis(): Promise<DbCheckResult> {
  const label = "Redis (cache)";
  const connectionString = process.env.REDIS_URL;
  if (!connectionString) return { label, envVar: "REDIS_URL", configured: false, ok: false, ms: 0 };

  const { default: Redis } = await import("ioredis");
  const redis = new Redis(connectionString, { maxRetriesPerRequest: 1, retryStrategy: () => null, lazyConnect: true });
  const start = performance.now();
  try {
    await redis.connect();
    await redis.ping();
    return { label, envVar: "REDIS_URL", configured: true, ok: true, ms: Math.round(performance.now() - start) };
  } catch (err) {
    return { label, envVar: "REDIS_URL", configured: true, ok: false, ms: Math.round(performance.now() - start), detail: err instanceof Error ? err.message : String(err) };
  } finally {
    redis.disconnect();
  }
}

function printBanner(results: DbCheckResult[]) {
  const width = 54;
  const line = (s: string) => `${DIM}│${RESET} ${s.padEnd(width - 2)}${DIM}│${RESET}`;
  const rule = (ch: string) => `${DIM}${ch.repeat(width)}${RESET}`;

  console.log();
  console.log(rule("─"));
  console.log(line(color(BOLD, "Restaurant & Café OS — Database Status")));
  console.log(rule("─"));
  for (const r of results) {
    let status: string;
    if (!r.configured) {
      status = color(YELLOW, "not configured");
    } else if (r.ok) {
      status = `${color(GREEN, "✓ connected")} ${DIM}${r.ms}ms${RESET}`;
    } else {
      status = color(RED, "✗ unreachable");
    }
    console.log(line(`${r.label.padEnd(16)} ${status}`));
    if (r.configured && !r.ok && r.detail) {
      console.log(line(`  ${DIM}${r.detail.slice(0, 48)}${RESET}`));
    }
  }
  console.log(rule("─"));
  console.log();
}

const results = await Promise.all([
  checkDb("Local Postgres", "LOCAL_DATABASE_URL", false),
  checkDb("Tenant role (RLS)", "TENANT_DATABASE_URL", false),
  checkRedis(),
]);
printBanner(results);

if (results[2].configured && !results[2].ok) {
  console.log(color(YELLOW, "  ⚠ Redis is unreachable — rate limiting falls back to Postgres and the public menu cache is skipped; nothing breaks, just slower."));
  console.log();
}

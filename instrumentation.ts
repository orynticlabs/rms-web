// Runs once when the Next.js server process starts, for BOTH the nodejs and edge runtimes —
// Next builds a separate bundle of this file per runtime. The nodejs-only logic (the DB status
// banner, which needs `pg`) lives in instrumentation-node.ts and is reached only through the
// dynamic import() below, gated on NEXT_RUNTIME. Keep this file itself free of any import that
// isn't edge-safe: a static top-level `pg` import here (even one only used inside an `if`)
// still fails the edge bundle, since `pg-connection-string` needs `fs`, which doesn't exist
// there — that's what caused the "Module not found: Can't resolve 'fs'" build error.
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    await import("./instrumentation-node");
  }
}

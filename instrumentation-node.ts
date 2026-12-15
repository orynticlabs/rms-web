// Node-only half of instrumentation.ts (reached via a dynamic import() gated on
// NEXT_RUNTIME === "nodejs"). Prints a one-line startup check: rms-web is UI-only and has no
// database of its own — the one thing it depends on is the backend (rms-server), which owns the
// database. Checked against the same BACKEND_URL next.config.ts proxies /api/backend/* to.

import { BOLD, DIM, GREEN, RED, RESET, YELLOW, color } from "@/lib/term-colors";

const baseUrl = process.env.BACKEND_URL ?? "http://localhost:3010";
const start = performance.now();
let ok = false;
let detail = "";
try {
  const res = await fetch(`${baseUrl}/health`, { signal: AbortSignal.timeout(2500) });
  ok = res.ok;
  if (!ok) detail = `HTTP ${res.status} from ${baseUrl}`;
} catch (err) {
  detail = `${baseUrl} — ${err instanceof Error ? err.message : String(err)}`;
}
const ms = Math.round(performance.now() - start);

const width = 54;
const line = (s: string) => `${DIM}│${RESET} ${s.padEnd(width - 2)}${DIM}│${RESET}`;
const rule = `${DIM}${"─".repeat(width)}${RESET}`;
console.log();
console.log(rule);
console.log(line(color(BOLD, "Restaurant & Café OS — System Status")));
console.log(rule);
console.log(line(`${"Backend (rms-server)".padEnd(20)} ${ok ? `${color(GREEN, "✓ connected")} ${DIM}${ms}ms${RESET}` : color(RED, "✗ unreachable")}`));
if (!ok && detail) console.log(line(`  ${DIM}${detail.slice(0, 48)}${RESET}`));
console.log(rule);
console.log();
if (!ok) {
  console.log(color(YELLOW, "  ⚠ The backend is unreachable — every screen needs it (npm run start:dev in rms-server)."));
  console.log();
}

import { fail, ok } from "@/lib/api";
import { resolveQrWith, QR_TOKEN_RE } from "@/lib/table-qr";
import { flagTable, getPublicTab } from "@/lib/table-sessions";
import { withTenant } from "@/lib/tenant-db";
import { checkRateLimit } from "@/lib/rate-limit";

// Public, for guests at a table (they hold the table's QR token — that's the credential).
// GET  → the table's running tab: items + total, no other diners' names or phones.
// POST → "Call waiter" / "Request bill".

async function resolve(tenantId: string, token: string) {
  if (!tenantId || !QR_TOKEN_RE.test(token)) return null;
  return withTenant(tenantId, async (c) => {
    const qr = await resolveQrWith(c, tenantId, token);
    if (!qr) return null;
    return { qr, tab: await getPublicTab(c, tenantId, qr.tableId) };
  });
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const found = await resolve(url.searchParams.get("tenantId") ?? "", url.searchParams.get("qr") ?? "");
  if (!found) return fail(404, "NOT_FOUND", "Table not found.");
  return ok({ tableLabel: found.qr.tableLabel, paused: !found.qr.isActive, tab: found.tab });
}

export async function POST(request: Request) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0].trim() || request.headers.get("x-real-ip") || "unknown-client";
  const rate = await checkRateLimit(`restro_table_call_${ip}`, 10, 10 * 60 * 1000);
  if (!rate.allowed) return fail(429, "RATE_LIMITED", "Please wait a moment — the staff have been notified.");

  const body = await request.json().catch(() => null);
  const kind = body?.kind === "bill" ? "bill" : body?.kind === "waiter" ? "waiter" : null;
  if (!kind) return fail(400, "INVALID_KIND", "Unknown request.");
  const found = await resolve(typeof body?.tenantId === "string" ? body.tenantId : "", typeof body?.qr === "string" ? body.qr : "");
  if (!found) return fail(404, "NOT_FOUND", "Table not found.");
  if (!found.qr.isActive) return fail(403, "QR_PAUSED", "This table's QR code is paused. Please ask a staff member.");

  const flagged = await flagTable(body.tenantId, found.qr.tableId, kind);
  if (!flagged) return fail(409, "NO_OPEN_TAB", kind === "bill" ? "There's no running bill at this table yet." : "Place an order first, or wave to a staff member.");
  return ok();
}

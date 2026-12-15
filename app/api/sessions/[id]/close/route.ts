import { requirePermission, fail, ok, UUID_RE } from "@/lib/api";
import { closeSession, PAYMENT_MODES } from "@/lib/table-sessions";

type RouteCtx = { params: Promise<{ id: string }> };

/** Close & settle the table's tab: records payment mode + total, frees the table for cleaning. */
export async function POST(request: Request, { params }: RouteCtx) {
  const gate = await requirePermission("tables", "write");
  if (gate.error) return gate.error;
  const { id } = await params;
  if (!UUID_RE.test(id)) return fail(404, "NOT_FOUND", "Session not found.");
  const body = await request.json().catch(() => null);
  if (!PAYMENT_MODES.includes(body?.paymentMode)) return fail(400, "INVALID_PAYMENT", "Choose how the bill was paid.");
  const total = await closeSession(gate.user.tenantId, id, body.paymentMode);
  if (total === null) return fail(409, "ALREADY_CLOSED", "This table was already settled.");
  return ok({ settledTotal: total });
}

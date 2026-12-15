import { requirePermission, fail, ok, UUID_RE } from "@/lib/api";
import { getOpenSessionForTable, openSession } from "@/lib/table-sessions";

type RouteCtx = { params: Promise<{ id: string }> };

/** The table's open running tab with its orders, or null. */
export async function GET(_request: Request, { params }: RouteCtx) {
  const gate = await requirePermission("tables", "read");
  if (gate.error) return gate.error;
  const { id } = await params;
  if (!UUID_RE.test(id)) return fail(404, "NOT_FOUND", "Table not found.");
  return ok({ session: await getOpenSessionForTable(gate.user.tenantId, id) });
}

/** Staff "Seat guests" — opens the tab before anyone orders (walk-ins, captain-taken orders). */
export async function POST(request: Request, { params }: RouteCtx) {
  const gate = await requirePermission("tables", "write");
  if (gate.error) return gate.error;
  const { id } = await params;
  if (!UUID_RE.test(id)) return fail(404, "NOT_FOUND", "Table not found.");
  const body = await request.json().catch(() => null);
  const guests = Math.round(Number(body?.guestCount));
  const sessionId = await openSession(gate.user.tenantId, id, "staff", { guestCount: guests >= 1 && guests <= 100 ? guests : null });
  if (!sessionId) return fail(404, "NOT_FOUND", "Table not found.");
  return ok({ session: await getOpenSessionForTable(gate.user.tenantId, id) });
}

import { requirePermission, fail, ok, UUID_RE } from "@/lib/api";
import { clearFlag } from "@/lib/table-sessions";

type RouteCtx = { params: Promise<{ id: string }> };

/** Staff acknowledged a guest's "Call waiter" / "Request bill". */
export async function PATCH(request: Request, { params }: RouteCtx) {
  const gate = await requirePermission("tables", "write");
  if (gate.error) return gate.error;
  const { id } = await params;
  if (!UUID_RE.test(id)) return fail(404, "NOT_FOUND", "Session not found.");
  const body = await request.json().catch(() => null);
  if (body?.clear !== "bill" && body?.clear !== "waiter") return fail(400, "INVALID_ACTION", "Nothing to clear.");
  await clearFlag(gate.user.tenantId, id, body.clear);
  return ok();
}

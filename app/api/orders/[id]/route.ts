import { requirePermission, ok, fail } from "@/lib/api";
import { updateOrderStatus, ORDER_STATUSES } from "@/lib/orders";

type RouteCtx = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: RouteCtx) {
  const gate = await requirePermission("orders", "write");
  if (gate.error) return gate.error;

  const { id } = await params;
  const body = await request.json().catch(() => null);
  const status = body?.status;
  if (!ORDER_STATUSES.includes(status)) {
    return fail(400, "INVALID_STATUS", "Invalid order status.");
  }

  await updateOrderStatus(gate.user.tenantId, id, status);
  return ok();
}

import { requirePermission, ok } from "@/lib/api";
import { listOrders } from "@/lib/orders";
import { StepTimer } from "@/lib/request-log";

export async function GET() {
  const timer = new StepTimer();
  const gate = await requirePermission("orders", "read");
  timer.mark("session");
  if (gate.error) return gate.error;

  const orders = await listOrders(gate.user.tenantId);
  timer.mark("fetch");
  timer.log("GET /api/orders", 200);
  return ok({ orders });
}

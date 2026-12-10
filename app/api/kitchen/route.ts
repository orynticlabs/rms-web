import { requireUser, ok } from "@/lib/api";
import { listActiveOrders } from "@/lib/orders";

// Kitchen Display feed — active tickets only. Doc: "KDS kitchen display — — / ✓ / ✓ / ✓".
export async function GET() {
  const gate = await requireUser();
  if (gate.error) return gate.error;
  return ok({ orders: await listActiveOrders(gate.user.id) });
}

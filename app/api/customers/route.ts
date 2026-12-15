import { requirePermission, ok } from "@/lib/api";
import { listCustomers } from "@/lib/analytics";

export async function GET() {
  const gate = await requirePermission("customers", "read");
  if (gate.error) return gate.error;
  return ok({ customers: await listCustomers(gate.user.tenantId), history: true });
}

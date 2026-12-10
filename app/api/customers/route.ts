import { requireUser, ok } from "@/lib/api";
import { listCustomers } from "@/lib/analytics";

export async function GET() {
  const gate = await requireUser();
  if (gate.error) return gate.error;
  return ok({ customers: await listCustomers(gate.user.id), history: true });
}

import { requireUser, ok } from "@/lib/api";
import { getOverview } from "@/lib/analytics";

export async function GET() {
  const gate = await requireUser();
  if (gate.error) return gate.error;
  return ok(await getOverview(gate.user.tenantId));
}

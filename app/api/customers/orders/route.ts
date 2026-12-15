import { requirePermission, fail, ok, PHONE_RE } from "@/lib/api";
import { listCustomerOrders } from "@/lib/analytics";

// Phone is a query param, not a path segment — "+91 98…" doesn't survive as a clean URL path.
export async function GET(request: Request) {
  const gate = await requirePermission("customers", "read");
  if (gate.error) return gate.error;
  const phone = new URL(request.url).searchParams.get("phone") ?? "";
  if (!PHONE_RE.test(phone)) return fail(400, "INVALID_PHONE", "Invalid phone number.");
  return ok({ orders: await listCustomerOrders(gate.user.tenantId, phone) });
}

import { requirePermission, fail, ok } from "@/lib/api";
import { getSalesReport } from "@/lib/analytics";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const MAX_DAYS = 366;

export async function GET(request: Request) {
  const gate = await requirePermission("reports", "read");
  if (gate.error) return gate.error;
  const url = new URL(request.url);
  const from = url.searchParams.get("from") ?? "";
  const to = url.searchParams.get("to") ?? "";
  if (!DATE_RE.test(from) || !DATE_RE.test(to)) return fail(400, "INVALID_RANGE", "Choose a start and end date.");
  const days = (Date.parse(to) - Date.parse(from)) / 86_400_000;
  if (!(days >= 0)) return fail(400, "INVALID_RANGE", "The end date must be on or after the start date.");
  if (days > MAX_DAYS) return fail(400, "RANGE_TOO_LONG", "Choose a range of up to one year.");
  return ok(await getSalesReport(gate.user.tenantId, from, to));
}

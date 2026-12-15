import { requirePermission, fail, ok, UUID_RE } from "@/lib/api";
import { createQrCode, listQrCodes, MAX_QR_PER_TABLE } from "@/lib/table-qr";

type RouteCtx = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: RouteCtx) {
  const gate = await requirePermission("tables", "read");
  if (gate.error) return gate.error;
  const { id } = await params;
  if (!UUID_RE.test(id)) return fail(404, "NOT_FOUND", "Table not found.");
  return ok({ qrCodes: await listQrCodes(gate.user.tenantId, id), max: MAX_QR_PER_TABLE });
}

/** Another QR for the same table (e.g. one per side of a long table). Table QR ordering is Pro+. */
export async function POST(request: Request, { params }: RouteCtx) {
  const gate = await requirePermission("tables", "write");
  if (gate.error) return gate.error;
  const { id } = await params;
  if (!UUID_RE.test(id)) return fail(404, "NOT_FOUND", "Table not found.");
  const body = await request.json().catch(() => null);
  const label = typeof body?.label === "string" ? body.label.trim().slice(0, 30) : "";

  const result = await createQrCode(gate.user.tenantId, id, label);
  if (result === "no-table") return fail(404, "NOT_FOUND", "Table not found.");
  if (result === "limit") return fail(400, "QR_LIMIT", `A table can have up to ${MAX_QR_PER_TABLE} QR codes.`);
  return ok({ qrCodes: await listQrCodes(gate.user.tenantId, id), max: MAX_QR_PER_TABLE });
}

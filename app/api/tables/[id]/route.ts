import { requirePermission, fail, ok, UUID_RE } from "@/lib/api";
import { deleteTable, listTables, updateTable, TABLE_LABEL_RE, type StaffTableStatus } from "@/lib/tables";

type RouteCtx = { params: Promise<{ id: string }> };
const STAFF_STATUSES: StaffTableStatus[] = ["free", "reserved", "cleaning"];

export async function PATCH(request: Request, { params }: RouteCtx) {
  const gate = await requirePermission("tables", "write");
  if (gate.error) return gate.error;
  const { id } = await params;
  if (!UUID_RE.test(id)) return fail(404, "NOT_FOUND", "Table not found.");

  const body = await request.json().catch(() => null);
  const patch: Parameters<typeof updateTable>[2] = {};
  if (body?.label !== undefined) {
    const label = String(body.label).trim();
    if (!TABLE_LABEL_RE.test(label)) return fail(400, "INVALID_LABEL", "Use letters, numbers, spaces or dashes (up to 20).");
    patch.label = label;
  }
  if (body?.seats !== undefined) {
    const seats = Math.round(Number(body.seats));
    if (!(seats >= 1 && seats <= 50)) return fail(400, "INVALID_SEATS", "Seats must be between 1 and 50.");
    patch.seats = seats;
  }
  if (body?.area !== undefined) patch.area = String(body.area).trim().slice(0, 40) || "Main";
  if (body?.status !== undefined) {
    if (!STAFF_STATUSES.includes(body.status)) return fail(400, "INVALID_STATUS", "Invalid table status.");
    patch.status = body.status;
  }

  try {
    await updateTable(gate.user.tenantId, id, patch);
  } catch (err) {
    if ((err as { code?: string }).code === "23505") return fail(409, "DUPLICATE_LABEL", "Another table already uses that label.");
    throw err;
  }
  return ok({ tables: await listTables(gate.user.tenantId) });
}

export async function DELETE(_request: Request, { params }: RouteCtx) {
  const gate = await requirePermission("tables", "write");
  if (gate.error) return gate.error;
  const { id } = await params;
  if (!UUID_RE.test(id)) return fail(404, "NOT_FOUND", "Table not found.");
  await deleteTable(gate.user.tenantId, id);
  return ok({ tables: await listTables(gate.user.tenantId) });
}

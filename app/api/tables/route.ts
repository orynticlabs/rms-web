import { requirePermission, fail, ok } from "@/lib/api";
import { createTable, listTables, TABLE_LABEL_RE } from "@/lib/tables";

export async function GET() {
  const gate = await requirePermission("tables", "read");
  if (gate.error) return gate.error;
  return ok({
    tables: await listTables(gate.user.tenantId),
    limit: null,
    floorPlan: "full",
    qrTableOrdering: true,
    // The public ordering page; a table QR appends ?table=<label> (see app/menu/[tenantId]).
    menuPath: `/menu/${gate.user.tenantId}`,
  });
}

export async function POST(request: Request) {
  const gate = await requirePermission("tables", "write");
  if (gate.error) return gate.error;

  const body = await request.json().catch(() => null);
  const label = typeof body?.label === "string" ? body.label.trim() : "";
  const seats = Math.round(Number(body?.seats) || 4);
  const area = typeof body?.area === "string" && body.area.trim() ? body.area.trim().slice(0, 40) : "Main";
  if (!TABLE_LABEL_RE.test(label)) return fail(400, "INVALID_LABEL", "Use letters, numbers, spaces or dashes (up to 20), e.g. 12 or T-4.");
  if (seats < 1 || seats > 50) return fail(400, "INVALID_SEATS", "Seats must be between 1 and 50.");

  try {
    await createTable(gate.user.tenantId, { label, seats, area });
  } catch (err) {
    if ((err as { code?: string }).code === "23505") return fail(409, "DUPLICATE_LABEL", `Table ${label} already exists.`);
    throw err;
  }
  return ok({ tables: await listTables(gate.user.tenantId) });
}

import { requirePermission, fail, ok, UUID_RE } from "@/lib/api";
import { deleteQrCode, updateQrCode } from "@/lib/table-qr";

type RouteCtx = { params: Promise<{ qrId: string }> };

/** Rename, pause/resume, or regenerate (invalidates the printed copy) one table QR code. */
export async function PATCH(request: Request, { params }: RouteCtx) {
  const gate = await requirePermission("tables", "write");
  if (gate.error) return gate.error;
  const { qrId } = await params;
  if (!UUID_RE.test(qrId)) return fail(404, "NOT_FOUND", "QR code not found.");
  const body = await request.json().catch(() => null);
  await updateQrCode(gate.user.tenantId, qrId, {
    label: typeof body?.label === "string" ? body.label.trim().slice(0, 30) : undefined,
    isActive: typeof body?.isActive === "boolean" ? body.isActive : undefined,
    regenerate: body?.regenerate === true,
  });
  return ok();
}

export async function DELETE(_request: Request, { params }: RouteCtx) {
  const gate = await requirePermission("tables", "write");
  if (gate.error) return gate.error;
  const { qrId } = await params;
  if (!UUID_RE.test(qrId)) return fail(404, "NOT_FOUND", "QR code not found.");
  await deleteQrCode(gate.user.tenantId, qrId);
  return ok();
}

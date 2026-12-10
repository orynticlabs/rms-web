import { requireUser, fail, ok, UUID_RE } from "@/lib/api";
import { listReservations, RESERVATION_STATUSES, updateReservation } from "@/lib/reservations";
import { openSession } from "@/lib/table-sessions";

type RouteCtx = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: RouteCtx) {
  const gate = await requireUser();
  if (gate.error) return gate.error;
  const { id } = await params;
  if (!UUID_RE.test(id)) return fail(404, "NOT_FOUND", "Reservation not found.");

  const body = await request.json().catch(() => null);
  if (body?.status !== undefined && !RESERVATION_STATUSES.includes(body.status)) return fail(400, "INVALID_STATUS", "Invalid status.");
  if (body?.tableId !== undefined && body.tableId !== null && !UUID_RE.test(String(body.tableId))) return fail(400, "INVALID_TABLE", "Invalid table.");

  await updateReservation(gate.user.id, id, { status: body?.status, tableId: body?.tableId });

  // Seating a booking that has a table opens that table's running tab, so the floor plan shows
  // it occupied and the guests' QR orders join the same bill.
  if (body?.status === "seated") {
    const r = (await listReservations(gate.user.id)).find((x) => x.id === id);
    if (r?.tableId) await openSession(gate.user.id, r.tableId, "reservation", { guestCount: r.partySize, reservationId: r.id });
  }
  return ok();
}

import { requirePermission, fail, ok, PHONE_RE } from "@/lib/api";
import { createReservation, listReservations } from "@/lib/reservations";
import { parseReservationBody } from "@/lib/reservation-input";

export async function GET() {
  const gate = await requirePermission("reservations", "read");
  if (gate.error) return gate.error;
  return ok({ reservations: await listReservations(gate.user.tenantId) });
}

/** Staff adding a phone/walk-in booking — saved as already confirmed. */
export async function POST(request: Request) {
  const gate = await requirePermission("reservations", "write");
  if (gate.error) return gate.error;
  const parsed = parseReservationBody(await request.json().catch(() => null), { allowPast: true });
  if ("error" in parsed) return fail(400, parsed.code, parsed.error);
  if (!PHONE_RE.test(parsed.input.customerPhone)) return fail(400, "INVALID_PHONE", "Enter a valid phone number.");
  const reservation = await createReservation(gate.user.tenantId, parsed.input, "staff");
  return ok({ reservation });
}

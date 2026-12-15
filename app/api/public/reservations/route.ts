import { fail, ok, PHONE_RE } from "@/lib/api";
import { createReservation, ReservationError } from "@/lib/reservations";
import { parseReservationBody } from "@/lib/reservation-input";
import { checkRateLimit } from "@/lib/rate-limit";
import { StepTimer } from "@/lib/request-log";

const ROUTE = "POST /api/public/reservations";

// Public, unauthenticated — the website's booking form (theme section "reservation-form").
// Lands in the reservation request log (app/admin/reservations) as status "new" for staff to
// confirm. Same trust model as /api/public/orders: tenantId is public, rate-limited per IP.
export async function POST(request: Request) {
  const timer = new StepTimer();
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0].trim() || request.headers.get("x-real-ip") || "unknown-client";

  const rate = await checkRateLimit(`restro_reservation_${ip}`, 5, 10 * 60 * 1000);
  timer.mark("rate-limit");
  if (!rate.allowed) {
    timer.log(ROUTE, 429);
    return fail(429, "RATE_LIMITED", `Too many booking requests. Please wait ${rate.retryAfterSeconds ?? 60} seconds.`);
  }

  const body = await request.json().catch(() => null);
  const tenantId = typeof body?.tenantId === "string" ? body.tenantId : "";
  if (!tenantId) return fail(400, "INVALID_TENANT", "Missing restaurant reference.");

  const parsed = parseReservationBody(body);
  if ("error" in parsed) return fail(400, parsed.code, parsed.error);
  if (!PHONE_RE.test(parsed.input.customerPhone)) return fail(400, "INVALID_PHONE", "Please enter a valid phone number.");

  try {
    const reservation = await createReservation(tenantId, parsed.input, "website");
    timer.mark("create");
    timer.log(ROUTE, 200);
    return ok({ reservation: { id: reservation.id, reservedFor: reservation.reservedFor, partySize: reservation.partySize } });
  } catch (err) {
    if (err instanceof ReservationError) {
      timer.log(ROUTE, 409);
      return fail(409, "DUPLICATE_BOOKING", err.message);
    }
    throw err;
  }
}

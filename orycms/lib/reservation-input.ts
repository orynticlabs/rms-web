import type { ReservationInput } from "./reservations";

// Shared validation for the public booking form and the staff "Add booking" form.
// `date` is YYYY-MM-DD and `time` HH:MM in the outlet's timezone (Asia/Kolkata, +05:30 —
// see orycms/lib/analytics.ts for why IST is assumed).

type Parsed = { input: ReservationInput } | { error: string; code: string };

export function parseReservationBody(body: unknown, opts: { allowPast?: boolean } = {}): Parsed {
  const b = (body ?? {}) as Record<string, unknown>;
  const customerName = typeof b.customerName === "string" ? b.customerName.trim().slice(0, 80) : "";
  const customerPhone = typeof b.customerPhone === "string" ? b.customerPhone.trim() : "";
  const partySize = Math.round(Number(b.partySize));
  const notes = typeof b.notes === "string" ? b.notes.trim().slice(0, 500) : "";
  const date = typeof b.date === "string" ? b.date : "";
  const time = typeof b.time === "string" ? b.time : "";

  if (!customerName) return { error: "Please enter a name.", code: "INVALID_NAME" };
  if (!(partySize >= 1 && partySize <= 100)) return { error: "Party size must be between 1 and 100.", code: "INVALID_PARTY" };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(time)) return { error: "Choose a date and time.", code: "INVALID_TIME" };

  const reservedFor = new Date(`${date}T${time}:00+05:30`);
  if (Number.isNaN(reservedFor.getTime())) return { error: "Choose a valid date and time.", code: "INVALID_TIME" };
  if (!opts.allowPast && reservedFor.getTime() < Date.now() - 15 * 60 * 1000) return { error: "That time has already passed.", code: "PAST_TIME" };
  if (reservedFor.getTime() > Date.now() + 180 * 24 * 60 * 60 * 1000) return { error: "Bookings open up to 6 months ahead.", code: "TOO_FAR" };

  return { input: { customerName, customerPhone, partySize, reservedFor, notes } };
}

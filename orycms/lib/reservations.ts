import { withTenant } from "./tenant-db";

// restaurant_cafe_management_os.reservations — the reservation request log. Requests come from
// the website's booking form (POST /api/public/reservations, no account) or are added by staff;
// staff confirm/decline/seat them from app/admin/reservations. See
// scripts/migrations/007_tables_and_reservations.sql.

export type ReservationStatus = "new" | "confirmed" | "seated" | "declined" | "cancelled" | "no-show";
export const RESERVATION_STATUSES: ReservationStatus[] = ["new", "confirmed", "seated", "declined", "cancelled", "no-show"];

export interface Reservation {
  id: string;
  customerName: string;
  customerPhone: string;
  partySize: number;
  reservedFor: string;
  notes: string;
  status: ReservationStatus;
  source: "website" | "staff";
  tableId: string | null;
  tableLabel: string | null;
  createdAt: string;
}

export interface ReservationInput {
  customerName: string;
  customerPhone: string;
  partySize: number;
  reservedFor: Date;
  notes: string;
}

const SELECT = `
  SELECT r.id, r.customer_name AS "customerName", r.customer_phone AS "customerPhone", r.party_size AS "partySize",
         r.reserved_for AS "reservedFor", r.notes, r.status, r.source, r.table_id AS "tableId", t.label AS "tableLabel",
         r.created_at AS "createdAt"
    FROM restaurant_cafe_management_os.reservations r
    LEFT JOIN restaurant_cafe_management_os.dining_tables t ON t.id = r.table_id
`;

/** Upcoming + the last 7 days, soonest first — the working window for a front desk. */
export async function listReservations(tenantId: string): Promise<Reservation[]> {
  return withTenant(tenantId, async (client) => {
    const res = await client.query(
      `${SELECT} WHERE r.tenant_id = $1 AND r.reserved_for >= date_trunc('day', now()) - interval '7 days' ORDER BY r.reserved_for`,
      [tenantId],
    );
    return res.rows;
  });
}

export async function createReservation(tenantId: string, input: ReservationInput, source: "website" | "staff"): Promise<Reservation> {
  return withTenant(tenantId, async (client) => {
    const ins = await client.query(
      `INSERT INTO restaurant_cafe_management_os.reservations (tenant_id, customer_name, customer_phone, party_size, reserved_for, notes, source, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING id`,
      [
        tenantId,
        input.customerName,
        input.customerPhone,
        input.partySize,
        input.reservedFor,
        input.notes,
        source,
        // Staff-entered bookings are already agreed with the guest.
        source === "staff" ? "confirmed" : "new",
      ],
    );
    const res = await client.query(`${SELECT} WHERE r.id = $1`, [ins.rows[0].id]);
    return res.rows[0];
  });
}

export async function updateReservation(
  tenantId: string,
  id: string,
  patch: { status?: ReservationStatus; tableId?: string | null },
): Promise<void> {
  await withTenant(tenantId, (client) =>
    client.query(
      `UPDATE restaurant_cafe_management_os.reservations
          SET status = COALESCE($3, status),
              table_id = CASE WHEN $4::boolean THEN $5::uuid ELSE table_id END,
              updated_at = now()
        WHERE id = $1 AND tenant_id = $2
          -- FK checks bypass RLS, so make sure an assigned table is this tenant's own.
          AND ($5::uuid IS NULL OR EXISTS (
                SELECT 1 FROM restaurant_cafe_management_os.dining_tables WHERE id = $5::uuid AND tenant_id = $2))`,
      [id, tenantId, patch.status ?? null, patch.tableId !== undefined, patch.tableId ?? null],
    ),
  );
}

import type { RestaurantOverview } from "./analytics";
import { listReservations } from "./reservations";

// Real (non-AI) data for the sidebar's "Today's status" and "Live activity" sections
// (orycms/components/dashboard/InsightsPanel.tsx) — both used to be hardcoded mock arrays
// (3 fake outlets, 5 fake activity lines). This derives the same shape from the real tenant
// data getOverview()/listReservations() already expose, so there's nothing left to fabricate.

export interface StatusItem {
  label: string;
  value: string;
  tone: "ok" | "attention";
}

export interface ActivityItem {
  kind: "order" | "kitchen" | "reservation";
  text: string;
  meta: string;
}

/** A short operational snapshot — this app has no multi-outlet concept of its own (that only
 * exists in restaurant-cafe-backend's separate POS system, see app/admin/pos's own comment), so
 * this replaces the old "3 outlets, all Open" fiction with real single-outlet numbers instead of
 * inventing branches that don't exist here. */
export function buildStatus(overview: RestaurantOverview): StatusItem[] {
  return [
    {
      label: "Active orders",
      value: `${overview.today.activeOrders} in progress`,
      tone: "ok",
    },
    {
      label: "Tables",
      value: `${overview.tables.occupied}/${overview.tables.total} occupied`,
      tone: overview.tables.total > 0 && overview.tables.occupied === overview.tables.total ? "attention" : "ok",
    },
    {
      label: "Kitchen",
      // avgPrepMinutes only counts tickets that have actually gone to "ready" today (see
      // getOverview's prep query) — active/preparing tickets with no completion yet still show
      // as "no tickets" there, which reads as "nothing happening" when there plainly is activity.
      value:
        overview.kitchen.avgPrepMinutes !== null
          ? `${overview.kitchen.avgPrepMinutes} min avg prep`
          : overview.today.activeOrders > 0
            ? `${overview.today.activeOrders} active, no completions yet`
            : "No tickets yet today",
      tone: overview.kitchen.avgPrepMinutes !== null && overview.kitchen.avgPrepMinutes >= 15 ? "attention" : "ok",
    },
    {
      label: "Low stock",
      value: overview.lowStock.length > 0 ? `${overview.lowStock.length} item${overview.lowStock.length === 1 ? "" : "s"}` : "None",
      tone: overview.lowStock.length > 0 ? "attention" : "ok",
    },
    {
      label: "Reservations",
      value: overview.today.reservationsPending > 0 ? `${overview.today.reservationsPending} pending` : `${overview.today.reservations} today`,
      tone: overview.today.reservationsPending > 0 ? "attention" : "ok",
    },
  ];
}

/**
 * Most-recent-first feed built from real rows, grouped by source rather than globally
 * timestamp-sorted — getOverview()'s recentOrders/kitchen.tickets arrays don't carry a raw
 * sortable timestamp (only a formatted display string / a relative "minutes" count), so merging
 * them into one true chronological order isn't possible without changing that shape. Order:
 * newest orders, then kitchen tickets actually running slow (the ones worth noticing), then the
 * soonest upcoming reservations — each section already comes pre-ordered by its own query.
 */
export async function buildActivity(tenantId: string, overview: RestaurantOverview): Promise<ActivityItem[]> {
  const items: ActivityItem[] = [];

  for (const o of overview.recentOrders.slice(0, 3)) {
    items.push({
      kind: "order",
      text: `Order #${o.id} · ${o.customer} (${o.channel})`,
      meta: `₹${o.amount.toFixed(0)} · ${o.status}`,
    });
  }

  const SLOW_MINUTES = 12;
  for (const t of overview.kitchen.tickets.filter((t) => t.minutes >= SLOW_MINUTES).slice(0, 2)) {
    items.push({
      kind: "kitchen",
      text: `KOT ${t.kot} running long — ${t.items || "items"} (${t.minutes} min)`,
      meta: `${t.table} · ${t.status}`,
    });
  }

  try {
    const reservations = await listReservations(tenantId);
    const upcoming = reservations.filter((r) => r.status === "new" || r.status === "confirmed").slice(0, 2);
    for (const r of upcoming) {
      const time = new Date(r.reservedFor).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kolkata" });
      items.push({
        kind: "reservation",
        text: `Reservation: ${r.customerName}, ${r.partySize} guest${r.partySize === 1 ? "" : "s"}, ${time}`,
        meta: r.status === "new" ? "Needs confirmation" : "Confirmed",
      });
    }
  } catch (err) {
    // Reservations are a nice-to-have on this feed, not load-bearing — a query hiccup here
    // should never take down the whole panel, same "fail soft" rule as the rest of this panel.
    console.error("buildActivity: reservations lookup failed:", err);
  }

  return items.slice(0, 6);
}

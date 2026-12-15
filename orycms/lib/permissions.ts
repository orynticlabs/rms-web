import type { StaffRole } from "./roles";

// Real per-role access control — what each of the 8 roles (orycms/lib/roles.ts) can see and
// change, enforced both client-side (nav filtering, page guards) and server-side (API routes).
// Client-safe (no DB imports), same reasoning as voice-settings-types.ts.
//
// Resources map 1:1 to the `permission.resource` already declared on each nav item in
// AppSidebar.tsx (that wiring existed before this file — it just always received `["*"]`).
// Action is "read" (can open/see it) or "write" (can create/edit/delete within it).
export type Resource =
  | "orders"
  | "kitchen"
  | "tables"
  | "reservations"
  | "menu"
  | "inventory"
  | "customers"
  | "website"
  | "reports"
  | "billing"
  | "payments"
  | "staff"
  | "roles"
  | "settings"
  | "pos";

export type Action = "read" | "write";

/**
 * Each role's one-line spec description is necessarily interpreted here into concrete module
 * access — documented per role since that mapping isn't spelled out in the spec itself:
 *
 * - Owner: literal "all permissions" per spec.
 * - Administrator: "staff management, settings, outlets, reports and operational control" reads
 *   as full day-to-day module access, but the spec doesn't name billing/payments for this role
 *   (those are Cashier's and Accountant's, per their own descriptions) — excluded so Administrator
 *   is meaningfully narrower than Owner, not a second Owner.
 * - Restaurant Manager: "orders, tables, staff supervision and sales monitoring" — operational
 *   modules with write access, staff/reports as read-only ("supervision"/"monitoring", not
 *   management), no settings/billing/payments/roles.
 * - Cashier/POS Operator: "create orders, process payments, generate bills, refunds" — POS and
 *   billing/payments with write access, orders read-only (sees them, doesn't manage the menu/
 *   kitchen side of them).
 * - Waiter/Steward: "manage assigned tables, take orders, send KOT, update order status" — tables
 *   and orders with write access (POS is how a waiter takes an order in this app), kitchen
 *   read-only (sees ticket status), nothing else.
 * - Kitchen Staff/Chef: "view KOT, prepare food, update preparation and ready status" — kitchen
 *   write access, and orders write (bumping a ticket's status is a PATCH to the same orders
 *   endpoint the Orders page uses), nothing else.
 * - Inventory/Purchase Manager: "stock, ingredients, suppliers, purchase orders, wastage" —
 *   inventory only.
 * - Accountant: "sales reports, expenses, taxes, settlements, financial records" — reports and
 *   billing/payments only, scoped to money, not operations.
 */
const ROLE_PERMISSIONS: Record<StaffRole, Partial<Record<Resource, Action>>> = {
  owner: {}, // special-cased in hasPermission() — literally everything, not listed per-resource
  administrator: {
    orders: "write",
    kitchen: "write",
    tables: "write",
    reservations: "write",
    menu: "write",
    inventory: "write",
    customers: "write",
    website: "write",
    reports: "write",
    staff: "write",
    roles: "write",
    settings: "write",
    pos: "write",
  },
  restaurant_manager: {
    orders: "write",
    kitchen: "write",
    tables: "write",
    reservations: "write",
    menu: "write",
    inventory: "read",
    customers: "read",
    reports: "read",
    staff: "read",
    pos: "write",
  },
  cashier_pos_operator: {
    orders: "read",
    pos: "write",
    billing: "write",
    payments: "write",
  },
  waiter_steward: {
    orders: "write",
    kitchen: "read",
    tables: "write",
    pos: "write",
  },
  kitchen_staff_chef: {
    kitchen: "write",
    orders: "write",
  },
  inventory_purchase_manager: {
    inventory: "write",
  },
  accountant: {
    reports: "write",
    billing: "write",
    payments: "write",
  },
};

export function hasPermission(role: StaffRole, resource: Resource, action: Action = "read"): boolean {
  if (role === "owner") return true;
  const granted = ROLE_PERMISSIONS[role]?.[resource];
  if (!granted) return false;
  return action === "read" ? true : granted === "write";
}

/** Flat "resource:action" strings for the client session (AppSidebar's existing
 * hasOryCMSClientPermission() already consumes this shape — see use-orycms-session.tsx). */
export function permissionStrings(role: StaffRole): string[] {
  if (role === "owner") return ["*"];
  const perms = ROLE_PERMISSIONS[role] ?? {};
  const out: string[] = [];
  for (const [resource, action] of Object.entries(perms)) {
    out.push(`${resource}:read`);
    if (action === "write") out.push(`${resource}:write`);
  }
  return out;
}

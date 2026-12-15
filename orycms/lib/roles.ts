// The 8 predefined staff roles for this product. Client-safe (no DB imports) — used by both the
// server (validating a role value) and the client (Staff page's role picker, Profile page's role
// label). Permission ENFORCEMENT per role is a deliberate follow-up, not part of this file: this
// version assigns and displays roles for real, but doesn't yet restrict what each role can click
// (every signed-in user still has full nav access regardless of role — see
// orycms/hooks/use-orycms-session.tsx's own comment on this).

export type StaffRole =
  | "owner"
  | "administrator"
  | "restaurant_manager"
  | "cashier_pos_operator"
  | "waiter_steward"
  | "kitchen_staff_chef"
  | "inventory_purchase_manager"
  | "accountant";

export interface RoleMeta {
  role: StaffRole;
  label: string;
  description: string;
}

export const ROLES: RoleMeta[] = [
  { role: "owner", label: "Owner / Super Admin", description: "Full business control — all permissions." },
  { role: "administrator", label: "Administrator", description: "Staff management, settings, outlets, reports and operational control." },
  { role: "restaurant_manager", label: "Restaurant Manager", description: "Daily operations, orders, tables, staff supervision and sales monitoring." },
  { role: "cashier_pos_operator", label: "Cashier / POS Operator", description: "Create orders, process payments, generate bills, refunds subject to permission." },
  { role: "waiter_steward", label: "Waiter / Steward", description: "Manage assigned tables, take orders, send KOT and update order status." },
  { role: "kitchen_staff_chef", label: "Kitchen Staff / Chef", description: "View KOT, prepare food, update preparation and ready status." },
  { role: "inventory_purchase_manager", label: "Inventory / Purchase Manager", description: "Stock, ingredients, suppliers, purchase orders and wastage." },
  { role: "accountant", label: "Accountant", description: "Sales reports, expenses, taxes, settlements and financial records." },
];

const ROLE_BY_SLUG = new Map(ROLES.map((r) => [r.role, r]));

export function roleLabel(role: string): string {
  return ROLE_BY_SLUG.get(role as StaffRole)?.label ?? role;
}

export function isStaffRole(value: unknown): value is StaffRole {
  return typeof value === "string" && ROLE_BY_SLUG.has(value as StaffRole);
}

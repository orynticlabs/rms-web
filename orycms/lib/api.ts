import { NextResponse } from "next/server";
import { getSessionUser, type SessionUser } from "./session";
import { hasPermission, type Resource, type Action } from "./permissions";

// Shared bits for the admin API routes: the same { success, data | error } envelope every
// existing route returns, and a session gate. Plan-based feature gating was removed along with
// the shared Neon/catalog identity layer this app used to depend on — but role-based gating
// (orycms/lib/permissions.ts) is real: use requirePermission() instead of requireUser() for any
// route backing a module a non-owner role shouldn't have full access to. requireUser() alone is
// still correct for routes every signed-in role should reach regardless of module permissions
// (e.g. /api/auth/me, /api/profile) or where the route's own body already enforces something
// stricter (e.g. /api/staff checks `role === "owner"` directly, since no other role should ever
// manage staff, not even a role that happens to have "staff:write" for its own module's purposes).

export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const PHONE_RE = /^\+?[0-9\s-]{7,15}$/;

export const ok = <T>(data?: T) => NextResponse.json({ success: true, ...(data === undefined ? {} : { data }) });
export const fail = (status: number, code: string, message: string) => NextResponse.json({ success: false, error: { code, message } }, { status });

type Gate = { user: SessionUser; error?: never } | { error: NextResponse; user?: never };

/** Session gate used by every admin API route. */
export async function requireUser(): Promise<Gate> {
  const user = await getSessionUser();
  if (!user) return { error: fail(401, "UNAUTHORIZED", "Please sign in.") };
  return { user };
}

/**
 * Session gate that also checks the signed-in role's module permission — this is the real
 * security boundary the sidebar's nav filtering only previews on the client. `action` defaults
 * to "read" (does this role see the module at all); pass "write" for any route that creates,
 * edits, or deletes within it.
 */
export async function requirePermission(resource: Resource, action: Action = "read"): Promise<Gate> {
  const base = await requireUser();
  if (base.error) return base;
  if (!hasPermission(base.user.role, resource, action)) {
    return { error: fail(403, "FORBIDDEN", "Your role doesn't have access to this.") };
  }
  return base;
}

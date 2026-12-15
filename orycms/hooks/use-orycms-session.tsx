"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { roleLabel, type StaffRole } from "@/lib/roles";
import { permissionStrings } from "@/lib/permissions";

// Backed by /api/auth/me, which checks the local session (see orycms/lib/session.ts). Roles are
// real and assigned (scripts/migrations/015_staff_roles.sql, orycms/lib/roles.ts) and
// `permissions` reflects the signed-in account's actual role (orycms/lib/permissions.ts) — this
// is the CLIENT-side half of enforcement (nav filtering, page guards via RequirePermission). The
// server independently re-checks every gated API route; a hidden nav item here is convenience,
// not the security boundary.

export interface OryCMSSessionUser {
  id: string;
  tenantId: string;
  role: StaffRole;
  userId: string;
  name: string | null;
  email: string;
  phone: string | null;
  jobTitle: string | null;
  bio: string | null;
  avatarUrl: string | null;
  country: string;
}

export interface OryCMSSessionState {
  user: OryCMSSessionUser | null;
  roleName: string | null;
  permissions: string[];
  loaded: boolean;
  refresh: () => Promise<void>;
}

const SessionContext = createContext<OryCMSSessionState | null>(null);

export function OryCMSSessionProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState<OryCMSSessionUser | null>(null);
  const [loaded, setLoaded] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      const body = (await res.json().catch(() => null)) as { success?: boolean; data?: { user: OryCMSSessionUser | null } } | null;
      const nextUser = res.ok && body?.success ? body.data?.user ?? null : null;
      setUser(nextUser);
      // Two separate shells share this one provider (app/admin and the mobile app/waiter panel —
      // see app/waiter/layout.tsx) — redirect back to whichever shell's own login page, not
      // always /admin/login, or a signed-out waiter would bounce into the desktop admin login.
      const loginPath = pathname.startsWith("/waiter") ? "/waiter/login" : "/admin/login";
      if (!nextUser && pathname !== loginPath) {
        router.replace(`${loginPath}?from=${encodeURIComponent(pathname)}`);
      }
    } catch {
      setUser(null);
    } finally {
      setLoaded(true);
    }
  }, [pathname, router]);

  useEffect(() => {
    void load();
    // Re-check whenever the route changes (e.g. after logout) so a stale "signed in" state
    // never lingers once the cookie is gone.
  }, [load]);

  const value = useMemo<OryCMSSessionState>(
    () => ({
      user,
      roleName: user ? roleLabel(user.role) : null,
      permissions: user ? permissionStrings(user.role) : [],
      loaded,
      refresh: load,
    }),
    [user, loaded, load],
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useOryCMSSession(): OryCMSSessionState {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error("useOryCMSSession must be used inside <OryCMSSessionProvider>.");
  return ctx;
}

/** Permission strings are `resource:action`; `*` grants everything. */
export function hasOryCMSClientPermission(permissions: string[], resource: string, action: string): boolean {
  return (
    permissions.includes("*") ||
    permissions.includes(`${resource}:*`) ||
    permissions.includes(`${resource}:${action}`)
  );
}

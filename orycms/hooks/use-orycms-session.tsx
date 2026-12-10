"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { usePathname, useRouter } from "next/navigation";

// Backed by /api/auth/me, which checks the local session (see orycms/lib/session.ts). This app
// has no separate staff/role system yet, so any signed-in user gets full permissions ("*").

export interface OryCMSSessionUser {
  id: string;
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
      if (!nextUser && pathname !== "/admin/login") {
        router.replace(`/admin/login?from=${encodeURIComponent(pathname)}`);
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
      roleName: user ? "Owner" : null,
      permissions: user ? ["*"] : [],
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

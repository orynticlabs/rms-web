"use client";

// The admin UI's session: who is signed in and what they may do, read from the one backend
// (rms-server GET /auth/me via the same-origin /api/backend proxy). `permissions` are the real
// RBAC permission keys (e.g. "catalog:manage") the backend itself enforces — the UI only uses them
// to hide controls; every write is still authorized server-side.

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { usePathname, useRouter } from "next/navigation";

export interface OryCMSSessionUser {
  id: string;
  tenantId: string;
  businessName: string;
  name: string | null;
  email: string;
  phone: string | null;
  jobTitle: string | null;
  bio: string | null;
  avatarUrl: string | null;
  country: string;
  displayId: string | null;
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
  const [roles, setRoles] = useState<string[]>([]);
  const [permissions, setPermissions] = useState<string[]>([]);
  const [loaded, setLoaded] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/backend/auth/me", { cache: "no-store", credentials: "include" });
      const body = (await res.json().catch(() => null)) as {
        success?: boolean;
        data?: { user: OryCMSSessionUser | null; roles: string[]; permissions: string[] };
      } | null;
      const data = res.ok && body?.success ? body.data : null;
      setUser(data?.user ?? null);
      setRoles(data?.roles ?? []);
      setPermissions(data?.permissions ?? []);
      if (!data?.user && pathname !== "/admin/login") {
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
  }, [load]);

  const value = useMemo<OryCMSSessionState>(
    () => ({ user, roleName: roles[0] ?? null, permissions, loaded, refresh: load }),
    [user, roles, permissions, loaded, load],
  );
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useOryCMSSession(): OryCMSSessionState {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error("useOryCMSSession must be used inside <OryCMSSessionProvider>.");
  return ctx;
}

// UI resource → the backend permission key that governs changing it. Viewing is open to any
// signed-in staff member except the admin-only areas in ADMIN_ONLY.
const MANAGE_KEY: Record<string, string> = {
  menu: "catalog:manage",
  catalog: "catalog:manage",
  kitchen: "kitchen:manage",
  tables: "tables:manage",
  billing: "billing:manage",
  payments: "payments:refund",
  staff: "staff:manage",
  settings: "outlets:manage",
  website: "outlets:manage",
  plugins: "outlets:manage",
  marketing: "outlets:manage",
  whatsapp: "outlets:manage",
};
const ADMIN_ONLY = new Set(["website", "plugins"]);

export function hasOryCMSClientPermission(permissions: string[], resource: string, action: string): boolean {
  const key = MANAGE_KEY[resource];
  if (action === "read" && !ADMIN_ONLY.has(resource)) return true;
  return key ? permissions.includes(key) : true;
}

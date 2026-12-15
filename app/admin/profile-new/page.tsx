"use client";

// Profile against restaurant-cafe-backend — deliberately read-only. rms-server has no Users/
// Profile controller at all yet: GET /auth/me exists but is cookie-only (AuthController), not
// reachable from this Bearer-JWT client, and there's no PATCH endpoint to change name/email/
// password either. Name/email shown here come from getCurrentBackendUser() (backend-api.ts),
// the `user` object the login/refresh responses already carry — the only place those fields
// exist client-side without a dedicated endpoint. New route, not a replacement of /admin/profile:
// that page edits real account fields this backend can't change yet.

import { useEffect, useState } from "react";
import Link from "next/link";
import { UserRound, Utensils } from "lucide-react";
import { AppShell } from "@/components/dashboard/AppShell";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { listOutlets, type Outlet } from "@/lib/pos-api";
import { getCurrentBackendUser, type BackendUser } from "@/lib/backend-api";

export default function ProfileNewPage() {
  const [user, setUser] = useState<BackendUser | null>(null);
  const [outlets, setOutlets] = useState<Outlet[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        // Triggers the Bearer-JWT session to resolve (refreshAccessToken), which is what
        // actually populates getCurrentBackendUser() — see backend-api.ts.
        const loadedOutlets = await listOutlets();
        setOutlets(loadedOutlets);
        setUser(getCurrentBackendUser());
      } catch (err) {
        setError(err instanceof Error ? err.message : "Couldn't connect to the backend. Sign out and back in, then try again.");
      }
    })();
  }, []);

  if (error) {
    return (
      <AppShell section="Profile">
        <div className="flex h-full flex-col items-center justify-center gap-2 p-6 text-center">
          <div className="grid h-11 w-11 place-items-center rounded-xl border border-border bg-surface">
            <Utensils className="h-5 w-5 text-muted-foreground" />
          </div>
          <p className="mt-2 text-[13.5px] font-medium">{error}</p>
          <p className="max-w-sm text-[12.5px] text-muted-foreground">This screen talks to restaurant-cafe-backend directly — make sure it&apos;s running and that you&apos;re signed in.</p>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell section="Profile">
      <div className="mx-auto max-w-[640px] space-y-6 p-6 lg:p-8">
        <PageHeader eyebrow="Account" title="Profile" description="Your account on the new POS backend." />

        {!user || outlets === null ? (
          <div className="h-32 animate-pulse rounded-xl border border-border bg-surface-muted" />
        ) : (
          <>
            <div className="rounded-xl border border-border bg-surface p-5">
              <div className="flex items-center gap-3">
                <div className="grid h-12 w-12 shrink-0 place-items-center rounded-full border border-border bg-surface-muted">
                  <UserRound className="h-5 w-5 text-muted-foreground" />
                </div>
                <div>
                  <div className="text-[14.5px] font-semibold">{user.name}</div>
                  <div className="text-[12.5px] text-muted-foreground">{user.email}</div>
                </div>
              </div>
              <p className="mt-4 rounded-lg border border-dashed border-border bg-surface-muted/50 p-3 text-[12px] text-muted-foreground">
                This backend doesn&apos;t support changing your name, email, or password yet — there&apos;s no update endpoint built for it. Use{" "}
                <Link href="/admin/profile" className="underline underline-offset-2">
                  the existing Profile page
                </Link>{" "}
                for account changes.
              </p>
            </div>

            <div className="rounded-xl border border-border bg-surface p-5">
              <h2 className="text-[13px] font-semibold">Outlets you have access to</h2>
              <div className="mt-3 space-y-1.5">
                {outlets.map((o) => (
                  <div key={o.id} className="flex items-center justify-between text-[12.5px]">
                    <span>{o.name}</span>
                    {o.isDefault && <span className="text-[11px] text-muted-foreground">Default</span>}
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
      </div>
    </AppShell>
  );
}

"use client";

import { useEffect, useState } from "react";
import { useOryCMSSession } from "@/hooks";

// Permission-gated nav items are hidden until /auth/me resolves (see
// AppSidebar's `allow`). Without this gate, the rest of the admin shell could
// paint before that fetch settles, so the first open showed only the
// unguarded menu items until a manual refresh. Blocking on `loaded`, with a
// fixed 3s floor so the loader never just flickers, fixes that for good.
const MIN_LOADER_MS = 600;

export function AdminLoadingGate({ children }: { children: React.ReactNode }) {
  const { loaded } = useOryCMSSession();
  const [minTimeElapsed, setMinTimeElapsed] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setMinTimeElapsed(true), MIN_LOADER_MS);
    return () => clearTimeout(timer);
  }, []);

  if (!loaded || !minTimeElapsed) {
    return (
      <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-white">
        <div
          role="status"
          aria-label="Loading"
          className="h-10 w-10 animate-spin rounded-full border-4 border-brand-orange/20 border-t-brand-orange"
        />
      </div>
    );
  }

  return <>{children}</>;
}

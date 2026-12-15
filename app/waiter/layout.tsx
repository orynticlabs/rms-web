import type { Metadata, Viewport } from "next";
import { Toaster } from "@/components/ui/sonner";
import { OryCMSSessionProvider } from "@/hooks";
import { AdminLoadingGate } from "@/components/dashboard/AdminLoadingGate";

// Waiter Panel — a second, mobile-only frontend reusing the exact same backend/auth/database as
// the desktop admin (see app/admin/layout.tsx): same OryCMSSessionProvider, same session cookie,
// same orders/tables/kitchen APIs. Deliberately its own route tree with NO admin chrome
// (AppShell/AppSidebar/Topbar never render here) rather than a mobile breakpoint of /admin — the
// spec asks to "hide all admin, inventory, financial, and management modules," which a shared
// shell would need per-component gating for; a separate, minimal shell has nothing to hide in the
// first place. See proxy.ts for the matching /waiter/* auth guard.
export const metadata: Metadata = {
  title: "Waiter Panel · Restaurant & Café OS",
  robots: { index: false, follow: false, nocache: true },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export default function WaiterRootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <>
      <OryCMSSessionProvider>
        <AdminLoadingGate>{children}</AdminLoadingGate>
      </OryCMSSessionProvider>
      <Toaster richColors position="top-center" />
    </>
  );
}

"use client";

import { usePathname } from "next/navigation";
import { AppShell } from "@/components/dashboard/AppShell";
import { NAV_ROUTES } from "@/components/dashboard/AppSidebar";
import { PlaceholderPage } from "@/components/dashboard/PlaceholderPage";

// Every sidebar module renders here until it gets its own route folder
// (e.g. app/admin/orders/page.tsx), which Next.js will prefer over this catch-all.
export default function ModulePlaceholder() {
  const pathname = usePathname();
  const route = NAV_ROUTES.find((r) => pathname === r.to || pathname.startsWith(r.to + "/"));
  const title = route?.label ?? "Not found";

  return (
    <AppShell section={title}>
      <PlaceholderPage
        eyebrow={route?.section ?? "Restaurant OS"}
        title={title}
        description={route ? `Manage ${title.toLowerCase()} for your outlets.` : "This page does not exist."}
      />
    </AppShell>
  );
}

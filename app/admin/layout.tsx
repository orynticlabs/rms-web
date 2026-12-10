import type { Metadata } from "next";
import { Toaster } from "@/components/ui/sonner";
import { OryCMSSessionProvider } from "@/hooks";
import { AdminLoadingGate } from "@/components/dashboard/AdminLoadingGate";

export const metadata: Metadata = {
  title: "Restaurant & Café OS · Admin",
  robots: { index: false, follow: false, nocache: true },
};

export default function AdminRootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <>
      <OryCMSSessionProvider>
        <AdminLoadingGate>{children}</AdminLoadingGate>
      </OryCMSSessionProvider>
      <Toaster richColors position="bottom-right" />
    </>
  );
}

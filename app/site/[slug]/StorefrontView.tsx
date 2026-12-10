"use client";

// Client wrapper around the installed ThemeRenderer (orycms/components/themes/ThemeRenderer.tsx)
// — that component needs page-switch state (home/menu/booking/...) and an onNavigate callback,
// which only makes sense client-side. The server component (page.tsx) does all the data
// fetching; this just renders what it's handed, plus a persistent "Order Online" link.
//
// Ordering itself happens on app/menu/[tenantId] (live cart/checkout), not inline in the theme:
// the installed theme sections (MenuGrid, etc.) are website-builder content components, not a
// checkout flow, and building a cart into every theme's own section set is a much larger job
// than this app needs right now. This bridges the two: the branded theme is what customers see
// first, "Order Online" takes them to the real, live-data ordering page to actually order.

import { useState } from "react";
import Link from "next/link";
import { ShoppingBag } from "lucide-react";
import { ThemeRenderer } from "@/components/themes/ThemeRenderer";
import type { ThemeConfig, ThemePageType, ThemeSectionInstance } from "@/themes";

// Theme sections hardcode their links ("View menu" → menu page). On a one-page plan those pages
// were removed by orycms/lib/storefront-config.ts, so a link to one scrolls to the section that
// carries the same content on the current page instead.
const SECTION_FOR_PAGE: Partial<Record<ThemePageType, ThemeSectionInstance["type"][]>> = {
  menu: ["menu-grid"],
  booking: ["reservation-form"],
  gallery: ["gallery-grid"],
  contact: ["opening-hours", "contact-footer"],
};

export function StorefrontView({
  config,
  registryKey,
  orderUrl,
}: {
  config: ThemeConfig;
  registryKey: string;
  orderUrl: string;
}) {
  const pageTypes = Object.keys(config.pages) as ThemePageType[];
  const [page, setPage] = useState<ThemePageType>(pageTypes.includes("home") ? "home" : pageTypes[0]);

  const navigate = (target: ThemePageType) => {
    if (config.pages[target]) {
      setPage(target);
      window.scrollTo({ top: 0 });
      return;
    }
    for (const type of SECTION_FOR_PAGE[target] ?? []) {
      const el = document.querySelector(`[data-section-type="${type}"]`);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "start" });
        return;
      }
    }
  };

  return (
    <div className="relative">
      <ThemeRenderer
        config={config}
        registryKey={registryKey}
        page={page}
        onNavigate={navigate}
        publicMode
        // The navbar is sticky — wrapping it would confine the stickiness to the wrapper's height.
        wrapSection={(s, node) =>
          s.type === "navbar" ? (
            node
          ) : (
            <div data-section-type={s.type} style={{ scrollMarginTop: 80 }}>
              {node}
            </div>
          )
        }
      />
      <Link
        href={orderUrl}
        className="fixed bottom-4 right-4 z-50 inline-flex items-center gap-2 rounded-full bg-foreground px-4 py-3 text-[13px] font-semibold text-background shadow-lg hover:opacity-90"
      >
        <ShoppingBag className="h-4 w-4" />
        Order Online
      </Link>
    </div>
  );
}

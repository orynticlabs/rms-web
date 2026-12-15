"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  ChevronDown,
  Sparkles,
  Calculator,
  ShoppingBag,
  ChefHat,
  Armchair,
  CalendarCheck,
  UtensilsCrossed,
  Boxes,
  Users,
  HeartHandshake,
  Megaphone,
  Gift,
  LineChart,
  Receipt,
  CreditCard,
  UserCog,
  Clock,
  Store,
  Puzzle,
  Settings,
  QrCode,
  MessageCircle,
  Globe,
  PlusSquare,
} from "lucide-react";

import { useState, useEffect } from "react";
import { cn } from "@/lib/utils";
import { useOryCMSSession, hasOryCMSClientPermission } from "@/hooks";
import { Skeleton } from "@/components/ui/skeleton";

/** A permission requirement for showing a nav entry. */
type NavPermission = { resource: string; action: string };

type ChildItem = {
  label: string;
  to: string;
  icon?: React.ComponentType<{ className?: string }>;
  permission?: NavPermission;
};

type Item = {
  label: string;
  to?: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
  children?: ChildItem[];
  permission?: NavPermission;
};

// Ordered by how often a role actually touches each area day to day:
// authoring content first, then client/lead work, growth, identity/access
// config, technical platform integrations, and system settings last.
const NAV: { section: string; items: Item[] }[] = [
  {
    section: "Workspace",
    items: [{ label: "Overview", to: "/admin", icon: LayoutDashboard }],
  },
  {
    section: "Service",
    items: [
      { label: "POS", to: "/admin/pos", icon: Calculator, permission: { resource: "orders", action: "read" } },
      { label: "Orders", to: "/admin/order-queue", icon: ShoppingBag, permission: { resource: "orders", action: "read" } },
      { label: "Kitchen Display", to: "/admin/kds", icon: ChefHat, permission: { resource: "orders", action: "read" } },
      { label: "Floor Plan", to: "/admin/floor", icon: Armchair, permission: { resource: "orders", action: "read" } },
      { label: "Reservations", to: "/admin/reservations-new", icon: CalendarCheck, permission: { resource: "orders", action: "read" } },
      { label: "QR Ordering", to: "/admin/qr-ordering", icon: QrCode, permission: { resource: "tables", action: "read" } },
    ],
  },
  {
    section: "Menu",
    items: [
      { label: "Catalog", to: "/admin/catalog", icon: UtensilsCrossed, permission: { resource: "orders", action: "read" } },
      { label: "Add Item", to: "/admin/catalog/items/new", icon: PlusSquare, permission: { resource: "orders", action: "read" } },
    ],
  },
  {
    section: "Inventory",
    items: [{ label: "Stock", to: "/admin/stock-new", icon: Boxes, permission: { resource: "orders", action: "read" } }],
  },
  {
    section: "Guests",
    items: [
      { label: "Customers", to: "/admin/guests", icon: Users, permission: { resource: "orders", action: "read" } },
      { label: "Loyalty", to: "/admin/loyalty", icon: Gift, permission: { resource: "customers", action: "read" } },
      { label: "Feedback", to: "/admin/feedback", icon: HeartHandshake, permission: { resource: "customers", action: "read" } },
      { label: "Campaigns", to: "/admin/marketing", icon: Megaphone, permission: { resource: "marketing", action: "read" } },
      { label: "WhatsApp", to: "/admin/whatsapp", icon: MessageCircle, permission: { resource: "whatsapp", action: "read" } },
    ],
  },
  {
    section: "Online Presence",
    items: [
      // Both entries stay on the Classic pages deliberately: the New Backend versions
      // (/admin/themes-new, /admin/site-new) only write rms-server's Outlet.themeId/
      // storefrontSlug — a store the actual public site never reads, since it has no public
      // /site/<slug> rendering route yet. Classic's storefront_sites table is still the only
      // one a real published website is driven by. See AGENTS.md.
      { label: "Website Themes", to: "/admin/themes", icon: Globe, permission: { resource: "website", action: "read" } },
      { label: "My Website", to: "/admin/site", icon: Sparkles, permission: { resource: "website", action: "read" } },
    ],
  },
  {
    section: "Finance",
    items: [
      { label: "Reports", to: "/admin/insights", icon: LineChart, permission: { resource: "orders", action: "read" } },
      { label: "Billing & GST", to: "/admin/billing", icon: Receipt, permission: { resource: "billing", action: "read" } },
      { label: "Payments", to: "/admin/payments", icon: CreditCard, permission: { resource: "payments", action: "read" } },
    ],
  },
  {
    section: "Team",
    items: [
      { label: "Staff", to: "/admin/staff-new", icon: UserCog, permission: { resource: "orders", action: "read" } },
      { label: "Shifts & Attendance", to: "/admin/shifts", icon: Clock, permission: { resource: "staff", action: "read" } },
    ],
  },
  {
    section: "System",
    items: [
      { label: "Outlets", to: "/admin/outlets-new", icon: Store, permission: { resource: "orders", action: "read" } },
      { label: "Integrations", to: "/admin/integrations", icon: Puzzle, permission: { resource: "plugins", action: "read" } },
      { label: "Settings", to: "/admin/settings-new", icon: Settings, permission: { resource: "orders", action: "read" } },
    ],
  },
];

/** Flat lookup used by placeholder pages to title themselves from the nav. */
export const NAV_ROUTES: { label: string; to: string; section: string }[] = NAV.flatMap((group) =>
  group.items.flatMap((item) => [
    ...(item.to ? [{ label: item.label, to: item.to, section: group.section }] : []),
    ...(item.children ?? []).map((c) => ({ label: c.label, to: c.to, section: group.section })),
  ]),
);

export function AppSidebar({ collapsed }: { collapsed: boolean }) {
  const pathname = usePathname();
  // Accordion behavior: only one dropdown open at a time, all closed on load -
  // opening one collapses whichever was previously open.
  const [openLabel, setOpenLabel] = useState<string | null>(null);
  const { permissions, loaded } = useOryCMSSession();
  // The sidebar brand swaps to the real business name/logo once an Owner/Administrator sets them
  // in Settings (POST /api/business-profile, /api/business-profile/logo) — falls back to the
  // generic "Restaurant & Café OS" mark until then, same as the public menu/storefront header
  // already does via getBusinessProfile() (orycms/lib/storefront-config.ts).
  const [brand, setBrand] = useState<{ name: string; logo: string | null } | null>(null);

  useEffect(() => {
    if (!loaded) return;
    fetch("/api/business-profile", { cache: "no-store" })
      .then((res) => res.json())
      .then((body: { success?: boolean; data?: { profile?: { businessName?: string; businessLogo?: string | null } } }) => {
        if (body?.success && body.data?.profile?.businessName) {
          setBrand({ name: body.data.profile.businessName, logo: body.data.profile.businessLogo ?? null });
        }
      })
      .catch(() => {});
  }, [loaded]);

  // Auto-expand parent accordion when current page is one of its children
  useEffect(() => {
    for (const group of NAV) {
      for (const item of group.items) {
        if (
          item.children?.some(
            (c) => pathname === c.to || pathname.startsWith(c.to + "/"),
          )
        ) {
          setOpenLabel(item.label);
          return;
        }
      }
    }
  }, [pathname]);

  // Gate a nav entry by its permission. Entries with no `permission` are always
  // shown. Permission-gated entries appear only once the session has loaded AND
  // the role is allowed (fail-closed during load). Enforcement is on the backend;
  // this only controls visibility.
  const allow = (perm?: NavPermission): boolean => {
    if (!perm) return true;
    if (!loaded) return false;
    return hasOryCMSClientPermission(permissions, perm.resource, perm.action);
  };

  const visibleNav = NAV.map((group) => {
    const items = group.items
      .map((item) => {
        if (item.children) {
          const children = item.children.filter((c) => allow(c.permission));
          // A parent with children is shown only if at least one child survives,
          // unless it also has its own direct link + permission.
          if (children.length === 0 && !item.to) return null;
          return { ...item, children };
        }
        return allow(item.permission) ? item : null;
      })
      .filter((i): i is Item => i !== null);
    return { ...group, items };
  }).filter((group) => group.items.length > 0);

  // Several routes can share a prefix (e.g. "/admin/catalog" and
  // "/admin/catalog/items/new") — only the single longest (most specific)
  // matching `to` should ever be highlighted, never both at once.
  const allRoutes: string[] = [];
  for (const group of visibleNav) {
    for (const item of group.items) {
      if (item.to) allRoutes.push(item.to);
      for (const c of item.children ?? []) allRoutes.push(c.to);
    }
  }
  const bestMatch = allRoutes
    .filter((to) => (to === "/admin" ? pathname === "/admin" : pathname === to || pathname.startsWith(to + "/")))
    .sort((a, b) => b.length - a.length)[0];

  return (
    <aside
      className={cn(
        "hidden lg:flex flex-col border-r border-border bg-sidebar transition-[width] duration-300 ease-out",
        collapsed ? "w-[68px]" : "w-[248px]",
      )}
    >
      {/* Brand */}
      <div className="flex h-14 items-center gap-2.5 border-b border-border/70 bg-sidebar px-4">
        <div className="grid h-8 w-8 shrink-0 place-items-center overflow-hidden rounded-md border border-border bg-surface">
          {brand?.logo ? (
            // eslint-disable-next-line @next/next/no-img-element -- ImageKit CDN URL, not a static asset
            <img src={brand.logo} alt="" className="h-full w-full object-contain" />
          ) : (
            <UtensilsCrossed className="h-4 w-4 text-brand-orange" />
          )}
        </div>
        {!collapsed && (
          <div className="min-w-0">
            <div className="text-[13px] font-semibold tracking-tight truncate">{brand?.name || "Restaurant & Café OS"}</div>
            <div className="truncate text-[11px] text-muted-foreground">Catalog By Oryntic Labs</div>
          </div>
        )}
      </div>

      <nav className="flex-1 overflow-y-auto py-3 px-2.5 space-y-5">
        {!loaded ? (
          // Permission-gated items are hidden fail-closed until the session
          // loads (see `allow` above) - without this skeleton that reads as
          // a real, much-shorter sidebar for a beat before everything pops
          // in, rather than an obviously-still-loading state.
          <div className="space-y-5" aria-hidden>
            {[3, 4, 2].map((count, i) => (
              <div key={i} className="space-y-1.5">
                <Skeleton className="mx-2 h-2.5 w-16 bg-foreground/10" />
                {Array.from({ length: count }).map((_, j) => (
                  <Skeleton key={j} className="mx-0.5 h-8 rounded-md bg-foreground/5" />
                ))}
              </div>
            ))}
          </div>
        ) : (
          visibleNav.map((group) => (
          <div key={group.section}>
            {!collapsed && (
              <div className="px-2 pb-1.5 text-[10.5px] font-medium uppercase tracking-[0.08em] text-muted-foreground/80">
                {group.section}
              </div>
            )}
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const active = Boolean(item.to) && item.to === bestMatch;
                const hasKids = !!item.children;
                const isOpen = openLabel === item.label;
                const Icon = item.icon;

                if (hasKids) {
                  return (
                    <li key={item.label}>
                      <button
                        onClick={() => setOpenLabel((current) => (current === item.label ? null : item.label))}
                        className={cn(
                          "group w-full flex items-center gap-2.5 px-2 h-8 rounded-md text-[13px] text-sidebar-foreground hover:bg-[#FBE4DF] transition-colors",
                        )}
                      >
                        <Icon className="h-4 w-4 shrink-0 text-muted-foreground group-hover:text-foreground" />
                        {!collapsed && (
                          <>
                            <span className="truncate">{item.label}</span>
                            <ChevronDown
                              className={cn(
                                "ml-auto h-3.5 w-3.5 text-muted-foreground transition-transform",
                                isOpen && "rotate-180",
                              )}
                            />
                          </>
                        )}
                      </button>
                      {!collapsed && isOpen && (
                        <ul className="mt-0.5 ml-6 pl-3 border-l border-border/70 space-y-0.5">
                          {item.children!.map((c) => {
                            const cActive = c.to === bestMatch;
                            return (
                              <li key={c.label}>
                                <Link
                                  href={c.to}
                                  className={cn(
                                    "relative flex items-center gap-2 h-7 px-2 rounded-md text-[12.5px] text-muted-foreground hover:text-foreground hover:bg-[#FBE4DF] transition-colors",
                                    cActive && "bg-[#FBE4DF] font-semibold text-foreground hover:bg-[#FBE4DF]",
                                  )}
                                >
                                  {cActive && (
                                    <span className="absolute left-0 top-1 bottom-1 w-[2px] rounded-r bg-foreground" />
                                  )}
                                  <span className="truncate">{c.label}</span>
                                </Link>
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </li>
                  );
                }

                return (
                  <li key={item.label}>
                    <Link
                      href={item.to!}
                      className={cn(
                        "group flex items-center gap-2.5 px-2 h-8 rounded-md text-[13px] text-sidebar-foreground hover:bg-[#FBE4DF] transition-colors relative",
                        active && "bg-[#FBE4DF] text-foreground font-semibold hover:bg-[#FBE4DF]",
                      )}
                    >
                      {active && (
                        <span className="absolute left-0 top-1.5 bottom-1.5 w-[2px] rounded-r bg-foreground" />
                      )}
                      <Icon
                        className={cn(
                          "h-4 w-4 shrink-0",
                          active
                            ? "text-foreground"
                            : "text-muted-foreground group-hover:text-foreground",
                        )}
                      />
                      {!collapsed && (
                        <>
                          <span className="truncate">{item.label}</span>
                          {item.badge && (
                            <span className="ml-auto text-[10.5px] font-medium px-1.5 h-[18px] grid place-items-center rounded-full bg-foreground text-background num">
                              {item.badge}
                            </span>
                          )}
                        </>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
          ))
        )}
      </nav>

      {/* Upsell */}
      {!collapsed && (
        <div className="m-2.5 p-3 rounded-lg border border-border bg-surface">
          <div className="flex items-center gap-1.5 text-[11.5px] font-medium">
            <Sparkles className="h-3.5 w-3.5" />
            AI Copilot
          </div>
          <p className="mt-1 text-[11.5px] leading-relaxed text-muted-foreground">
            Ask about covers, top dishes, food cost, and low stock.
          </p>
          <button className="mt-2 w-full h-7 rounded-md bg-foreground text-background text-[11.5px] font-medium hover:opacity-90 transition-opacity">
            Try Copilot
          </button>
        </div>
      )}
    </aside>
  );
}

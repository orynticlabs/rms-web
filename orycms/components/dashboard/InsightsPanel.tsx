import Link from "next/link";
import {
  Sparkles,
  TrendingUp,
  AlertTriangle,
  CalendarCheck,
  ShoppingBag,
  ChefHat,
  Truck,
  Star,
} from "lucide-react";
import { cn, formatCurrency } from "@/lib/utils";

const activity = [
  {
    icon: ShoppingBag,
    iconClass: "text-foreground",
    text: "Order #1042 · Table 7 (Dine-in)",
    meta: `${formatCurrency(1840)} · Paid via UPI`,
  },
  {
    icon: ChefHat,
    iconClass: "text-warning",
    text: "KOT #318 delayed - Paneer Tikka (14 min)",
    meta: "Kitchen",
  },
  {
    icon: CalendarCheck,
    iconClass: "text-success",
    text: "Reservation: Sharma family, 6 guests, 8:30 PM",
    meta: "Confirmed",
  },
  {
    icon: Truck,
    iconClass: "text-info",
    text: "PO-221 received from Fresh Farms Dairy",
    meta: `${formatCurrency(6420)} · Stocked`,
  },
  {
    icon: Star,
    iconClass: "text-muted-foreground",
    text: "New 5★ review on Zomato",
    meta: "Feedback",
  },
];

const insights = [
  {
    tone: "opportunity",
    title: "Cold Coffee is trending",
    body: "Up 38% vs last Tuesday. Consider featuring it on the QR menu during 3-6 PM.",
    cta: "Open menu",
    href: "/admin/menu",
  },
  {
    tone: "risk",
    title: "Mozzarella running low",
    body: "2.1 kg left - at today's pace it runs out before dinner service.",
    cta: "Raise a PO",
    href: "/admin/suppliers",
  },
];

export function InsightsPanel({ open }: { open: boolean }) {
  return (
    <aside
      className={cn(
        "shrink-0 overflow-hidden transition-[width] duration-300 ease-out",
        open ? "w-[320px] border-l border-border" : "w-0",
      )}
    >
      {/* Fixed-width inner so content never squishes during animation */}
      <div className="flex h-full w-[320px] flex-col bg-surface-muted/40">
        <div className="border-b border-border/70 p-4">
          <div className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.08em] text-muted-foreground">
            <Sparkles className="h-3 w-3" />
            AI Insights
          </div>
          <div className="mt-3 space-y-2.5">
            {insights.map((i) => (
              <div key={i.title} className="rounded-lg border border-border bg-surface p-3">
                <div className="flex items-center gap-1.5">
                  {i.tone === "opportunity" ? (
                    <TrendingUp className="h-3.5 w-3.5 text-success" />
                  ) : (
                    <AlertTriangle className="h-3.5 w-3.5 text-warning" />
                  )}
                  <span className="text-[12.5px] font-semibold">{i.title}</span>
                </div>
                <p className="mt-1 text-[12px] leading-relaxed text-muted-foreground">{i.body}</p>
                <Link
                  href={i.href}
                  className="mt-2 inline-block text-[11.5px] font-medium text-foreground underline-offset-4 hover:underline"
                >
                  {i.cta} →
                </Link>
              </div>
            ))}
          </div>
        </div>

        <div className="border-b border-border/70 p-4">
          <div className="flex items-center justify-between">
            <div className="text-[11px] font-medium uppercase tracking-[0.08em] text-muted-foreground">
              Outlet Status
            </div>
            <span className="text-[11px] text-muted-foreground">3</span>
          </div>
          <div className="mt-2.5 space-y-1.5">
            {[
              { name: "Main Branch - Connaught Place", status: "Open" },
              { name: "Café Kiosk - Cyber Hub", status: "Open" },
              { name: "Cloud Kitchen - Sector 18", status: "Open" },
            ].map((p) => (
              <div key={p.name} className="flex items-center justify-between py-1 text-[12.5px]">
                <span className="truncate pr-2">{p.name}</span>
                <span className="num shrink-0 tabular-nums font-medium text-success text-[11px]">
                  {p.status}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          <div className="text-[11px] font-medium uppercase tracking-[0.08em] text-muted-foreground">
            Live activity
          </div>
          <ol className="relative mt-3 space-y-3.5">
            <span className="absolute bottom-1 left-[7px] top-1 w-px bg-border" />
            {activity.map((a, i) => {
              const Icon = a.icon;
              return (
                <li key={i} className="relative pl-6">
                  <span className="absolute left-0 top-0.5 grid h-[15px] w-[15px] place-items-center rounded-full border border-border bg-surface">
                    <Icon className={`h-2.5 w-2.5 ${a.iconClass}`} />
                  </span>
                  <div className="text-[12.5px] leading-snug">{a.text}</div>
                  <div className="mt-0.5 text-[11px] text-muted-foreground">{a.meta}</div>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </aside>
  );
}

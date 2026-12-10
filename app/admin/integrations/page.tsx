"use client";

// Integrations — frontend-only demo UI, no backend/DB yet.

import { useState } from "react";
import { toast } from "sonner";
import { BadgeIndianRupee, Building2, Calculator, MessageCircle, Puzzle, Truck } from "lucide-react";
import { AppShell } from "@/components/dashboard/AppShell";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";

interface Integration {
  id: string;
  name: string;
  description: string;
  icon: typeof Puzzle;
  category: string;
  status: "connected" | "available" | "coming-soon";
}

const INTEGRATIONS: Integration[] = [
  { id: "razorpay", name: "Razorpay", description: "Accept UPI, cards and netbanking payments online.", icon: BadgeIndianRupee, category: "Payments", status: "connected" },
  { id: "zomato", name: "Zomato", description: "Sync your menu and receive orders from Zomato.", icon: Truck, category: "Delivery", status: "available" },
  { id: "swiggy", name: "Swiggy", description: "Sync your menu and receive orders from Swiggy.", icon: Truck, category: "Delivery", status: "available" },
  { id: "tally", name: "Tally", description: "Export daily sales and GST reports to Tally.", icon: Calculator, category: "Accounting", status: "coming-soon" },
  { id: "gmb", name: "Google Business Profile", description: "Keep your hours, menu and reviews in sync on Google.", icon: Building2, category: "Marketing", status: "available" },
  { id: "whatsapp-api", name: "WhatsApp Business API", description: "Order updates and broadcasts — see the WhatsApp module.", icon: MessageCircle, category: "Messaging", status: "connected" },
];

const STATUS_LABEL: Record<Integration["status"], string> = {
  connected: "Connected",
  available: "Available",
  "coming-soon": "Coming soon",
};
const STATUS_STYLE: Record<Integration["status"], string> = {
  connected: "bg-emerald-500/10 text-emerald-700 border-emerald-500/20 dark:text-emerald-400",
  available: "bg-surface-muted text-muted-foreground border-border",
  "coming-soon": "bg-surface-muted text-muted-foreground/60 border-border",
};

export default function IntegrationsPage() {
  const [connected, setConnected] = useState<Record<string, boolean>>({ razorpay: true, "whatsapp-api": true });

  const toggle = (i: Integration) => {
    if (i.status === "coming-soon") {
      toast.info(`${i.name} isn't available yet.`);
      return;
    }
    setConnected((prev) => ({ ...prev, [i.id]: !prev[i.id] }));
    toast.success(connected[i.id] ? `Disconnected ${i.name}` : `Connected ${i.name}`);
  };

  return (
    <AppShell section="Integrations">
      <div className="mx-auto max-w-[1000px] space-y-6 p-6 lg:p-8">
        <PageHeader eyebrow="System" title="Integrations" description="Connect delivery apps, payments and other tools you already use." />

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {INTEGRATIONS.map((i) => {
            const Icon = i.icon;
            const isOn = !!connected[i.id];
            return (
              <div key={i.id} className="rounded-xl border border-border bg-surface p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-border bg-surface-muted">
                    <Icon className="h-4.5 w-4.5 text-muted-foreground" />
                  </div>
                  <Switch checked={isOn} onCheckedChange={() => toggle(i)} disabled={i.status === "coming-soon"} />
                </div>
                <div className="mt-3 text-[13.5px] font-medium">{i.name}</div>
                <div className="text-[11px] text-muted-foreground">{i.category}</div>
                <p className="mt-2 text-[12px] leading-relaxed text-muted-foreground">{i.description}</p>
                <span className={cn("mt-3 inline-flex rounded-md border px-2 py-0.5 text-[11px] font-medium", STATUS_STYLE[i.status])}>
                  {isOn && i.status !== "coming-soon" ? "Connected" : STATUS_LABEL[i.status]}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </AppShell>
  );
}

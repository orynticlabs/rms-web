"use client";

// WhatsApp — frontend-only demo UI, no backend/DB yet.

import { useState } from "react";
import { toast } from "sonner";
import { CheckCircle2, Clock, MessageCircle, Send } from "lucide-react";
import { AppShell } from "@/components/dashboard/AppShell";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface Template {
  id: string;
  name: string;
  category: string;
  status: "approved" | "pending";
  preview: string;
}
interface Broadcast {
  id: string;
  template: string;
  audience: string;
  sent: number;
  delivered: number;
  read: number;
  date: string;
}

const TEMPLATES: Template[] = [
  { id: "t1", name: "order_confirmation", category: "Transactional", status: "approved", preview: "Hi {{1}}, your order #{{2}} for {{3}} has been confirmed! 🎉" },
  { id: "t2", name: "order_ready", category: "Transactional", status: "approved", preview: "Your order #{{1}} is ready for pickup at {{2}}." },
  { id: "t3", name: "weekend_offer", category: "Marketing", status: "approved", preview: "🎉 Weekend special! Get 20% off on Biryani this Sat–Sun. Order now." },
  { id: "t4", name: "reservation_reminder", category: "Utility", status: "approved", preview: "Reminder: your table for {{1}} is booked for {{2}} today." },
  { id: "t5", name: "festive_combo_launch", category: "Marketing", status: "pending", preview: "New Festive Combos are here! Check out our limited-time menu." },
];

const BROADCASTS: Broadcast[] = [
  { id: "b1", template: "weekend_offer", audience: "Regulars (420)", sent: 420, delivered: 410, read: 318, date: "2026-12-06" },
  { id: "b2", template: "order_confirmation", audience: "Transactional", sent: 1842, delivered: 1830, read: 1790, date: "Ongoing" },
  { id: "b3", template: "reservation_reminder", audience: "Transactional", sent: 64, delivered: 64, read: 61, date: "Ongoing" },
];

export default function WhatsAppPage() {
  const [connected] = useState(true);

  return (
    <AppShell section="WhatsApp">
      <div className="mx-auto max-w-[1400px] space-y-6 p-6 lg:p-8">
        <PageHeader eyebrow="Guests" title="WhatsApp" description="Order updates, reminders and broadcast campaigns over WhatsApp." />

        <div className="flex items-center justify-between rounded-xl border border-border bg-surface p-5">
          <div className="flex items-center gap-3">
            <div className="grid h-10 w-10 place-items-center rounded-xl border border-emerald-500/20 bg-emerald-500/10">
              <MessageCircle className="h-5 w-5 text-emerald-600" />
            </div>
            <div>
              <div className="text-[13.5px] font-medium">+91 98765 00000</div>
              <div className="inline-flex items-center gap-1 text-[11.5px] text-emerald-600">
                <CheckCircle2 className="h-3 w-3" /> {connected ? "Connected via WhatsApp Business API" : "Not connected"}
              </div>
            </div>
          </div>
          <Button variant="outline" size="sm" onClick={() => toast.info("Demo UI — reconnecting isn't wired up yet.")}>
            Manage connection
          </Button>
        </div>

        <div>
          <div className="mb-2 text-[13px] font-semibold">Message templates</div>
          <div className="space-y-2">
            {TEMPLATES.map((t) => (
              <div key={t.id} className="rounded-xl border border-border bg-surface p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <code className="rounded bg-surface-muted px-1.5 py-0.5 text-[11.5px]">{t.name}</code>
                    <span className="text-[11px] text-muted-foreground">{t.category}</span>
                  </div>
                  <span
                    className={cn(
                      "inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium",
                      t.status === "approved"
                        ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                        : "border-amber-500/20 bg-amber-500/10 text-amber-700 dark:text-amber-400",
                    )}
                  >
                    {t.status === "pending" && <Clock className="h-3 w-3" />}
                    {t.status === "approved" ? "Approved" : "Pending review"}
                  </span>
                </div>
                <p className="mt-2 rounded-lg bg-surface-muted/60 p-2.5 text-[12.5px] text-muted-foreground">{t.preview}</p>
              </div>
            ))}
          </div>
        </div>

        <div>
          <div className="mb-2 text-[13px] font-semibold">Broadcast history</div>
          <div className="overflow-x-auto rounded-xl border border-border bg-surface">
            <table className="w-full min-w-[600px] text-[13px]">
              <thead className="border-b border-border bg-surface-muted/50 text-[11px] text-muted-foreground">
                <tr>
                  <th className="h-9 px-4 text-left font-medium">Template</th>
                  <th className="h-9 px-3 text-left font-medium">Audience</th>
                  <th className="h-9 px-3 text-right font-medium">Sent</th>
                  <th className="h-9 px-3 text-right font-medium">Delivered</th>
                  <th className="h-9 px-3 text-right font-medium">Read</th>
                  <th className="h-9 px-4 text-left font-medium">Date</th>
                </tr>
              </thead>
              <tbody>
                {BROADCASTS.map((b) => (
                  <tr key={b.id} className="border-b border-border last:border-0 hover:bg-accent/40">
                    <td className="px-4 py-2.5">
                      <code className="text-[12px]">{b.template}</code>
                    </td>
                    <td className="px-3 py-2.5 text-muted-foreground">{b.audience}</td>
                    <td className="px-3 py-2.5 text-right num">{b.sent.toLocaleString("en-IN")}</td>
                    <td className="px-3 py-2.5 text-right num">{b.delivered.toLocaleString("en-IN")}</td>
                    <td className="px-3 py-2.5 text-right num">
                      {b.read.toLocaleString("en-IN")} <span className="text-muted-foreground">({Math.round((b.read / b.sent) * 100)}%)</span>
                    </td>
                    <td className="px-4 py-2.5 text-muted-foreground">{b.date}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <Button variant="outline" className="w-full" onClick={() => toast.info("Demo UI — broadcast sending isn't wired up yet.")}>
          <Send className="mr-1.5 h-3.5 w-3.5" /> Send a broadcast
        </Button>
      </div>
    </AppShell>
  );
}

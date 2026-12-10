"use client";

// Campaigns — frontend-only demo UI, no backend/DB yet.

import { useState } from "react";
import { toast } from "sonner";
import { Mail, MessageCircle, Plus, Smartphone } from "lucide-react";
import { AppShell } from "@/components/dashboard/AppShell";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

type Channel = "sms" | "whatsapp" | "email";
interface Campaign {
  id: string;
  name: string;
  channel: Channel;
  status: "draft" | "scheduled" | "sent";
  audience: string;
  audienceSize: number;
  sent: number;
  opened: number;
  date: string;
}

const CHANNEL_ICON: Record<Channel, typeof Mail> = { sms: Smartphone, whatsapp: MessageCircle, email: Mail };
const CHANNEL_LABEL: Record<Channel, string> = { sms: "SMS", whatsapp: "WhatsApp", email: "Email" };

const CAMPAIGNS: Campaign[] = [
  { id: "cm1", name: "Weekend Biryani Offer — 20% off", channel: "whatsapp", status: "sent", audience: "Regulars", audienceSize: 420, sent: 420, opened: 318, date: "2026-12-06" },
  { id: "cm2", name: "New Year Dine-in Special", channel: "email", status: "scheduled", audience: "All customers", audienceSize: 1280, sent: 0, opened: 0, date: "2026-12-28" },
  { id: "cm3", name: "We miss you — ₹100 off your next order", channel: "sms", status: "sent", audience: "Lapsed (30+ days)", audienceSize: 180, sent: 180, opened: 96, date: "2026-11-25" },
  { id: "cm4", name: "Festive Combo Launch", channel: "whatsapp", status: "draft", audience: "All customers", audienceSize: 1280, sent: 0, opened: 0, date: "—" },
];

const STATUS_STYLE: Record<Campaign["status"], string> = {
  draft: "bg-surface-muted text-muted-foreground border-border",
  scheduled: "bg-amber-500/10 text-amber-700 border-amber-500/20 dark:text-amber-400",
  sent: "bg-emerald-500/10 text-emerald-700 border-emerald-500/20 dark:text-emerald-400",
};

export default function CampaignsPage() {
  const [campaigns, setCampaigns] = useState(CAMPAIGNS);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [name, setName] = useState("");
  const [channel, setChannel] = useState<Channel>("whatsapp");
  const [audience, setAudience] = useState("All customers");
  const [message, setMessage] = useState("");

  const create = () => {
    if (!name.trim() || !message.trim()) {
      toast.error("Campaign name and message are required.");
      return;
    }
    setCampaigns((prev) => [
      { id: `cm${Date.now()}`, name: name.trim(), channel, status: "draft", audience, audienceSize: 1280, sent: 0, opened: 0, date: "—" },
      ...prev,
    ]);
    toast.success("Campaign saved as draft");
    setDialogOpen(false);
    setName("");
    setMessage("");
  };

  return (
    <AppShell section="Campaigns">
      <div className="mx-auto max-w-[1000px] space-y-6 p-6 lg:p-8">
        <PageHeader
          eyebrow="Guests"
          title="Campaigns"
          description="Reach customers over SMS, WhatsApp and email."
          actions={[{ label: "New campaign", icon: Plus, variant: "primary", onClick: () => setDialogOpen(true) }]}
        />

        <div className="overflow-x-auto rounded-xl border border-border bg-surface">
          <table className="w-full min-w-[720px] text-[13px]">
            <thead className="border-b border-border bg-surface-muted/50 text-[11px] text-muted-foreground">
              <tr>
                <th className="h-9 px-4 text-left font-medium">Campaign</th>
                <th className="h-9 px-3 text-left font-medium">Audience</th>
                <th className="h-9 px-3 text-right font-medium">Sent</th>
                <th className="h-9 px-3 text-right font-medium">Opened</th>
                <th className="h-9 px-3 text-left font-medium">Status</th>
                <th className="h-9 px-4 text-left font-medium">Date</th>
              </tr>
            </thead>
            <tbody>
              {campaigns.map((c) => {
                const Icon = CHANNEL_ICON[c.channel];
                return (
                  <tr key={c.id} className="border-b border-border last:border-0 hover:bg-accent/40">
                    <td className="px-4 py-2.5">
                      <div className="flex items-center gap-2">
                        <Icon className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                        <div>
                          <div className="font-medium">{c.name}</div>
                          <div className="text-[11px] text-muted-foreground">{CHANNEL_LABEL[c.channel]}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-2.5 text-muted-foreground">
                      {c.audience} <span className="num">({c.audienceSize.toLocaleString("en-IN")})</span>
                    </td>
                    <td className="px-3 py-2.5 text-right num">{c.sent || "—"}</td>
                    <td className="px-3 py-2.5 text-right num">{c.opened ? `${c.opened} (${Math.round((c.opened / c.sent) * 100)}%)` : "—"}</td>
                    <td className="px-3 py-2.5">
                      <span className={cn("inline-flex rounded-md border px-2 py-0.5 text-[11px] font-medium capitalize", STATUS_STYLE[c.status])}>{c.status}</span>
                    </td>
                    <td className="px-4 py-2.5 text-muted-foreground">{c.date === "—" ? "—" : new Date(c.date).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-[480px]">
          <DialogHeader>
            <DialogTitle>New campaign</DialogTitle>
            <DialogDescription>Saved as a draft — sending isn't wired up in this demo.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label>Campaign name</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Weekend Offer" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Channel</Label>
                <Select value={channel} onValueChange={(v) => setChannel(v as Channel)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="whatsapp">WhatsApp</SelectItem>
                    <SelectItem value="sms">SMS</SelectItem>
                    <SelectItem value="email">Email</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Audience</Label>
                <Select value={audience} onValueChange={setAudience}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="All customers">All customers</SelectItem>
                    <SelectItem value="Regulars">Regulars</SelectItem>
                    <SelectItem value="New">New customers</SelectItem>
                    <SelectItem value="Lapsed (30+ days)">Lapsed (30+ days)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Message</Label>
              <Textarea rows={3} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Write your campaign message…" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={create}>Save draft</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}

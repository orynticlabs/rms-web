"use client";

// Loyalty — frontend-only demo UI, no backend/DB yet (AGENTS.md lists this in the doc's roadmap
// with no backend: "Rows with no backend yet (reservation log, coupons, feedback, loyalty)").

import { useState } from "react";
import { Award, Gift, Star } from "lucide-react";
import { AppShell } from "@/components/dashboard/AppShell";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { formatCurrency, cn } from "@/lib/utils";

interface Member {
  id: string;
  name: string;
  phone: string;
  points: number;
  tier: "Bronze" | "Silver" | "Gold";
  lifetimeSpend: number;
}

const MEMBERS: Member[] = [
  { id: "m1", name: "Rahul Sharma", phone: "+91 98765 11111", points: 1240, tier: "Gold", lifetimeSpend: 24800 },
  { id: "m2", name: "Priya Nair", phone: "+91 98765 22222", points: 680, tier: "Silver", lifetimeSpend: 13600 },
  { id: "m3", name: "Amit Verma", phone: "+91 98765 44444", points: 310, tier: "Bronze", lifetimeSpend: 6200 },
  { id: "m4", name: "Sneha Iyer", phone: "+91 98765 55555", points: 95, tier: "Bronze", lifetimeSpend: 1900 },
  { id: "m5", name: "Vikram Singh", phone: "+91 98765 66666", points: 2150, tier: "Gold", lifetimeSpend: 43000 },
  { id: "m6", name: "Ananya Rao", phone: "+91 98765 77777", points: 540, tier: "Silver", lifetimeSpend: 10800 },
];

const TIER_STYLE: Record<Member["tier"], string> = {
  Bronze: "bg-amber-700/10 text-amber-700 border-amber-700/20 dark:text-amber-500",
  Silver: "bg-slate-400/10 text-slate-600 border-slate-400/20 dark:text-slate-300",
  Gold: "bg-yellow-500/10 text-yellow-700 border-yellow-500/20 dark:text-yellow-400",
};

export default function LoyaltyPage() {
  const [enabled, setEnabled] = useState(true);
  const [pointsPer100, setPointsPer100] = useState(5);
  const [redemptionValue, setRedemptionValue] = useState(0.5);

  return (
    <AppShell section="Loyalty">
      <div className="mx-auto max-w-[1000px] space-y-6 p-6 lg:p-8">
        <PageHeader eyebrow="Guests" title="Loyalty Program" description="Reward regulars with points on every order." />

        <div className="rounded-xl border border-border bg-surface p-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="grid h-9 w-9 place-items-center rounded-lg border border-border bg-surface-muted">
                <Gift className="h-4 w-4 text-muted-foreground" />
              </div>
              <div>
                <div className="text-[13.5px] font-medium">Program status</div>
                <div className="text-[11.5px] text-muted-foreground">{enabled ? "Active — customers earn points on every order" : "Disabled"}</div>
              </div>
            </div>
            <Switch checked={enabled} onCheckedChange={setEnabled} />
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Points earned per ₹100 spent</Label>
              <Input type="number" min={0} value={pointsPer100} onChange={(e) => setPointsPer100(Number(e.target.value) || 0)} disabled={!enabled} />
            </div>
            <div className="space-y-1.5">
              <Label>Value per point on redemption (₹)</Label>
              <Input type="number" min={0} step="0.1" value={redemptionValue} onChange={(e) => setRedemptionValue(Number(e.target.value) || 0)} disabled={!enabled} />
            </div>
          </div>
          <p className="mt-3 text-[11.5px] text-muted-foreground">
            Example: a ₹500 order earns {Math.round((pointsPer100 * 500) / 100)} points, worth {formatCurrency(Math.round((pointsPer100 * 500) / 100) * redemptionValue)} on a future order.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-3">
          {(["Bronze", "Silver", "Gold"] as const).map((tier, i) => (
            <div key={tier} className="rounded-xl border border-border bg-surface p-4 text-center">
              <Award className={cn("mx-auto h-5 w-5", i === 0 && "text-amber-700", i === 1 && "text-slate-500", i === 2 && "text-yellow-600")} />
              <div className="mt-1.5 text-[13px] font-semibold">{tier}</div>
              <div className="text-[11px] text-muted-foreground">{i === 0 ? "0+ spent" : i === 1 ? "₹10,000+ spent" : "₹25,000+ spent"}</div>
              <div className="mt-1 text-[11.5px] text-muted-foreground">{MEMBERS.filter((m) => m.tier === tier).length} members</div>
            </div>
          ))}
        </div>

        <div className="overflow-x-auto rounded-xl border border-border bg-surface">
          <table className="w-full min-w-[560px] text-[13px]">
            <thead className="border-b border-border bg-surface-muted/50 text-[11px] text-muted-foreground">
              <tr>
                <th className="h-9 px-4 text-left font-medium">Member</th>
                <th className="h-9 px-3 text-left font-medium">Tier</th>
                <th className="h-9 px-3 text-right font-medium">Points balance</th>
                <th className="h-9 px-4 text-right font-medium">Lifetime spend</th>
              </tr>
            </thead>
            <tbody>
              {MEMBERS.map((m) => (
                <tr key={m.id} className="border-b border-border last:border-0 hover:bg-accent/40">
                  <td className="px-4 py-2.5">
                    <div className="font-medium">{m.name}</div>
                    <div className="text-[11.5px] text-muted-foreground">{m.phone}</div>
                  </td>
                  <td className="px-3 py-2.5">
                    <span className={cn("inline-flex rounded-md border px-2 py-0.5 text-[11px] font-medium", TIER_STYLE[m.tier])}>{m.tier}</span>
                  </td>
                  <td className="px-3 py-2.5 text-right">
                    <span className="inline-flex items-center justify-end gap-1 num font-semibold">
                      <Star className="h-3 w-3 text-yellow-500" /> {m.points.toLocaleString("en-IN")}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-right num">{formatCurrency(m.lifetimeSpend)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AppShell>
  );
}

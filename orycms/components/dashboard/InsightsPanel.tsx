"use client";

import { useEffect, useState } from "react";
import { Sparkles, TrendingUp, AlertTriangle, Info, ShoppingBag, ChefHat, CalendarCheck } from "lucide-react";
import { cn } from "@/lib/utils";
import { getInsights, type ActivityItem, type Insight, type StatusItem } from "@/lib/pos-api";
import { defaultOutlet } from "@/lib/theme-plans";

const TONE_ICON = { opportunity: TrendingUp, risk: AlertTriangle, info: Info } as const;
const TONE_CLASS = { opportunity: "text-success", risk: "text-warning", info: "text-info" } as const;
const ACTIVITY_ICON = { order: ShoppingBag, kitchen: ChefHat, reservation: CalendarCheck } as const;
const ACTIVITY_CLASS = { order: "text-foreground", kitchen: "text-warning", reservation: "text-success" } as const;

interface PanelData {
  insights: Insight[];
  configured: boolean;
  status: StatusItem[];
  activity: ActivityItem[];
}

const loadPanel = async (): Promise<PanelData> => {
  const outlet = await defaultOutlet();
  if (!outlet) return { insights: [], configured: true, status: [], activity: [] };
  return getInsights(outlet.id);
};

function usePanelData(open: boolean) {
  const [data, setData] = useState<PanelData | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // Only fetch once the panel is actually opened — no point running an inference call (or even
    // the cheap aggregate queries) for a panel nobody has looked at yet.
    if (!open || data !== null) return;
    setLoading(true);
    loadPanel()
      .then(setData)
      .catch(() => setData({ insights: [], configured: true, status: [], activity: [] }))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- intentionally fetch-once-per-mount, not on every `data` change
  }, [open]);

  return { data, loading };
}

export function InsightsPanel({ open }: { open: boolean }) {
  const { data, loading } = usePanelData(open);
  const insights = data?.insights ?? [];
  const status = data?.status ?? [];
  const activity = data?.activity ?? [];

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
            {loading ? (
              Array.from({ length: 2 }).map((_, i) => (
                <div key={i} className="h-[72px] animate-pulse rounded-lg border border-border bg-surface" />
              ))
            ) : !data?.configured ? (
              <p className="text-[12px] leading-relaxed text-muted-foreground">
                AI insights aren&apos;t set up yet for this installation.
              </p>
            ) : insights.length === 0 ? (
              <p className="text-[12px] leading-relaxed text-muted-foreground">
                Nothing notable right now — check back as today&apos;s orders come in.
              </p>
            ) : (
              insights.map((i, idx) => {
                const Icon = TONE_ICON[i.tone] ?? Info;
                return (
                  <div key={idx} className="rounded-lg border border-border bg-surface p-3">
                    <div className="flex items-center gap-1.5">
                      <Icon className={cn("h-3.5 w-3.5", TONE_CLASS[i.tone] ?? "text-info")} />
                      <span className="text-[12.5px] font-semibold">{i.title}</span>
                    </div>
                    <p className="mt-1 text-[12px] leading-relaxed text-muted-foreground">{i.body}</p>
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div className="border-b border-border/70 p-4">
          <div className="text-[11px] font-medium uppercase tracking-[0.08em] text-muted-foreground">Today&apos;s status</div>
          <div className="mt-2.5 space-y-1.5">
            {loading ? (
              Array.from({ length: 5 }).map((_, i) => <div key={i} className="h-5 animate-pulse rounded bg-surface" />)
            ) : status.length === 0 ? (
              <p className="py-1 text-[12px] text-muted-foreground">No data yet.</p>
            ) : (
              status.map((s) => (
                <div key={s.label} className="flex items-center justify-between py-1 text-[12.5px]">
                  <span className="truncate pr-2 text-muted-foreground">{s.label}</span>
                  <span
                    className={cn(
                      "num shrink-0 tabular-nums text-[11px] font-medium",
                      s.tone === "attention" ? "text-warning" : "text-success",
                    )}
                  >
                    {s.value}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          <div className="text-[11px] font-medium uppercase tracking-[0.08em] text-muted-foreground">Live activity</div>
          {loading ? (
            <div className="mt-3 space-y-3.5">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-8 animate-pulse rounded bg-surface" />
              ))}
            </div>
          ) : activity.length === 0 ? (
            <p className="mt-3 text-[12px] text-muted-foreground">Nothing yet today.</p>
          ) : (
            <ol className="relative mt-3 space-y-3.5">
              <span className="absolute bottom-1 left-[7px] top-1 w-px bg-border" />
              {activity.map((a, i) => {
                const Icon = ACTIVITY_ICON[a.kind];
                return (
                  <li key={i} className="relative pl-6">
                    <span className="absolute left-0 top-0.5 grid h-[15px] w-[15px] place-items-center rounded-full border border-border bg-surface">
                      <Icon className={cn("h-2.5 w-2.5", ACTIVITY_CLASS[a.kind])} />
                    </span>
                    <div className="text-[12.5px] leading-snug">{a.text}</div>
                    <div className="mt-0.5 text-[11px] text-muted-foreground">{a.meta}</div>
                  </li>
                );
              })}
            </ol>
          )}
        </div>
      </div>
    </aside>
  );
}

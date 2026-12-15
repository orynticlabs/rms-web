"use client";

// Feedback — frontend-only demo UI, no backend/DB yet.

import { useMemo, useState } from "react";
import { toast } from "sonner";
import { MessageSquare, Star } from "lucide-react";
import { AppShell } from "@/components/dashboard/AppShell";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

interface Review {
  id: string;
  customer: string;
  rating: 1 | 2 | 3 | 4 | 5;
  comment: string;
  date: string;
  orderItems: string;
  reply?: string;
}

const REVIEWS: Review[] = [
  { id: "f1", customer: "Rahul Sharma", rating: 5, comment: "Butter chicken was outstanding, tasted just like home. Fast delivery too!", date: "2026-12-09", orderItems: "Butter Chicken, Butter Naan" },
  { id: "f2", customer: "Priya Nair", rating: 4, comment: "Good food, but the biryani could use a bit more spice.", date: "2026-12-08", orderItems: "Veg Biryani" },
  { id: "f3", customer: "Amit Verma", rating: 2, comment: "Order arrived cold and 20 minutes late. Disappointed this time.", date: "2026-12-07", orderItems: "Chicken 65, Jeera Rice", reply: "So sorry about this, Amit — we've flagged it with our kitchen team and would love another chance to get it right. 🙏" },
  { id: "f4", customer: "Sneha Iyer", rating: 5, comment: "Best filter coffee in the neighbourhood, hands down.", date: "2026-12-06", orderItems: "Filter Coffee, Gulab Jamun" },
  { id: "f5", customer: "Vikram Singh", rating: 3, comment: "Decent, nothing special. Portion size felt smaller than before.", date: "2026-12-05", orderItems: "Paneer Butter Masala" },
  { id: "f6", customer: "Ananya Rao", rating: 5, comment: "Loved the ambience and the staff were super friendly on our table booking.", date: "2026-12-03", orderItems: "Dine-in, Table T4" },
  { id: "f7", customer: "Karthik Reddy", rating: 4, comment: "Great value combo meal. Will order again.", date: "2026-12-01", orderItems: "Veg Combo" },
];

function Stars({ value }: { value: number }) {
  return (
    <div className="flex items-center gap-0.5">
      {Array.from({ length: 5 }).map((_, i) => (
        <Star key={i} className={cn("h-3.5 w-3.5", i < value ? "fill-yellow-500 text-yellow-500" : "text-border")} />
      ))}
    </div>
  );
}

export default function FeedbackPage() {
  const [reviews, setReviews] = useState(REVIEWS);
  const [filter, setFilter] = useState<"all" | "1" | "2" | "3" | "4" | "5">("all");
  const [drafts, setDrafts] = useState<Record<string, string>>({});

  const avgRating = useMemo(() => reviews.reduce((s, r) => s + r.rating, 0) / reviews.length, [reviews]);
  const responseRate = useMemo(() => reviews.filter((r) => r.reply).length / reviews.length, [reviews]);
  const shown = filter === "all" ? reviews : reviews.filter((r) => String(r.rating) === filter);

  const sendReply = (id: string) => {
    const text = drafts[id]?.trim();
    if (!text) return;
    setReviews((prev) => prev.map((r) => (r.id === id ? { ...r, reply: text } : r)));
    setDrafts((d) => ({ ...d, [id]: "" }));
    toast.success("Reply sent");
  };

  return (
    <AppShell section="Feedback">
      <div className="mx-auto max-w-[1400px] space-y-6 p-6 lg:p-8">
        <PageHeader eyebrow="Guests" title="Feedback" description="Reviews customers left after ordering." />

        <div className="grid grid-cols-3 gap-3">
          <div className="rounded-xl border border-border bg-surface p-4">
            <div className="text-[11.5px] text-muted-foreground">Average rating</div>
            <div className="mt-1 flex items-center gap-1.5">
              <span className="text-[20px] font-semibold num">{avgRating.toFixed(1)}</span>
              <Stars value={Math.round(avgRating)} />
            </div>
          </div>
          <div className="rounded-xl border border-border bg-surface p-4">
            <div className="text-[11.5px] text-muted-foreground">Total reviews</div>
            <div className="mt-1 text-[20px] font-semibold num">{reviews.length}</div>
          </div>
          <div className="rounded-xl border border-border bg-surface p-4">
            <div className="text-[11.5px] text-muted-foreground">Response rate</div>
            <div className="mt-1 text-[20px] font-semibold num">{Math.round(responseRate * 100)}%</div>
          </div>
        </div>

        <div className="inline-flex rounded-lg border border-border bg-surface-muted p-0.5 text-[12.5px]">
          {(["all", "5", "4", "3", "2", "1"] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={cn("h-8 rounded-md px-3", filter === f ? "bg-surface font-medium shadow-xs" : "text-muted-foreground hover:text-foreground")}
            >
              {f === "all" ? "All" : `${f}★`}
            </button>
          ))}
        </div>

        <div className="space-y-3">
          {shown.map((r) => (
            <div key={r.id} className="rounded-xl border border-border bg-surface p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-[13.5px] font-medium">{r.customer}</div>
                  <div className="text-[11px] text-muted-foreground">{r.orderItems}</div>
                </div>
                <div className="text-right">
                  <Stars value={r.rating} />
                  <div className="mt-0.5 text-[11px] text-muted-foreground">
                    {new Date(r.date).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                  </div>
                </div>
              </div>
              <p className="mt-2 text-[13px] leading-relaxed">{r.comment}</p>

              {r.reply ? (
                <div className="mt-3 rounded-lg border border-border bg-surface-muted/60 p-3">
                  <div className="mb-1 flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
                    <MessageSquare className="h-3 w-3" /> Your reply
                  </div>
                  <p className="text-[12.5px]">{r.reply}</p>
                </div>
              ) : (
                <div className="mt-3 flex items-start gap-2">
                  <Textarea
                    rows={2}
                    placeholder="Write a reply…"
                    className="min-h-0 text-[12.5px]"
                    value={drafts[r.id] ?? ""}
                    onChange={(e) => setDrafts((d) => ({ ...d, [r.id]: e.target.value }))}
                  />
                  <Button size="sm" onClick={() => sendReply(r.id)}>
                    Reply
                  </Button>
                </div>
              )}
            </div>
          ))}
          {shown.length === 0 && <div className="py-10 text-center text-[12.5px] text-muted-foreground">No reviews at this rating.</div>}
        </div>
      </div>
    </AppShell>
  );
}

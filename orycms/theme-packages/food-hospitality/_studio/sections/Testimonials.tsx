"use client";

import { Quote, Star } from "lucide-react";
import type { ThemeSectionProps } from "@/themes";
import { str } from "../../cafe-hearth/sections/shared";
import { SectionHeading, layoutOf } from "./ui";

const LAYOUTS = ["cards", "quote"] as const;
type Item = { name: string; note?: string; quote: string };

export default function Testimonials({ props, settings }: ThemeSectionProps) {
  const layout = layoutOf(props, LAYOUTS, "cards");
  const items = Array.isArray(props.items) ? (props.items as Item[]) : [];
  if (!items.length) return null;

  if (layout === "quote") {
    const [first, ...rest] = items;
    return (
      <section style={{ background: "var(--t-surface)" }}>
        <div className="mx-auto max-w-4xl px-5 py-16 text-center @3xl:py-24">
          <Quote className="mx-auto h-10 w-10" style={{ color: "var(--t-primary)" }} aria-hidden />
          <blockquote className="mt-6 text-[26px] font-semibold leading-snug @3xl:text-[36px]" style={{ fontFamily: "var(--t-font-heading)", color: "var(--t-foreground)" }}>
            “{first.quote}”
          </blockquote>
          <p className="mt-5 text-[14px] font-semibold" style={{ color: "var(--t-muted)" }}>
            {first.name}
            {first.note && ` · ${first.note}`}
          </p>
          {rest.length > 0 && (
            <ul className="mt-10 grid gap-4 text-left @3xl:grid-cols-2">
              {rest.map((t) => (
                <li key={t.name} className="rounded-[18px] p-5 text-[14px]" style={{ background: "var(--t-background)", color: "var(--t-foreground)" }}>
                  “{t.quote}” <span className="mt-2 block font-semibold" style={{ color: "var(--t-muted)" }}>{t.name}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    );
  }

  return (
    <section style={{ background: "var(--t-surface)" }}>
      <div className="mx-auto max-w-6xl px-5 py-16 @3xl:py-24">
        <SectionHeading settings={settings} props={{ heading: str(props.heading), eyebrow: str(props.eyebrow) }} />
        <ul className="mt-10 grid gap-5 @3xl:grid-cols-3">
          {items.map((t) => (
            <li key={t.name} className="flex flex-col rounded-[22px] p-6" style={{ background: "var(--t-background)" }}>
              <span className="flex gap-0.5" aria-label="5 out of 5 stars">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star key={i} className="h-4 w-4 fill-current" style={{ color: "var(--t-secondary)" }} />
                ))}
              </span>
              <blockquote className="mt-3 flex-1 text-[15px] leading-relaxed" style={{ color: "var(--t-foreground)" }}>“{t.quote}”</blockquote>
              <p className="mt-4 text-[13px] font-semibold" style={{ color: "var(--t-foreground)" }}>
                {t.name}
                {t.note && <span className="font-normal" style={{ color: "var(--t-muted)" }}> · {t.note}</span>}
              </p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

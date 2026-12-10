"use client";

import { Quote } from "lucide-react";
import type { ThemeSectionProps } from "@/themes";
import { headingStyle, str } from "./shared";

export default function Testimonials({ props }: ThemeSectionProps) {
  const items = Array.isArray(props.items) ? (props.items as { name: string; note?: string; quote: string }[]) : [];
  return (
    <section style={{ background: "var(--t-surface)" }}>
      <div className="mx-auto max-w-6xl px-5 py-16 @3xl:py-24">
        <h2 className="text-center text-[32px] font-semibold leading-tight @3xl:text-[42px]" style={headingStyle}>{str(props.heading)}</h2>
        <div className="mt-10 grid gap-5 @3xl:grid-cols-3">
          {items.map((t) => (
            <figure key={t.name} className="flex flex-col rounded-[24px] p-7" style={{ background: "var(--t-background)" }}>
              <Quote className="h-8 w-8" style={{ color: "var(--t-secondary)" }} aria-hidden />
              <blockquote className="mt-4 flex-1 text-[17px] italic leading-relaxed" style={{ fontFamily: "var(--t-font-heading)", color: "var(--t-foreground)" }}>
                {t.quote}
              </blockquote>
              <figcaption className="mt-6 border-t pt-4 text-[13px]" style={{ borderColor: "var(--t-border)" }}>
                <span className="block font-semibold" style={{ color: "var(--t-foreground)" }}>{t.name}</span>
                {t.note && <span style={{ color: "var(--t-muted)" }}>{t.note}</span>}
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}

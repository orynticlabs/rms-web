"use client";

import React from "react";
import { ArrowRight } from "lucide-react";
import type { ThemeSectionProps } from "@/themes";
import { DietMark, Eyebrow, GhostButton, Img, formatPrice, headingStyle, menuOf, str } from "./shared";

const ALL = "All";

export default function MenuGrid({ props, settings, onNavigate }: ThemeSectionProps) {
  const all = menuOf(settings);
  const pool = props.featuredOnly === true ? all.filter((m) => m.featured) : all;
  const categories = [...new Set(pool.map((m) => m.category).filter(Boolean))];
  const [active, setActive] = React.useState(ALL);
  const current = active !== ALL && !categories.includes(active) ? ALL : active;
  const limit = typeof props.limit === "number" && props.limit > 0 ? props.limit : pool.length;
  const items = (current === ALL ? pool : pool.filter((m) => m.category === current)).slice(0, limit);
  const showTabs = props.showCategories === true && categories.length > 1;

  return (
    <section style={{ background: "var(--t-background)" }}>
      <div className="mx-auto max-w-6xl px-5 py-16 @3xl:py-24">
        <div className="mx-auto max-w-2xl text-center">
          {str(props.eyebrow) && <Eyebrow>{str(props.eyebrow)}</Eyebrow>}
          <h2 className="mt-3 text-[32px] font-semibold leading-tight @3xl:text-[42px]" style={headingStyle}>{str(props.heading)}</h2>
          {str(props.intro) && <p className="mt-3 text-[15px]" style={{ color: "var(--t-muted)" }}>{str(props.intro)}</p>}
        </div>

        {showTabs && (
          <div className="mt-8 flex flex-wrap justify-center gap-2" role="tablist" aria-label="Menu categories">
            {[ALL, ...categories].map((c) => (
              <button
                key={c}
                type="button"
                role="tab"
                aria-selected={c === current}
                onClick={() => setActive(c)}
                className="h-9 rounded-full border px-4 text-[13px] font-medium transition-colors"
                style={c === current ? { background: "var(--t-foreground)", color: "var(--t-background)", borderColor: "var(--t-foreground)" } : { borderColor: "var(--t-border)", color: "var(--t-foreground)" }}
              >
                {c}
              </button>
            ))}
          </div>
        )}

        {items.length === 0 ? (
          <p className="mt-10 text-center text-[14px]" style={{ color: "var(--t-muted)" }}>No dishes to show yet.</p>
        ) : props.showImages === true ? (
          <ul className="mt-10 grid gap-6 @2xl:grid-cols-2 @5xl:grid-cols-3">
            {items.map((m) => (
              <li key={m.name} className="group overflow-hidden rounded-[24px]" style={{ background: "var(--t-surface)" }}>
                <div className="relative overflow-hidden">
                  <Img src={m.image} alt={m.name} className="aspect-[4/3] w-full transition-transform duration-500 group-hover:scale-105" />
                  {m.badge && (
                    <span className="absolute left-4 top-4 rounded-full px-3 py-1 text-[11.5px] font-semibold" style={{ background: "var(--t-secondary)", color: "var(--t-dark)" }}>
                      {m.badge}
                    </span>
                  )}
                </div>
                <div className="p-5">
                  <div className="flex items-baseline justify-between gap-3">
                    <h3 className="flex items-center gap-2 text-[19px] font-semibold" style={headingStyle}>
                      <DietMark diet={m.diet} />
                      {m.name}
                    </h3>
                    <span className="shrink-0 text-[16px] font-semibold" style={{ color: "var(--t-primary)" }}>{formatPrice(settings, m.price)}</span>
                  </div>
                  {m.description && <p className="mt-2 text-[13.5px] leading-relaxed" style={{ color: "var(--t-muted)" }}>{m.description}</p>}
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <ul className="mx-auto mt-10 grid max-w-5xl gap-x-12 gap-y-7 @3xl:grid-cols-2">
            {items.map((m) => (
              <li key={m.name}>
                <div className="flex items-baseline gap-3">
                  <DietMark diet={m.diet} />
                  <h3 className="text-[18px] font-semibold" style={headingStyle}>{m.name}</h3>
                  {m.badge && <span className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: "var(--t-primary)" }}>{m.badge}</span>}
                  <span className="flex-1 translate-y-[-4px] border-b border-dotted" style={{ borderColor: "var(--t-muted)" }} aria-hidden />
                  <span className="text-[16px] font-semibold" style={{ color: "var(--t-foreground)" }}>{formatPrice(settings, m.price)}</span>
                </div>
                {m.description && <p className="mt-1 pl-6 text-[13.5px] leading-relaxed" style={{ color: "var(--t-muted)" }}>{m.description}</p>}
              </li>
            ))}
          </ul>
        )}

        {str(props.ctaLabel) && (
          <div className="mt-10 text-center">
            <GhostButton onClick={() => onNavigate?.("menu")}>
              {str(props.ctaLabel)}
              <ArrowRight className="h-4 w-4" />
            </GhostButton>
          </div>
        )}
      </div>
    </section>
  );
}

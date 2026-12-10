"use client";

import React from "react";
import { ArrowRight } from "lucide-react";
import type { ThemeSectionProps } from "@/themes";
import { cn } from "@/lib/utils";
import { DietMark, GhostButton, Img, formatPrice, menuOf, str, type MenuItem } from "../../cafe-hearth/sections/shared";
import { SectionHeading, layoutOf } from "./ui";

const LAYOUTS = ["cards", "board", "polaroid", "list", "tiles"] as const;
const ALL = "All";

export default function MenuGrid({ props, settings, onNavigate }: ThemeSectionProps) {
  const layout = layoutOf(props, LAYOUTS, "cards");
  const all = menuOf(settings);
  const pool = props.featuredOnly === true ? all.filter((m) => m.featured) : all;
  const categories = [...new Set(pool.map((m) => m.category).filter(Boolean))];
  const [active, setActive] = React.useState(ALL);
  const current = active !== ALL && !categories.includes(active) ? ALL : active;
  const limit = typeof props.limit === "number" && props.limit > 0 ? props.limit : pool.length;
  const grouped = layout === "board" || layout === "list";
  const items = (grouped || current === ALL ? pool : pool.filter((m) => m.category === current)).slice(0, limit);
  const showTabs = props.showCategories === true && !grouped && categories.length > 1;
  const dark = layout === "board";
  const price = (m: MenuItem) => formatPrice(settings, m.price);

  const body = () => {
    if (items.length === 0) return <p className="mt-10 text-center text-[14px]" style={{ color: "var(--t-muted)" }}>No dishes to show yet.</p>;
    if (layout === "board") {
      const groups = props.showCategories === true ? categories.map((c) => [c, items.filter((m) => m.category === c)] as const).filter(([, l]) => l.length) : [["", items] as const];
      return (
        <div className="mt-10 grid gap-x-12 gap-y-10 @3xl:grid-cols-2">
          {groups.map(([cat, list]) => (
            <div key={cat || "all"}>
              {cat && (
                <h3 className="mb-4 border-b border-dashed border-white/25 pb-2 text-[22px] font-bold uppercase tracking-wide" style={{ fontFamily: "var(--t-font-heading)", color: "var(--t-secondary)" }}>
                  {cat}
                </h3>
              )}
              <ul className="space-y-5">
                {list.map((m) => (
                  <li key={m.name}>
                    <div className="flex items-baseline gap-3 text-white">
                      <span className="text-[18px] font-bold uppercase tracking-wide" style={{ fontFamily: "var(--t-font-heading)" }}>{m.name}</span>
                      {m.badge && <span className="rounded px-1.5 text-[10.5px] font-bold uppercase" style={{ background: "var(--t-secondary)", color: "var(--t-dark)" }}>{m.badge}</span>}
                      <span className="flex-1 translate-y-[-4px] border-b border-dotted border-white/30" aria-hidden />
                      <span className="text-[18px] font-bold" style={{ color: "var(--t-secondary)" }}>{price(m)}</span>
                    </div>
                    {m.description && <p className="mt-1 text-[13.5px] text-white/65">{m.description}</p>}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      );
    }
    if (layout === "list") {
      const groups = props.showCategories === true ? categories.map((c) => [c, items.filter((m) => m.category === c)] as const).filter(([, l]) => l.length) : [["", items] as const];
      return (
        <div className="mx-auto mt-10 max-w-3xl space-y-10">
          {groups.map(([cat, list]) => (
            <div key={cat || "all"}>
              {cat && <h3 className="mb-3 text-[12px] font-bold uppercase tracking-[0.24em]" style={{ color: "var(--t-primary)" }}>{cat}</h3>}
              <ul className="divide-y" style={{ borderColor: "var(--t-border)" }}>
                {list.map((m) => (
                  <li key={m.name} className="flex items-start gap-4 py-4" style={{ borderColor: "var(--t-border)" }}>
                    <div className="min-w-0 flex-1">
                      <p className="flex items-center gap-2 text-[16px] font-semibold" style={{ color: "var(--t-foreground)" }}>
                        <DietMark diet={m.diet} />
                        {m.name}
                        {m.badge && <span className="text-[11px] font-medium" style={{ color: "var(--t-primary)" }}>· {m.badge}</span>}
                      </p>
                      {m.description && <p className="mt-1 text-[13.5px]" style={{ color: "var(--t-muted)" }}>{m.description}</p>}
                    </div>
                    <span className="font-mono text-[15px] font-semibold" style={{ color: "var(--t-foreground)" }}>{price(m)}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      );
    }
    if (layout === "polaroid") {
      return (
        <ul className="mt-12 grid gap-8 @2xl:grid-cols-2 @5xl:grid-cols-3">
          {items.map((m, i) => (
            <li key={m.name} className={cn("rounded-[6px] bg-white p-3 pb-5 shadow-[0_10px_30px_-12px_rgba(0,0,0,0.35)] transition-transform hover:rotate-0", i % 3 === 0 ? "-rotate-2" : i % 3 === 1 ? "rotate-1" : "rotate-2")}>
              <Img src={m.image} alt={m.name} className="aspect-square w-full rounded-[3px]" />
              <div className="px-1 pt-4 text-center">
                <p className="text-[22px] leading-tight" style={{ fontFamily: "var(--t-font-accent)", color: "#2b2b2b" }}>{m.name}</p>
                {m.description && <p className="mt-1 text-[12.5px] text-neutral-500">{m.description}</p>}
                <p className="mt-2 inline-flex items-center gap-2 text-[15px] font-bold" style={{ color: "var(--t-primary)" }}>
                  <DietMark diet={m.diet} />
                  {price(m)}
                </p>
              </div>
            </li>
          ))}
        </ul>
      );
    }
    if (layout === "tiles") {
      return (
        <ul className="mt-10 grid grid-cols-2 gap-4 @3xl:grid-cols-3 @5xl:grid-cols-4">
          {items.map((m) => (
            <li key={m.name} className="group relative overflow-hidden rounded-[22px]" style={{ background: "var(--t-dark)" }}>
              <Img src={m.image} alt={m.name} className="aspect-[4/5] w-full opacity-90 transition-transform duration-500 group-hover:scale-105" />
              <div className="absolute inset-0" style={{ background: "linear-gradient(180deg, transparent 40%, rgba(0,0,0,0.85))" }} />
              <span className="absolute right-3 top-3 rounded-full px-3 py-1 text-[13px] font-extrabold text-white shadow" style={{ backgroundImage: "var(--t-accent-bg)" }}>{price(m)}</span>
              {m.badge && <span className="absolute left-3 top-3 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-bold text-neutral-900">{m.badge}</span>}
              <div className="absolute inset-x-0 bottom-0 p-4">
                <p className="text-[18px] font-extrabold uppercase leading-tight text-white" style={{ fontFamily: "var(--t-font-heading)" }}>{m.name}</p>
                {m.description && <p className="mt-1 line-clamp-2 text-[12px] text-white/75">{m.description}</p>}
              </div>
            </li>
          ))}
        </ul>
      );
    }
    // cards
    return (
      <ul className="mt-10 grid gap-6 @2xl:grid-cols-2 @5xl:grid-cols-3">
        {items.map((m) => (
          <li key={m.name} className="overflow-hidden rounded-[20px] border" style={{ background: "var(--t-surface)", borderColor: "var(--t-border)" }}>
            <div className="relative">
              <Img src={m.image} alt={m.name} className="aspect-[4/3] w-full" />
              {m.badge && <span className="absolute left-3 top-3 rounded-full px-3 py-1 text-[11.5px] font-bold" style={{ background: "var(--t-secondary)", color: "var(--t-dark)" }}>{m.badge}</span>}
            </div>
            <div className="p-5">
              <div className="flex items-baseline justify-between gap-3">
                <h3 className="flex items-center gap-2 text-[18px] font-bold" style={{ fontFamily: "var(--t-font-heading)", color: "var(--t-foreground)" }}>
                  <DietMark diet={m.diet} />
                  {m.name}
                </h3>
                <span className="shrink-0 text-[16px] font-bold" style={{ color: "var(--t-primary)" }}>{price(m)}</span>
              </div>
              {m.description && <p className="mt-2 text-[13.5px] leading-relaxed" style={{ color: "var(--t-muted)" }}>{m.description}</p>}
            </div>
          </li>
        ))}
      </ul>
    );
  };

  return (
    <section style={{ background: dark ? "var(--t-dark)" : "var(--t-background)" }}>
      <div className="mx-auto max-w-6xl px-5 py-16 @3xl:py-24">
        <SectionHeading settings={settings} props={props} light={dark} />
        {showTabs && (
          <div className="mt-8 flex flex-wrap justify-center gap-2" role="tablist" aria-label="Menu categories">
            {[ALL, ...categories].map((c) => (
              <button
                key={c}
                type="button"
                role="tab"
                aria-selected={c === current}
                onClick={() => setActive(c)}
                className="h-9 rounded-full border px-4 text-[13px] font-semibold"
                style={c === current ? { backgroundImage: "var(--t-accent-bg)", color: "#fff", borderColor: "transparent" } : { borderColor: "var(--t-border)", color: "var(--t-foreground)" }}
              >
                {c}
              </button>
            ))}
          </div>
        )}
        {body()}
        {str(props.ctaLabel) && (
          <div className="mt-12 text-center">
            <GhostButton light={dark} onClick={() => onNavigate?.("menu")}>
              {str(props.ctaLabel)}
              <ArrowRight className="h-4 w-4" />
            </GhostButton>
          </div>
        )}
      </div>
    </section>
  );
}

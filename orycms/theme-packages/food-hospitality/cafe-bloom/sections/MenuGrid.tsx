"use client";

import { ArrowRight } from "lucide-react";
import type { ThemeSectionProps } from "@/themes";
import { DietMark, GhostButton, Img, formatPrice, menuOf, str, type MenuItem } from "../../cafe-hearth/sections/shared";

/** An elegant printed-menu layout: script category titles over two columns of dishes. */
export default function MenuGrid({ props, settings, onNavigate }: ThemeSectionProps) {
  const all = menuOf(settings);
  const pool = (props.featuredOnly === true ? all.filter((m) => m.featured) : all).slice(0, typeof props.limit === "number" && props.limit > 0 ? props.limit : undefined);
  const grouped: [string, MenuItem[]][] =
    props.showCategories === true ? [...new Set(pool.map((m) => m.category))].map((c) => [c, pool.filter((m) => m.category === c)]) : [["", pool]];

  return (
    <section style={{ background: "var(--t-background)" }}>
      <div className="mx-auto max-w-5xl px-5 py-20 @3xl:py-28">
        <div className="text-center">
          {str(props.script) && (
            <p className="text-[40px] leading-none @3xl:text-[56px]" style={{ fontFamily: "var(--t-font-accent)", color: "var(--t-primary)" }}>
              {str(props.script)}
            </p>
          )}
          <h2 className="mt-2 text-[28px] font-medium uppercase tracking-[0.12em] @3xl:text-[34px]" style={{ fontFamily: "var(--t-font-heading)", color: "var(--t-foreground)" }}>
            {str(props.heading)}
          </h2>
          {str(props.intro) && <p className="mx-auto mt-3 max-w-xl text-[15px]" style={{ color: "var(--t-muted)" }}>{str(props.intro)}</p>}
        </div>

        {pool.length === 0 ? (
          <p className="mt-12 text-center text-[14px]" style={{ color: "var(--t-muted)" }}>No dishes to show yet.</p>
        ) : (
          grouped.map(([category, items]) => (
            <div key={category || "all"} className="mt-14">
              {category && (
                <div className="mb-8 flex items-center gap-4">
                  <span className="h-px flex-1" style={{ background: "var(--t-border)" }} />
                  <h3 className="text-[34px] leading-none" style={{ fontFamily: "var(--t-font-accent)", color: "var(--t-foreground)" }}>{category}</h3>
                  <span className="h-px flex-1" style={{ background: "var(--t-border)" }} />
                </div>
              )}
              <ul className="grid gap-x-14 gap-y-8 @3xl:grid-cols-2">
                {items.map((m) => (
                  <li key={m.name} className="flex gap-4">
                    {props.showImages === true && <Img src={m.image} alt={m.name} className="h-16 w-16 shrink-0 rounded-full" />}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline gap-3">
                        <DietMark diet={m.diet} />
                        <span className="text-[17px] font-medium" style={{ fontFamily: "var(--t-font-heading)", color: "var(--t-foreground)" }}>{m.name}</span>
                        <span className="flex-1 translate-y-[-4px] border-b border-dotted" style={{ borderColor: "var(--t-muted)" }} aria-hidden />
                        <span className="text-[15px] font-semibold" style={{ color: "var(--t-primary)" }}>{formatPrice(settings, m.price)}</span>
                      </div>
                      {m.description && <p className="mt-1 text-[13.5px] leading-relaxed" style={{ color: "var(--t-muted)" }}>{m.description}</p>}
                      {m.badge && <p className="mt-1 text-[12px] italic" style={{ color: "var(--t-primary)" }}>{m.badge}</p>}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          ))
        )}

        {str(props.ctaLabel) && (
          <div className="mt-14 text-center">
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

"use client";

import type { ThemeSectionProps } from "@/themes";
import { str } from "../../cafe-hearth/sections/shared";
import { SectionHeading, iconFor, layoutOf } from "./ui";

const LAYOUTS = ["icons", "strip"] as const;
type Item = { icon: string; title: string; text?: string };

/** Short selling points ("Wood-fired", "Fresh daily", ...). */
export default function Highlights({ props, settings }: ThemeSectionProps) {
  const layout = layoutOf(props, LAYOUTS, "icons");
  const items = (Array.isArray(props.items) ? (props.items as Item[]) : []).filter((i) => i?.title);
  if (!items.length) return null;

  if (layout === "strip") {
    return (
      <section className="overflow-hidden py-5" style={{ backgroundImage: "var(--t-accent-bg)" }}>
        <ul className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-10 gap-y-3 px-5">
          {items.map((it) => {
            const Icon = iconFor(it.icon);
            return (
              <li key={it.title} className="flex items-center gap-2.5 text-[15px] font-extrabold uppercase tracking-wide text-white" style={{ fontFamily: "var(--t-font-heading)" }}>
                <Icon className="h-5 w-5" />
                {it.title}
              </li>
            );
          })}
        </ul>
      </section>
    );
  }

  return (
    <section style={{ background: "var(--t-background)" }}>
      <div className="mx-auto max-w-6xl px-5 py-16 @3xl:py-20">
        {str(props.heading) && <SectionHeading settings={settings} props={props} />}
        <ul className="mt-10 grid gap-5 @2xl:grid-cols-2 @5xl:grid-cols-4">
          {items.map((it) => {
            const Icon = iconFor(it.icon);
            return (
              <li key={it.title} className="rounded-[22px] border p-6" style={{ borderColor: "var(--t-border)", background: "var(--t-surface)" }}>
                <span className="grid h-12 w-12 place-items-center rounded-2xl text-white" style={{ backgroundImage: "var(--t-accent-bg)" }}>
                  <Icon className="h-6 w-6" />
                </span>
                <h3 className="mt-4 text-[18px] font-bold" style={{ fontFamily: "var(--t-font-heading)", color: "var(--t-foreground)" }}>{it.title}</h3>
                {it.text && <p className="mt-1.5 text-[13.5px] leading-relaxed" style={{ color: "var(--t-muted)" }}>{it.text}</p>}
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

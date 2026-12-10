"use client";

import { ArrowRight } from "lucide-react";
import type { ThemeSectionProps } from "@/themes";
import { Img, str } from "../../cafe-hearth/sections/shared";
import { layoutOf } from "./ui";

const LAYOUTS = ["image", "solid", "split"] as const;

export default function CtaBanner({ props, onNavigate }: ThemeSectionProps) {
  const layout = layoutOf(props, LAYOUTS, "image");
  const button = (inverse: boolean) => (
    <button
      type="button"
      onClick={() => onNavigate?.("booking")}
      className="inline-flex h-12 shrink-0 items-center gap-2 px-6 text-[14px] font-bold transition-[filter] hover:brightness-95"
      style={inverse ? { background: "#fff", color: "var(--t-primary-dark)", borderRadius: "var(--t-radius-btn)" } : { backgroundImage: "var(--t-accent-bg)", color: "#fff", borderRadius: "var(--t-radius-btn)" }}
    >
      {str(props.buttonLabel, "Book a table")}
      <ArrowRight className="h-4 w-4" />
    </button>
  );
  const text = (light: boolean) => (
    <div className="max-w-xl">
      <h2 className="text-[30px] font-bold leading-tight @3xl:text-[40px]" style={{ fontFamily: "var(--t-font-heading)", color: light ? "#fff" : "var(--t-foreground)" }}>{str(props.heading)}</h2>
      {str(props.text) && <p className="mt-3 text-[15px] leading-relaxed" style={{ color: light ? "rgba(255,255,255,0.85)" : "var(--t-muted)" }}>{str(props.text)}</p>}
    </div>
  );

  if (layout === "solid") {
    return (
      <section style={{ backgroundImage: "var(--t-accent-bg)" }}>
        <div className="mx-auto flex max-w-6xl flex-col items-start gap-6 px-5 py-14 @3xl:flex-row @3xl:items-center @3xl:justify-between">
          {text(true)}
          {button(true)}
        </div>
      </section>
    );
  }

  if (layout === "split") {
    return (
      <section style={{ background: "var(--t-background)" }}>
        <div className="mx-auto grid max-w-6xl overflow-hidden rounded-none @3xl:my-12 @3xl:grid-cols-2 @3xl:rounded-[32px]" style={{ background: "var(--t-surface)" }}>
          <Img src={str(props.image)} className="aspect-[16/10] w-full @3xl:aspect-auto @3xl:h-full" />
          <div className="flex flex-col items-start justify-center gap-6 p-8 @3xl:p-12">
            {text(false)}
            {button(false)}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="px-5 py-10" style={{ background: "var(--t-background)" }}>
      <div className="relative mx-auto max-w-6xl overflow-hidden rounded-[32px]" style={{ background: "var(--t-dark)" }}>
        <Img src={str(props.image)} className="absolute inset-0 h-full w-full opacity-45" />
        <div className="relative flex flex-col items-start gap-6 px-7 py-14 @3xl:flex-row @3xl:items-center @3xl:justify-between @3xl:px-14">
          {text(true)}
          {button(false)}
        </div>
      </div>
    </section>
  );
}

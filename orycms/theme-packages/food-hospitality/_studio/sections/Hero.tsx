"use client";

import { ArrowRight, Star } from "lucide-react";
import type { ThemeSectionProps } from "@/themes";
import { cn } from "@/lib/utils";
import { GhostButton, Img, PrimaryButton, str } from "../../cafe-hearth/sections/shared";
import { AccentHeading, Eyebrow, layoutOf } from "./ui";

const LAYOUTS = ["split", "poster", "centered", "stacked", "collage", "compact"] as const;

export default function Hero({ props, settings, onNavigate }: ThemeSectionProps) {
  const layout = layoutOf(props, LAYOUTS, "split");
  const buttons = (light = false) =>
    (str(props.primaryCta) || str(props.secondaryCta)) && (
      <div className={cn("mt-8 flex flex-wrap gap-3", (layout === "centered" || layout === "stacked") && "justify-center")}>
        {str(props.primaryCta) && (
          <PrimaryButton onClick={() => onNavigate?.("menu")}>
            {str(props.primaryCta)}
            <ArrowRight className="h-4 w-4" />
          </PrimaryButton>
        )}
        {str(props.secondaryCta) && (
          <GhostButton light={light} onClick={() => onNavigate?.("booking")}>
            {str(props.secondaryCta)}
          </GhostButton>
        )}
      </div>
    );
  const sub = (light = false, center = false) =>
    str(props.subheading) && (
      <p className={cn("mt-5 max-w-xl text-[16px] leading-relaxed @3xl:text-[17px]", center && "mx-auto")} style={{ color: light ? "rgba(255,255,255,0.82)" : "var(--t-muted)" }}>
        {str(props.subheading)}
      </p>
    );
  const badge = str(props.badge) && (
    <span className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12.5px] font-bold" style={{ background: "var(--t-secondary)", color: "var(--t-dark)" }}>
      <Star className="h-3.5 w-3.5 fill-current" />
      {str(props.badge)}
    </span>
  );

  if (layout === "compact") {
    return (
      <section className="relative overflow-hidden" style={{ background: "var(--t-dark)" }}>
        <Img src={str(props.image)} className="absolute inset-0 h-full w-full opacity-40" />
        <div className="relative mx-auto max-w-3xl px-5 py-16 text-center @3xl:py-24">
          <Eyebrow settings={settings} light center>{str(props.eyebrow)}</Eyebrow>
          <AccentHeading heading={str(props.heading)} accent={str(props.headingAccent)} className="mt-3 text-[36px] font-bold leading-tight text-white @3xl:text-[54px]" onDark />
          {sub(true, true)}
        </div>
      </section>
    );
  }

  if (layout === "poster") {
    return (
      <section className="relative overflow-hidden" style={{ background: "var(--t-dark)" }}>
        <Img src={str(props.image)} className="absolute inset-y-0 right-0 h-full w-full opacity-60 @3xl:w-[62%] @3xl:opacity-100" />
        <div className="absolute inset-0" style={{ background: "linear-gradient(90deg, var(--t-dark) 38%, color-mix(in srgb, var(--t-dark) 30%, transparent) 75%, transparent)" }} />
        <div className="relative mx-auto max-w-6xl px-5 py-20 @3xl:py-28">
          {badge}
          <Eyebrow settings={settings} light>{str(props.eyebrow)}</Eyebrow>
          <AccentHeading
            heading={str(props.heading)}
            accent={str(props.headingAccent)}
            className="mt-4 max-w-3xl text-[54px] font-bold uppercase leading-[0.92] tracking-tight text-white @3xl:text-[104px]"
            onDark
          />
          {sub(true)}
          {buttons(true)}
        </div>
      </section>
    );
  }

  if (layout === "centered") {
    return (
      <section className="relative overflow-hidden" style={{ background: "var(--t-dark)" }}>
        <Img src={str(props.image)} className="absolute inset-0 h-full w-full" />
        <div className="absolute inset-0" style={{ background: "linear-gradient(180deg, rgba(0,0,0,0.25), rgba(0,0,0,0.6))" }} />
        <div className="relative mx-auto flex min-h-[560px] max-w-4xl flex-col items-center justify-center px-5 py-24 text-center @3xl:min-h-[660px]">
          {badge}
          <div className="mt-4">
            <Eyebrow settings={settings} light center>{str(props.eyebrow)}</Eyebrow>
          </div>
          <AccentHeading heading={str(props.heading)} accent={str(props.headingAccent)} className="mt-4 text-[40px] font-bold leading-[1.05] text-white @3xl:text-[68px]" onDark />
          {sub(true, true)}
          {buttons(true)}
        </div>
      </section>
    );
  }

  if (layout === "stacked") {
    return (
      <section style={{ background: "var(--t-background)" }}>
        <div className="mx-auto max-w-5xl px-5 pt-16 text-center @3xl:pt-24">
          {badge}
          <div className="mt-4">
            <Eyebrow settings={settings} center>{str(props.eyebrow)}</Eyebrow>
          </div>
          <AccentHeading heading={str(props.heading)} accent={str(props.headingAccent)} className="mt-4 text-[44px] font-bold leading-[1.02] tracking-tight @3xl:text-[84px]" style={{ color: "var(--t-foreground)" }} />
          {sub(false, true)}
          {buttons()}
        </div>
        <div className="mx-auto mt-12 max-w-6xl px-5 pb-16">
          <Img src={str(props.image)} className="aspect-[21/9] w-full rounded-[28px]" />
        </div>
      </section>
    );
  }

  if (layout === "collage") {
    const imgs = [str(props.image), str(props.imageSecondary), str(props.imageThird)];
    return (
      <section style={{ background: "var(--t-background)" }}>
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 py-16 @3xl:grid-cols-2 @3xl:py-24">
          <div>
            {badge}
            <div className="mt-4">
              <Eyebrow settings={settings}>{str(props.eyebrow)}</Eyebrow>
            </div>
            <AccentHeading heading={str(props.heading)} accent={str(props.headingAccent)} className="mt-4 text-[42px] font-bold leading-[1.05] @3xl:text-[60px]" style={{ color: "var(--t-foreground)" }} />
            {sub()}
            {buttons()}
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Img src={imgs[0]} className="row-span-2 aspect-[3/4] h-full w-full -rotate-2 rounded-[24px] shadow-lg" />
            <Img src={imgs[1] || imgs[0]} className="aspect-square w-full rotate-3 rounded-[24px] shadow-lg" />
            <Img src={imgs[2] || imgs[0]} className="aspect-square w-full -rotate-1 rounded-[24px] shadow-lg" />
          </div>
        </div>
      </section>
    );
  }

  // split
  return (
    <section style={{ background: "var(--t-background)" }}>
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 py-16 @3xl:grid-cols-[1.05fr_1fr] @3xl:py-24">
        <div>
          {badge}
          <div className="mt-4">
            <Eyebrow settings={settings}>{str(props.eyebrow)}</Eyebrow>
          </div>
          <AccentHeading heading={str(props.heading)} accent={str(props.headingAccent)} className="mt-4 text-[42px] font-bold leading-[1.05] tracking-tight @3xl:text-[62px]" style={{ color: "var(--t-foreground)" }} />
          {sub()}
          {buttons()}
        </div>
        <div className="relative">
          <div className="absolute -inset-3 rotate-3 rounded-[36px]" style={{ backgroundImage: "var(--t-accent-bg)", opacity: 0.18 }} aria-hidden />
          <Img src={str(props.image)} className="relative aspect-[4/5] w-full rounded-[32px] shadow-xl" />
        </div>
      </div>
    </section>
  );
}

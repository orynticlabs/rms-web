"use client";

import { ArrowRight, Clock3 } from "lucide-react";
import type { ThemeSectionProps } from "@/themes";
import { Eyebrow, GhostButton, Img, PrimaryButton, str } from "./shared";

export default function Hero({ props, onNavigate }: ThemeSectionProps) {
  if (str(props.variant) === "Compact") {
    return (
      <section className="relative overflow-hidden" style={{ background: "var(--t-dark)" }}>
        <Img src={str(props.image)} className="absolute inset-0 h-full w-full opacity-45" />
        <div className="absolute inset-0" style={{ background: "linear-gradient(180deg, color-mix(in srgb, var(--t-dark) 40%, transparent), var(--t-dark))" }} />
        <div className="relative mx-auto max-w-3xl px-5 py-16 text-center @3xl:py-24">
          {str(props.eyebrow) && <Eyebrow light>{str(props.eyebrow)}</Eyebrow>}
          <h1 className="mt-3 text-[36px] font-semibold leading-tight text-white @3xl:text-[54px]" style={{ fontFamily: "var(--t-font-heading)" }}>
            {str(props.heading)}
          </h1>
          {str(props.subheading) && <p className="mx-auto mt-4 max-w-xl text-[15px] leading-relaxed text-white/80">{str(props.subheading)}</p>}
        </div>
      </section>
    );
  }

  return (
    <section className="relative overflow-hidden" style={{ background: "var(--t-background)" }}>
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 py-14 @3xl:grid-cols-[1.05fr_1fr] @3xl:py-20">
        <div>
          {str(props.eyebrow) && <Eyebrow>{str(props.eyebrow)}</Eyebrow>}
          <h1 className="mt-5 text-[42px] font-semibold leading-[1.04] tracking-tight @3xl:text-[64px]" style={{ fontFamily: "var(--t-font-heading)", color: "var(--t-foreground)" }}>
            {str(props.heading)}{" "}
            {str(props.headingAccent) && (
              <em
                className="font-normal"
                style={{
                  backgroundImage: "var(--t-accent-bg)",
                  WebkitBackgroundClip: "text",
                  backgroundClip: "text",
                  color: "transparent",
                  // Room for slanted glyphs on every line, so gradient-filled text isn't clipped.
                  paddingRight: "0.18em",
                  boxDecorationBreak: "clone",
                  WebkitBoxDecorationBreak: "clone",
                }}
              >
                {str(props.headingAccent)}
              </em>
            )}
          </h1>
          {str(props.subheading) && (
            <p className="mt-6 max-w-lg text-[16px] leading-relaxed @3xl:text-[17px]" style={{ color: "var(--t-muted)" }}>
              {str(props.subheading)}
            </p>
          )}
          <div className="mt-8 flex flex-wrap gap-3">
            {str(props.primaryCta) && (
              <PrimaryButton onClick={() => onNavigate?.("menu")}>
                {str(props.primaryCta)}
                <ArrowRight className="h-4 w-4" />
              </PrimaryButton>
            )}
            {str(props.secondaryCta) && <GhostButton onClick={() => onNavigate?.("booking")}>{str(props.secondaryCta)}</GhostButton>}
          </div>
        </div>
        <div className="relative mx-auto w-full max-w-[460px]">
          <div className="absolute -right-6 -top-6 h-40 w-40 rounded-full opacity-80" style={{ background: "var(--t-secondary)" }} aria-hidden />
          <div className="absolute -bottom-5 -left-5 h-24 w-24 rounded-full border-2" style={{ borderColor: "var(--t-primary)" }} aria-hidden />
          <Img src={str(props.image)} className="relative aspect-[4/5] w-full rounded-t-[999px] rounded-b-[28px] shadow-xl" />
          {(str(props.badgeTitle) || str(props.badgeText)) && (
            <div className="absolute -left-4 bottom-10 flex items-center gap-3 rounded-2xl px-4 py-3 shadow-lg @3xl:-left-10" style={{ background: "var(--t-background)" }}>
              <span className="grid h-10 w-10 place-items-center rounded-full" style={{ background: "color-mix(in srgb, var(--t-primary) 14%, transparent)", color: "var(--t-primary)" }}>
                <Clock3 className="h-5 w-5" />
              </span>
              <span>
                <span className="block text-[13px] font-semibold" style={{ color: "var(--t-foreground)" }}>{str(props.badgeTitle)}</span>
                <span className="block text-[12px]" style={{ color: "var(--t-muted)" }}>{str(props.badgeText)}</span>
              </span>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

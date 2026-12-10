"use client";

import { ArrowRight } from "lucide-react";
import type { ThemeSectionProps } from "@/themes";
import { GhostButton, Img, PrimaryButton, str } from "../../cafe-hearth/sections/shared";

/** Full-bleed photo with a large script line over a serif heading. */
export default function Hero({ props, onNavigate }: ThemeSectionProps) {
  const compact = str(props.variant) === "Compact";
  return (
    <section className="relative overflow-hidden" style={{ background: "var(--t-dark)" }}>
      <Img src={str(props.image)} className="absolute inset-0 h-full w-full" />
      <div className="absolute inset-0" style={{ background: "linear-gradient(180deg, rgba(0,0,0,0.25) 0%, rgba(0,0,0,0.35) 45%, color-mix(in srgb, var(--t-dark) 88%, transparent) 100%)" }} />
      <div className={compact ? "relative mx-auto max-w-3xl px-5 py-20 text-center @3xl:py-28" : "relative mx-auto flex min-h-[560px] max-w-4xl flex-col items-center justify-center px-5 py-24 text-center @3xl:min-h-[680px]"}>
        {str(props.eyebrow) && <p className="text-[12px] font-medium uppercase tracking-[0.32em] text-white/80">{str(props.eyebrow)}</p>}
        {str(props.script) && (
          <p className="mt-4 text-[54px] leading-none text-white @3xl:text-[96px]" style={{ fontFamily: "var(--t-font-accent)" }}>
            {str(props.script)}
          </p>
        )}
        <h1 className={compact ? "mt-3 text-[26px] font-medium leading-tight text-white @3xl:text-[36px]" : "mt-4 max-w-2xl text-[28px] font-medium leading-tight text-white @3xl:text-[44px]"} style={{ fontFamily: "var(--t-font-heading)" }}>
          {str(props.heading)}
        </h1>
        {str(props.subheading) && <p className="mx-auto mt-5 max-w-xl text-[15px] leading-relaxed text-white/80 @3xl:text-[16px]">{str(props.subheading)}</p>}
        {!compact && (str(props.primaryCta) || str(props.secondaryCta)) && (
          <div className="mt-9 flex flex-wrap justify-center gap-3">
            {str(props.primaryCta) && (
              <PrimaryButton onClick={() => onNavigate?.("menu")}>
                {str(props.primaryCta)}
                <ArrowRight className="h-4 w-4" />
              </PrimaryButton>
            )}
            {str(props.secondaryCta) && (
              <GhostButton light onClick={() => onNavigate?.("booking")}>
                {str(props.secondaryCta)}
              </GhostButton>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

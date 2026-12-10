"use client";

import { ArrowRight } from "lucide-react";
import type { ThemeSectionProps } from "@/themes";
import { Img, PrimaryButton, str } from "./shared";

export default function CtaBanner({ props, onNavigate }: ThemeSectionProps) {
  return (
    <section className="px-5 py-10" style={{ background: "var(--t-background)" }}>
      <div className="relative mx-auto max-w-6xl overflow-hidden rounded-[32px]" style={{ background: "var(--t-dark)" }}>
        <Img src={str(props.image)} className="absolute inset-0 h-full w-full opacity-40" />
        <div className="absolute inset-0" style={{ background: "linear-gradient(90deg, var(--t-dark) 20%, transparent)" }} />
        <div className="relative flex flex-col items-start gap-6 px-7 py-12 @3xl:flex-row @3xl:items-center @3xl:justify-between @3xl:px-14 @3xl:py-16">
          <div className="max-w-xl">
            <h2 className="text-[30px] font-semibold leading-tight text-white @3xl:text-[40px]" style={{ fontFamily: "var(--t-font-heading)" }}>{str(props.heading)}</h2>
            {str(props.text) && <p className="mt-3 text-[15px] leading-relaxed text-white/80">{str(props.text)}</p>}
          </div>
          <PrimaryButton onClick={() => onNavigate?.("booking")} className="shrink-0">
            {str(props.buttonLabel, "Reserve a table")}
            <ArrowRight className="h-4 w-4" />
          </PrimaryButton>
        </div>
      </div>
    </section>
  );
}

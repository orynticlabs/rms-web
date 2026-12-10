"use client";

import type { ThemeSectionProps } from "@/themes";
import { Img, str } from "../../cafe-hearth/sections/shared";
import { Eyebrow, layoutOf } from "./ui";

const LAYOUTS = ["split", "banner", "numbers"] as const;

export default function Story({ props, settings }: ThemeSectionProps) {
  const layout = layoutOf(props, LAYOUTS, "split");
  const stats = Array.isArray(props.stats) ? (props.stats as { value: string; label: string }[]) : [];
  const heading = (light = false) => (
    <h2 className="mt-3 text-[30px] font-bold leading-[1.1] @3xl:text-[42px]" style={{ fontFamily: "var(--t-font-heading)", color: light ? "#fff" : "var(--t-foreground)" }}>
      {str(props.heading)}
    </h2>
  );
  const body = (light = false) => (
    <p className="mt-5 whitespace-pre-line text-[15.5px] leading-[1.8]" style={{ color: light ? "rgba(255,255,255,0.78)" : "var(--t-muted)" }}>{str(props.body)}</p>
  );

  if (layout === "banner") {
    return (
      <section className="relative overflow-hidden" style={{ background: "var(--t-dark)" }}>
        <Img src={str(props.image)} className="absolute inset-0 h-full w-full opacity-70" />
        <div className="relative mx-auto max-w-6xl px-5 py-20 @3xl:py-28">
          <div className="max-w-xl rounded-[28px] p-8 shadow-2xl @3xl:p-10" style={{ background: "var(--t-background)" }}>
            <Eyebrow settings={settings}>{str(props.eyebrow)}</Eyebrow>
            {heading()}
            {body()}
          </div>
        </div>
      </section>
    );
  }

  if (layout === "numbers") {
    return (
      <section style={{ background: "var(--t-surface)" }}>
        <div className="mx-auto max-w-6xl px-5 py-16 @3xl:py-24">
          <div className="grid gap-10 @3xl:grid-cols-[1.1fr_1fr] @3xl:items-end">
            <div>
              <Eyebrow settings={settings}>{str(props.eyebrow)}</Eyebrow>
              {heading()}
            </div>
            {body()}
          </div>
          {stats.length > 0 && (
            <dl className="mt-12 grid grid-cols-2 gap-4 @3xl:grid-cols-4">
              {stats.map((s) => (
                <div key={s.label} className="rounded-[22px] p-6" style={{ background: "var(--t-background)" }}>
                  <dt
                    className="text-[42px] font-extrabold leading-none @3xl:text-[54px]"
                    style={{ fontFamily: "var(--t-font-heading)", backgroundImage: "var(--t-accent-bg)", WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent" }}
                  >
                    {s.value}
                  </dt>
                  <dd className="mt-2 text-[13.5px] font-medium" style={{ color: "var(--t-muted)" }}>{s.label}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      </section>
    );
  }

  return (
    <section style={{ background: "var(--t-surface)" }}>
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 py-16 @3xl:grid-cols-2 @3xl:py-24">
        <div className="relative">
          <Img src={str(props.image)} className="aspect-[4/5] w-[82%] rounded-[28px]" />
          {str(props.imageSecondary) && (
            <Img src={str(props.imageSecondary)} className="absolute bottom-[-24px] right-0 aspect-square w-[46%] rounded-[24px] border-[6px] shadow-xl" style={{ borderColor: "var(--t-surface)" }} />
          )}
        </div>
        <div>
          <Eyebrow settings={settings}>{str(props.eyebrow)}</Eyebrow>
          {heading()}
          {body()}
          {stats.length > 0 && (
            <dl className="mt-8 flex flex-wrap gap-8">
              {stats.map((s) => (
                <div key={s.label}>
                  <dt className="text-[30px] font-extrabold" style={{ fontFamily: "var(--t-font-heading)", color: "var(--t-foreground)" }}>{s.value}</dt>
                  <dd className="text-[13px]" style={{ color: "var(--t-muted)" }}>{s.label}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      </div>
    </section>
  );
}

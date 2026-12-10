"use client";

import type { ThemeSectionProps } from "@/themes";
import { Eyebrow, Img, headingStyle, str } from "./shared";

export default function Story({ props }: ThemeSectionProps) {
  const stats = Array.isArray(props.stats) ? (props.stats as { value: string; label: string }[]) : [];
  const second = str(props.imageSecondary);
  return (
    <section style={{ background: "var(--t-surface)" }}>
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 py-16 @3xl:grid-cols-2 @3xl:py-24">
        <div className="relative pb-10 pr-10">
          <Img src={str(props.image)} className="aspect-[4/3] w-full rounded-[28px]" />
          {second && <Img src={second} className="absolute bottom-0 right-0 aspect-square w-[42%] rounded-[24px] border-[6px] shadow-lg" style={{ borderColor: "var(--t-surface)" }} />}
        </div>
        <div>
          {str(props.eyebrow) && <Eyebrow>{str(props.eyebrow)}</Eyebrow>}
          <h2 className="mt-4 text-[32px] font-semibold leading-tight @3xl:text-[42px]" style={headingStyle}>{str(props.heading)}</h2>
          <p className="mt-5 whitespace-pre-line text-[15.5px] leading-[1.75]" style={{ color: "var(--t-muted)" }}>{str(props.body)}</p>
          {str(props.signature) && (
            <p className="mt-6 text-[20px] italic" style={{ fontFamily: "var(--t-font-heading)", color: "var(--t-primary)" }}>— {str(props.signature)}</p>
          )}
          {stats.length > 0 && (
            <dl className="mt-8 grid grid-cols-3 gap-4 border-t pt-6" style={{ borderColor: "var(--t-border)" }}>
              {stats.map((s) => (
                <div key={s.label}>
                  <dt className="text-[26px] font-semibold" style={headingStyle}>{s.value}</dt>
                  <dd className="text-[12.5px]" style={{ color: "var(--t-muted)" }}>{s.label}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      </div>
    </section>
  );
}

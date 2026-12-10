"use client";

import type { ThemeSectionProps } from "@/themes";
import { Img, str } from "../../cafe-hearth/sections/shared";

/** Centered story with a script title, then a strip of three photos (middle one raised). */
export default function Story({ props }: ThemeSectionProps) {
  const images = [str(props.image), str(props.imageSecondary), str(props.imageThird)].filter(Boolean);
  return (
    <section style={{ background: "var(--t-surface)" }}>
      <div className="mx-auto max-w-3xl px-5 pt-20 text-center @3xl:pt-28">
        {str(props.script) && (
          <p className="text-[44px] leading-none @3xl:text-[60px]" style={{ fontFamily: "var(--t-font-accent)", color: "var(--t-primary)" }}>
            {str(props.script)}
          </p>
        )}
        <h2 className="mt-3 text-[26px] font-medium leading-snug @3xl:text-[34px]" style={{ fontFamily: "var(--t-font-heading)", color: "var(--t-foreground)" }}>
          {str(props.heading)}
        </h2>
        <p className="mt-5 whitespace-pre-line text-[15.5px] leading-[1.85]" style={{ color: "var(--t-muted)" }}>{str(props.body)}</p>
        {str(props.signature) && (
          <p className="mt-6 text-[32px] leading-none" style={{ fontFamily: "var(--t-font-accent)", color: "var(--t-foreground)" }}>
            {str(props.signature)}
          </p>
        )}
      </div>
      {images.length > 0 && (
        <div className="mx-auto mt-14 grid max-w-6xl grid-cols-3 items-end gap-3 px-5 pb-20 @3xl:gap-6 @3xl:pb-28">
          {images.map((src, i) => (
            <Img key={`${src}-${i}`} src={src} className={i === 1 ? "aspect-[3/4] w-full rounded-t-[999px]" : "aspect-[3/4] w-full rounded-[18px] @3xl:aspect-square"} />
          ))}
        </div>
      )}
    </section>
  );
}

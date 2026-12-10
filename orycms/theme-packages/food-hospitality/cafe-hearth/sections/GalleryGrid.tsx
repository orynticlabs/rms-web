"use client";

import type { ThemeSectionProps } from "@/themes";
import { cn } from "@/lib/utils";
import { Eyebrow, Img, headingStyle, str } from "./shared";

export default function GalleryGrid({ props }: ThemeSectionProps) {
  const images = Array.isArray(props.images) ? (props.images as { image: string; caption?: string }[]) : [];
  const mosaic = str(props.layout) !== "Grid";
  return (
    <section style={{ background: "var(--t-background)" }}>
      <div className="mx-auto max-w-6xl px-5 py-16 @3xl:py-24">
        {(str(props.eyebrow) || str(props.heading)) && (
          <div className="mb-10 max-w-2xl">
            {str(props.eyebrow) && <Eyebrow>{str(props.eyebrow)}</Eyebrow>}
            <h2 className="mt-3 text-[32px] font-semibold leading-tight @3xl:text-[42px]" style={headingStyle}>{str(props.heading)}</h2>
            {str(props.intro) && <p className="mt-3 text-[15px]" style={{ color: "var(--t-muted)" }}>{str(props.intro)}</p>}
          </div>
        )}
        <ul className={cn("grid gap-4", mosaic ? "grid-cols-2 @3xl:auto-rows-[220px] @3xl:grid-cols-4" : "grid-cols-2 @3xl:grid-cols-3")}>
          {images.map((img, i) => (
            <li key={`${img.image}-${i}`} className={cn("group relative overflow-hidden rounded-[20px]", mosaic && i === 0 && "col-span-2 aspect-[4/3] @3xl:row-span-2 @3xl:aspect-auto", !mosaic && "aspect-[4/3]", mosaic && i !== 0 && "aspect-square @3xl:aspect-auto")}>
              <Img src={img.image} alt={img.caption ?? ""} className="h-full w-full transition-transform duration-500 group-hover:scale-105" />
              {img.caption && (
                <span className="absolute inset-x-0 bottom-0 p-4 text-[13px] font-medium text-white opacity-100 transition-opacity @3xl:opacity-0 @3xl:group-hover:opacity-100" style={{ background: "linear-gradient(0deg, rgba(0,0,0,0.6), transparent)" }}>
                  {img.caption}
                </span>
              )}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

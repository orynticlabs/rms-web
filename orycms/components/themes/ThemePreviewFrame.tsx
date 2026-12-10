"use client";

import React from "react";
import { cn } from "@/lib/utils";

export const PREVIEW_WIDTH = { desktop: 1280, mobile: 390 } as const;
export type PreviewDevice = keyof typeof PREVIEW_WIDTH;

/**
 * Renders children at a real device width and scales them to fit the frame, so the
 * theme's own responsive layout (container queries) is what you see.
 * `interactive=false` makes it a static thumbnail.
 */
export function ThemePreviewFrame({
  device,
  interactive = true,
  maxHeight,
  className,
  children,
}: {
  device: PreviewDevice;
  interactive?: boolean;
  /** Crop to this height (thumbnails); otherwise the frame is as tall as the page. */
  maxHeight?: number;
  className?: string;
  children: React.ReactNode;
}) {
  const outerRef = React.useRef<HTMLDivElement>(null);
  const innerRef = React.useRef<HTMLDivElement>(null);
  const [frameWidth, setFrameWidth] = React.useState(0);
  const [contentHeight, setContentHeight] = React.useState(0);
  const width = PREVIEW_WIDTH[device];

  React.useEffect(() => {
    const outer = outerRef.current;
    const inner = innerRef.current;
    if (!outer || !inner) return;
    const ro = new ResizeObserver(() => {
      setFrameWidth(outer.clientWidth);
      setContentHeight(inner.scrollHeight);
    });
    ro.observe(outer);
    ro.observe(inner);
    return () => ro.disconnect();
  }, []);

  const scale = frameWidth ? Math.min(1, frameWidth / width) : 0;
  const height = contentHeight * scale;

  return (
    <div
      ref={outerRef}
      className={cn("relative w-full overflow-hidden bg-white", className)}
      style={{ height: maxHeight ? Math.min(height || maxHeight, maxHeight) : height || 480 }}
    >
      <div
        ref={innerRef}
        inert={!interactive}
        aria-hidden={!interactive || undefined}
        className={cn("absolute left-1/2 top-0 origin-top", !interactive && "pointer-events-none select-none")}
        style={{ width, transform: `translateX(-50%) scale(${scale})`, visibility: scale ? "visible" : "hidden" }}
      >
        {children}
      </div>
    </div>
  );
}

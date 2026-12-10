"use client";

import React from "react";
import { ImageOff } from "lucide-react";
import { resolveThemeConfig, type RegisteredTheme } from "@/themes";
import { ThemeRenderer } from "./ThemeRenderer";
import { ThemePreviewFrame } from "./ThemePreviewFrame";

/** Card thumbnail: the theme's desktop preview image, falling back to a live render. */
export function ThemeThumbnail({ theme, height = 170 }: { theme: RegisteredTheme; height?: number }) {
  const [imgFailed, setImgFailed] = React.useState(false);
  const src = theme.manifest.previews.desktop;
  const config = resolveThemeConfig(theme);

  if (src && !imgFailed) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- static preview from /public
      <img src={src} alt={`${theme.manifest.name} preview`} onError={() => setImgFailed(true)} className="w-full object-cover object-top" style={{ height }} />
    );
  }
  if (config) {
    return (
      <ThemePreviewFrame device="desktop" interactive={false} maxHeight={height}>
        <ThemeRenderer config={config} registryKey={theme.manifest.componentRegistry} page="home" />
      </ThemePreviewFrame>
    );
  }
  return (
    <div className="grid place-items-center bg-surface-muted text-muted-foreground" style={{ height }}>
      <span className="flex flex-col items-center gap-1.5 text-[12px]">
        <ImageOff className="h-5 w-5" />
        No preview
      </span>
    </div>
  );
}

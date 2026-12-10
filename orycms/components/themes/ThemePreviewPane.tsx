"use client";

import React from "react";
import { FileWarning, Monitor, Smartphone } from "lucide-react";
import { cn } from "@/lib/utils";
import { PAGE_LABELS, resolveThemeConfig, type RegisteredTheme, type ThemePageType } from "@/themes";
import { ThemeRenderer } from "./ThemeRenderer";
import { ThemePreviewFrame, type PreviewDevice } from "./ThemePreviewFrame";

/** Desktop/mobile + page switcher around a live, interactive theme render. */
export function ThemePreviewPane({ theme, initialDevice = "desktop", frameClassName }: { theme: RegisteredTheme; initialDevice?: PreviewDevice; frameClassName?: string }) {
  const config = resolveThemeConfig(theme);
  const [device, setDevice] = React.useState<PreviewDevice>(initialDevice);
  const pages = config ? (Object.keys(config.pages) as ThemePageType[]) : [];
  const [page, setPage] = React.useState<ThemePageType>(pages[0] ?? "home");

  if (!config) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-surface-muted/50 px-6 py-16 text-center">
        <FileWarning className="h-6 w-6 text-muted-foreground" />
        <p className="text-[13.5px] font-semibold">No preview available</p>
        <p className="max-w-sm text-[12.5px] text-muted-foreground">
          This theme has no configuration or approved component registry in this OryCMS build, so it cannot be rendered.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div role="tablist" aria-label="Preview page" className="flex flex-wrap gap-1">
          {pages.map((p) => (
            <button
              key={p}
              type="button"
              role="tab"
              aria-selected={page === p}
              onClick={() => setPage(p)}
              className={cn(
                "h-8 rounded-md px-3 text-[12.5px] font-medium transition-colors",
                page === p ? "bg-foreground text-background" : "text-muted-foreground hover:bg-accent hover:text-foreground",
              )}
            >
              {config.pages[p]?.title ?? PAGE_LABELS[p]}
            </button>
          ))}
        </div>
        <div className="inline-flex rounded-lg border border-border p-0.5" role="group" aria-label="Preview device">
          {(["desktop", "mobile"] as const).map((d) => {
            const Icon = d === "desktop" ? Monitor : Smartphone;
            return (
              <button
                key={d}
                type="button"
                aria-pressed={device === d}
                onClick={() => setDevice(d)}
                className={cn(
                  "inline-flex h-7 items-center gap-1.5 rounded-md px-2.5 text-[12px] font-medium capitalize",
                  device === d ? "bg-surface-muted text-foreground" : "text-muted-foreground hover:text-foreground",
                )}
              >
                <Icon className="h-3.5 w-3.5" />
                {d}
              </button>
            );
          })}
        </div>
      </div>
      <div className={cn("rounded-xl border border-border bg-surface-muted/60 p-3", frameClassName)}>
        <div className={cn("mx-auto overflow-hidden rounded-lg shadow-sm", device === "mobile" ? "max-w-[390px]" : "w-full")}>
          <div className="max-h-[70vh] overflow-y-auto overscroll-contain">
            <ThemePreviewFrame key={device} device={device}>
              <ThemeRenderer config={config} registryKey={theme.manifest.componentRegistry} page={page} onNavigate={setPage} />
            </ThemePreviewFrame>
          </div>
        </div>
      </div>
    </div>
  );
}

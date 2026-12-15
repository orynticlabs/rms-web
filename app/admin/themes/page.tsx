"use client";

// Website Themes library — every installed theme package. Selection happens locally
// (POST /api/themes/select), replacing the catalog theme studio this used to defer to.

import { useEffect, useState } from "react";
import Link from "next/link";
import { Check, Lock, RefreshCw } from "lucide-react";
import { AppShell } from "@/components/dashboard/AppShell";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { ThemeThumbnail } from "@/components/themes/ThemeThumbnail";
import { cn } from "@/lib/utils";
import { packageThemes } from "@/themes";
import type { ThemeLibrary } from "@/lib/theme-plans";

export default function ThemesLibraryPage() {
  const [library, setLibrary] = useState<ThemeLibrary | null>(null);
  const [error, setError] = useState<string | null>(null);
  const packages = new Map(packageThemes().map((t) => [t.manifest.id, t]));

  const load = async () => {
    setError(null);
    try {
      const res = await fetch("/api/themes");
      const body = (await res.json().catch(() => null)) as { success?: boolean; data?: ThemeLibrary; error?: { message: string } } | null;
      if (!res.ok || !body?.success || !body.data) throw new Error(body?.error?.message ?? "Couldn't load themes.");
      setLibrary(body.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't load themes.");
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const current = library?.themes.find((t) => t.current);

  return (
    <AppShell section="Website Themes">
      <div className="p-6 lg:p-8 max-w-[1400px] mx-auto space-y-6">
        <PageHeader
          eyebrow="Online Presence"
          title="Website Themes"
          description={current ? `Your website currently uses ${current.name}.` : "Pick a theme for your digital menu and website."}
          actions={[{ label: "Refresh", icon: RefreshCw, onClick: () => load() }]}
        />

        {library?.locked && (
          <div className="flex items-start gap-2.5 rounded-lg border border-border bg-surface-muted px-4 py-3 text-[12.5px] text-muted-foreground">
            <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>Your website&apos;s public URL has already been generated, so the theme is locked and can&apos;t be changed.</span>
          </div>
        )}

        {error && (
          <div className="flex items-center justify-between gap-3 rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-[12.5px] text-destructive">
            {error}
          </div>
        )}

        {!library && !error ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-[270px] animate-pulse rounded-xl border border-border bg-surface-muted" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {(library?.themes ?? [])
              .slice()
              .sort((a, b) => Number(b.current) - Number(a.current))
              .map((theme) => {
                const pkg = packages.get(theme.themeId);
                return (
                  // Not a <Link> wrapping the thumbnail: the live preview inside ThemeThumbnail
                  // can render real <a> elements of its own (e.g. a theme's navbar "tel:" link),
                  // and HTML forbids nesting an <a> inside another <a> (React 19 hydration error).
                  // An absolutely-positioned overlay Link gives the same "whole card is clickable"
                  // behavior without nesting anchors — it sits above the thumbnail, so the
                  // thumbnail's own links are inert, which is fine since it's a non-interactive
                  // preview (ThemePreviewFrame already renders it with interactive={false}).
                  <div
                    key={theme.themeId}
                    className={cn(
                      "group relative overflow-hidden rounded-xl border bg-surface transition-colors hover:border-border-strong",
                      theme.current ? "border-success/50" : "border-border",
                    )}
                  >
                    <Link href={`/admin/themes/${theme.themeId}`} className="absolute inset-0 z-10" aria-label={theme.name} />
                    <div className="relative overflow-hidden border-b border-border">{pkg && <ThemeThumbnail theme={pkg} height={170} />}</div>
                    <div className="space-y-2.5 p-3.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="truncate text-[13.5px] font-semibold text-foreground">{theme.name}</div>
                          <p className="mt-0.5 line-clamp-2 text-[12px] leading-relaxed text-muted-foreground">{theme.description}</p>
                        </div>
                        {theme.current ? (
                          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-success/15 px-2 py-0.5 text-[10.5px] font-semibold text-success">
                            <Check className="h-3 w-3" /> Your theme
                          </span>
                        ) : (
                          library?.locked && (
                            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-surface-muted px-2 py-0.5 text-[10.5px] font-semibold text-muted-foreground">
                              <Lock className="h-3 w-3" /> Locked
                            </span>
                          )
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
          </div>
        )}
      </div>
    </AppShell>
  );
}

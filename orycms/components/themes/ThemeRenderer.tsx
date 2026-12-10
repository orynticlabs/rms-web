"use client";

import React from "react";
import { AlertTriangle } from "lucide-react";
import { COMPONENT_REGISTRIES, PAGE_LABELS, SECTION_LABELS } from "@/themes";
import type { ThemeConfig, ThemeGradient, ThemePageType, ThemeSectionInstance } from "@/themes";
import { PlatformCredit } from "./PlatformCredit";
import { FONT_WEIGHTS } from "@/themes/theme.fonts";

const BUTTON_RADIUS: Record<string, string> = { Square: "6px", Rounded: "12px", Pill: "999px" };

const HEX = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

/** `linear-gradient(...)` from settings.gradient (validated), or a flat one of the primary colour. */
export function accentBackground(settings: ThemeConfig["settings"], primary: string): string {
  const g = settings.gradient as Partial<ThemeGradient> | undefined;
  if (g?.enabled && typeof g.from === "string" && typeof g.to === "string" && HEX.test(g.from) && HEX.test(g.to)) {
    const angle = typeof g.angle === "number" && Number.isFinite(g.angle) ? Math.min(Math.max(Math.round(g.angle), 0), 360) : 135;
    return `linear-gradient(${angle}deg, ${g.from}, ${g.to})`;
  }
  const solid = HEX.test(primary) ? primary : "#000000";
  return `linear-gradient(${solid}, ${solid})`;
}

const loadedFonts = new Set<string>();



/** Adds Google Fonts stylesheets for the theme's typography (each family once). */
export function useThemeFonts(families: string[]) {
  const key = families.filter(Boolean).sort().join("|");
  React.useEffect(() => {
    const missing = key.split("|").filter((f) => f && !loadedFonts.has(f));
    // One stylesheet per family with the weights it actually has: Google rejects a whole request
    // if any family is asked for a weight it lacks (most script fonts only have 400).
    for (const f of missing) {
      loadedFonts.add(f);
      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = `https://fonts.googleapis.com/css2?family=${f.replace(/ /g, "+")}:wght@${FONT_WEIGHTS[f] ?? "400;500;600;700;800"}&display=swap`;
      document.head.appendChild(link);
    }
  }, [key]);
}

/**
 * The theme's CSS variables (--t-*) — every section styles itself with these. Exported so other
 * customer-facing pages (the public menu, app/menu/[tenantId]) wear the same brand as the website.
 */
export function themeCssVars(settings: ThemeConfig["settings"]): React.CSSProperties {
  const { colors, typography } = settings;
  const accentFont = typography.accentFont;
  return {
    "--t-primary": colors.primary,
    "--t-primary-dark": colors.primaryDark ?? colors.primary,
    "--t-secondary": colors.secondary ?? colors.primary,
    "--t-radius-btn": BUTTON_RADIUS[String((settings.buttons as { radius?: string } | undefined)?.radius)] ?? BUTTON_RADIUS.Rounded,
    "--t-background": colors.background,
    "--t-surface": colors.surface,
    "--t-foreground": colors.foreground,
    "--t-muted": colors.muted ?? colors.foreground,
    "--t-dark": colors.dark ?? colors.foreground,
    "--t-border": `color-mix(in srgb, ${colors.foreground} 12%, transparent)`,
    // Accent fill for buttons/highlights: the theme's linear gradient when enabled, else the
    // primary colour (always an image, so it also works for gradient text).
    "--t-accent-bg": accentBackground(settings, colors.primary),
    "--t-font-heading": `"${typography.headingFont}", ui-sans-serif, system-ui, sans-serif`,
    "--t-font-body": `"${typography.bodyFont}", ui-sans-serif, system-ui, sans-serif`,
    // Script/display font for accents (falls back to the heading font).
    "--t-font-accent": accentFont ? `"${accentFont}", cursive` : `"${typography.headingFont}", serif`,
  } as React.CSSProperties;
}

/**
 * Renders one page of a theme from its configuration, using only the approved React
 * components in the theme's component registry. Never evaluates code from a package.
 */
export function ThemeRenderer({
  config,
  registryKey,
  page,
  onNavigate,
  wrapSection,
  publicMode = false,
  showCredit = true,
}: {
  config: ThemeConfig;
  registryKey: string;
  page: ThemePageType;
  onNavigate?: (page: ThemePageType) => void;
  /** Editor hook: wrap each rendered section (e.g. click-to-select outlines). Not used by previews. */
  wrapSection?: (section: ThemeSectionInstance, node: React.ReactNode) => React.ReactNode;
  /** Published websites: skip sections without a component instead of showing a diagnostic. */
  publicMode?: boolean;
  /** Locked platform credit; false only for Custom/Enterprise plans (decided on the server). */
  showCredit?: boolean;
}) {
  const registry = COMPONENT_REGISTRIES[registryKey] ?? {};
  const { typography } = config.settings;
  useThemeFonts([typography.headingFont, typography.bodyFont, typography.accentFont ?? ""]);

  const pages = (Object.keys(config.pages) as ThemePageType[]).map((type) => ({
    type,
    title: config.pages[type]?.title ?? PAGE_LABELS[type],
  }));
  const pageConfig = config.pages[page] ?? config.pages.home;

  const vars = themeCssVars(config.settings);

  return (
    <div className="@container" style={{ ...vars, background: "var(--t-background)", color: "var(--t-foreground)", fontFamily: "var(--t-font-body)" }}>
      {(pageConfig?.sections ?? [])
        .filter((s) => s.visible)
        .map((s) => {
          const Section = registry[s.type];
          if (!Section) {
            if (publicMode) return null;
            const missing = (
              <div key={s.id} className="m-4 flex items-center gap-2 rounded-lg border border-dashed border-amber-400 bg-amber-50 p-4 text-[13px] text-amber-800">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                Unsupported section “{SECTION_LABELS[s.type] ?? s.type}”: no approved component in registry “{registryKey}”.
              </div>
            );
            return wrapSection ? <React.Fragment key={s.id}>{wrapSection(s, missing)}</React.Fragment> : missing;
          }
          const node = <Section key={s.id} props={s.props} settings={config.settings} pages={pages} activePage={page} onNavigate={onNavigate} />;
          return wrapSection ? <React.Fragment key={s.id}>{wrapSection(s, node)}</React.Fragment> : node;
        })}
      {showCredit && <PlatformCredit businessName={config.settings.brand.name} />}
    </div>
  );
}

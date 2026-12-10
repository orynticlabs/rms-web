"use client";

import React from "react";
import { Menu, Phone, X } from "lucide-react";
import type { ThemeSectionProps } from "@/themes";
import { cn } from "@/lib/utils";
import { BrandMark, PrimaryButton, contactOf, str } from "../../cafe-hearth/sections/shared";
import { telLink } from "../../../_shared/business-links";
import { layoutOf } from "./ui";

const LAYOUTS = ["classic", "centered", "bold", "minimal"] as const;

export default function Navbar({ props, settings, pages, activePage, onNavigate }: ThemeSectionProps) {
  const layout = layoutOf(props, LAYOUTS, "classic");
  const [open, setOpen] = React.useState(false);
  const c = contactOf(settings);
  const go = (p: (typeof pages)[number]["type"]) => {
    setOpen(false);
    onNavigate?.(p);
  };
  const dark = layout === "bold";
  const fg = dark ? "#fff" : "var(--t-foreground)";
  const name = (
    <span
      className={cn("whitespace-nowrap leading-none", layout === "bold" ? "text-[26px] uppercase tracking-tight" : layout === "centered" ? "text-[30px]" : "text-[20px]")}
      style={{ fontFamily: settings.typography.accentFont && layout === "centered" ? "var(--t-font-accent)" : "var(--t-font-heading)", fontWeight: 700, color: fg }}
    >
      {settings.brand.name}
    </span>
  );
  const links = (
    <>
      {pages.map((p) => (
        <button
          key={p.type}
          type="button"
          onClick={() => go(p.type)}
          aria-current={p.type === activePage ? "page" : undefined}
          className={cn("px-3 py-2 font-semibold transition-opacity hover:opacity-70", layout === "bold" ? "text-[14px] uppercase tracking-wide" : layout === "minimal" ? "text-[13px]" : "text-[14px]")}
          style={{ color: p.type === activePage ? (dark ? "var(--t-secondary)" : "var(--t-primary)") : fg }}
        >
          {p.title}
        </button>
      ))}
    </>
  );
  const cta = str(props.ctaLabel) && layout !== "minimal" && (
    <PrimaryButton className="hidden h-10 px-5 @3xl:inline-flex" onClick={() => go("booking")}>
      {str(props.ctaLabel)}
    </PrimaryButton>
  );
  const burger = (
    <button type="button" onClick={() => setOpen(!open)} className="grid h-10 w-10 place-items-center @3xl:hidden" aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} style={{ color: fg }}>
      {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
    </button>
  );

  return (
    <header className="sticky top-0 z-10" style={{ background: dark ? "var(--t-dark)" : "color-mix(in srgb, var(--t-background) 94%, transparent)", borderBottom: dark ? "none" : "1px solid var(--t-border)" }}>
      {layout === "centered" ? (
        <div className="mx-auto max-w-6xl px-5">
          <div className="flex h-20 items-center justify-between gap-4 @3xl:justify-center">
            <button type="button" onClick={() => go("home")} className="flex items-center gap-3">
              {settings.brand.logoImage ? <BrandMark settings={settings} /> : null}
              {name}
            </button>
            {burger}
          </div>
          <nav className="hidden items-center justify-center gap-2 border-t pb-2 pt-1 @3xl:flex" style={{ borderColor: "var(--t-border)" }} aria-label="Main">
            {links}
          </nav>
        </div>
      ) : (
        <div className={cn("mx-auto flex max-w-6xl items-center gap-6 px-5", layout === "minimal" ? "h-14" : "h-[72px]")}>
          <button type="button" onClick={() => go("home")} className="flex items-center gap-3">
            {layout !== "minimal" && <BrandMark settings={settings} />}
            {name}
          </button>
          <nav className="ml-auto hidden items-center @3xl:flex" aria-label="Main">{links}</nav>
          {layout === "bold" && telLink(c.phone) && (
            <a href={telLink(c.phone)} className="hidden items-center gap-1.5 text-[14px] font-bold @5xl:flex" style={{ color: "var(--t-secondary)" }}>
              <Phone className="h-4 w-4" />
              {c.phone}
            </a>
          )}
          {cta}
          <span className="ml-auto @3xl:hidden">{burger}</span>
        </div>
      )}
      {open && (
        <nav className="border-t px-5 pb-5 pt-2 @3xl:hidden" style={{ borderColor: dark ? "rgba(255,255,255,0.12)" : "var(--t-border)" }} aria-label="Mobile">
          {pages.map((p) => (
            <button key={p.type} type="button" onClick={() => go(p.type)} className="block w-full py-3 text-left text-[16px] font-semibold" style={{ color: p.type === activePage ? "var(--t-primary)" : fg }}>
              {p.title}
            </button>
          ))}
          {str(props.ctaLabel) && (
            <PrimaryButton className="mt-3 w-full" onClick={() => go("booking")}>
              {str(props.ctaLabel)}
            </PrimaryButton>
          )}
        </nav>
      )}
    </header>
  );
}

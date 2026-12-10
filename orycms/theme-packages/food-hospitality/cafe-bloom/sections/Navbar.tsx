"use client";

import React from "react";
import { Menu, X } from "lucide-react";
import type { ThemeSectionProps } from "@/themes";
import { PrimaryButton, str } from "../../cafe-hearth/sections/shared";

/** Centered brand between split navigation; the name is set in the script accent font. */
export default function Navbar({ props, settings, pages, activePage, onNavigate }: ThemeSectionProps) {
  const [open, setOpen] = React.useState(false);
  const half = Math.ceil(pages.length / 2);
  const go = (p: (typeof pages)[number]["type"]) => {
    setOpen(false);
    onNavigate?.(p);
  };
  const link = (p: (typeof pages)[number]) => (
    <button
      key={p.type}
      type="button"
      onClick={() => go(p.type)}
      aria-current={p.type === activePage ? "page" : undefined}
      className="px-3 py-2 text-[12.5px] font-medium uppercase tracking-[0.18em] transition-opacity hover:opacity-70"
      style={{ color: p.type === activePage ? "var(--t-primary)" : "var(--t-foreground)" }}
    >
      {p.title}
    </button>
  );
  const logo = typeof settings.brand.logoImage === "string" ? settings.brand.logoImage : "";
  return (
    <header className="sticky top-0 z-10 border-b backdrop-blur" style={{ background: "color-mix(in srgb, var(--t-background) 92%, transparent)", borderColor: "var(--t-border)" }}>
      <div className="mx-auto grid h-20 max-w-6xl grid-cols-[1fr_auto_1fr] items-center gap-4 px-5">
        <nav className="hidden items-center @3xl:flex" aria-label="Main">{pages.slice(0, half).map(link)}</nav>
        <span className="@3xl:hidden" />
        <button type="button" onClick={() => go("home")} className="flex items-center gap-3" aria-label={`${settings.brand.name} home`}>
          {logo && (
            // eslint-disable-next-line @next/next/no-img-element -- customer logo
            <img src={logo} alt="" className="h-11 w-11 rounded-full object-contain" />
          )}
          <span className="whitespace-nowrap text-[30px] leading-none @3xl:text-[36px]" style={{ fontFamily: "var(--t-font-accent)", color: "var(--t-foreground)" }}>
            {settings.brand.name}
          </span>
        </button>
        <div className="flex items-center justify-end gap-1">
          <nav className="hidden items-center @3xl:flex" aria-label="More">{pages.slice(half).map(link)}</nav>
          <PrimaryButton className="ml-2 hidden h-10 px-5 @5xl:inline-flex" onClick={() => go("booking")}>
            {str(props.ctaLabel, "Book a table")}
          </PrimaryButton>
          <button type="button" onClick={() => setOpen(!open)} className="grid h-10 w-10 place-items-center @3xl:hidden" aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} style={{ color: "var(--t-foreground)" }}>
            {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
      </div>
      {open && (
        <nav className="border-t px-5 pb-5 pt-2 text-center @3xl:hidden" style={{ borderColor: "var(--t-border)" }} aria-label="Mobile">
          {pages.map((p) => (
            <button key={p.type} type="button" onClick={() => go(p.type)} className="block w-full py-3 text-[15px] uppercase tracking-[0.16em]" style={{ color: p.type === activePage ? "var(--t-primary)" : "var(--t-foreground)" }}>
              {p.title}
            </button>
          ))}
          <PrimaryButton className="mt-3 w-full" onClick={() => go("booking")}>
            {str(props.ctaLabel, "Book a table")}
          </PrimaryButton>
        </nav>
      )}
    </header>
  );
}

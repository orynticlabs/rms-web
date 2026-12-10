"use client";

import React from "react";
import { Clock3, Menu, Phone, X } from "lucide-react";
import type { ThemeSectionProps } from "@/themes";
import { BrandMark, PrimaryButton, contactOf, hoursOf, str, telHref } from "./shared";

export default function Navbar({ props, settings, pages, activePage, onNavigate }: ThemeSectionProps) {
  const [open, setOpen] = React.useState(false);
  const contact = contactOf(settings);
  const today = hoursOf(settings)[0];
  const go = (p: (typeof pages)[number]["type"]) => {
    setOpen(false);
    onNavigate?.(p);
  };
  return (
    <header className="sticky top-0 z-10">
      {props.showTopBar === true && (
        <div className="text-[12px]" style={{ background: "var(--t-dark)", color: "rgba(255,255,255,0.8)" }}>
          <div className="mx-auto flex h-9 max-w-6xl items-center justify-between gap-4 px-5">
            {today ? (
              <span className="inline-flex items-center gap-1.5">
                <Clock3 className="h-3.5 w-3.5" style={{ color: "var(--t-secondary)" }} />
                {today.days} · {today.time}
              </span>
            ) : (
              <span />
            )}
            {contact.phone && (
              <a href={telHref(contact.phone)} className="inline-flex items-center gap-1.5 hover:text-white">
                <Phone className="h-3.5 w-3.5" style={{ color: "var(--t-secondary)" }} />
                {contact.phone}
              </a>
            )}
          </div>
        </div>
      )}
      <div className="border-b backdrop-blur" style={{ background: "color-mix(in srgb, var(--t-background) 94%, transparent)", borderColor: "var(--t-border)" }}>
        <div className="mx-auto flex h-[72px] max-w-6xl items-center gap-6 px-5">
          <button type="button" onClick={() => go("home")} className="flex items-center gap-3">
            <BrandMark settings={settings} />
            <span className="text-left">
              <span className="block text-[20px] font-semibold leading-none" style={{ fontFamily: "var(--t-font-heading)", color: "var(--t-foreground)" }}>
                {settings.brand.name}
              </span>
              {settings.brand.tagline && (
                <span className="mt-1 hidden text-[11px] uppercase tracking-[0.14em] @3xl:block" style={{ color: "var(--t-muted)" }}>
                  {settings.brand.tagline}
                </span>
              )}
            </span>
          </button>
          <nav className="ml-auto hidden items-center gap-1 @3xl:flex" aria-label="Main">
            {pages.map((p) => (
              <button
                key={p.type}
                type="button"
                onClick={() => go(p.type)}
                aria-current={p.type === activePage ? "page" : undefined}
                className="relative px-3 py-2 text-[14px] font-medium transition-colors"
                style={{ color: p.type === activePage ? "var(--t-primary)" : "var(--t-foreground)" }}
              >
                {p.title}
                {p.type === activePage && <span className="absolute inset-x-3 -bottom-0.5 h-0.5 rounded-full" style={{ backgroundImage: "var(--t-accent-bg)" }} />}
              </button>
            ))}
          </nav>
          <PrimaryButton className="hidden h-10 @3xl:inline-flex" onClick={() => go("booking")}>
            {str(props.ctaLabel, "Reserve a table")}
          </PrimaryButton>
          <button type="button" onClick={() => setOpen(!open)} className="ml-auto grid h-10 w-10 place-items-center @3xl:hidden" aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} style={{ color: "var(--t-foreground)" }}>
            {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
        {open && (
          <nav className="border-t px-5 pb-5 pt-2 @3xl:hidden" style={{ borderColor: "var(--t-border)" }} aria-label="Mobile">
            {pages.map((p) => (
              <button key={p.type} type="button" onClick={() => go(p.type)} className="block w-full py-3 text-left text-[16px] font-medium" style={{ color: p.type === activePage ? "var(--t-primary)" : "var(--t-foreground)", fontFamily: "var(--t-font-heading)" }}>
                {p.title}
              </button>
            ))}
            <PrimaryButton className="mt-3 w-full" onClick={() => go("booking")}>
              {str(props.ctaLabel, "Reserve a table")}
            </PrimaryButton>
          </nav>
        )}
      </div>
    </header>
  );
}

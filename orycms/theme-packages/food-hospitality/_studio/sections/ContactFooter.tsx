"use client";

import { Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import type { ThemeSectionProps } from "@/themes";
import { cn } from "@/lib/utils";
import { BrandMark, contactOf, hoursOf, str } from "../../cafe-hearth/sections/shared";
import { MaybeLink, SocialIcons, mailLink, mapLink, telLink, whatsappLink } from "../../../_shared/business-links";
import { layoutOf } from "./ui";

const LAYOUTS = ["columns", "centered", "big"] as const;

export default function ContactFooter({ props, settings, pages, onNavigate }: ThemeSectionProps) {
  const layout = layoutOf(props, LAYOUTS, "columns");
  const c = contactOf(settings);
  const hours = props.showHours === true ? hoursOf(settings) : [];
  const contacts = [
    { icon: MapPin, value: c.address, href: mapLink(c.address), external: true },
    { icon: Phone, value: c.phone, href: telLink(c.phone) },
    { icon: MessageCircle, value: c.whatsapp && `WhatsApp ${c.whatsapp}`, href: whatsappLink(c.whatsapp), external: true },
    { icon: Mail, value: c.email, href: mailLink(c.email) },
  ].filter((r) => r.value);
  const socials = <SocialIcons settings={settings} className={cn("flex gap-2", layout !== "columns" && "justify-center")} iconClassName="grid h-10 w-10 place-items-center rounded-full border border-white/20 text-white/85 hover:bg-white/10" />;
  const contactList = (
    <ul className={cn("space-y-2.5 text-[14px] text-white/80", layout !== "columns" && "flex flex-wrap justify-center gap-x-6 gap-y-2 space-y-0")}>
      {contacts.map(({ icon: Icon, value, href, external }) => (
        <li key={String(value)}>
          <MaybeLink href={href} external={external} className="inline-flex items-start gap-2 hover:text-white">
            <Icon className="mt-0.5 h-4 w-4 shrink-0" style={{ color: "var(--t-secondary)" }} />
            {value}
          </MaybeLink>
        </li>
      ))}
    </ul>
  );
  const nav = (
    <nav className={cn("flex flex-wrap gap-x-5 gap-y-2 text-[13px] text-white/70", layout !== "columns" && "justify-center")} aria-label="Footer">
      {pages.map((p) => (
        <button key={p.type} type="button" onClick={() => onNavigate?.(p.type)} className="hover:text-white">{p.title}</button>
      ))}
    </nav>
  );
  const hoursText = hours.length > 0 && <p className="text-[13px] text-white/60">{hours.map((h) => `${h.days} ${h.time}`).join("  ·  ")}</p>;

  if (layout === "big") {
    return (
      <footer style={{ background: "var(--t-dark)", color: "#fff" }}>
        <div className="mx-auto max-w-6xl px-5 pt-16 text-center">
          <div className="space-y-6">
            {contactList}
            {hoursText}
            {socials}
            {nav}
          </div>
          <p
            className="mt-12 select-none overflow-hidden whitespace-nowrap pb-4 text-[16vw] font-black uppercase leading-[0.8] tracking-tighter @5xl:text-[150px]"
            style={{ fontFamily: "var(--t-font-heading)", backgroundImage: "var(--t-accent-bg)", WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent" }}
            aria-hidden
          >
            {settings.brand.name}
          </p>
        </div>
      </footer>
    );
  }

  if (layout === "centered") {
    return (
      <footer className="text-center" style={{ background: "var(--t-dark)", color: "#fff" }}>
        <div className="mx-auto max-w-4xl space-y-6 px-5 py-16">
          <p className="text-[34px] font-bold leading-none" style={{ fontFamily: settings.typography.accentFont ? "var(--t-font-accent)" : "var(--t-font-heading)" }}>{settings.brand.name}</p>
          {str(props.blurb) && <p className="mx-auto max-w-md text-[14px] text-white/70">{str(props.blurb)}</p>}
          {socials}
          {contactList}
          {hoursText}
          <div className="border-t border-white/10 pt-6">{nav}</div>
        </div>
      </footer>
    );
  }

  return (
    <footer style={{ background: "var(--t-dark)", color: "#fff" }}>
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-16 @3xl:grid-cols-[1.3fr_1.2fr_0.8fr]">
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <BrandMark settings={settings} />
            <span className="text-[20px] font-bold" style={{ fontFamily: "var(--t-font-heading)" }}>{settings.brand.name}</span>
          </div>
          {str(props.blurb) && <p className="max-w-xs text-[14px] text-white/70">{str(props.blurb)}</p>}
          {socials}
        </div>
        <div className="space-y-4">
          {contactList}
          {hoursText}
        </div>
        <div className="@3xl:[&_nav]:flex-col">{nav}</div>
      </div>
    </footer>
  );
}

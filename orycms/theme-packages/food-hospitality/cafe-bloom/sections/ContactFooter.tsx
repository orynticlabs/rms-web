"use client";

import { Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import type { ThemeSectionProps } from "@/themes";
import { contactOf, hoursOf, str } from "../../cafe-hearth/sections/shared";
import { MaybeLink, SocialIcons, mailLink, mapLink, telLink, whatsappLink } from "../../../_shared/business-links";

/** Centered footer: script name, social icons, contact links, hours and pages. */
export default function ContactFooter({ props, settings, pages, onNavigate }: ThemeSectionProps) {
  const c = contactOf(settings);
  const hours = hoursOf(settings);
  const contacts = [
    { icon: Phone, value: c.phone, href: telLink(c.phone) },
    { icon: MessageCircle, value: c.whatsapp && "WhatsApp", href: whatsappLink(c.whatsapp), external: true },
    { icon: Mail, value: c.email, href: mailLink(c.email) },
    { icon: MapPin, value: c.address, href: mapLink(c.address), external: true },
  ].filter((r) => r.value);
  return (
    <footer className="text-center" style={{ background: "var(--t-dark)", color: "#fff" }}>
      <div className="mx-auto max-w-4xl px-5 py-16">
        <p className="text-[44px] leading-none" style={{ fontFamily: "var(--t-font-accent)" }}>{settings.brand.name}</p>
        {str(props.blurb) && <p className="mx-auto mt-4 max-w-md text-[14px] leading-relaxed text-white/70">{str(props.blurb)}</p>}
        <SocialIcons settings={settings} className="mt-6 flex justify-center gap-2" iconClassName="grid h-10 w-10 place-items-center rounded-full border border-white/25 text-white/85 hover:bg-white/10" />
        {contacts.length > 0 && (
          <ul className="mt-8 flex flex-wrap justify-center gap-x-7 gap-y-3 text-[13.5px] text-white/85">
            {contacts.map(({ icon: Icon, value, href, external }) => (
              <li key={String(value)}>
                <MaybeLink href={href} external={external} className="inline-flex items-center gap-2 hover:text-white">
                  <Icon className="h-4 w-4" style={{ color: "var(--t-secondary)" }} />
                  {value}
                </MaybeLink>
              </li>
            ))}
          </ul>
        )}
        {props.showHours === true && hours.length > 0 && (
          <p className="mt-5 text-[13px] text-white/65">{hours.map((h) => `${h.days} · ${h.time}`).join("   |   ")}</p>
        )}
        <nav className="mt-9 flex flex-wrap justify-center gap-x-6 gap-y-2 border-t border-white/10 pt-7 text-[12px] uppercase tracking-[0.2em] text-white/70" aria-label="Footer">
          {pages.map((p) => (
            <button key={p.type} type="button" onClick={() => onNavigate?.(p.type)} className="hover:text-white">
              {p.title}
            </button>
          ))}
        </nav>
      </div>
    </footer>
  );
}

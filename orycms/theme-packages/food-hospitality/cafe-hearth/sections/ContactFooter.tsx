"use client";

import { Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import type { ThemeSectionProps } from "@/themes";
import { BrandMark, contactOf, hoursOf, str } from "./shared";
import { MaybeLink, SocialIcons, mailLink, mapLink, telLink, whatsappLink } from "../../../_shared/business-links";

// Contact details come from the customer's Business Setup; each is a link (tel:, wa.me,
// mailto:, map) when valid and hidden when missing. Social icons use the shared helper.
export default function ContactFooter({ props, settings, pages, onNavigate }: ThemeSectionProps) {
  const c = contactOf(settings);
  const hours = hoursOf(settings);
  const rows = [
    { icon: MapPin, value: c.address, href: mapLink(c.address), external: true },
    { icon: Phone, value: c.phone, href: telLink(c.phone) },
    { icon: MessageCircle, value: c.whatsapp && `WhatsApp ${c.whatsapp}`, href: whatsappLink(c.whatsapp), external: true },
    { icon: Mail, value: c.email, href: mailLink(c.email) },
  ].filter((r) => r.value);
  const heading = "text-[13px] font-semibold uppercase tracking-[0.14em]";
  return (
    <footer style={{ background: "var(--t-dark)", color: "#fff" }}>
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-16 @3xl:grid-cols-[1.3fr_1fr_1fr_0.8fr]">
        <div>
          <div className="flex items-center gap-3">
            <BrandMark settings={settings} />
            <span className="text-[22px] font-semibold" style={{ fontFamily: "var(--t-font-heading)" }}>{settings.brand.name}</span>
          </div>
          {str(props.blurb) && <p className="mt-4 max-w-xs text-[14px] leading-relaxed text-white/70">{str(props.blurb)}</p>}
          <SocialIcons
            settings={settings}
            className="mt-5 flex gap-2"
            iconClassName="grid h-9 w-9 place-items-center rounded-full border border-white/20 text-white/85 hover:bg-white/10"
          />
        </div>
        {props.showHours === true && hours.length > 0 && (
          <div>
            <h2 className={heading} style={{ color: "var(--t-secondary)" }}>Hours</h2>
            <dl className="mt-4 space-y-2 text-[14px]">
              {hours.map((h) => (
                <div key={h.days}>
                  <dt className="text-white/60">{h.days}</dt>
                  <dd className="text-white/90">{h.time}</dd>
                </div>
              ))}
            </dl>
          </div>
        )}
        <div>
          <h2 className={heading} style={{ color: "var(--t-secondary)" }}>Contact</h2>
          <ul className="mt-4 space-y-3 text-[14px] text-white/85">
            {rows.map(({ icon: Icon, value, href, external }) => (
              <li key={String(value)}>
                <MaybeLink href={href} external={external} className="flex items-start gap-2.5 hover:text-white">
                  <Icon className="mt-0.5 h-4 w-4 shrink-0" style={{ color: "var(--t-secondary)" }} />
                  {value}
                </MaybeLink>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h2 className={heading} style={{ color: "var(--t-secondary)" }}>Explore</h2>
          <ul className="mt-4 space-y-2 text-[14px] text-white/85">
            {pages.map((p) => (
              <li key={p.type}>
                <button type="button" onClick={() => onNavigate?.(p.type)} className="hover:text-white">{p.title}</button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  );
}

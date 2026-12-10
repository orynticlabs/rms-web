"use client";

import { Mail, MapPin, MessageCircle, Navigation, Phone } from "lucide-react";
import type { ThemeSectionProps } from "@/themes";
import {
  Eyebrow,
  Img,
  contactOf,
  headingStyle,
  hoursOf,
  str,
  telHref,
  whatsappHref,
} from "./shared";

export default function OpeningHours({ props, settings }: ThemeSectionProps) {
  const c = contactOf(settings);
  const hours = hoursOf(settings);
  const wa = whatsappHref(c.whatsapp);
  return (
    <section style={{ background: "var(--t-background)" }}>
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 py-16 @3xl:grid-cols-2 @3xl:py-24">
        <div>
          {str(props.eyebrow) && <Eyebrow>{str(props.eyebrow)}</Eyebrow>}
          <h1
            className="mt-3 text-[36px] font-semibold leading-tight @3xl:text-[48px]"
            style={headingStyle}
          >
            {str(props.heading)}
          </h1>
          {str(props.intro) && (
            <p
              className="mt-4 text-[15px] leading-relaxed"
              style={{ color: "var(--t-muted)" }}
            >
              {str(props.intro)}
            </p>
          )}

          {hours.length > 0 && (
            <div
              className="mt-8 rounded-[24px] p-6"
              style={{ background: "var(--t-surface)" }}
            >
              <h2
                className="text-[13px] font-semibold uppercase tracking-[0.14em]"
                style={{ color: "var(--t-primary)" }}
              >
                Opening hours
              </h2>
              <dl
                className="mt-3 divide-y"
                style={{ borderColor: "var(--t-border)" }}
              >
                {hours.map((h) => (
                  <div
                    key={h.days}
                    className="flex items-center justify-between py-2.5 text-[15px]"
                    style={{ borderColor: "var(--t-border)" }}
                  >
                    <dt style={{ color: "var(--t-foreground)" }}>{h.days}</dt>
                    <dd
                      className="font-semibold"
                      style={{ color: "var(--t-foreground)" }}
                    >
                      {h.time}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          )}

          <ul
            className="mt-6 space-y-3 text-[15px]"
            style={{ color: "var(--t-foreground)" }}
          >
            {c.address && (
              <li className="flex items-start gap-3">
                <MapPin
                  className="mt-0.5 h-5 w-5 shrink-0"
                  style={{ color: "var(--t-primary)" }}
                />
                {c.address}
              </li>
            )}
            {c.email && (
              <li className="flex items-center gap-3">
                <Mail
                  className="h-5 w-5 shrink-0"
                  style={{ color: "var(--t-primary)" }}
                />
                <a href={`mailto:${c.email}`} className="hover:underline">
                  {c.email}
                </a>
              </li>
            )}
          </ul>

          <div className="mt-7 flex flex-wrap gap-3">
            {c.phone && (
              <a
                href={telHref(c.phone)}
                className="inline-flex h-11 items-center gap-2 px-5 text-[14px] font-semibold text-white"
                style={{
                  backgroundImage: "var(--t-accent-bg)",
                  borderRadius: "var(--t-radius-btn)",
                }}
              >
                <Phone className="h-4 w-4" />
                Call {c.phone}
              </a>
            )}
            {wa && (
              <a
                href={wa}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-11 items-center gap-2 border px-5 text-[14px] font-semibold"
                style={{
                  borderColor: "var(--t-foreground)",
                  color: "var(--t-foreground)",
                  borderRadius: "var(--t-radius-btn)",
                }}
              >
                <MessageCircle className="h-4 w-4" />
                WhatsApp
              </a>
            )}
            {props.showDirections === true && c.address && (
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(c.address)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-11 items-center gap-2 px-2 text-[14px] font-semibold underline-offset-4 hover:underline"
                style={{ color: "var(--t-primary)" }}
              >
                <Navigation className="h-4 w-4" />
                Get directions
              </a>
            )}
          </div>
        </div>
        <Img
          src={str(props.image)}
          className="aspect-[4/5] w-full rounded-t-[999px] rounded-b-[28px]"
        />
      </div>
    </section>
  );
}

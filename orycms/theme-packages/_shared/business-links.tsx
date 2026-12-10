"use client";

// Shared by every theme package: turn Business Setup values (bound into theme settings, see
// orycms/themes/theme.profile.ts) into safe, clickable links. Each theme decides where and how
// they appear; nothing is rendered for missing or invalid values.
import type React from "react";
import { Facebook, Globe, Instagram, Linkedin, Twitter, Youtube } from "lucide-react";
import { isSafeUrl } from "@/themes/theme.fields";
import type { ThemeSettings } from "@/themes";

const digits = (s?: string) => (s ?? "").replace(/[^\d]/g, "");
const validPhone = (s?: string) => digits(s).length >= 8 && digits(s).length <= 15;

export const telLink = (phone?: string) => (validPhone(phone) ? `tel:+${digits(phone)}` : undefined);
export const whatsappLink = (phone?: string, message?: string) =>
  validPhone(phone) ? `https://wa.me/${digits(phone)}${message ? `?text=${encodeURIComponent(message)}` : ""}` : undefined;
export const mailLink = (email?: string) => (email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? `mailto:${email}` : undefined);
export const mapLink = (address?: string) =>
  address && address.trim().length > 5 ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address.trim())}` : undefined;

const SOCIALS = [
  { key: "instagram", label: "Instagram", icon: Instagram },
  { key: "facebook", label: "Facebook", icon: Facebook },
  { key: "youtube", label: "YouTube", icon: Youtube },
  { key: "x", label: "X", icon: Twitter },
  { key: "linkedin", label: "LinkedIn", icon: Linkedin },
] as const;

/** Social profiles with a valid https URL, in a fixed order. */
export function socialLinksOf(settings: ThemeSettings) {
  const social = (settings.social ?? {}) as Record<string, unknown>;
  const website = (settings.contact as Record<string, unknown> | undefined)?.website;
  const list: { key: string; label: string; icon: typeof Globe; href: string }[] = SOCIALS.flatMap((s) => {
    const href = social[s.key];
    return typeof href === "string" && href.startsWith("https://") && isSafeUrl(href) ? [{ ...s, href }] : [];
  });
  if (typeof website === "string" && /^https?:\/\//.test(website) && isSafeUrl(website)) list.push({ key: "website", label: "Website", icon: Globe, href: website });
  return list;
}

/** Row of social icons; renders nothing when the business has none. */
export function SocialIcons({ settings, className = "", iconClassName = "" }: { settings: ThemeSettings; className?: string; iconClassName?: string }) {
  const links = socialLinksOf(settings);
  if (!links.length) return null;
  return (
    <div className={className}>
      {links.map(({ key, label, href, icon: Icon }) => (
        <a key={key} href={href} target="_blank" rel="noopener noreferrer nofollow" aria-label={label} className={iconClassName}>
          <Icon className="h-4 w-4" />
        </a>
      ))}
    </div>
  );
}

/** A contact row that is a link when there's a target, plain text otherwise. */
export function MaybeLink({ href, children, className, external = false }: { href?: string; children: React.ReactNode; className?: string; external?: boolean }) {
  if (!href) return <span className={className}>{children}</span>;
  return (
    <a href={href} className={className} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
      {children}
    </a>
  );
}

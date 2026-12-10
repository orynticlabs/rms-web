// Shared helpers for Hearth sections. Colours/fonts come from CSS variables that the
// ThemeRenderer sets from theme settings (--t-primary, --t-font-heading, ...).
import type React from "react";
import { Leaf } from "lucide-react";
import type { ThemeSettings } from "@/themes";
import { cn } from "@/lib/utils";

export interface MenuItem {
  name: string;
  category: string;
  description?: string;
  price: number;
  image: string;
  diet: "Veg" | "Non-veg" | "Vegan" | string;
  badge?: string;
  featured?: boolean;
}

export const menuOf = (settings: ThemeSettings): MenuItem[] => (Array.isArray(settings.menu) ? (settings.menu as MenuItem[]) : []);

export const hoursOf = (settings: ThemeSettings): { days: string; time: string }[] => (Array.isArray(settings.hours) ? (settings.hours as { days: string; time: string }[]) : []);

export const contactOf = (settings: ThemeSettings) => (settings.contact ?? {}) as { phone?: string; whatsapp?: string; email?: string; address?: string };

export const currencyOf = (settings: ThemeSettings) => (typeof settings.currency === "string" ? settings.currency : "₹");

export const str = (v: unknown, fallback = ""): string => (typeof v === "string" ? v : fallback);

export const formatPrice = (settings: ThemeSettings, price: number) => `${currencyOf(settings)}${Number(price || 0).toLocaleString("en-IN")}`;

/** tel: / wa.me targets from free-text numbers (digits only). */
export const digits = (s?: string) => (s ?? "").replace(/[^\d]/g, "");
export const telHref = (s?: string) => (digits(s) ? `tel:+${digits(s)}` : undefined);
export const whatsappHref = (s?: string, text?: string) =>
  digits(s) ? `https://wa.me/${digits(s)}${text ? `?text=${encodeURIComponent(text)}` : ""}` : undefined;

export const headingStyle: React.CSSProperties = { fontFamily: "var(--t-font-heading)", color: "var(--t-foreground)" };

export function Eyebrow({ children, light = false }: { children: React.ReactNode; light?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.18em]" style={{ color: light ? "var(--t-secondary)" : "var(--t-primary)" }}>
      <span className="h-px w-6" style={{ background: "currentColor" }} />
      {children}
    </span>
  );
}

export function PrimaryButton({
  children,
  onClick,
  className = "",
  type = "button",
  disabled = false,
}: {
  children: React.ReactNode;
  onClick?: () => void;
  className?: string;
  type?: "button" | "submit";
  disabled?: boolean;
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={cn("inline-flex h-11 items-center justify-center gap-2 px-6 text-[14px] font-semibold text-white transition-[filter] hover:brightness-90 disabled:opacity-60", className)}
      style={{ backgroundImage: "var(--t-accent-bg)", borderRadius: "var(--t-radius-btn)" }}
    >
      {children}
    </button>
  );
}

export function GhostButton({ children, onClick, light = false, className = "" }: { children: React.ReactNode; onClick?: () => void; light?: boolean; className?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn("inline-flex h-11 items-center justify-center gap-2 border px-6 text-[14px] font-semibold transition-colors", light ? "border-white/40 text-white hover:bg-white/10" : "hover:bg-black/[0.04]", className)}
      style={{ borderRadius: "var(--t-radius-btn)", ...(light ? {} : { borderColor: "var(--t-foreground)", color: "var(--t-foreground)" }) }}
    >
      {children}
    </button>
  );
}

/** Brand mark: the logo image if set, otherwise the initials in a circle. */
export function BrandMark({ settings, className = "" }: { settings: ThemeSettings; className?: string }) {
  const logo = typeof settings.brand.logoImage === "string" ? settings.brand.logoImage : "";
  if (logo) {
    // eslint-disable-next-line @next/next/no-img-element -- customer logo
    return <img src={logo} alt="" className={cn("h-10 w-10 shrink-0 rounded-full object-contain", className)} />;
  }
  return (
    <span
      className={cn("grid h-10 w-10 shrink-0 place-items-center rounded-full border text-[12px] font-semibold", className)}
      style={{ fontFamily: "var(--t-font-heading)", color: "var(--t-primary)", borderColor: "var(--t-primary)" }}
    >
      {settings.brand.logoText}
    </span>
  );
}

/** Indian food marking: green square/dot for veg, brown square/triangle for non-veg, leaf for vegan. */
export function DietMark({ diet }: { diet: string }) {
  if (diet === "Vegan") {
    return (
      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#2E7D32]" title="Vegan">
        <Leaf className="h-3.5 w-3.5" />
        Vegan
      </span>
    );
  }
  const veg = diet !== "Non-veg";
  const color = veg ? "#2E7D32" : "#7A3E12";
  return (
    <span className="inline-grid h-3.5 w-3.5 shrink-0 place-items-center border-[1.5px]" style={{ borderColor: color }} title={veg ? "Vegetarian" : "Non-vegetarian"} aria-label={veg ? "Vegetarian" : "Non-vegetarian"}>
      {veg ? (
        <span className="h-1.5 w-1.5 rounded-full" style={{ background: color }} />
      ) : (
        <span className="h-0 w-0 border-x-[3.5px] border-b-[6px] border-x-transparent" style={{ borderBottomColor: color }} />
      )}
    </span>
  );
}

export function Img({ src, alt = "", className = "", style }: { src: string; alt?: string; className?: string; style?: React.CSSProperties }) {
  if (!src) return <div className={cn("bg-black/5", className)} style={style} />;
  // eslint-disable-next-line @next/next/no-img-element -- theme content image
  return <img src={src} alt={alt} className={cn("object-cover", className)} style={style} loading="lazy" />;
}

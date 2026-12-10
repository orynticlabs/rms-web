"use client";

// Shared building blocks for Café Studio sections. Layout choices (`props.layout`) are
// structural: set by the theme (admin) and locked for customers.
import type React from "react";
import {
  Award, Beef, Bike, CakeSlice, ChefHat, Clock3, Coffee, Cookie, Croissant, CupSoda, Drumstick, Flame, Gift, Heart, IceCreamCone,
  Leaf, Martini, Music, Pizza, Salad, Sandwich, Soup, Sparkles, Sprout, Star, Timer, Truck, Users, UtensilsCrossed, Wheat, Wine,
} from "lucide-react";
import { ICON_NAMES } from "../icons";
import type { ThemeSettings } from "@/themes";
import { cn } from "@/lib/utils";
import { str } from "../../cafe-hearth/sections/shared";

export const ICONS: Record<(typeof ICON_NAMES)[number], React.ElementType> = {
  award: Award, beef: Beef, bike: Bike, cake: CakeSlice, chef: ChefHat, clock: Clock3, coffee: Coffee, cookie: Cookie, croissant: Croissant,
  drink: CupSoda, chicken: Drumstick, flame: Flame, gift: Gift, heart: Heart, "ice-cream": IceCreamCone, leaf: Leaf, cocktail: Martini,
  music: Music, pizza: Pizza, salad: Salad, sandwich: Sandwich, soup: Soup, sparkles: Sparkles, sprout: Sprout, star: Star, timer: Timer,
  delivery: Truck, people: Users, dining: UtensilsCrossed, wheat: Wheat, wine: Wine,
};

export const layoutOf = <T extends string>(props: Record<string, unknown>, allowed: readonly T[], fallback: T): T =>
  allowed.includes(props.layout as T) ? (props.layout as T) : fallback;

const hasAccentFont = (settings: ThemeSettings) => !!settings.typography.accentFont;

/** Small line above a heading: the script accent font when the theme has one, else small caps. */
export function Eyebrow({ settings, children, light = false, center = false }: { settings: ThemeSettings; children: React.ReactNode; light?: boolean; center?: boolean }) {
  if (!children) return null;
  if (hasAccentFont(settings)) {
    return (
      <p className={cn("text-[30px] leading-none @3xl:text-[38px]", center && "text-center")} style={{ fontFamily: "var(--t-font-accent)", color: light ? "var(--t-secondary)" : "var(--t-primary)" }}>
        {children}
      </p>
    );
  }
  return (
    <p className={cn("text-[12px] font-bold uppercase tracking-[0.22em]", center && "text-center")} style={{ color: light ? "var(--t-secondary)" : "var(--t-primary)" }}>
      {children}
    </p>
  );
}

export function SectionHeading({
  settings,
  props,
  center = true,
  light = false,
}: {
  settings: ThemeSettings;
  props: Record<string, unknown>;
  center?: boolean;
  light?: boolean;
}) {
  if (!str(props.heading) && !str(props.eyebrow)) return null;
  return (
    <div className={cn("max-w-2xl", center && "mx-auto text-center")}>
      <Eyebrow settings={settings} light={light} center={center}>{str(props.eyebrow)}</Eyebrow>
      {str(props.heading) && (
        <h2 className="mt-3 text-[30px] font-bold leading-[1.1] tracking-tight @3xl:text-[44px]" style={{ fontFamily: "var(--t-font-heading)", color: light ? "#fff" : "var(--t-foreground)" }}>
          {str(props.heading)}
        </h2>
      )}
      {str(props.intro) && <p className="mt-3 text-[15px] leading-relaxed" style={{ color: light ? "rgba(255,255,255,0.75)" : "var(--t-muted)" }}>{str(props.intro)}</p>}
    </div>
  );
}

/** Heading text with the optional accent words filled with the theme accent (colour or gradient). */
export function AccentHeading({
  heading,
  accent,
  className,
  style,
  onDark = false,
}: {
  heading: string;
  accent?: string;
  className?: string;
  style?: React.CSSProperties;
  /** Over dark photos: use the light highlight colour so the accent stays readable. */
  onDark?: boolean;
}) {
  return (
    <h1 className={className} style={{ fontFamily: "var(--t-font-heading)", ...style }}>
      {heading}{" "}
      {accent && (
        <span
          style={{
            backgroundImage: onDark ? "linear-gradient(var(--t-secondary), var(--t-secondary))" : "var(--t-accent-bg)",
            WebkitBackgroundClip: "text",
            backgroundClip: "text",
            color: "transparent",
            paddingRight: "0.12em",
            boxDecorationBreak: "clone",
            WebkitBoxDecorationBreak: "clone",
          }}
        >
          {accent}
        </span>
      )}
    </h1>
  );
}

/** Icon component for a stored icon name (unknown names fall back to a star). */
export const iconFor = (name: string): React.ElementType => (ICONS as Record<string, React.ElementType>)[name] ?? Star;

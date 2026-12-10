// Brunch Club: playful brunch & coffee variant of Hearth with handwritten (Caveat) headings.
// Ships no components; `componentRegistry: "cafe-hearth"` points at Hearth's approved sections.
import type { ThemeConfig, ThemeManifest } from "@/themes";
import manifestJson from "./manifest.json";
import * as hearth from "../cafe-hearth";
import { patchSection, setFieldOptions } from "../../_shared/variant";

export const manifest = manifestJson as unknown as ThemeManifest;

const u = (id: string, w = 900) => `https://images.unsplash.com/photo-${id}?w=${w}&auto=format&fit=crop&q=75`;

function build(): ThemeConfig {
  const c = structuredClone(hearth.config);
  c.themeId = manifest.id;
  c.settings.colors = { primary: "#C2410C", primaryDark: "#9A3412", secondary: "#F59F00", background: "#FFFCF5", surface: "#FFF0D9", foreground: "#2B2118", muted: "#75655A", dark: "#2B2118" };
  c.settings.typography = { headingFont: "Caveat", bodyFont: "DM Sans" };
  c.settings.brand = { ...c.settings.brand, name: "Sunny Side", logoText: "SS", tagline: "Brunch club & coffee" };
  c.settings.buttons = { radius: "Rounded" };
  c.settings.gradient = { enabled: false, from: "#C2410C", to: "#F59F00", angle: 135 };
  setFieldOptions(c, "typography.headingFont", ["Caveat", "Dancing Script", "Fraunces", "Playfair Display", "DM Sans", "Poppins"]);
  setFieldOptions(c, "typography.bodyFont", ["DM Sans", "Inter", "Poppins", "Manrope", "Outfit"]);

  patchSection(c, "home", "hero", {
    eyebrow: "All-day brunch · Specialty coffee",
    heading: "Pancakes, coffee &",
    headingAccent: "good company.",
    subheading: "Fluffy stacks, crispy hash browns and coffee from our neighbourhood roaster. Come hungry, stay as long as you like.",
    image: u("1567620905732-2d1ec7ab7445", 1400),
    badgeTitle: "Brunch all day",
    badgeText: "8:00 AM – 6:00 PM",
  });
  patchSection(c, "home", "story", {
    eyebrow: "Hi, we're Sunny Side",
    heading: "Brunch is our love language",
    body: "We started as a Sunday pop-up with one griddle and a lot of maple syrup. Now we serve brunch every day: big plates, bright coffee and a playlist you'll want to Shazam.",
    signature: "The Sunny Side crew",
    image: u("1484723091739-30a097e8f929", 1200),
    imageSecondary: u("1509042239860-f550ce710b93"),
  });
  patchSection(c, "home", "featured", { eyebrow: "Crowd favourites", heading: "What everyone orders" });
  patchSection(c, "home", "cta", { heading: "Big group brunch?", text: "Tell us the date and we'll push the tables together.", buttonLabel: "Book a table", image: u("1554118811-1e0d58224f24", 1600) });
  for (const page of ["home", "menu", "booking", "gallery", "contact"] as const) {
    patchSection(c, page, "footer", { blurb: "All-day brunch, specialty coffee and sunny tables. Dogs and kids welcome." });
  }
  patchSection(c, "menu", "hero", { heading: "Brunch, all day", subheading: "Breakfast plates, coffee and treats from open to close.", image: u("1484723091739-30a097e8f929", 1600) });
  patchSection(c, "gallery", "photos", { heading: "Sunny Side moments" });

  c.palettes = [
    { id: "sunny", name: "Sunny", colors: { primary: "#C2410C", primaryDark: "#9A3412", secondary: "#F59F00" }, gradient: { enabled: false, from: "#C2410C", to: "#F59F00", angle: 135 } },
    { id: "berry-pop", name: "Berry Pop", colors: { primary: "#C2255C", primaryDark: "#A61E4D", secondary: "#FD7E14" }, gradient: { enabled: true, from: "#C2255C", to: "#E8590C", angle: 120 } },
    { id: "matcha", name: "Matcha", colors: { primary: "#4D7C0F", primaryDark: "#3F6212", secondary: "#A3E635" }, gradient: { enabled: false, from: "#4D7C0F", to: "#A3E635", angle: 135 } },
    { id: "blueberry", name: "Blueberry", colors: { primary: "#3B5BDB", primaryDark: "#364FC7", secondary: "#9775FA" }, gradient: { enabled: true, from: "#3B5BDB", to: "#7950F2", angle: 135 } },
    { id: "citrus", name: "Citrus", colors: { primary: "#D9480F", primaryDark: "#B23C0C", secondary: "#FAB005" }, gradient: { enabled: true, from: "#D9480F", to: "#E67700", angle: 135 } },
    { id: "espresso", name: "Espresso", colors: { primary: "#6F4E37", primaryDark: "#563C2A", secondary: "#E0B07A" }, gradient: { enabled: false, from: "#6F4E37", to: "#E0B07A", angle: 135 } },
  ];
  return c;
}

export const config: ThemeConfig = build();
export const components = hearth.components;

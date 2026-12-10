// Noir: dark restaurant & bar variant of Bloom. Ships no components; `componentRegistry:
// "cafe-bloom"` points at Bloom's approved sections. Own colours, fonts, menu and copy.
import type { ThemeConfig, ThemeManifest } from "@/themes";
import manifestJson from "./manifest.json";
import * as bloom from "../cafe-bloom";
import { patchSection, setFieldOptions } from "../../_shared/variant";

export const manifest = manifestJson as unknown as ThemeManifest;

const u = (id: string, w = 900) => `https://images.unsplash.com/photo-${id}?w=${w}&auto=format&fit=crop&q=75`;
const MENU_CATEGORIES = ["Small plates", "Mains", "Desserts", "Drinks"];

function build(): ThemeConfig {
  const c = structuredClone(bloom.config);
  c.themeId = manifest.id;
  c.settings.colors = { primary: "#8F6A2F", primaryDark: "#6F5124", secondary: "#D4B37A", background: "#0F0D0C", surface: "#1A1716", foreground: "#F3EDE6", muted: "#A89F96", dark: "#080706" };
  c.settings.typography = { headingFont: "Cormorant Garamond", bodyFont: "Jost", accentFont: "Alex Brush" };
  c.settings.brand = { ...c.settings.brand, name: "Maison Noir", logoText: "MN", tagline: "Restaurant & Bar" };
  c.settings.buttons = { radius: "Square" };
  c.settings.gradient = { enabled: false, from: "#8F6A2F", to: "#D4B37A", angle: 135 };
  c.settings.hours = [
    { days: "Tue – Sun", time: "7:00 PM – 1:00 AM" },
    { days: "Monday", time: "Closed" },
  ];
  c.settings.menu = [
    { name: "Burrata & Heirloom Tomato", category: "Small plates", description: "Basil oil, aged balsamic, sourdough crisps.", price: 640, image: u("1546069901-ba9599a7e63c"), diet: "Veg", badge: "", featured: true },
    { name: "Truffle Fries", category: "Small plates", description: "Parmesan, rosemary salt, truffle aioli.", price: 420, image: u("1600891964092-4316c288032e"), diet: "Veg", badge: "", featured: false },
    { name: "Wood-fired Margherita", category: "Small plates", description: "San Marzano tomatoes, fior di latte, basil.", price: 590, image: u("1513104890138-7c749659a591"), diet: "Veg", badge: "", featured: false },
    { name: "Tenderloin Steak Frites", category: "Mains", description: "Peppercorn jus, hand-cut fries, watercress.", price: 1450, image: u("1600891964092-4316c288032e"), diet: "Non-veg", badge: "Chef's signature", featured: true },
    { name: "Herb-crusted Salmon", category: "Mains", description: "Lemon butter, quinoa, charred greens.", price: 1290, image: u("1546069901-ba9599a7e63c"), diet: "Non-veg", badge: "", featured: true },
    { name: "Wild Mushroom Pasta", category: "Mains", description: "Hand-rolled pappardelle, porcini cream, thyme.", price: 890, image: u("1473093295043-cdd812d0e601"), diet: "Veg", badge: "", featured: true },
    { name: "Dark Chocolate Torte", category: "Desserts", description: "Salted caramel, vanilla bean gelato.", price: 520, image: u("1551024601-bec78aea704b"), diet: "Veg", badge: "", featured: true },
    { name: "Affogato", category: "Desserts", description: "Espresso poured over house gelato.", price: 380, image: u("1497034825429-c343d7c6a68f"), diet: "Veg", badge: "", featured: false },
    { name: "Smoked Old Fashioned", category: "Drinks", description: "Our house twist, finished with cherrywood smoke.", price: 780, image: u("1509042239860-f550ce710b93"), diet: "Vegan", badge: "", featured: true },
    { name: "Espresso Martini", category: "Drinks", description: "Single-origin espresso, vanilla, a little drama.", price: 720, image: u("1495474472287-4d71bcdd2085"), diet: "Vegan", badge: "", featured: false },
  ];
  setFieldOptions(c, "menu:category", MENU_CATEGORIES);
  setFieldOptions(c, "typography.headingFont", ["Cormorant Garamond", "Playfair Display", "Fraunces", "Lora", "Jost", "Inter"]);

  patchSection(c, "home", "nav", { ctaLabel: "Reserve" });
  patchSection(c, "home", "hero", {
    eyebrow: "Restaurant · Bar · Late nights",
    script: "After dark",
    heading: "Seasonal plates, slow cocktails and candlelight",
    subheading: "A dining room for long dinners and late conversations, with a kitchen that cooks from the market every day.",
    secondaryCta: "Reserve a table",
    image: u("1517248135467-4c7edcad34c4", 1600),
  });
  patchSection(c, "home", "story", {
    script: "The house",
    heading: "Cooked over fire, served with care",
    body: "Maison Noir is a small room with a big kitchen. We cook over wood and charcoal, mix every cocktail to order and keep the lights low so the evening can take its time.",
    signature: "Chef Arjun Rao",
    image: u("1414235077428-338989a2e8c0"),
    imageSecondary: u("1504674900247-0877df9cc836"),
    imageThird: u("1600891964092-4316c288032e"),
  });
  patchSection(c, "home", "featured", { script: "Tonight", heading: "From the kitchen & bar" });
  patchSection(c, "home", "moments", {
    eyebrow: "The room",
    heading: "An evening at Maison Noir",
    images: [
      { image: u("1517248135467-4c7edcad34c4", 1200), caption: "The dining room" },
      { image: u("1414235077428-338989a2e8c0"), caption: "From the pass" },
      { image: u("1600891964092-4316c288032e"), caption: "Steak frites" },
      { image: u("1473093295043-cdd812d0e601"), caption: "Fresh pasta" },
      { image: u("1551024601-bec78aea704b"), caption: "Dessert" },
    ],
  });
  patchSection(c, "home", "cta", { heading: "Dinner for two? Or ten?", text: "Book a table, the chef's counter or the whole room for a private evening.", buttonLabel: "Reserve", image: u("1414235077428-338989a2e8c0", 1600) });
  patchSection(c, "home", "footer", { blurb: "A candle-lit restaurant & bar for long dinners, slow cocktails and late conversations." });
  for (const page of ["menu", "booking", "gallery", "contact"] as const) {
    patchSection(c, page, "nav", { ctaLabel: "Reserve" });
    patchSection(c, page, "footer", { blurb: "A candle-lit restaurant & bar for long dinners, slow cocktails and late conversations." });
  }
  patchSection(c, "menu", "hero", { script: "À la carte", heading: "Market-led, cooked over fire", subheading: "The menu changes with the season. Tell us about allergies and we'll adapt.", image: u("1414235077428-338989a2e8c0", 1600) });
  patchSection(c, "menu", "cta", { heading: "Private dining", text: "Set menus and the whole room for up to 40 guests.", buttonLabel: "Enquire", image: u("1517248135467-4c7edcad34c4", 1600) });
  patchSection(c, "booking", "hero", { script: "Reservations", heading: "Save your evening", subheading: "Send a request in a minute; we confirm on WhatsApp.", image: u("1517248135467-4c7edcad34c4", 1600) });
  patchSection(c, "booking", "reserve", { slots: ["7:00 PM", "7:30 PM", "8:00 PM", "8:30 PM", "9:00 PM", "9:30 PM", "10:00 PM"], image: u("1414235077428-338989a2e8c0", 1200) });
  patchSection(c, "gallery", "hero", { script: "Gallery", heading: "Inside Maison Noir", image: u("1517248135467-4c7edcad34c4", 1600) });
  patchSection(c, "gallery", "photos", { heading: "Evenings at Maison Noir" });
  patchSection(c, "contact", "visit", { heading: "Find us after dark", intro: "Valet parking from 7 PM. Smart casual, please.", image: u("1517248135467-4c7edcad34c4", 1200) });
  patchSection(c, "contact", "cta", { heading: "Celebrating something?", text: "Tell us when you book and we'll make it special.", buttonLabel: "Reserve", image: u("1414235077428-338989a2e8c0", 1600) });

  c.palettes = [
    { id: "antique-gold", name: "Antique Gold", colors: { primary: "#8F6A2F", primaryDark: "#6F5124", secondary: "#D4B37A" }, gradient: { enabled: false, from: "#8F6A2F", to: "#D4B37A", angle: 135 } },
    { id: "champagne", name: "Champagne", colors: { primary: "#8F6A2F", primaryDark: "#6F5124", secondary: "#E6CF9F" }, gradient: { enabled: true, from: "#7A5A27", to: "#B9924F", angle: 120 } },
    { id: "ember", name: "Ember", colors: { primary: "#A2402A", primaryDark: "#7E3120", secondary: "#E3A857" }, gradient: { enabled: true, from: "#A2402A", to: "#C67B2C", angle: 135 } },
    { id: "emerald", name: "Emerald", colors: { primary: "#1F6F57", primaryDark: "#175544", secondary: "#8FD1B5" }, gradient: { enabled: false, from: "#1F6F57", to: "#8FD1B5", angle: 135 } },
    { id: "bordeaux", name: "Bordeaux", colors: { primary: "#7E1F33", primaryDark: "#611827", secondary: "#E7A1AE" }, gradient: { enabled: true, from: "#7E1F33", to: "#B23A52", angle: 135 } },
    { id: "midnight", name: "Midnight Blue", colors: { primary: "#2B4C7E", primaryDark: "#203A61", secondary: "#9DB8E0" }, gradient: { enabled: false, from: "#2B4C7E", to: "#9DB8E0", angle: 135 } },
  ];
  return c;
}

export const config: ThemeConfig = build();
export const components = bloom.components;

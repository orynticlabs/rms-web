// Builds a Café Studio theme configuration from a compact spec: shared editable fields (brand,
// colours, fonts, gradient, contact, social, hours, menu) and per-section content fields, plus
// the theme's fixed layout choices. Layouts are section props that are NOT declared editable, so
// they're locked for customers.
import type { ThemeConfig, ThemeConfigField, ThemePalette, ThemeSectionInstance, ThemeSettings } from "@/themes";
import hearthConfig from "../cafe-hearth/theme.config.json";
import { ICON_NAMES } from "./icons";

export const photo = (id: string, w = 900) => `https://images.unsplash.com/photo-${id}?w=${w}&auto=format&fit=crop&q=75`;

/** Verified media-library photos (orycms/themes/theme.assets.ts). */
export const P = {
  cafeInterior: "1554118811-1e0d58224f24", cafeWide: "1521017432531-fbd92d768814", cafeIndustrial: "1555396273-367ea4eb4db5", cafeSign: "1501339847302-ac426a4a7cbb",
  restaurantDark: "1517248135467-4c7edcad34c4", terrace: "1559339352-11d035aa65de", fineDining: "1414235077428-338989a2e8c0", spreadTop: "1504674900247-0877df9cc836",
  coffeeCheers: "1495474472287-4d71bcdd2085", latteArt: "1509042239860-f550ce710b93", pourOver: "1442512595331-e89e73853f31", beans: "1447933601403-0c6688de566e",
  espresso: "1511920170033-f8396924c348", coffeeShop: "1453614512568-c4024d13c247", coffeeCups: "1561336313-0bd5e0b27ec8",
  frenchToast: "1484723091739-30a097e8f929", pancakes: "1567620905732-2d1ec7ab7445", buddhaBowl: "1512621776951-a57141f2eefd", salmonBowl: "1546069901-ba9599a7e63c",
  curry: "1585937421612-70a008356fbe", pizza: "1513104890138-7c749659a591", pizzaSlices: "1565299624946-b28f40a0ae38", burger: "1572802419224-296b0aeee0d9",
  steakFrites: "1600891964092-4316c288032e", pasta: "1473093295043-cdd812d0e601", doughnuts: "1551024601-bec78aea704b", gelato: "1497034825429-c343d7c6a68f",
  cakeChocolate: "1578985545062-69928b1d9587", cakeRaspberry: "1565958011703-44f9829ba187", cakeCoffee: "1571115177098-24ec42ed204d", pannaCotta: "1488477181946-6428a0291777",
  cupcakes: "1486427944299-d1955d23e34d", cookies: "1558961363-fa8fdf82db35", bread: "1509440159596-0249088772ff", croissants: "1555507036-ab1f4038808a",
  bakeryCounter: "1517433670267-08bbd4be890f", brownie: "1606313564200-e75d5e30476c",
  burgerClassic: "1568901346375-23c9450c58cd", burgerDouble: "1553979459-d2229ba7433b", burgerFresh: "1571091718767-18b5b1457add", burgerDark: "1586190848861-99aa4a171e90",
  burgerEgg: "1565299507177-b0ac66763828", burgerPulled: "1481070555726-e2fe8357725c",
  pizzaNeapolitan: "1574071318508-1cdbab80d002", pizzaSpinach: "1593560708920-61dd98c46a4e", pizzaOrange: "1604382354936-07c5d9983bd3",
  ramen: "1569718212165-3a8278d5f624", ramenBowl: "1617093727343-374698b1b08d", noodles: "1612929633738-8fe44f7ec841", noodlesChopsticks: "1585032226651-759b368d7246", shrimpPasta: "1563379926898-05f4575a45d8",
  teaBowl: "1571934811356-5cc061b6821f", teaGlass: "1594631252845-29fc4cc8cde9", teaCup: "1597318181409-cf64d0b5d8a2",
  paneerTikka: "1567188040759-fb8a883dc6d8", thali: "1546833999-b9f581a1996d", samosa: "1601050690597-df0568f70950", curryNaan: "1565557623262-b51c2513a641",
  shakes: "1505252585461-04db1eb84625", fruitBowl: "1490474418585-ba9bad8fd0ea", salad: "1540420773420-3366772f4999", partySpread: "1600891964599-f61ba0e24092", produce: "1606787366850-de6330128bfc",
  sundae: "1563805042-7684c019e1cb", cones: "1501443762994-82bd5dace89a", popsicles: "1488900128323-21503983a07e",
  ribs: "1529193591184-b1d58069ecdd", ribsBoard: "1544025162-d76694265947", skewers: "1555939594-58d7cb561ad1", steakSliced: "1558030006-450675393462", sandwich: "1528735602780-2552fd46c7af",
} as const;

export interface StudioMenuItem {
  name: string;
  category: string;
  description: string;
  price: number;
  image: string;
  diet: "Veg" | "Non-veg" | "Vegan";
  badge?: string;
  featured?: boolean;
}

type Layouts = {
  navbar: "classic" | "centered" | "bold" | "minimal";
  hero: "split" | "poster" | "centered" | "stacked" | "collage";
  menu: "cards" | "board" | "polaroid" | "list" | "tiles";
  story: "split" | "banner" | "numbers";
  highlights: "icons" | "strip";
  testimonials: "cards" | "quote";
  cta: "image" | "solid" | "split";
  footer: "columns" | "centered" | "big";
  gallery: "Mosaic" | "Grid";
};

export interface StudioThemeSpec {
  id: string;
  colors: ThemeSettings["colors"];
  fonts: { heading: string; body: string; accent?: string };
  fontOptions: { heading: string[]; body: string[]; accent?: string[] };
  radius: "Square" | "Rounded" | "Pill";
  brand: { name: string; logoText: string; tagline: string };
  contact: { phone: string; whatsapp: string; email: string; address: string };
  hours: { days: string; time: string }[];
  categories: string[];
  menu: StudioMenuItem[];
  layouts: Layouts;
  /** Order of the home page's middle sections (after the hero, before the banner). */
  homeOrder?: ("highlights" | "story" | "featured" | "reviews" | "gallery")[];
  copy: {
    navCta: string;
    hero: { eyebrow: string; heading: string; headingAccent?: string; subheading: string; primaryCta: string; secondaryCta: string; badge?: string; image: string; imageSecondary?: string; imageThird?: string };
    highlights: { eyebrow?: string; heading?: string; items: { icon: (typeof ICON_NAMES)[number]; title: string; text?: string }[] };
    story: { eyebrow: string; heading: string; body: string; image: string; imageSecondary?: string; stats?: { value: string; label: string }[] };
    featured: { eyebrow: string; heading: string; intro?: string };
    reviews: { eyebrow?: string; heading: string; items: { name: string; note?: string; quote: string }[] };
    gallery: { eyebrow?: string; heading: string; images: { image: string; caption: string }[] };
    cta: { heading: string; text: string; buttonLabel: string; image: string };
    footerBlurb: string;
    menuPage: { eyebrow: string; heading: string; subheading: string; image: string; intro?: string; cta: { heading: string; text: string; buttonLabel: string; image: string } };
    booking: { heading: string; subheading: string; image: string; formImage: string; intro: string; slots: string[]; maxGuests: number; note: string };
    galleryPage: { heading: string; subheading: string; image: string };
    visit: { heading: string; intro: string; image: string };
  };
  palettes: ThemePalette[];
}

const F = (path: string, label: string, type: ThemeConfigField["type"], group: string, extra: Partial<ThemeConfigField> = {}): ThemeConfigField => ({ path, label, type, group, ...extra });
const hearth = hearthConfig as unknown as ThemeConfig;

function fieldsFor(spec: StudioThemeSpec): ThemeConfigField[] {
  const colors: [string, string][] = [
    ["primary", "Primary (buttons, accents)"], ["primaryDark", "Primary hover"], ["secondary", "Highlight"], ["background", "Page background"],
    ["surface", "Panels"], ["foreground", "Text"], ["muted", "Secondary text"], ["dark", "Dark sections"],
  ];
  const menuField = structuredClone(hearth.fields.find((f) => f.path === "menu")!);
  menuField.itemFields = menuField.itemFields!.map((f) => (f.path === "category" ? { ...f, options: spec.categories } : f));
  return [
    F("brand.name", "Business name", "text", "Brand", { required: true, maxLength: 40 }),
    F("brand.logoText", "Logo initials", "text", "Brand", { required: true, maxLength: 4, description: "Shown when no logo image is set." }),
    F("brand.logoImage", "Logo image", "image", "Brand"),
    F("brand.tagline", "Tagline", "text", "Brand", { maxLength: 60 }),
    ...colors.map(([k, l]) => F(`colors.${k}`, l, "color", "Colours", { required: true })),
    F("gradient.enabled", "Use a gradient for buttons and highlights", "boolean", "Colours"),
    F("gradient.from", "Gradient start", "color", "Colours", { required: true }),
    F("gradient.to", "Gradient end", "color", "Colours", { required: true }),
    F("gradient.angle", "Gradient angle (°)", "number", "Colours", { required: true, min: 0, max: 360 }),
    F("typography.headingFont", "Heading font", "font", "Typography", { required: true, options: spec.fontOptions.heading }),
    F("typography.bodyFont", "Body font", "font", "Typography", { required: true, options: spec.fontOptions.body }),
    ...(spec.fonts.accent && spec.fontOptions.accent ? [F("typography.accentFont", "Script font", "font", "Typography", { required: true, options: spec.fontOptions.accent })] : []),
    F("buttons.radius", "Button shape", "select", "Buttons", { required: true, options: ["Square", "Rounded", "Pill"] }),
    F("contact.phone", "Phone", "text", "Contact", { required: true, maxLength: 24 }),
    F("contact.whatsapp", "WhatsApp number", "text", "Contact", { maxLength: 24 }),
    F("contact.email", "Email", "text", "Contact", { maxLength: 80 }),
    F("contact.address", "Address", "textarea", "Contact", { required: true, maxLength: 160 }),
    ...(["instagram", "facebook", "youtube", "x", "linkedin"] as const).map((k) => F(`social.${k}`, `${k === "x" ? "X (Twitter)" : k[0].toUpperCase() + k.slice(1)} link`, "url", "Contact", { maxLength: 200, placeholder: "https://" })),
    structuredClone(hearth.fields.find((f) => f.path === "hours")!),
    F("currency", "Currency symbol", "text", "Menu", { required: true, maxLength: 3 }),
    menuField,
  ];
}

const SECTION_FIELDS = (): ThemeConfig["sectionFields"] => ({
  navbar: [F("ctaLabel", "Button label", "text", "Content", { maxLength: 24, description: "Leave empty to hide." })],
  hero: [
    F("eyebrow", "Eyebrow", "text", "Content", { maxLength: 40 }),
    F("heading", "Heading", "text", "Content", { required: true, maxLength: 90 }),
    F("headingAccent", "Accent words", "text", "Content", { maxLength: 40, description: "Shown in the accent colour after the heading." }),
    F("subheading", "Description", "textarea", "Content", { maxLength: 220 }),
    F("badge", "Badge", "text", "Content", { maxLength: 30, description: "E.g. 4.8★ on Google. Leave empty to hide." }),
    F("primaryCta", "Primary button", "text", "Buttons", { maxLength: 24, description: "Opens the menu. Leave empty to hide." }),
    F("secondaryCta", "Secondary button", "text", "Buttons", { maxLength: 24, description: "Opens reservations. Leave empty to hide." }),
    F("image", "Main image", "image", "Media", { required: true }),
    F("imageSecondary", "Second image", "image", "Media"),
    F("imageThird", "Third image", "image", "Media"),
  ],
  highlights: [
    F("eyebrow", "Eyebrow", "text", "Content", { maxLength: 40 }),
    F("heading", "Heading", "text", "Content", { maxLength: 80 }),
    F("items", "Highlights", "list", "Content", {
      min: 1,
      max: 6,
      itemLabel: "title",
      itemFields: [
        F("icon", "Icon", "select", "Highlight", { required: true, options: [...ICON_NAMES] }),
        F("title", "Title", "text", "Highlight", { required: true, maxLength: 32 }),
        F("text", "Text", "textarea", "Highlight", { maxLength: 120 }),
      ],
    }),
  ],
  "menu-grid": [
    F("eyebrow", "Eyebrow", "text", "Content", { maxLength: 40 }),
    F("heading", "Heading", "text", "Content", { required: true, maxLength: 60 }),
    F("intro", "Intro", "textarea", "Content", { maxLength: 200 }),
    F("featuredOnly", "Only dishes marked 'Show on home page'", "boolean", "Items"),
    F("limit", "Maximum dishes", "number", "Items", { required: true, min: 1, max: 60 }),
    F("showCategories", "Show categories", "boolean", "Layout"),
    F("ctaLabel", "Button to full menu", "text", "Content", { maxLength: 24, description: "Leave empty to hide." }),
  ],
  story: [
    F("eyebrow", "Eyebrow", "text", "Content", { maxLength: 40 }),
    F("heading", "Heading", "text", "Content", { required: true, maxLength: 90 }),
    F("body", "Story", "textarea", "Content", { required: true, maxLength: 600 }),
    F("image", "Image", "image", "Media", { required: true }),
    F("imageSecondary", "Second image", "image", "Media"),
    F("stats", "Highlights", "list", "Content", {
      max: 4,
      itemLabel: "label",
      itemFields: [F("value", "Value", "text", "Highlight", { required: true, maxLength: 10 }), F("label", "Label", "text", "Highlight", { required: true, maxLength: 28 })],
    }),
  ],
  testimonials: [
    F("eyebrow", "Eyebrow", "text", "Content", { maxLength: 40 }),
    F("heading", "Heading", "text", "Content", { maxLength: 80 }),
    F("items", "Reviews", "list", "Content", {
      min: 1,
      max: 6,
      itemLabel: "name",
      itemFields: [F("name", "Name", "text", "Review", { required: true, maxLength: 40 }), F("note", "Detail", "text", "Review", { maxLength: 40 }), F("quote", "Quote", "textarea", "Review", { required: true, maxLength: 240 })],
    }),
  ],
  "cta-banner": [
    F("heading", "Heading", "text", "Content", { required: true, maxLength: 80 }),
    F("text", "Text", "textarea", "Content", { maxLength: 200 }),
    F("buttonLabel", "Button label", "text", "Content", { required: true, maxLength: 24 }),
    F("image", "Image", "image", "Media", { required: true }),
  ],
  "contact-footer": [F("blurb", "About line", "textarea", "Content", { maxLength: 160 }), F("showHours", "Show opening hours", "boolean", "Layout")],
  "gallery-grid": structuredClone(hearth.sectionFields!["gallery-grid"]!),
  "reservation-form": structuredClone(hearth.sectionFields!["reservation-form"]!),
  "opening-hours": structuredClone(hearth.sectionFields!["opening-hours"]!),
});

const S = (id: string, type: ThemeSectionInstance["type"], props: Record<string, unknown>): ThemeSectionInstance => ({ id, type, visible: true, props });

export function buildStudioTheme(spec: StudioThemeSpec): ThemeConfig {
  const { copy, layouts: L } = spec;
  const nav = () => S("nav", "navbar", { layout: L.navbar, ctaLabel: copy.navCta });
  const foot = () => S("footer", "contact-footer", { layout: L.footer, blurb: copy.footerBlurb, showHours: true });
  const compact = (eyebrow: string, heading: string, subheading: string, image: string) =>
    S("hero", "hero", { layout: "compact", eyebrow, heading, headingAccent: "", subheading, badge: "", primaryCta: "", secondaryCta: "", image, imageSecondary: "", imageThird: "" });
  const cta = (c: StudioThemeSpec["copy"]["cta"]) => S("cta", "cta-banner", { layout: L.cta, ...c });
  const middle: Record<NonNullable<StudioThemeSpec["homeOrder"]>[number], ThemeSectionInstance> = {
    highlights: S("highlights", "highlights", { layout: L.highlights, eyebrow: copy.highlights.eyebrow ?? "", heading: copy.highlights.heading ?? "", items: copy.highlights.items.map((i) => ({ text: "", ...i })) }),
    story: S("story", "story", { layout: L.story, imageSecondary: "", stats: [], ...copy.story }),
    featured: S("featured", "menu-grid", { layout: L.menu, intro: "", ...copy.featured, featuredOnly: true, limit: 6, showCategories: false, ctaLabel: "View full menu" }),
    reviews: S("reviews", "testimonials", { layout: L.testimonials, eyebrow: copy.reviews.eyebrow ?? "", heading: copy.reviews.heading, items: copy.reviews.items.map((i) => ({ note: "", ...i })) }),
    gallery: S("moments", "gallery-grid", { eyebrow: copy.gallery.eyebrow ?? "", heading: copy.gallery.heading, intro: "", layout: L.gallery, images: copy.gallery.images }),
  };
  const order = spec.homeOrder ?? ["highlights", "story", "featured", "reviews", "gallery"];

  const settings: ThemeSettings = {
    colors: spec.colors,
    typography: { headingFont: spec.fonts.heading, bodyFont: spec.fonts.body, ...(spec.fonts.accent ? { accentFont: spec.fonts.accent } : {}) },
    brand: { ...spec.brand, logoImage: "" },
    buttons: { radius: spec.radius },
    gradient: { enabled: false, from: spec.colors.primary, to: spec.colors.secondary ?? spec.colors.primary, angle: 135 },
    contact: spec.contact,
    social: { instagram: "", facebook: "", youtube: "", x: "", linkedin: "" },
    hours: spec.hours,
    currency: "₹",
    menu: spec.menu.map((m) => ({ badge: "", featured: false, ...m })),
  };

  return {
    themeId: spec.id,
    settings,
    fields: fieldsFor(spec),
    sectionFields: SECTION_FIELDS(),
    palettes: spec.palettes,
    pages: {
      home: {
        title: "Home",
        sections: [
          nav(),
          S("hero", "hero", { layout: L.hero, headingAccent: "", badge: "", imageSecondary: "", imageThird: "", ...copy.hero }),
          ...order.map((k) => middle[k]),
          cta(copy.cta),
          foot(),
        ],
      },
      menu: {
        title: "Menu",
        sections: [
          nav(),
          compact(copy.menuPage.eyebrow, copy.menuPage.heading, copy.menuPage.subheading, copy.menuPage.image),
          S("menu", "menu-grid", { layout: L.menu, eyebrow: "", heading: "Everything we serve", intro: copy.menuPage.intro ?? "Prices include taxes.", featuredOnly: false, limit: 60, showCategories: true, ctaLabel: "" }),
          cta(copy.menuPage.cta),
          foot(),
        ],
      },
      booking: {
        title: "Reservations",
        sections: [
          nav(),
          compact("Reservations", copy.booking.heading, copy.booking.subheading, copy.booking.image),
          S("reserve", "reservation-form", {
            eyebrow: "Book a table",
            heading: "Tell us when you're coming",
            intro: copy.booking.intro,
            image: copy.booking.formImage,
            slots: copy.booking.slots,
            maxGuests: copy.booking.maxGuests,
            submitLabel: "Request on WhatsApp",
            note: copy.booking.note,
          }),
          foot(),
        ],
      },
      gallery: {
        title: "Gallery",
        sections: [
          nav(),
          compact("Gallery", copy.galleryPage.heading, copy.galleryPage.subheading, copy.galleryPage.image),
          S("photos", "gallery-grid", { eyebrow: "", heading: copy.gallery.heading, intro: "", layout: "Grid", images: copy.gallery.images }),
          foot(),
        ],
      },
      contact: {
        title: "Visit us",
        sections: [
          nav(),
          S("visit", "opening-hours", { eyebrow: "Visit us", heading: copy.visit.heading, intro: copy.visit.intro, image: copy.visit.image, showDirections: true }),
          cta(copy.cta),
          foot(),
        ],
      },
    },
  };
}

export const STUDIO_SECTIONS = ["navbar", "hero", "highlights", "story", "menu-grid", "testimonials", "gallery-grid", "reservation-form", "opening-hours", "cta-banner", "contact-footer"] as const;

/** A palette preset. */
export const pal = (id: string, name: string, primary: string, primaryDark: string, secondary: string, gradient?: [string, string, number]): ThemePalette => ({
  id,
  name,
  colors: { primary, primaryDark, secondary },
  gradient: gradient ? { enabled: true, from: gradient[0], to: gradient[1], angle: gradient[2] } : { enabled: false, from: primary, to: secondary, angle: 135 },
});

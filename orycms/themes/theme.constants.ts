// Allowed values for the theme package contract. Adding a page or section type here is
// the first step to supporting it; a section also needs an approved component in a registry.

export const THEME_STATUSES = ["draft", "published", "archived"] as const;

export const THEME_CATEGORIES = [
  "Transportation & Rental",
  "Food & Hospitality",
  "Retail & E-commerce",
  "Healthcare & Wellness",
  "Education",
  "Real Estate",
  "Events & Travel",
  "Local Services",
  "Media & Publishing",
] as const;

export const PAGE_TYPES = ["home", "fleet", "menu", "about", "booking", "pricing", "gallery", "faq", "contact"] as const;

export const PAGE_LABELS: Record<(typeof PAGE_TYPES)[number], string> = {
  home: "Home",
  fleet: "Fleet / Catalogue",
  menu: "Menu",
  about: "About",
  booking: "Booking",
  pricing: "Pricing",
  gallery: "Gallery",
  faq: "FAQ",
  contact: "Contact",
};

export const SECTION_TYPES = [
  "navbar",
  "hero",
  "booking-search",
  "featured-vehicles",
  "benefits",
  "testimonials",
  "cta-banner",
  "contact-footer",
  "menu-grid",
  "reservation-form",
  "story",
  "gallery-grid",
  "opening-hours",
  "highlights",
] as const;

export const SECTION_LABELS: Record<(typeof SECTION_TYPES)[number], string> = {
  navbar: "Navigation",
  hero: "Hero",
  "booking-search": "Booking search",
  "featured-vehicles": "Featured vehicles",
  benefits: "Benefits / trust",
  testimonials: "Testimonials",
  "cta-banner": "Call-to-action banner",
  "contact-footer": "Contact & footer",
  "menu-grid": "Menu grid",
  "reservation-form": "Reservation form",
  story: "Our story",
  "gallery-grid": "Photo gallery",
  "opening-hours": "Opening hours & location",
  highlights: "Highlights",
};

/** Renderer contract versions this OryCMS build can render. */
export const SUPPORTED_RENDERER = { name: "orycms-react-theme", versions: ["1"] } as const;

export const THEME_ID_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const SEMVER_RE = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/;

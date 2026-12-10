// Daily Grind: Café Studio theme (coffee). Layouts, fonts, colours and content are fixed
// here by the theme; customers edit only the declared fields.
import type { ThemeManifest } from "@/themes";
import manifestJson from "./manifest.json";
import { buildStudioTheme, type StudioThemeSpec } from "../_studio/build";
import { studioComponents } from "../_studio";

export const manifest = manifestJson as unknown as ThemeManifest;

const spec: StudioThemeSpec = {
  "id": "daily-grind",
  "colors": {
    "primary": "#1F1F1F",
    "primaryDark": "#000000",
    "secondary": "#C08A54",
    "background": "#FAFAF7",
    "surface": "#EFEDE8",
    "foreground": "#141414",
    "muted": "#5E5B55",
    "dark": "#141414"
  },
  "fonts": {
    "heading": "Space Grotesk",
    "body": "Inter"
  },
  "fontOptions": {
    "heading": [
      "Space Grotesk",
      "Syne",
      "Sora",
      "Inter",
      "Libre Baskerville"
    ],
    "body": [
      "Inter",
      "Space Grotesk",
      "DM Sans",
      "IBM Plex Mono",
      "Jost"
    ]
  },
  "radius": "Square",
  "brand": {
    "name": "Daily Grind",
    "logoText": "DG",
    "tagline": "Specialty coffee roasters"
  },
  "contact": {
    "phone": "+91 98200 44112",
    "whatsapp": "+91 98200 44112",
    "email": "coffee@dailygrind.in",
    "address": "12 Lower Parel, Mumbai 400013"
  },
  "hours": [
    {
      "days": "Mon – Fri",
      "time": "7:30 AM – 7:00 PM"
    },
    {
      "days": "Sat – Sun",
      "time": "8:30 AM – 6:00 PM"
    }
  ],
  "categories": [
    "Espresso",
    "Filter",
    "Food"
  ],
  "menu": [
    {
      "name": "Espresso",
      "category": "Espresso",
      "description": "Single origin, rotating weekly.",
      "price": 160,
      "image": "https://images.unsplash.com/photo-1511920170033-f8396924c348?w=900&auto=format&fit=crop&q=75",
      "diet": "Vegan",
      "badge": "",
      "featured": true
    },
    {
      "name": "Flat White",
      "category": "Espresso",
      "description": "Double ristretto, silky milk.",
      "price": 220,
      "image": "https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=900&auto=format&fit=crop&q=75",
      "diet": "Veg",
      "badge": "Bestseller",
      "featured": true
    },
    {
      "name": "Cappuccino",
      "category": "Espresso",
      "description": "Classic, 6 oz.",
      "price": 210,
      "image": "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=900&auto=format&fit=crop&q=75",
      "diet": "Veg",
      "badge": "",
      "featured": true
    },
    {
      "name": "V60 Pour-over",
      "category": "Filter",
      "description": "Hand-brewed, tasting notes on the board.",
      "price": 260,
      "image": "https://images.unsplash.com/photo-1442512595331-e89e73853f31?w=900&auto=format&fit=crop&q=75",
      "diet": "Vegan",
      "badge": "",
      "featured": true
    },
    {
      "name": "Cold Brew",
      "category": "Filter",
      "description": "18-hour steep, served over ice.",
      "price": 240,
      "image": "https://images.unsplash.com/photo-1561336313-0bd5e0b27ec8?w=900&auto=format&fit=crop&q=75",
      "diet": "Vegan",
      "badge": "",
      "featured": true
    },
    {
      "name": "Almond Croissant",
      "category": "Food",
      "description": "Twice-baked, frangipane.",
      "price": 230,
      "image": "https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=900&auto=format&fit=crop&q=75",
      "diet": "Veg",
      "badge": "",
      "featured": true
    },
    {
      "name": "Banana Bread",
      "category": "Food",
      "description": "Brown butter, walnuts.",
      "price": 180,
      "image": "https://images.unsplash.com/photo-1509440159596-0249088772ff?w=900&auto=format&fit=crop&q=75",
      "diet": "Veg",
      "badge": "",
      "featured": false
    }
  ],
  "layouts": {
    "navbar": "minimal",
    "hero": "split",
    "menu": "list",
    "story": "banner",
    "highlights": "icons",
    "testimonials": "quote",
    "cta": "split",
    "footer": "columns",
    "gallery": "Grid"
  },
  "copy": {
    "navCta": "",
    "hero": {
      "eyebrow": "Roasted in small batches",
      "heading": "Good coffee.",
      "headingAccent": "Every day.",
      "subheading": "Single-origin beans, roasted on site every Monday and brewed with care. Sit in, take away, or grab a bag for home.",
      "primaryCta": "See the menu",
      "secondaryCta": "Book a table",
      "badge": "",
      "image": "https://images.unsplash.com/photo-1511920170033-f8396924c348?w=1200&auto=format&fit=crop&q=75"
    },
    "highlights": {
      "eyebrow": "The details",
      "heading": "Obsessive about coffee",
      "items": [
        {
          "icon": "coffee",
          "title": "Roasted weekly",
          "text": "Fresh beans, never older than 3 weeks."
        },
        {
          "icon": "sprout",
          "title": "Direct trade",
          "text": "We buy straight from Indian estates."
        },
        {
          "icon": "award",
          "title": "Trained baristas",
          "text": "Dialled in every morning."
        },
        {
          "icon": "gift",
          "title": "Beans to go",
          "text": "250 g bags, ground to order."
        }
      ]
    },
    "story": {
      "eyebrow": "About",
      "heading": "From the estate to your cup",
      "body": "We work directly with growers in Chikmagalur and Araku, roast in small batches on site and brew every cup to a recipe. It's coffee, taken seriously, served simply.",
      "image": "https://images.unsplash.com/photo-1453614512568-c4024d13c247?w=1600&auto=format&fit=crop&q=75"
    },
    "featured": {
      "eyebrow": "On the bar",
      "heading": "Today's menu"
    },
    "reviews": {
      "heading": "Reviews",
      "items": [
        {
          "name": "Tara V.",
          "note": "Daily regular",
          "quote": "The most consistent flat white in Mumbai. Quiet, calm, perfect for work."
        },
        {
          "name": "Siddharth N.",
          "note": "Coffee nerd",
          "quote": "Their V60 of the week is always a little adventure."
        }
      ]
    },
    "gallery": {
      "heading": "The bar",
      "images": [
        {
          "image": "https://images.unsplash.com/photo-1453614512568-c4024d13c247?w=1200&auto=format&fit=crop&q=75",
          "caption": "The bar"
        },
        {
          "image": "https://images.unsplash.com/photo-1511920170033-f8396924c348?w=1200&auto=format&fit=crop&q=75",
          "caption": "Espresso"
        },
        {
          "image": "https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=1200&auto=format&fit=crop&q=75",
          "caption": "Flat white"
        },
        {
          "image": "https://images.unsplash.com/photo-1442512595331-e89e73853f31?w=1200&auto=format&fit=crop&q=75",
          "caption": "Pour-over"
        },
        {
          "image": "https://images.unsplash.com/photo-1447933601403-0c6688de566e?w=1200&auto=format&fit=crop&q=75",
          "caption": "Fresh roast"
        },
        {
          "image": "https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=1200&auto=format&fit=crop&q=75",
          "caption": "Pastries"
        }
      ]
    },
    "cta": {
      "heading": "Coffee for your office",
      "text": "Beans subscription and brew equipment for teams.",
      "buttonLabel": "Get in touch",
      "image": "https://images.unsplash.com/photo-1447933601403-0c6688de566e?w=1600&auto=format&fit=crop&q=75"
    },
    "footerBlurb": "Specialty coffee, roasted on site every week. Simple food, good music, no rush.",
    "menuPage": {
      "eyebrow": "Menu",
      "heading": "Coffee & food",
      "subheading": "Oat, almond and soy milk available at no extra cost.",
      "image": "https://images.unsplash.com/photo-1453614512568-c4024d13c247?w=1600&auto=format&fit=crop&q=75",
      "cta": {
        "heading": "Take the beans home",
        "text": "Fresh 250 g bags, ground for your brewer.",
        "buttonLabel": "Reserve a bag",
        "image": "https://images.unsplash.com/photo-1447933601403-0c6688de566e?w=1600&auto=format&fit=crop&q=75"
      }
    },
    "booking": {
      "heading": "Reserve a table",
      "subheading": "Send a request in under a minute; we confirm on WhatsApp.",
      "image": "https://images.unsplash.com/photo-1453614512568-c4024d13c247?w=1600&auto=format&fit=crop&q=75",
      "formImage": "https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=1200&auto=format&fit=crop&q=75",
      "intro": "Choose a date, time and party size. Your request opens in WhatsApp so you can send it straight to us.",
      "slots": [
        "8:00 AM",
        "10:00 AM",
        "12:00 PM",
        "2:00 PM",
        "4:00 PM"
      ],
      "maxGuests": 6,
      "note": "Laptop-friendly tables at the back."
    },
    "galleryPage": {
      "heading": "Coffee, slowly",
      "subheading": "Inside the roastery café.",
      "image": "https://images.unsplash.com/photo-1511920170033-f8396924c348?w=1600&auto=format&fit=crop&q=75"
    },
    "visit": {
      "heading": "Visit the roastery",
      "intro": "Ground floor, Lower Parel. Look for the roaster in the window.",
      "image": "https://images.unsplash.com/photo-1453614512568-c4024d13c247?w=1200&auto=format&fit=crop&q=75"
    }
  },
  "palettes": [
    {
      "id": "mono",
      "name": "Monochrome",
      "colors": {
        "primary": "#1F1F1F",
        "primaryDark": "#000000",
        "secondary": "#C08A54"
      },
      "gradient": {
        "enabled": false,
        "from": "#1F1F1F",
        "to": "#C08A54",
        "angle": 135
      }
    },
    {
      "id": "latte",
      "name": "Latte",
      "colors": {
        "primary": "#7C5A3A",
        "primaryDark": "#5E432A",
        "secondary": "#E9D5B7"
      },
      "gradient": {
        "enabled": false,
        "from": "#7C5A3A",
        "to": "#E9D5B7",
        "angle": 135
      }
    },
    {
      "id": "matcha",
      "name": "Matcha",
      "colors": {
        "primary": "#3F6212",
        "primaryDark": "#365314",
        "secondary": "#D9F99D"
      },
      "gradient": {
        "enabled": false,
        "from": "#3F6212",
        "to": "#D9F99D",
        "angle": 135
      }
    },
    {
      "id": "roast",
      "name": "Dark Roast",
      "colors": {
        "primary": "#3B2A20",
        "primaryDark": "#241911",
        "secondary": "#D4A373"
      },
      "gradient": {
        "enabled": true,
        "from": "#3B2A20",
        "to": "#7C5A3A",
        "angle": 135
      }
    },
    {
      "id": "blue-bottle",
      "name": "Blue",
      "colors": {
        "primary": "#1E3A8A",
        "primaryDark": "#172554",
        "secondary": "#93C5FD"
      },
      "gradient": {
        "enabled": false,
        "from": "#1E3A8A",
        "to": "#93C5FD",
        "angle": 135
      }
    },
    {
      "id": "ember",
      "name": "Ember",
      "colors": {
        "primary": "#9A3412",
        "primaryDark": "#7C2D12",
        "secondary": "#FDBA74"
      },
      "gradient": {
        "enabled": true,
        "from": "#7C2D12",
        "to": "#C2410C",
        "angle": 135
      }
    }
  ],
  "homeOrder": [
    "featured",
    "highlights",
    "story",
    "reviews",
    "gallery"
  ]
};

export const config = buildStudioTheme(spec);
export const components = studioComponents;

// Wok Street: Café Studio theme (asian). Layouts, fonts, colours and content are fixed
// here by the theme; customers edit only the declared fields.
import type { ThemeManifest } from "@/themes";
import manifestJson from "./manifest.json";
import { buildStudioTheme, type StudioThemeSpec } from "../_studio/build";
import { studioComponents } from "../_studio";

export const manifest = manifestJson as unknown as ThemeManifest;

const spec: StudioThemeSpec = {
  "id": "wok-street",
  "colors": {
    "primary": "#E11D48",
    "primaryDark": "#BE123C",
    "secondary": "#FACC15",
    "background": "#111015",
    "surface": "#1C1A22",
    "foreground": "#F5F5F5",
    "muted": "#A1A1AA",
    "dark": "#050507"
  },
  "fonts": {
    "heading": "Bebas Neue",
    "body": "Sora"
  },
  "fontOptions": {
    "heading": [
      "Bebas Neue",
      "Anton",
      "Teko",
      "Oswald",
      "Syne"
    ],
    "body": [
      "Sora",
      "Inter",
      "Rubik",
      "Space Grotesk",
      "DM Sans"
    ]
  },
  "radius": "Square",
  "brand": {
    "name": "Wok Street",
    "logoText": "WS",
    "tagline": "Noodles · Ramen · Wok"
  },
  "contact": {
    "phone": "+91 98300 77889",
    "whatsapp": "+91 98300 77889",
    "email": "slurp@wokstreet.in",
    "address": "Park Street, Kolkata 700016"
  },
  "hours": [
    {
      "days": "Mon – Sun",
      "time": "12:00 PM – 12:00 AM"
    }
  ],
  "categories": [
    "Ramen",
    "Wok Noodles",
    "Small Plates",
    "Drinks"
  ],
  "menu": [
    {
      "name": "Tonkotsu-style Ramen",
      "category": "Ramen",
      "description": "Rich broth, soft egg, chashu, spring onion.",
      "price": 495,
      "image": "https://images.unsplash.com/photo-1569718212165-3a8278d5f624?w=900&auto=format&fit=crop&q=75",
      "diet": "Non-veg",
      "badge": "Bestseller",
      "featured": true
    },
    {
      "name": "Spicy Miso Ramen",
      "category": "Ramen",
      "description": "Miso-chilli broth, tofu, corn, greens.",
      "price": 425,
      "image": "https://images.unsplash.com/photo-1617093727343-374698b1b08d?w=900&auto=format&fit=crop&q=75",
      "diet": "Veg",
      "badge": "Spicy",
      "featured": true
    },
    {
      "name": "Hakka Noodles",
      "category": "Wok Noodles",
      "description": "Wok-tossed with veggies and soy.",
      "price": 265,
      "image": "https://images.unsplash.com/photo-1612929633738-8fe44f7ec841?w=900&auto=format&fit=crop&q=75",
      "diet": "Veg",
      "badge": "",
      "featured": true
    },
    {
      "name": "Chilli Garlic Noodles",
      "category": "Wok Noodles",
      "description": "Burnt garlic, red chilli, scallions.",
      "price": 295,
      "image": "https://images.unsplash.com/photo-1585032226651-759b368d7246?w=900&auto=format&fit=crop&q=75",
      "diet": "Veg",
      "badge": "",
      "featured": true
    },
    {
      "name": "Prawn Wok Spaghetti",
      "category": "Wok Noodles",
      "description": "Prawns, chilli, garlic, cherry tomato.",
      "price": 445,
      "image": "https://images.unsplash.com/photo-1563379926898-05f4575a45d8?w=900&auto=format&fit=crop&q=75",
      "diet": "Non-veg",
      "badge": "",
      "featured": true
    },
    {
      "name": "Chicken Skewers",
      "category": "Small Plates",
      "description": "Teriyaki-glazed, sesame.",
      "price": 325,
      "image": "https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=900&auto=format&fit=crop&q=75",
      "diet": "Non-veg",
      "badge": "",
      "featured": true
    },
    {
      "name": "Veg Spring Bowl",
      "category": "Small Plates",
      "description": "Crunchy salad, peanut dressing.",
      "price": 245,
      "image": "https://images.unsplash.com/photo-1540420773420-3366772f4999?w=900&auto=format&fit=crop&q=75",
      "diet": "Vegan",
      "badge": "",
      "featured": false
    },
    {
      "name": "Iced Thai Tea",
      "category": "Drinks",
      "description": "Sweet, creamy and ice-cold.",
      "price": 165,
      "image": "https://images.unsplash.com/photo-1505252585461-04db1eb84625?w=900&auto=format&fit=crop&q=75",
      "diet": "Veg",
      "badge": "",
      "featured": false
    }
  ],
  "layouts": {
    "navbar": "bold",
    "hero": "centered",
    "menu": "tiles",
    "story": "numbers",
    "highlights": "icons",
    "testimonials": "cards",
    "cta": "solid",
    "footer": "big",
    "gallery": "Grid"
  },
  "copy": {
    "navCta": "Order now",
    "hero": {
      "eyebrow": "Slurp responsibly",
      "heading": "Fire, wok and",
      "headingAccent": "noodles.",
      "subheading": "Hand-pulled noodles, 12-hour ramen broth and wok-hei you can taste. Dine in under the neon or order to your door.",
      "primaryCta": "See the menu",
      "secondaryCta": "Book a table",
      "badge": "Open till midnight",
      "image": "https://images.unsplash.com/photo-1569718212165-3a8278d5f624?w=1600&auto=format&fit=crop&q=75"
    },
    "highlights": {
      "eyebrow": "The Wok Street way",
      "heading": "Big flavour, fast",
      "items": [
        {
          "icon": "flame",
          "title": "Real wok-hei",
          "text": "Tossed over a roaring flame."
        },
        {
          "icon": "soup",
          "title": "12-hour broth",
          "text": "Slow-simmered every single day."
        },
        {
          "icon": "timer",
          "title": "Ready in 10",
          "text": "Fast lunch, no compromise."
        },
        {
          "icon": "delivery",
          "title": "Delivered hot",
          "text": "Sealed bowls that travel well."
        }
      ]
    },
    "story": {
      "eyebrow": "By the bowl",
      "heading": "Street-food spirit, serious noodles",
      "body": "Inspired by late-night noodle stalls across Asia, Wok Street is loud, fast and full of flavour. We pull noodles daily and keep the woks fired till midnight.",
      "image": "https://images.unsplash.com/photo-1585032226651-759b368d7246?w=1200&auto=format&fit=crop&q=75",
      "stats": [
        {
          "value": "12 hr",
          "label": "Broth simmer"
        },
        {
          "value": "800+",
          "label": "Bowls a day"
        },
        {
          "value": "4.8★",
          "label": "Rating"
        },
        {
          "value": "24",
          "label": "Dishes"
        }
      ]
    },
    "featured": {
      "eyebrow": "Hot right now",
      "heading": "Bowls everyone orders"
    },
    "reviews": {
      "heading": "Slurp-worthy reviews",
      "items": [
        {
          "name": "Arjun B.",
          "note": "Late dinner",
          "quote": "The tonkotsu-style ramen is rich and comforting. Perfect after a long day."
        },
        {
          "name": "Priya S.",
          "note": "Lunch",
          "quote": "Chilli garlic noodles are addictive. Super fast service too."
        },
        {
          "name": "Dev M.",
          "note": "Delivery",
          "quote": "Arrived hot and the broth was separate so nothing got soggy."
        }
      ]
    },
    "gallery": {
      "heading": "From the wok",
      "images": [
        {
          "image": "https://images.unsplash.com/photo-1569718212165-3a8278d5f624?w=1200&auto=format&fit=crop&q=75",
          "caption": "Ramen"
        },
        {
          "image": "https://images.unsplash.com/photo-1612929633738-8fe44f7ec841?w=1200&auto=format&fit=crop&q=75",
          "caption": "Hakka noodles"
        },
        {
          "image": "https://images.unsplash.com/photo-1617093727343-374698b1b08d?w=1200&auto=format&fit=crop&q=75",
          "caption": "Spicy miso"
        },
        {
          "image": "https://images.unsplash.com/photo-1585032226651-759b368d7246?w=1200&auto=format&fit=crop&q=75",
          "caption": "Chilli garlic"
        },
        {
          "image": "https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=1200&auto=format&fit=crop&q=75",
          "caption": "Skewers"
        },
        {
          "image": "https://images.unsplash.com/photo-1563379926898-05f4575a45d8?w=1200&auto=format&fit=crop&q=75",
          "caption": "Prawn wok"
        }
      ]
    },
    "cta": {
      "heading": "Noodle cravings at midnight?",
      "text": "We deliver till 12. Order on WhatsApp.",
      "buttonLabel": "Order on WhatsApp",
      "image": "https://images.unsplash.com/photo-1569718212165-3a8278d5f624?w=1600&auto=format&fit=crop&q=75"
    },
    "footerBlurb": "Ramen, wok noodles and small plates under the neon, till midnight every day.",
    "menuPage": {
      "eyebrow": "Menu",
      "heading": "Ramen, wok & more",
      "subheading": "Spice levels 1–5. Tell us your heat.",
      "image": "https://images.unsplash.com/photo-1612929633738-8fe44f7ec841?w=1600&auto=format&fit=crop&q=75",
      "cta": {
        "heading": "Feeding the office?",
        "text": "Noodle boxes for teams, delivered at lunch.",
        "buttonLabel": "Order for a team",
        "image": "https://images.unsplash.com/photo-1585032226651-759b368d7246?w=1600&auto=format&fit=crop&q=75"
      }
    },
    "booking": {
      "heading": "Grab a seat at the counter",
      "subheading": "Send a request in under a minute; we confirm on WhatsApp.",
      "image": "https://images.unsplash.com/photo-1617093727343-374698b1b08d?w=1600&auto=format&fit=crop&q=75",
      "formImage": "https://images.unsplash.com/photo-1569718212165-3a8278d5f624?w=1200&auto=format&fit=crop&q=75",
      "intro": "Choose a date, time and party size. Your request opens in WhatsApp so you can send it straight to us.",
      "slots": [
        "12:00 PM",
        "1:30 PM",
        "7:00 PM",
        "8:30 PM",
        "10:00 PM",
        "11:00 PM"
      ],
      "maxGuests": 8,
      "note": "Tables are held for 15 minutes. For bigger groups, please call us."
    },
    "galleryPage": {
      "heading": "Neon & noodles",
      "subheading": "Life on Wok Street.",
      "image": "https://images.unsplash.com/photo-1569718212165-3a8278d5f624?w=1600&auto=format&fit=crop&q=75"
    },
    "visit": {
      "heading": "Find the neon sign",
      "intro": "On Park Street, next to the music store.",
      "image": "https://images.unsplash.com/photo-1612929633738-8fe44f7ec841?w=1200&auto=format&fit=crop&q=75"
    }
  },
  "palettes": [
    {
      "id": "neon-red",
      "name": "Neon Red",
      "colors": {
        "primary": "#E11D48",
        "primaryDark": "#BE123C",
        "secondary": "#FACC15"
      },
      "gradient": {
        "enabled": false,
        "from": "#E11D48",
        "to": "#FACC15",
        "angle": 135
      }
    },
    {
      "id": "tokyo",
      "name": "Tokyo Night",
      "colors": {
        "primary": "#7C3AED",
        "primaryDark": "#6D28D9",
        "secondary": "#22D3EE"
      },
      "gradient": {
        "enabled": true,
        "from": "#7C3AED",
        "to": "#DB2777",
        "angle": 120
      }
    },
    {
      "id": "chilli",
      "name": "Chilli Oil",
      "colors": {
        "primary": "#DC2626",
        "primaryDark": "#B91C1C",
        "secondary": "#F97316"
      },
      "gradient": {
        "enabled": true,
        "from": "#DC2626",
        "to": "#EA580C",
        "angle": 135
      }
    },
    {
      "id": "jade",
      "name": "Jade",
      "colors": {
        "primary": "#059669",
        "primaryDark": "#047857",
        "secondary": "#FDE047"
      },
      "gradient": {
        "enabled": false,
        "from": "#059669",
        "to": "#FDE047",
        "angle": 135
      }
    },
    {
      "id": "electric",
      "name": "Electric",
      "colors": {
        "primary": "#2563EB",
        "primaryDark": "#1D4ED8",
        "secondary": "#22D3EE"
      },
      "gradient": {
        "enabled": true,
        "from": "#2563EB",
        "to": "#06B6D4",
        "angle": 135
      }
    },
    {
      "id": "gold",
      "name": "Lucky Gold",
      "colors": {
        "primary": "#B45309",
        "primaryDark": "#92400E",
        "secondary": "#FDE047"
      },
      "gradient": {
        "enabled": false,
        "from": "#B45309",
        "to": "#FDE047",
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

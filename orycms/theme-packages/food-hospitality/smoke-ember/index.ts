// Smoke & Ember: Café Studio theme (bbq). Layouts, fonts, colours and content are fixed
// here by the theme; customers edit only the declared fields.
import type { ThemeManifest } from "@/themes";
import manifestJson from "./manifest.json";
import { buildStudioTheme, type StudioThemeSpec } from "../_studio/build";
import { studioComponents } from "../_studio";

export const manifest = manifestJson as unknown as ThemeManifest;

const spec: StudioThemeSpec = {
  "id": "smoke-ember",
  "colors": {
    "primary": "#C2410C",
    "primaryDark": "#9A3412",
    "secondary": "#FBBF24",
    "background": "#17120F",
    "surface": "#221B17",
    "foreground": "#F4EDE6",
    "muted": "#B3A79C",
    "dark": "#0D0A08"
  },
  "fonts": {
    "heading": "Oswald",
    "body": "Rubik"
  },
  "fontOptions": {
    "heading": [
      "Oswald",
      "Anton",
      "Bebas Neue",
      "Teko",
      "Archivo Black"
    ],
    "body": [
      "Rubik",
      "Inter",
      "Sora",
      "DM Sans",
      "Josefin Sans"
    ]
  },
  "radius": "Square",
  "brand": {
    "name": "Smoke & Ember",
    "logoText": "S&E",
    "tagline": "Smokehouse · Grill · Bar"
  },
  "contact": {
    "phone": "+91 98990 11445",
    "whatsapp": "+91 98990 11445",
    "email": "fire@smokeandember.in",
    "address": "Cyber Hub, DLF Phase 2, Gurugram 122002"
  },
  "hours": [
    {
      "days": "Mon – Sun",
      "time": "12:00 PM – 1:00 AM"
    }
  ],
  "categories": [
    "Smoked",
    "Grill",
    "Sides",
    "Drinks"
  ],
  "menu": [
    {
      "name": "Smoked Pork Ribs",
      "category": "Smoked",
      "description": "8-hour hickory smoke, house BBQ glaze.",
      "price": 895,
      "image": "https://images.unsplash.com/photo-1529193591184-b1d58069ecdd?w=900&auto=format&fit=crop&q=75",
      "diet": "Non-veg",
      "badge": "Signature",
      "featured": true
    },
    {
      "name": "Ribs Platter for 2",
      "category": "Smoked",
      "description": "Full rack, slaw, fries, pickles.",
      "price": 1495,
      "image": "https://images.unsplash.com/photo-1544025162-d76694265947?w=900&auto=format&fit=crop&q=75",
      "diet": "Non-veg",
      "badge": "Sharing",
      "featured": true
    },
    {
      "name": "Chicken Tikka Skewers",
      "category": "Grill",
      "description": "Charcoal-grilled, mint chutney.",
      "price": 495,
      "image": "https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=900&auto=format&fit=crop&q=75",
      "diet": "Non-veg",
      "badge": "",
      "featured": true
    },
    {
      "name": "Peppercorn Steak",
      "category": "Grill",
      "description": "Grilled tenderloin, peppercorn jus.",
      "price": 1195,
      "image": "https://images.unsplash.com/photo-1558030006-450675393462?w=900&auto=format&fit=crop&q=75",
      "diet": "Non-veg",
      "badge": "",
      "featured": true
    },
    {
      "name": "Smoked Paneer Steak",
      "category": "Grill",
      "description": "Charred paneer, chimichurri.",
      "price": 545,
      "image": "https://images.unsplash.com/photo-1567188040759-fb8a883dc6d8?w=900&auto=format&fit=crop&q=75",
      "diet": "Veg",
      "badge": "",
      "featured": true
    },
    {
      "name": "Pulled BBQ Burger",
      "category": "Grill",
      "description": "Slow-smoked pulled meat, slaw.",
      "price": 545,
      "image": "https://images.unsplash.com/photo-1481070555726-e2fe8357725c?w=900&auto=format&fit=crop&q=75",
      "diet": "Non-veg",
      "badge": "",
      "featured": true
    },
    {
      "name": "Hand-cut Fries",
      "category": "Sides",
      "description": "Smoked salt, aioli.",
      "price": 245,
      "image": "https://images.unsplash.com/photo-1600891964092-4316c288032e?w=900&auto=format&fit=crop&q=75",
      "diet": "Veg",
      "badge": "",
      "featured": false
    },
    {
      "name": "Grilled Cheese Toastie",
      "category": "Sides",
      "description": "Three cheeses, sourdough.",
      "price": 295,
      "image": "https://images.unsplash.com/photo-1528735602780-2552fd46c7af?w=900&auto=format&fit=crop&q=75",
      "diet": "Veg",
      "badge": "",
      "featured": false
    }
  ],
  "layouts": {
    "navbar": "bold",
    "hero": "poster",
    "menu": "board",
    "story": "split",
    "highlights": "strip",
    "testimonials": "cards",
    "cta": "image",
    "footer": "big",
    "gallery": "Mosaic"
  },
  "copy": {
    "navCta": "Book a table",
    "hero": {
      "eyebrow": "Low and slow since 2017",
      "heading": "Smoke.",
      "headingAccent": "Fire. Flavour.",
      "subheading": "Ribs smoked for eight hours over hickory, steaks off a roaring charcoal grill and cold drinks till late.",
      "primaryCta": "See the menu",
      "secondaryCta": "Book a table",
      "badge": "8-hour smoked ribs",
      "image": "https://images.unsplash.com/photo-1529193591184-b1d58069ecdd?w=1600&auto=format&fit=crop&q=75"
    },
    "highlights": {
      "items": [
        {
          "icon": "flame",
          "title": "Hickory smoked"
        },
        {
          "icon": "beef",
          "title": "Charcoal grill"
        },
        {
          "icon": "cocktail",
          "title": "Craft bar"
        },
        {
          "icon": "music",
          "title": "Live music Fridays"
        }
      ]
    },
    "story": {
      "eyebrow": "The pit",
      "heading": "Patience is our secret ingredient",
      "body": "Our pitmasters fire the smoker at 5 AM every day. Ribs go in low and slow for eight hours, brisket for twelve. When it's gone, it's gone, so come early.",
      "image": "https://images.unsplash.com/photo-1544025162-d76694265947?w=1200&auto=format&fit=crop&q=75",
      "imageSecondary": "https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=900&auto=format&fit=crop&q=75",
      "stats": [
        {
          "value": "8 hr",
          "label": "Rib smoke"
        },
        {
          "value": "12 hr",
          "label": "Brisket"
        }
      ]
    },
    "featured": {
      "eyebrow": "Off the pit",
      "heading": "Pitmaster's picks"
    },
    "reviews": {
      "heading": "Fire reviews",
      "items": [
        {
          "name": "Rohit C.",
          "note": "Dinner",
          "quote": "Fall-off-the-bone ribs. The smoke ring is legit."
        },
        {
          "name": "Meghna A.",
          "note": "Team party",
          "quote": "We booked the long table for 20. Platters, cocktails, great vibe."
        },
        {
          "name": "Arvind S.",
          "note": "Live music night",
          "quote": "Steak was cooked perfectly and the band was great."
        }
      ]
    },
    "gallery": {
      "heading": "From the pit",
      "images": [
        {
          "image": "https://images.unsplash.com/photo-1529193591184-b1d58069ecdd?w=1200&auto=format&fit=crop&q=75",
          "caption": "Smoked ribs"
        },
        {
          "image": "https://images.unsplash.com/photo-1544025162-d76694265947?w=1200&auto=format&fit=crop&q=75",
          "caption": "Ribs platter"
        },
        {
          "image": "https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=1200&auto=format&fit=crop&q=75",
          "caption": "Skewers"
        },
        {
          "image": "https://images.unsplash.com/photo-1558030006-450675393462?w=1200&auto=format&fit=crop&q=75",
          "caption": "Steak"
        },
        {
          "image": "https://images.unsplash.com/photo-1481070555726-e2fe8357725c?w=1200&auto=format&fit=crop&q=75",
          "caption": "Pulled burger"
        }
      ]
    },
    "cta": {
      "heading": "Big group? Big platters.",
      "text": "Long tables and sharing platters for 10 to 40 guests.",
      "buttonLabel": "Book a group",
      "image": "https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=1600&auto=format&fit=crop&q=75"
    },
    "footerBlurb": "Hickory-smoked ribs, charcoal grills and a craft bar, open till 1 AM.",
    "menuPage": {
      "eyebrow": "Menu",
      "heading": "Smoked, grilled & poured",
      "subheading": "Smoked meats sell out daily; come early for ribs.",
      "image": "https://images.unsplash.com/photo-1544025162-d76694265947?w=1600&auto=format&fit=crop&q=75",
      "cta": {
        "heading": "Private pit parties",
        "text": "Takeover the terrace with a custom BBQ menu.",
        "buttonLabel": "Enquire",
        "image": "https://images.unsplash.com/photo-1558030006-450675393462?w=1600&auto=format&fit=crop&q=75"
      }
    },
    "booking": {
      "heading": "Book your table",
      "subheading": "Send a request in under a minute; we confirm on WhatsApp.",
      "image": "https://images.unsplash.com/photo-1529193591184-b1d58069ecdd?w=1600&auto=format&fit=crop&q=75",
      "formImage": "https://images.unsplash.com/photo-1544025162-d76694265947?w=1200&auto=format&fit=crop&q=75",
      "intro": "Choose a date, time and party size. Your request opens in WhatsApp so you can send it straight to us.",
      "slots": [
        "12:30 PM",
        "2:00 PM",
        "7:00 PM",
        "8:30 PM",
        "10:00 PM",
        "11:30 PM"
      ],
      "maxGuests": 20,
      "note": "Groups over 20, please call us."
    },
    "galleryPage": {
      "heading": "Smoke & fire",
      "subheading": "Life around the pit.",
      "image": "https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=1600&auto=format&fit=crop&q=75"
    },
    "visit": {
      "heading": "Follow the smoke",
      "intro": "Cyber Hub, ground floor, next to the fountain.",
      "image": "https://images.unsplash.com/photo-1529193591184-b1d58069ecdd?w=1200&auto=format&fit=crop&q=75"
    }
  },
  "palettes": [
    {
      "id": "ember",
      "name": "Ember",
      "colors": {
        "primary": "#C2410C",
        "primaryDark": "#9A3412",
        "secondary": "#FBBF24"
      },
      "gradient": {
        "enabled": false,
        "from": "#C2410C",
        "to": "#FBBF24",
        "angle": 135
      }
    },
    {
      "id": "hickory",
      "name": "Hickory",
      "colors": {
        "primary": "#92400E",
        "primaryDark": "#78350F",
        "secondary": "#FCD34D"
      },
      "gradient": {
        "enabled": true,
        "from": "#92400E",
        "to": "#C2410C",
        "angle": 135
      }
    },
    {
      "id": "chilli",
      "name": "Chilli",
      "colors": {
        "primary": "#B91C1C",
        "primaryDark": "#991B1B",
        "secondary": "#F97316"
      },
      "gradient": {
        "enabled": true,
        "from": "#B91C1C",
        "to": "#EA580C",
        "angle": 120
      }
    },
    {
      "id": "whiskey",
      "name": "Whiskey",
      "colors": {
        "primary": "#A16207",
        "primaryDark": "#854D0E",
        "secondary": "#FDE68A"
      },
      "gradient": {
        "enabled": false,
        "from": "#A16207",
        "to": "#FDE68A",
        "angle": 135
      }
    },
    {
      "id": "charcoal",
      "name": "Charcoal",
      "colors": {
        "primary": "#3F3F46",
        "primaryDark": "#27272A",
        "secondary": "#F97316"
      },
      "gradient": {
        "enabled": false,
        "from": "#3F3F46",
        "to": "#F97316",
        "angle": 135
      }
    },
    {
      "id": "blue-flame",
      "name": "Blue Flame",
      "colors": {
        "primary": "#1D4ED8",
        "primaryDark": "#1E40AF",
        "secondary": "#FBBF24"
      },
      "gradient": {
        "enabled": true,
        "from": "#1D4ED8",
        "to": "#7C3AED",
        "angle": 135
      }
    }
  ],
  "homeOrder": [
    "highlights",
    "featured",
    "story",
    "reviews",
    "gallery"
  ]
};

export const config = buildStudioTheme(spec);
export const components = studioComponents;

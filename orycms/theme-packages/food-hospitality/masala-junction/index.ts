// Masala Junction: Café Studio theme (indian). Layouts, fonts, colours and content are fixed
// here by the theme; customers edit only the declared fields.
import type { ThemeManifest } from "@/themes";
import manifestJson from "./manifest.json";
import { buildStudioTheme, type StudioThemeSpec } from "../_studio/build";
import { studioComponents } from "../_studio";

export const manifest = manifestJson as unknown as ThemeManifest;

const spec: StudioThemeSpec = {
  "id": "masala-junction",
  "colors": {
    "primary": "#9F1239",
    "primaryDark": "#7F0E2D",
    "secondary": "#F59E0B",
    "background": "#FFF8F0",
    "surface": "#FBE7D3",
    "foreground": "#2B1410",
    "muted": "#7A5148",
    "dark": "#2B1410"
  },
  "fonts": {
    "heading": "Cinzel",
    "body": "Mukta"
  },
  "fontOptions": {
    "heading": [
      "Cinzel",
      "Marcellus",
      "Rozha One",
      "Playfair Display",
      "Yeseva One"
    ],
    "body": [
      "Mukta",
      "Nunito",
      "DM Sans",
      "Poppins",
      "Josefin Sans"
    ]
  },
  "radius": "Rounded",
  "brand": {
    "name": "Masala Junction",
    "logoText": "MJ",
    "tagline": "Family restaurant · North Indian"
  },
  "contact": {
    "phone": "+91 98140 55667",
    "whatsapp": "+91 98140 55667",
    "email": "eat@masalajunction.in",
    "address": "SCO 22, Sector 17, Chandigarh 160017"
  },
  "hours": [
    {
      "days": "Mon – Sun",
      "time": "11:30 AM – 11:00 PM"
    }
  ],
  "categories": [
    "Starters",
    "Mains",
    "Breads & Rice",
    "Thalis"
  ],
  "menu": [
    {
      "name": "Paneer Tikka",
      "category": "Starters",
      "description": "Charred cottage cheese, peppers, mint chutney.",
      "price": 345,
      "image": "https://images.unsplash.com/photo-1567188040759-fb8a883dc6d8?w=900&auto=format&fit=crop&q=75",
      "diet": "Veg",
      "badge": "Bestseller",
      "featured": true
    },
    {
      "name": "Punjabi Samosa Chaat",
      "category": "Starters",
      "description": "Crushed samosa, chole, chutneys, yoghurt.",
      "price": 195,
      "image": "https://images.unsplash.com/photo-1601050690597-df0568f70950?w=900&auto=format&fit=crop&q=75",
      "diet": "Veg",
      "badge": "",
      "featured": true
    },
    {
      "name": "Butter Chicken",
      "category": "Mains",
      "description": "Tandoori chicken in a silky tomato-butter gravy.",
      "price": 445,
      "image": "https://images.unsplash.com/photo-1565557623262-b51c2513a641?w=900&auto=format&fit=crop&q=75",
      "diet": "Non-veg",
      "badge": "Signature",
      "featured": true
    },
    {
      "name": "Paneer Butter Masala",
      "category": "Mains",
      "description": "Paneer in a rich cashew-tomato gravy.",
      "price": 385,
      "image": "https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=900&auto=format&fit=crop&q=75",
      "diet": "Veg",
      "badge": "",
      "featured": true
    },
    {
      "name": "Dal Makhani",
      "category": "Mains",
      "description": "Black lentils slow-cooked overnight.",
      "price": 295,
      "image": "https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=900&auto=format&fit=crop&q=75",
      "diet": "Veg",
      "badge": "",
      "featured": false
    },
    {
      "name": "Butter Naan",
      "category": "Breads & Rice",
      "description": "Tandoor-baked, brushed with butter.",
      "price": 65,
      "image": "https://images.unsplash.com/photo-1565557623262-b51c2513a641?w=900&auto=format&fit=crop&q=75",
      "diet": "Veg",
      "badge": "",
      "featured": false
    },
    {
      "name": "Jeera Rice",
      "category": "Breads & Rice",
      "description": "Basmati with cumin and ghee.",
      "price": 175,
      "image": "https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=900&auto=format&fit=crop&q=75",
      "diet": "Veg",
      "badge": "",
      "featured": false
    },
    {
      "name": "Maharaja Veg Thali",
      "category": "Thalis",
      "description": "Two sabzis, dal, rice, raita, 2 rotis, sweet.",
      "price": 399,
      "image": "https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=900&auto=format&fit=crop&q=75",
      "diet": "Veg",
      "badge": "Value",
      "featured": true
    },
    {
      "name": "Grand Non-veg Thali",
      "category": "Thalis",
      "description": "Butter chicken, mutton curry, dal, rice, naan, sweet.",
      "price": 549,
      "image": "https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=900&auto=format&fit=crop&q=75",
      "diet": "Non-veg",
      "badge": "",
      "featured": true
    }
  ],
  "layouts": {
    "navbar": "centered",
    "hero": "centered",
    "menu": "board",
    "story": "split",
    "highlights": "icons",
    "testimonials": "quote",
    "cta": "image",
    "footer": "columns",
    "gallery": "Mosaic"
  },
  "copy": {
    "navCta": "Book a table",
    "hero": {
      "eyebrow": "Since 1998",
      "heading": "Authentic North Indian flavours,",
      "headingAccent": "served with love.",
      "subheading": "Tandoor specials, slow-cooked curries and generous thalis for the whole family.",
      "primaryCta": "See the menu",
      "secondaryCta": "Book a table",
      "badge": "4.6★ · Family favourite",
      "image": "https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=1600&auto=format&fit=crop&q=75"
    },
    "highlights": {
      "eyebrow": "Why families love us",
      "heading": "Big flavours, warm hospitality",
      "items": [
        {
          "icon": "flame",
          "title": "Clay-oven tandoor",
          "text": "Breads and kebabs straight from our tandoor."
        },
        {
          "icon": "chef",
          "title": "Family recipes",
          "text": "Recipes passed down three generations."
        },
        {
          "icon": "people",
          "title": "Banquet for 80",
          "text": "Birthdays, anniversaries and get-togethers."
        },
        {
          "icon": "delivery",
          "title": "Home delivery",
          "text": "Hot food within 6 km."
        }
      ]
    },
    "story": {
      "eyebrow": "Our story",
      "heading": "Three generations of masala",
      "body": "Masala Junction began as a small dhaba run by our grandfather. Today the kitchen is bigger, but every gravy is still ground fresh each morning and every dal simmers overnight.",
      "image": "https://images.unsplash.com/photo-1565557623262-b51c2513a641?w=1200&auto=format&fit=crop&q=75",
      "imageSecondary": "https://images.unsplash.com/photo-1567188040759-fb8a883dc6d8?w=900&auto=format&fit=crop&q=75",
      "stats": [
        {
          "value": "25+",
          "label": "Years"
        },
        {
          "value": "4.6★",
          "label": "Google rating"
        }
      ]
    },
    "featured": {
      "eyebrow": "Chef's specials",
      "heading": "House favourites"
    },
    "reviews": {
      "heading": "What our guests say",
      "items": [
        {
          "name": "Gurpreet S.",
          "note": "Family dinner",
          "quote": "The butter chicken here tastes exactly like home. We have been coming for 15 years and it has never changed."
        },
        {
          "name": "Ananya B.",
          "note": "Birthday",
          "quote": "Booked the banquet for my dad's 60th. Food and service were wonderful."
        },
        {
          "name": "Imran K.",
          "note": "Regular",
          "quote": "Best dal makhani in Chandigarh."
        }
      ]
    },
    "gallery": {
      "heading": "From our kitchen",
      "images": [
        {
          "image": "https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=1200&auto=format&fit=crop&q=75",
          "caption": "Maharaja thali"
        },
        {
          "image": "https://images.unsplash.com/photo-1565557623262-b51c2513a641?w=1200&auto=format&fit=crop&q=75",
          "caption": "Butter chicken"
        },
        {
          "image": "https://images.unsplash.com/photo-1567188040759-fb8a883dc6d8?w=1200&auto=format&fit=crop&q=75",
          "caption": "Paneer tikka"
        },
        {
          "image": "https://images.unsplash.com/photo-1601050690597-df0568f70950?w=1200&auto=format&fit=crop&q=75",
          "caption": "Samosa"
        },
        {
          "image": "https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=1200&auto=format&fit=crop&q=75",
          "caption": "Paneer butter masala"
        }
      ]
    },
    "cta": {
      "heading": "Celebrating with family?",
      "text": "Our banquet hall seats 80 with custom menus.",
      "buttonLabel": "Plan your event",
      "image": "https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=1600&auto=format&fit=crop&q=75"
    },
    "footerBlurb": "Authentic North Indian food, tandoor specials and family thalis since 1998.",
    "menuPage": {
      "eyebrow": "Menu",
      "heading": "Starters to thalis",
      "subheading": "Spice levels can be adjusted. Jain food available on request.",
      "image": "https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=1600&auto=format&fit=crop&q=75",
      "cta": {
        "heading": "Party orders",
        "text": "Bulk orders for 20 to 500 guests.",
        "buttonLabel": "Get a quote",
        "image": "https://images.unsplash.com/photo-1600891964599-f61ba0e24092?w=1600&auto=format&fit=crop&q=75"
      }
    },
    "booking": {
      "heading": "Book your family table",
      "subheading": "Send a request in under a minute; we confirm on WhatsApp.",
      "image": "https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=1600&auto=format&fit=crop&q=75",
      "formImage": "https://images.unsplash.com/photo-1565557623262-b51c2513a641?w=1200&auto=format&fit=crop&q=75",
      "intro": "Choose a date, time and party size. Your request opens in WhatsApp so you can send it straight to us.",
      "slots": [
        "12:30 PM",
        "1:30 PM",
        "2:30 PM",
        "7:30 PM",
        "8:30 PM",
        "9:30 PM"
      ],
      "maxGuests": 20,
      "note": "Tables are held for 15 minutes. For bigger groups, please call us."
    },
    "galleryPage": {
      "heading": "Flavours of the junction",
      "subheading": "Food, family and festivities.",
      "image": "https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=1600&auto=format&fit=crop&q=75"
    },
    "visit": {
      "heading": "Visit Masala Junction",
      "intro": "In Sector 17 market, opposite the fountain. Parking available.",
      "image": "https://images.unsplash.com/photo-1565557623262-b51c2513a641?w=1200&auto=format&fit=crop&q=75"
    }
  },
  "palettes": [
    {
      "id": "royal-maroon",
      "name": "Royal Maroon",
      "colors": {
        "primary": "#9F1239",
        "primaryDark": "#7F0E2D",
        "secondary": "#F59E0B"
      },
      "gradient": {
        "enabled": false,
        "from": "#9F1239",
        "to": "#F59E0B",
        "angle": 135
      }
    },
    {
      "id": "saffron",
      "name": "Saffron",
      "colors": {
        "primary": "#C2410C",
        "primaryDark": "#9A3412",
        "secondary": "#FCD34D"
      },
      "gradient": {
        "enabled": true,
        "from": "#C2410C",
        "to": "#D97706",
        "angle": 135
      }
    },
    {
      "id": "peacock",
      "name": "Peacock",
      "colors": {
        "primary": "#0F766E",
        "primaryDark": "#115E59",
        "secondary": "#FBBF24"
      },
      "gradient": {
        "enabled": true,
        "from": "#0F766E",
        "to": "#1D4ED8",
        "angle": 135
      }
    },
    {
      "id": "mehendi",
      "name": "Mehendi",
      "colors": {
        "primary": "#4D7C0F",
        "primaryDark": "#3F6212",
        "secondary": "#FDE68A"
      },
      "gradient": {
        "enabled": false,
        "from": "#4D7C0F",
        "to": "#FDE68A",
        "angle": 135
      }
    },
    {
      "id": "rani",
      "name": "Rani Pink",
      "colors": {
        "primary": "#BE185D",
        "primaryDark": "#9D174D",
        "secondary": "#FBCFE8"
      },
      "gradient": {
        "enabled": true,
        "from": "#9D174D",
        "to": "#DB2777",
        "angle": 135
      }
    },
    {
      "id": "indigo",
      "name": "Indigo",
      "colors": {
        "primary": "#3730A3",
        "primaryDark": "#312E81",
        "secondary": "#FDE68A"
      },
      "gradient": {
        "enabled": false,
        "from": "#3730A3",
        "to": "#FDE68A",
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

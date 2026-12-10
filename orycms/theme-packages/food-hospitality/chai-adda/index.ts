// Chai Adda: Café Studio theme (chai). Layouts, fonts, colours and content are fixed
// here by the theme; customers edit only the declared fields.
import type { ThemeManifest } from "@/themes";
import manifestJson from "./manifest.json";
import { buildStudioTheme, type StudioThemeSpec } from "../_studio/build";
import { studioComponents } from "../_studio";

export const manifest = manifestJson as unknown as ThemeManifest;

const spec: StudioThemeSpec = {
  "id": "chai-adda",
  "colors": {
    "primary": "#B45309",
    "primaryDark": "#92400E",
    "secondary": "#F59E0B",
    "background": "#FFFAF0",
    "surface": "#FDEBC8",
    "foreground": "#2D1B0E",
    "muted": "#7A5C3E",
    "dark": "#2D1B0E"
  },
  "fonts": {
    "heading": "Rozha One",
    "body": "Mukta",
    "accent": "Kalam"
  },
  "fontOptions": {
    "heading": [
      "Rozha One",
      "Yeseva One",
      "Playfair Display",
      "Fraunces",
      "Baloo 2"
    ],
    "body": [
      "Mukta",
      "Nunito",
      "DM Sans",
      "Poppins",
      "Inter"
    ],
    "accent": [
      "Kalam",
      "Caveat",
      "Dancing Script",
      "Satisfy"
    ]
  },
  "radius": "Rounded",
  "brand": {
    "name": "Chai Adda",
    "logoText": "CA",
    "tagline": "Kadak chai & desi snacks"
  },
  "contact": {
    "phone": "+91 97650 33221",
    "whatsapp": "+91 97650 33221",
    "email": "namaste@chaiadda.in",
    "address": "FC Road, Shivajinagar, Pune 411005"
  },
  "hours": [
    {
      "days": "Mon – Sun",
      "time": "7:00 AM – 11:00 PM"
    }
  ],
  "categories": [
    "Chai",
    "Coffee & Coolers",
    "Snacks",
    "Sweet"
  ],
  "menu": [
    {
      "name": "Masala Chai",
      "category": "Chai",
      "description": "Kadak, milky, with ginger, cardamom and our house masala.",
      "price": 40,
      "image": "https://images.unsplash.com/photo-1594631252845-29fc4cc8cde9?w=900&auto=format&fit=crop&q=75",
      "diet": "Veg",
      "badge": "Bestseller",
      "featured": true
    },
    {
      "name": "Kulhad Adrak Chai",
      "category": "Chai",
      "description": "Ginger chai served in a clay cup.",
      "price": 50,
      "image": "https://images.unsplash.com/photo-1597318181409-cf64d0b5d8a2?w=900&auto=format&fit=crop&q=75",
      "diet": "Veg",
      "badge": "",
      "featured": true
    },
    {
      "name": "Lemongrass Green Tea",
      "category": "Chai",
      "description": "Light, fresh and caffeine-gentle.",
      "price": 70,
      "image": "https://images.unsplash.com/photo-1571934811356-5cc061b6821f?w=900&auto=format&fit=crop&q=75",
      "diet": "Vegan",
      "badge": "",
      "featured": false
    },
    {
      "name": "Filter Coffee",
      "category": "Coffee & Coolers",
      "description": "South Indian decoction with frothy milk.",
      "price": 60,
      "image": "https://images.unsplash.com/photo-1561336313-0bd5e0b27ec8?w=900&auto=format&fit=crop&q=75",
      "diet": "Veg",
      "badge": "",
      "featured": true
    },
    {
      "name": "Cold Coffee",
      "category": "Coffee & Coolers",
      "description": "Thick, sweet and ice-cold.",
      "price": 110,
      "image": "https://images.unsplash.com/photo-1505252585461-04db1eb84625?w=900&auto=format&fit=crop&q=75",
      "diet": "Veg",
      "badge": "",
      "featured": false
    },
    {
      "name": "Punjabi Samosa (2)",
      "category": "Snacks",
      "description": "Spiced potato and peas, mint chutney.",
      "price": 60,
      "image": "https://images.unsplash.com/photo-1601050690597-df0568f70950?w=900&auto=format&fit=crop&q=75",
      "diet": "Veg",
      "badge": "",
      "featured": true
    },
    {
      "name": "Bun Maska",
      "category": "Snacks",
      "description": "Soft bun, lots of butter.",
      "price": 50,
      "image": "https://images.unsplash.com/photo-1509440159596-0249088772ff?w=900&auto=format&fit=crop&q=75",
      "diet": "Veg",
      "badge": "",
      "featured": true
    },
    {
      "name": "Paneer Tikka Roll",
      "category": "Snacks",
      "description": "Smoky paneer, onions, green chutney.",
      "price": 140,
      "image": "https://images.unsplash.com/photo-1567188040759-fb8a883dc6d8?w=900&auto=format&fit=crop&q=75",
      "diet": "Veg",
      "badge": "",
      "featured": true
    },
    {
      "name": "Choco Lava Brownie",
      "category": "Sweet",
      "description": "Warm, gooey, with a scoop of vanilla.",
      "price": 120,
      "image": "https://images.unsplash.com/photo-1606313564200-e75d5e30476c?w=900&auto=format&fit=crop&q=75",
      "diet": "Veg",
      "badge": "",
      "featured": false
    }
  ],
  "layouts": {
    "navbar": "classic",
    "hero": "stacked",
    "menu": "list",
    "story": "split",
    "highlights": "strip",
    "testimonials": "cards",
    "cta": "split",
    "footer": "centered",
    "gallery": "Grid"
  },
  "copy": {
    "navCta": "Reserve a spot",
    "hero": {
      "eyebrow": "Ek cutting ho jaaye?",
      "heading": "Kadak chai, garma-garam snacks and",
      "headingAccent": "lots of gup-shup.",
      "subheading": "Your neighbourhood adda for masala chai brewed fresh all day, crispy samosas and long conversations.",
      "primaryCta": "See the menu",
      "secondaryCta": "Reserve a spot",
      "badge": "Open 7 AM – 11 PM",
      "image": "https://images.unsplash.com/photo-1594631252845-29fc4cc8cde9?w=1600&auto=format&fit=crop&q=75"
    },
    "highlights": {
      "items": [
        {
          "icon": "coffee",
          "title": "Brewed fresh, all day"
        },
        {
          "icon": "leaf",
          "title": "Real spices, no premix"
        },
        {
          "icon": "people",
          "title": "Board games & Wi-Fi"
        },
        {
          "icon": "clock",
          "title": "7 AM – 11 PM"
        }
      ]
    },
    "story": {
      "eyebrow": "Hamari kahani",
      "heading": "Started with one kettle and a lot of friends",
      "body": "Chai Adda began as a roadside stall near college. The chai got famous, the crowd got bigger and we finally found a home with more chairs, more snacks and the same kadak chai.",
      "image": "https://images.unsplash.com/photo-1597318181409-cf64d0b5d8a2?w=1200&auto=format&fit=crop&q=75",
      "imageSecondary": "https://images.unsplash.com/photo-1601050690597-df0568f70950?w=900&auto=format&fit=crop&q=75",
      "stats": [
        {
          "value": "1.2k",
          "label": "Cups a day"
        },
        {
          "value": "9",
          "label": "Chai flavours"
        }
      ]
    },
    "featured": {
      "eyebrow": "Adda favourites",
      "heading": "What everyone orders"
    },
    "reviews": {
      "heading": "Adda regulars",
      "items": [
        {
          "name": "Pooja N.",
          "note": "Student",
          "quote": "Best masala chai in Pune and the bun maska is dangerous."
        },
        {
          "name": "Rohan G.",
          "note": "Works nearby",
          "quote": "My daily 5 PM break. Samosas are always hot."
        },
        {
          "name": "Fatima Q.",
          "note": "Weekend",
          "quote": "Cosy, cheap and the staff remember my order."
        }
      ]
    },
    "gallery": {
      "heading": "Moments at the adda",
      "images": [
        {
          "image": "https://images.unsplash.com/photo-1594631252845-29fc4cc8cde9?w=1200&auto=format&fit=crop&q=75",
          "caption": "Masala chai"
        },
        {
          "image": "https://images.unsplash.com/photo-1597318181409-cf64d0b5d8a2?w=1200&auto=format&fit=crop&q=75",
          "caption": "Kulhad chai"
        },
        {
          "image": "https://images.unsplash.com/photo-1601050690597-df0568f70950?w=1200&auto=format&fit=crop&q=75",
          "caption": "Samosas"
        },
        {
          "image": "https://images.unsplash.com/photo-1567188040759-fb8a883dc6d8?w=1200&auto=format&fit=crop&q=75",
          "caption": "Paneer tikka"
        },
        {
          "image": "https://images.unsplash.com/photo-1509440159596-0249088772ff?w=1200&auto=format&fit=crop&q=75",
          "caption": "Bun maska"
        },
        {
          "image": "https://images.unsplash.com/photo-1561336313-0bd5e0b27ec8?w=1200&auto=format&fit=crop&q=75",
          "caption": "Filter coffee"
        }
      ]
    },
    "cta": {
      "heading": "Office chai order?",
      "text": "Flasks of chai and snack boxes for teams of 10 to 200.",
      "buttonLabel": "Order for your team",
      "image": "https://images.unsplash.com/photo-1601050690597-df0568f70950?w=1600&auto=format&fit=crop&q=75"
    },
    "footerBlurb": "Kadak chai brewed fresh all day, desi snacks and the best gup-shup in town.",
    "menuPage": {
      "eyebrow": "Menu",
      "heading": "Chai, coffee & snacks",
      "subheading": "Ask for less sugar or no sugar, we're happy to make it your way.",
      "image": "https://images.unsplash.com/photo-1594631252845-29fc4cc8cde9?w=1600&auto=format&fit=crop&q=75",
      "cta": {
        "heading": "Chai for a crowd?",
        "text": "Party and office orders with flasks and kulhads.",
        "buttonLabel": "Send a request",
        "image": "https://images.unsplash.com/photo-1597318181409-cf64d0b5d8a2?w=1600&auto=format&fit=crop&q=75"
      }
    },
    "booking": {
      "heading": "Save a spot at the adda",
      "subheading": "Send a request in under a minute; we confirm on WhatsApp.",
      "image": "https://images.unsplash.com/photo-1597318181409-cf64d0b5d8a2?w=1600&auto=format&fit=crop&q=75",
      "formImage": "https://images.unsplash.com/photo-1594631252845-29fc4cc8cde9?w=1200&auto=format&fit=crop&q=75",
      "intro": "Choose a date, time and party size. Your request opens in WhatsApp so you can send it straight to us.",
      "slots": [
        "8:00 AM",
        "11:00 AM",
        "4:00 PM",
        "6:00 PM",
        "8:00 PM"
      ],
      "maxGuests": 8,
      "note": "Walk-ins always welcome; we hold reserved tables for 15 minutes."
    },
    "galleryPage": {
      "heading": "Chai, snacks & smiles",
      "subheading": "Life at the adda.",
      "image": "https://images.unsplash.com/photo-1597318181409-cf64d0b5d8a2?w=1600&auto=format&fit=crop&q=75"
    },
    "visit": {
      "heading": "Chalo, adda pe milte hain",
      "intro": "Opposite the college gate on FC Road.",
      "image": "https://images.unsplash.com/photo-1594631252845-29fc4cc8cde9?w=1200&auto=format&fit=crop&q=75"
    }
  },
  "palettes": [
    {
      "id": "kadak",
      "name": "Kadak",
      "colors": {
        "primary": "#B45309",
        "primaryDark": "#92400E",
        "secondary": "#F59E0B"
      },
      "gradient": {
        "enabled": false,
        "from": "#B45309",
        "to": "#F59E0B",
        "angle": 135
      }
    },
    {
      "id": "elaichi",
      "name": "Elaichi",
      "colors": {
        "primary": "#4D7C0F",
        "primaryDark": "#3F6212",
        "secondary": "#D9F99D"
      },
      "gradient": {
        "enabled": false,
        "from": "#4D7C0F",
        "to": "#D9F99D",
        "angle": 135
      }
    },
    {
      "id": "kesar",
      "name": "Kesar",
      "colors": {
        "primary": "#C2410C",
        "primaryDark": "#9A3412",
        "secondary": "#FDBA74"
      },
      "gradient": {
        "enabled": true,
        "from": "#C2410C",
        "to": "#D97706",
        "angle": 135
      }
    },
    {
      "id": "gulabi",
      "name": "Gulabi Chai",
      "colors": {
        "primary": "#BE185D",
        "primaryDark": "#9D174D",
        "secondary": "#FBCFE8"
      },
      "gradient": {
        "enabled": true,
        "from": "#BE185D",
        "to": "#DB2777",
        "angle": 135
      }
    },
    {
      "id": "neela",
      "name": "Neela",
      "colors": {
        "primary": "#1D4ED8",
        "primaryDark": "#1E40AF",
        "secondary": "#FCD34D"
      },
      "gradient": {
        "enabled": false,
        "from": "#1D4ED8",
        "to": "#FCD34D",
        "angle": 135
      }
    },
    {
      "id": "mitti",
      "name": "Mitti",
      "colors": {
        "primary": "#7C2D12",
        "primaryDark": "#5C2109",
        "secondary": "#FDBA74"
      },
      "gradient": {
        "enabled": false,
        "from": "#7C2D12",
        "to": "#FDBA74",
        "angle": 135
      }
    }
  ],
  "homeOrder": [
    "highlights",
    "story",
    "featured",
    "reviews",
    "gallery"
  ]
};

export const config = buildStudioTheme(spec);
export const components = studioComponents;

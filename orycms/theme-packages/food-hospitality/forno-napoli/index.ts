// Forno Napoli: Café Studio theme (pizza). Layouts, fonts, colours and content are fixed
// here by the theme; customers edit only the declared fields.
import type { ThemeManifest } from "@/themes";
import manifestJson from "./manifest.json";
import { buildStudioTheme, type StudioThemeSpec } from "../_studio/build";
import { studioComponents } from "../_studio";

export const manifest = manifestJson as unknown as ThemeManifest;

const spec: StudioThemeSpec = {
  "id": "forno-napoli",
  "colors": {
    "primary": "#B71C1C",
    "primaryDark": "#8E1515",
    "secondary": "#2E7D32",
    "background": "#FFFDF7",
    "surface": "#F6EFE3",
    "foreground": "#2A1B14",
    "muted": "#6D5B4F",
    "dark": "#1E1410"
  },
  "fonts": {
    "heading": "Abril Fatface",
    "body": "Josefin Sans",
    "accent": "Kaushan Script"
  },
  "fontOptions": {
    "heading": [
      "Abril Fatface",
      "Playfair Display",
      "Fraunces",
      "Cinzel",
      "Lora"
    ],
    "body": [
      "Josefin Sans",
      "Jost",
      "DM Sans",
      "Nunito",
      "Inter"
    ],
    "accent": [
      "Kaushan Script",
      "Satisfy",
      "Dancing Script",
      "Pacifico",
      "Great Vibes"
    ]
  },
  "radius": "Rounded",
  "brand": {
    "name": "Forno Napoli",
    "logoText": "FN",
    "tagline": "Wood-fired pizzeria"
  },
  "contact": {
    "phone": "+91 98330 44556",
    "whatsapp": "+91 98330 44556",
    "email": "ciao@fornonapoli.in",
    "address": "Shop 3, Hill Road, Bandra West, Mumbai 400050"
  },
  "hours": [
    {
      "days": "Tue – Sun",
      "time": "12:00 PM – 11:30 PM"
    },
    {
      "days": "Monday",
      "time": "Closed"
    }
  ],
  "categories": [
    "Pizza Rossa",
    "Pizza Bianca",
    "Pasta",
    "Dolci"
  ],
  "menu": [
    {
      "name": "Margherita D.O.P.",
      "category": "Pizza Rossa",
      "description": "San Marzano tomato, fior di latte, basil, olive oil.",
      "price": 495,
      "image": "https://images.unsplash.com/photo-1574071318508-1cdbab80d002?w=900&auto=format&fit=crop&q=75",
      "diet": "Veg",
      "badge": "Classic",
      "featured": true
    },
    {
      "name": "Spinaci e Ricotta",
      "category": "Pizza Bianca",
      "description": "Spinach, ricotta, mozzarella, garlic.",
      "price": 575,
      "image": "https://images.unsplash.com/photo-1593560708920-61dd98c46a4e?w=900&auto=format&fit=crop&q=75",
      "diet": "Veg",
      "badge": "",
      "featured": true
    },
    {
      "name": "Diavola",
      "category": "Pizza Rossa",
      "description": "Spicy salami, chilli oil, mozzarella.",
      "price": 645,
      "image": "https://images.unsplash.com/photo-1604382354936-07c5d9983bd3?w=900&auto=format&fit=crop&q=75",
      "diet": "Non-veg",
      "badge": "Hot",
      "featured": true
    },
    {
      "name": "Quattro Formaggi",
      "category": "Pizza Bianca",
      "description": "Mozzarella, gorgonzola, parmesan, provolone.",
      "price": 695,
      "image": "https://images.unsplash.com/photo-1513104890138-7c749659a591?w=900&auto=format&fit=crop&q=75",
      "diet": "Veg",
      "badge": "",
      "featured": true
    },
    {
      "name": "Gamberi Aglio Olio",
      "category": "Pasta",
      "description": "Spaghetti, prawns, garlic, chilli, parsley.",
      "price": 645,
      "image": "https://images.unsplash.com/photo-1563379926898-05f4575a45d8?w=900&auto=format&fit=crop&q=75",
      "diet": "Non-veg",
      "badge": "",
      "featured": true
    },
    {
      "name": "Penne Arrabbiata",
      "category": "Pasta",
      "description": "Spicy tomato sauce, basil, pecorino.",
      "price": 445,
      "image": "https://images.unsplash.com/photo-1473093295043-cdd812d0e601?w=900&auto=format&fit=crop&q=75",
      "diet": "Veg",
      "badge": "",
      "featured": false
    },
    {
      "name": "Tiramisù",
      "category": "Dolci",
      "description": "Mascarpone, espresso, cocoa.",
      "price": 345,
      "image": "https://images.unsplash.com/photo-1571115177098-24ec42ed204d?w=900&auto=format&fit=crop&q=75",
      "diet": "Veg",
      "badge": "",
      "featured": true
    },
    {
      "name": "Affogato",
      "category": "Dolci",
      "description": "Vanilla gelato drowned in espresso.",
      "price": 245,
      "image": "https://images.unsplash.com/photo-1497034825429-c343d7c6a68f?w=900&auto=format&fit=crop&q=75",
      "diet": "Veg",
      "badge": "",
      "featured": false
    }
  ],
  "layouts": {
    "navbar": "classic",
    "hero": "split",
    "menu": "cards",
    "story": "banner",
    "highlights": "icons",
    "testimonials": "quote",
    "cta": "image",
    "footer": "columns",
    "gallery": "Mosaic"
  },
  "copy": {
    "navCta": "Book a table",
    "hero": {
      "eyebrow": "Pizza napoletana",
      "heading": "Wood-fired in 90 seconds,",
      "headingAccent": "made for sharing.",
      "subheading": "48-hour fermented dough, San Marzano tomatoes and a 450°C oven from Naples. Just like nonna's, but in Bandra.",
      "primaryCta": "See the menu",
      "secondaryCta": "Book a table",
      "badge": "AVPN-style dough",
      "image": "https://images.unsplash.com/photo-1574071318508-1cdbab80d002?w=1200&auto=format&fit=crop&q=75"
    },
    "highlights": {
      "eyebrow": "Fatto a mano",
      "heading": "What makes it Napoli",
      "items": [
        {
          "icon": "flame",
          "title": "450°C wood oven",
          "text": "Baked in about 90 seconds for that leopard-spotted crust."
        },
        {
          "icon": "wheat",
          "title": "48-hour dough",
          "text": "Slow-fermented for a light, airy cornicione."
        },
        {
          "icon": "leaf",
          "title": "Imported San Marzano",
          "text": "Sweet tomatoes and fresh fior di latte."
        },
        {
          "icon": "wine",
          "title": "Italian wines",
          "text": "A short list picked to go with pizza."
        }
      ]
    },
    "story": {
      "eyebrow": "La storia",
      "heading": "A little corner of Naples",
      "body": "Our pizzaiolo trained in Naples and brought back a hand-built oven and a lot of opinions about dough. We keep it simple: great flour, slow fermentation, very hot fire.",
      "image": "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=1600&auto=format&fit=crop&q=75"
    },
    "featured": {
      "eyebrow": "Dal forno",
      "heading": "Our favourites",
      "intro": "Every pizza is stretched by hand and baked to order."
    },
    "reviews": {
      "heading": "Grazie mille",
      "items": [
        {
          "name": "Karan D.",
          "note": "Dinner",
          "quote": "The closest thing to a real Neapolitan pizza I've had outside Italy. That crust!"
        },
        {
          "name": "Meera J.",
          "note": "Date night",
          "quote": "Lovely vibe, great wine and the tiramisu is a must."
        }
      ]
    },
    "gallery": {
      "heading": "Fresh from the oven",
      "images": [
        {
          "image": "https://images.unsplash.com/photo-1574071318508-1cdbab80d002?w=1200&auto=format&fit=crop&q=75",
          "caption": "Margherita"
        },
        {
          "image": "https://images.unsplash.com/photo-1593560708920-61dd98c46a4e?w=1200&auto=format&fit=crop&q=75",
          "caption": "Spinaci"
        },
        {
          "image": "https://images.unsplash.com/photo-1513104890138-7c749659a591?w=1200&auto=format&fit=crop&q=75",
          "caption": "Quattro formaggi"
        },
        {
          "image": "https://images.unsplash.com/photo-1563379926898-05f4575a45d8?w=1200&auto=format&fit=crop&q=75",
          "caption": "Gamberi"
        },
        {
          "image": "https://images.unsplash.com/photo-1571115177098-24ec42ed204d?w=1200&auto=format&fit=crop&q=75",
          "caption": "Tiramisù"
        }
      ]
    },
    "cta": {
      "heading": "Pizza night for the whole gang?",
      "text": "Long tables for groups of up to 20. Book ahead on weekends.",
      "buttonLabel": "Book a table",
      "image": "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=1600&auto=format&fit=crop&q=75"
    },
    "footerBlurb": "Wood-fired Neapolitan pizza, fresh pasta and Italian desserts in the heart of Bandra.",
    "menuPage": {
      "eyebrow": "Il menu",
      "heading": "Pizza, pasta & dolci",
      "subheading": "Gluten-free base available on request (+₹100).",
      "image": "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=1600&auto=format&fit=crop&q=75",
      "cta": {
        "heading": "Pizza party?",
        "text": "Group menus for birthdays and office parties.",
        "buttonLabel": "Send a request",
        "image": "https://images.unsplash.com/photo-1513104890138-7c749659a591?w=1600&auto=format&fit=crop&q=75"
      }
    },
    "booking": {
      "heading": "Prenota un tavolo",
      "subheading": "Send a request in under a minute; we confirm on WhatsApp.",
      "image": "https://images.unsplash.com/photo-1574071318508-1cdbab80d002?w=1600&auto=format&fit=crop&q=75",
      "formImage": "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=1200&auto=format&fit=crop&q=75",
      "intro": "Choose a date, time and party size. Your request opens in WhatsApp so you can send it straight to us.",
      "slots": [
        "12:30 PM",
        "2:00 PM",
        "7:00 PM",
        "8:00 PM",
        "9:00 PM",
        "10:00 PM"
      ],
      "maxGuests": 12,
      "note": "Tables are held for 15 minutes. For bigger groups, please call us."
    },
    "galleryPage": {
      "heading": "La nostra cucina",
      "subheading": "Flour, fire and good friends.",
      "image": "https://images.unsplash.com/photo-1593560708920-61dd98c46a4e?w=1600&auto=format&fit=crop&q=75"
    },
    "visit": {
      "heading": "Vieni a trovarci",
      "intro": "Two minutes from Hill Road; follow the smell of wood smoke.",
      "image": "https://images.unsplash.com/photo-1513104890138-7c749659a591?w=1200&auto=format&fit=crop&q=75"
    }
  },
  "palettes": [
    {
      "id": "rosso",
      "name": "Rosso",
      "colors": {
        "primary": "#B71C1C",
        "primaryDark": "#8E1515",
        "secondary": "#2E7D32"
      },
      "gradient": {
        "enabled": false,
        "from": "#B71C1C",
        "to": "#2E7D32",
        "angle": 135
      }
    },
    {
      "id": "basilico",
      "name": "Basilico",
      "colors": {
        "primary": "#2B8A3E",
        "primaryDark": "#237032",
        "secondary": "#E03131"
      },
      "gradient": {
        "enabled": false,
        "from": "#2B8A3E",
        "to": "#E03131",
        "angle": 135
      }
    },
    {
      "id": "terracotta",
      "name": "Terracotta",
      "colors": {
        "primary": "#B5532A",
        "primaryDark": "#8F3F1F",
        "secondary": "#E9B872"
      },
      "gradient": {
        "enabled": true,
        "from": "#B5532A",
        "to": "#D9822B",
        "angle": 135
      }
    },
    {
      "id": "vesuvio",
      "name": "Vesuvio",
      "colors": {
        "primary": "#9C1C1C",
        "primaryDark": "#7A1515",
        "secondary": "#F08C00"
      },
      "gradient": {
        "enabled": true,
        "from": "#9C1C1C",
        "to": "#E8590C",
        "angle": 135
      }
    },
    {
      "id": "oliva",
      "name": "Oliva",
      "colors": {
        "primary": "#5C6B2E",
        "primaryDark": "#465223",
        "secondary": "#D9C27A"
      },
      "gradient": {
        "enabled": false,
        "from": "#5C6B2E",
        "to": "#D9C27A",
        "angle": 135
      }
    },
    {
      "id": "notte",
      "name": "Notte",
      "colors": {
        "primary": "#2F3E46",
        "primaryDark": "#1F2A30",
        "secondary": "#E9C46A"
      },
      "gradient": {
        "enabled": false,
        "from": "#2F3E46",
        "to": "#E9C46A",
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

// Scoop Shop: Café Studio theme (icecream). Layouts, fonts, colours and content are fixed
// here by the theme; customers edit only the declared fields.
import type { ThemeManifest } from "@/themes";
import manifestJson from "./manifest.json";
import { buildStudioTheme, type StudioThemeSpec } from "../_studio/build";
import { studioComponents } from "../_studio";

export const manifest = manifestJson as unknown as ThemeManifest;

const spec: StudioThemeSpec = {
  "id": "scoop-shop",
  "colors": {
    "primary": "#BE185D",
    "primaryDark": "#9D174D",
    "secondary": "#38BDF8",
    "background": "#FFF7FB",
    "surface": "#FFE4F1",
    "foreground": "#3B1530",
    "muted": "#7E4A6B",
    "dark": "#2A0F22"
  },
  "fonts": {
    "heading": "Fredoka",
    "body": "Nunito",
    "accent": "Pacifico"
  },
  "fontOptions": {
    "heading": [
      "Fredoka",
      "Baloo 2",
      "Righteous",
      "Nunito",
      "Quicksand"
    ],
    "body": [
      "Nunito",
      "Quicksand",
      "Poppins",
      "DM Sans",
      "Rubik"
    ],
    "accent": [
      "Pacifico",
      "Lobster",
      "Satisfy",
      "Sacramento",
      "Kaushan Script"
    ]
  },
  "radius": "Pill",
  "brand": {
    "name": "Scoop Shop",
    "logoText": "SS",
    "tagline": "Ice cream · Sundaes · Shakes"
  },
  "contact": {
    "phone": "+91 98450 66778",
    "whatsapp": "+91 98450 66778",
    "email": "hi@scoopshop.in",
    "address": "Phoenix Marketcity, Whitefield, Bengaluru 560048"
  },
  "hours": [
    {
      "days": "Mon – Sun",
      "time": "11:00 AM – 11:30 PM"
    }
  ],
  "categories": [
    "Scoops",
    "Sundaes",
    "Shakes",
    "Treats"
  ],
  "menu": [
    {
      "name": "Single Scoop Cone",
      "category": "Scoops",
      "description": "Pick from 24 small-batch flavours.",
      "price": 120,
      "image": "https://images.unsplash.com/photo-1501443762994-82bd5dace89a?w=900&auto=format&fit=crop&q=75",
      "diet": "Veg",
      "badge": "",
      "featured": true
    },
    {
      "name": "Hot Fudge Sundae",
      "category": "Sundaes",
      "description": "Three scoops, hot fudge, brownie bits, cream.",
      "price": 295,
      "image": "https://images.unsplash.com/photo-1563805042-7684c019e1cb?w=900&auto=format&fit=crop&q=75",
      "diet": "Veg",
      "badge": "Bestseller",
      "featured": true
    },
    {
      "name": "Berry Popsicle",
      "category": "Treats",
      "description": "Real blackberry and yoghurt.",
      "price": 110,
      "image": "https://images.unsplash.com/photo-1488900128323-21503983a07e?w=900&auto=format&fit=crop&q=75",
      "diet": "Veg",
      "badge": "",
      "featured": true
    },
    {
      "name": "Gelato Duo",
      "category": "Scoops",
      "description": "Two scoops of Italian-style gelato.",
      "price": 210,
      "image": "https://images.unsplash.com/photo-1497034825429-c343d7c6a68f?w=900&auto=format&fit=crop&q=75",
      "diet": "Veg",
      "badge": "",
      "featured": true
    },
    {
      "name": "Thick Shake",
      "category": "Shakes",
      "description": "Any flavour, blended extra thick.",
      "price": 220,
      "image": "https://images.unsplash.com/photo-1505252585461-04db1eb84625?w=900&auto=format&fit=crop&q=75",
      "diet": "Veg",
      "badge": "",
      "featured": true
    },
    {
      "name": "Brownie à la Mode",
      "category": "Sundaes",
      "description": "Warm brownie, vanilla scoop, fudge.",
      "price": 245,
      "image": "https://images.unsplash.com/photo-1606313564200-e75d5e30476c?w=900&auto=format&fit=crop&q=75",
      "diet": "Veg",
      "badge": "",
      "featured": true
    },
    {
      "name": "Glazed Doughnut",
      "category": "Treats",
      "description": "Fresh daily, sprinkles optional.",
      "price": 120,
      "image": "https://images.unsplash.com/photo-1551024601-bec78aea704b?w=900&auto=format&fit=crop&q=75",
      "diet": "Veg",
      "badge": "",
      "featured": false
    }
  ],
  "layouts": {
    "navbar": "centered",
    "hero": "collage",
    "menu": "polaroid",
    "story": "banner",
    "highlights": "strip",
    "testimonials": "quote",
    "cta": "solid",
    "footer": "big",
    "gallery": "Mosaic"
  },
  "copy": {
    "navCta": "Party order",
    "hero": {
      "eyebrow": "Life is sweet",
      "heading": "Scoops of happiness,",
      "headingAccent": "every single day.",
      "subheading": "Small-batch ice cream, over-the-top sundaes and thick shakes in 24 flavours that rotate every week.",
      "primaryCta": "See the flavours",
      "secondaryCta": "Party order",
      "badge": "24 flavours this week",
      "image": "https://images.unsplash.com/photo-1501443762994-82bd5dace89a?w=1200&auto=format&fit=crop&q=75",
      "imageSecondary": "https://images.unsplash.com/photo-1563805042-7684c019e1cb?w=900&auto=format&fit=crop&q=75",
      "imageThird": "https://images.unsplash.com/photo-1488900128323-21503983a07e?w=900&auto=format&fit=crop&q=75"
    },
    "highlights": {
      "items": [
        {
          "icon": "ice-cream",
          "title": "24 flavours"
        },
        {
          "icon": "leaf",
          "title": "Real fruit, no colours"
        },
        {
          "icon": "gift",
          "title": "Party tubs"
        },
        {
          "icon": "sparkles",
          "title": "New flavours weekly"
        }
      ]
    },
    "story": {
      "eyebrow": "The scoop",
      "heading": "Made in small batches, right here",
      "body": "Every tub is churned in our little kitchen behind the counter, with real milk, fresh fruit and no artificial colours. Come try the flavour of the week.",
      "image": "https://images.unsplash.com/photo-1501443762994-82bd5dace89a?w=1600&auto=format&fit=crop&q=75"
    },
    "featured": {
      "eyebrow": "Fan favourites",
      "heading": "Most-licked treats"
    },
    "reviews": {
      "heading": "Sweet reviews",
      "items": [
        {
          "name": "Aisha K.",
          "note": "Kid's birthday",
          "quote": "We ordered party tubs for 30 kids. Every single one came back for seconds."
        },
        {
          "name": "Nikhil P.",
          "note": "Date night",
          "quote": "The hot fudge sundae is an event."
        }
      ]
    },
    "gallery": {
      "heading": "Too pretty to eat (almost)",
      "images": [
        {
          "image": "https://images.unsplash.com/photo-1501443762994-82bd5dace89a?w=1200&auto=format&fit=crop&q=75",
          "caption": "Cones"
        },
        {
          "image": "https://images.unsplash.com/photo-1563805042-7684c019e1cb?w=1200&auto=format&fit=crop&q=75",
          "caption": "Sundaes"
        },
        {
          "image": "https://images.unsplash.com/photo-1488900128323-21503983a07e?w=1200&auto=format&fit=crop&q=75",
          "caption": "Popsicles"
        },
        {
          "image": "https://images.unsplash.com/photo-1497034825429-c343d7c6a68f?w=1200&auto=format&fit=crop&q=75",
          "caption": "Gelato"
        },
        {
          "image": "https://images.unsplash.com/photo-1505252585461-04db1eb84625?w=1200&auto=format&fit=crop&q=75",
          "caption": "Shakes"
        }
      ]
    },
    "cta": {
      "heading": "Throwing a party?",
      "text": "Party tubs and a sundae bar for birthdays and events.",
      "buttonLabel": "Order on WhatsApp",
      "image": "https://images.unsplash.com/photo-1563805042-7684c019e1cb?w=1600&auto=format&fit=crop&q=75"
    },
    "footerBlurb": "Small-batch ice cream, sundaes and shakes. New flavours every week.",
    "menuPage": {
      "eyebrow": "Flavours",
      "heading": "Scoops, sundaes & shakes",
      "subheading": "Vegan and sugar-free scoops available daily.",
      "image": "https://images.unsplash.com/photo-1501443762994-82bd5dace89a?w=1600&auto=format&fit=crop&q=75",
      "cta": {
        "heading": "Sundae bar for events",
        "text": "We bring the toppings, you bring the guests.",
        "buttonLabel": "Book the sundae bar",
        "image": "https://images.unsplash.com/photo-1563805042-7684c019e1cb?w=1600&auto=format&fit=crop&q=75"
      }
    },
    "booking": {
      "heading": "Plan a sweet party",
      "subheading": "Send a request in under a minute; we confirm on WhatsApp.",
      "image": "https://images.unsplash.com/photo-1563805042-7684c019e1cb?w=1600&auto=format&fit=crop&q=75",
      "formImage": "https://images.unsplash.com/photo-1501443762994-82bd5dace89a?w=1200&auto=format&fit=crop&q=75",
      "intro": "Book a table or plan a party. Your request opens in WhatsApp.",
      "slots": [
        "1:00 PM",
        "3:00 PM",
        "5:00 PM",
        "7:00 PM",
        "9:00 PM"
      ],
      "maxGuests": 15,
      "note": "Party tubs need 24 hours' notice."
    },
    "galleryPage": {
      "heading": "Sprinkles & smiles",
      "subheading": "Happy faces, melting cones.",
      "image": "https://images.unsplash.com/photo-1488900128323-21503983a07e?w=1600&auto=format&fit=crop&q=75"
    },
    "visit": {
      "heading": "Come get a scoop",
      "intro": "Ground floor, next to the fountain.",
      "image": "https://images.unsplash.com/photo-1501443762994-82bd5dace89a?w=1200&auto=format&fit=crop&q=75"
    }
  },
  "palettes": [
    {
      "id": "bubblegum",
      "name": "Bubblegum",
      "colors": {
        "primary": "#BE185D",
        "primaryDark": "#9D174D",
        "secondary": "#38BDF8"
      },
      "gradient": {
        "enabled": false,
        "from": "#BE185D",
        "to": "#38BDF8",
        "angle": 135
      }
    },
    {
      "id": "cotton-candy",
      "name": "Cotton Candy",
      "colors": {
        "primary": "#C026D3",
        "primaryDark": "#A21CAF",
        "secondary": "#7DD3FC"
      },
      "gradient": {
        "enabled": true,
        "from": "#DB2777",
        "to": "#7C3AED",
        "angle": 135
      }
    },
    {
      "id": "mint-choc",
      "name": "Mint Choc",
      "colors": {
        "primary": "#0F766E",
        "primaryDark": "#115E59",
        "secondary": "#99F6E4"
      },
      "gradient": {
        "enabled": false,
        "from": "#0F766E",
        "to": "#99F6E4",
        "angle": 135
      }
    },
    {
      "id": "mango",
      "name": "Mango",
      "colors": {
        "primary": "#C2410C",
        "primaryDark": "#9A3412",
        "secondary": "#FDE047"
      },
      "gradient": {
        "enabled": true,
        "from": "#EA580C",
        "to": "#CA8A04",
        "angle": 135
      }
    },
    {
      "id": "blueberry",
      "name": "Blueberry",
      "colors": {
        "primary": "#4338CA",
        "primaryDark": "#3730A3",
        "secondary": "#C7D2FE"
      },
      "gradient": {
        "enabled": true,
        "from": "#4338CA",
        "to": "#7C3AED",
        "angle": 135
      }
    },
    {
      "id": "cocoa",
      "name": "Cocoa",
      "colors": {
        "primary": "#7C2D12",
        "primaryDark": "#5C2109",
        "secondary": "#FBCFE8"
      },
      "gradient": {
        "enabled": false,
        "from": "#7C2D12",
        "to": "#FBCFE8",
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

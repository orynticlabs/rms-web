// Sugar Bloom: Café Studio theme (cake). Layouts, fonts, colours and content are fixed
// here by the theme; customers edit only the declared fields.
import type { ThemeManifest } from "@/themes";
import manifestJson from "./manifest.json";
import { buildStudioTheme, type StudioThemeSpec } from "../_studio/build";
import { studioComponents } from "../_studio";

export const manifest = manifestJson as unknown as ThemeManifest;

const spec: StudioThemeSpec = {
  "id": "sugar-bloom",
  "colors": {
    "primary": "#C2185B",
    "primaryDark": "#9C1149",
    "secondary": "#F8BBD0",
    "background": "#FFF7FA",
    "surface": "#FCE4EC",
    "foreground": "#3B1F2B",
    "muted": "#7D5A68",
    "dark": "#3B1F2B"
  },
  "fonts": {
    "heading": "Yeseva One",
    "body": "Quicksand",
    "accent": "Sacramento"
  },
  "fontOptions": {
    "heading": [
      "Yeseva One",
      "Playfair Display",
      "Abril Fatface",
      "Fraunces",
      "Quicksand"
    ],
    "body": [
      "Quicksand",
      "Nunito",
      "DM Sans",
      "Poppins",
      "Jost"
    ],
    "accent": [
      "Sacramento",
      "Great Vibes",
      "Parisienne",
      "Dancing Script",
      "Pacifico"
    ]
  },
  "radius": "Pill",
  "brand": {
    "name": "Sugar Bloom",
    "logoText": "SB",
    "tagline": "Cakes · Pastries · Desserts"
  },
  "contact": {
    "phone": "+91 98110 23456",
    "whatsapp": "+91 98110 23456",
    "email": "hello@sugarbloom.in",
    "address": "14, Khan Market, New Delhi 110003"
  },
  "hours": [
    {
      "days": "Mon – Sun",
      "time": "10:00 AM – 10:00 PM"
    }
  ],
  "categories": [
    "Cakes",
    "Pastries",
    "Cookies & Bakes",
    "Desserts"
  ],
  "menu": [
    {
      "name": "Belgian Chocolate Truffle",
      "category": "Cakes",
      "description": "Three layers of dark chocolate sponge and ganache. 1 kg.",
      "price": 1450,
      "image": "https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=900&auto=format&fit=crop&q=75",
      "diet": "Veg",
      "badge": "Bestseller",
      "featured": true
    },
    {
      "name": "Raspberry Vanilla Layer Cake",
      "category": "Cakes",
      "description": "Vanilla chiffon, fresh raspberry cream, berry jam. 1 kg.",
      "price": 1650,
      "image": "https://images.unsplash.com/photo-1565958011703-44f9829ba187?w=900&auto=format&fit=crop&q=75",
      "diet": "Veg",
      "badge": "",
      "featured": true
    },
    {
      "name": "Coffee Walnut Slice",
      "category": "Pastries",
      "description": "Espresso buttercream, toasted walnuts.",
      "price": 220,
      "image": "https://images.unsplash.com/photo-1571115177098-24ec42ed204d?w=900&auto=format&fit=crop&q=75",
      "diet": "Veg",
      "badge": "",
      "featured": true
    },
    {
      "name": "Strawberry Panna Cotta",
      "category": "Desserts",
      "description": "Silky vanilla panna cotta with strawberry compote.",
      "price": 240,
      "image": "https://images.unsplash.com/photo-1488477181946-6428a0291777?w=900&auto=format&fit=crop&q=75",
      "diet": "Veg",
      "badge": "",
      "featured": true
    },
    {
      "name": "Mint Cupcakes (box of 4)",
      "category": "Pastries",
      "description": "Vanilla cupcakes, mint frosting, sprinkles.",
      "price": 360,
      "image": "https://images.unsplash.com/photo-1486427944299-d1955d23e34d?w=900&auto=format&fit=crop&q=75",
      "diet": "Veg",
      "badge": "",
      "featured": true
    },
    {
      "name": "Choc-chip Cookies (6)",
      "category": "Cookies & Bakes",
      "description": "Brown-butter cookies, gooey centre.",
      "price": 320,
      "image": "https://images.unsplash.com/photo-1558961363-fa8fdf82db35?w=900&auto=format&fit=crop&q=75",
      "diet": "Veg",
      "badge": "",
      "featured": true
    },
    {
      "name": "Butter Croissant",
      "category": "Cookies & Bakes",
      "description": "72-hour laminated French butter croissant.",
      "price": 160,
      "image": "https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=900&auto=format&fit=crop&q=75",
      "diet": "Veg",
      "badge": "",
      "featured": false
    },
    {
      "name": "Fudge Brownie",
      "category": "Desserts",
      "description": "Dense, fudgy, sea-salt flakes.",
      "price": 180,
      "image": "https://images.unsplash.com/photo-1606313564200-e75d5e30476c?w=900&auto=format&fit=crop&q=75",
      "diet": "Veg",
      "badge": "",
      "featured": false
    }
  ],
  "layouts": {
    "navbar": "centered",
    "hero": "collage",
    "menu": "polaroid",
    "story": "split",
    "highlights": "icons",
    "testimonials": "quote",
    "cta": "solid",
    "footer": "centered",
    "gallery": "Mosaic"
  },
  "copy": {
    "navCta": "Order a cake",
    "hero": {
      "eyebrow": "Baked with love",
      "heading": "Cakes that make every day",
      "headingAccent": "a celebration",
      "subheading": "Custom celebration cakes, delicate pastries and cookies, baked fresh every morning in our little pink kitchen.",
      "primaryCta": "See the menu",
      "secondaryCta": "Custom cake enquiry",
      "badge": "4.9★ · 2,000+ cakes baked",
      "image": "https://images.unsplash.com/photo-1565958011703-44f9829ba187?w=1200&auto=format&fit=crop&q=75",
      "imageSecondary": "https://images.unsplash.com/photo-1486427944299-d1955d23e34d?w=900&auto=format&fit=crop&q=75",
      "imageThird": "https://images.unsplash.com/photo-1488477181946-6428a0291777?w=900&auto=format&fit=crop&q=75"
    },
    "highlights": {
      "eyebrow": "Why Sugar Bloom",
      "heading": "Little details, big smiles",
      "items": [
        {
          "icon": "cake",
          "title": "Custom cakes",
          "text": "Birthdays, weddings, anything. Tell us your idea."
        },
        {
          "icon": "wheat",
          "title": "Baked fresh daily",
          "text": "Everything is made in-house each morning."
        },
        {
          "icon": "leaf",
          "title": "Eggless options",
          "text": "Most cakes can be made 100% eggless."
        },
        {
          "icon": "delivery",
          "title": "Same-day delivery",
          "text": "Order before 2 PM for delivery across the city."
        }
      ]
    },
    "story": {
      "eyebrow": "Our story",
      "heading": "From a home oven to your celebrations",
      "body": "Sugar Bloom started with birthday cakes for friends. Today our small team bakes hundreds of cakes a month, still by hand, still with real butter, Belgian chocolate and fresh fruit.",
      "image": "https://images.unsplash.com/photo-1517433670267-08bbd4be890f?w=1200&auto=format&fit=crop&q=75",
      "imageSecondary": "https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=900&auto=format&fit=crop&q=75",
      "stats": [
        {
          "value": "2k+",
          "label": "Cakes baked"
        },
        {
          "value": "4.9★",
          "label": "Customer rating"
        }
      ]
    },
    "featured": {
      "eyebrow": "Fresh today",
      "heading": "Our sweetest bestsellers",
      "intro": "Order ahead or pick up from the counter."
    },
    "reviews": {
      "heading": "Sweet words",
      "items": [
        {
          "name": "Ritika S.",
          "note": "Birthday cake",
          "quote": "The raspberry cake was the star of the party. Light, not too sweet and it looked exactly like the reference picture."
        },
        {
          "name": "Aman K.",
          "note": "Weekly regular",
          "quote": "Best croissants in Delhi. I come in every Saturday."
        },
        {
          "name": "Neha P.",
          "note": "Wedding order",
          "quote": "They made our three-tier eggless cake and it was perfect."
        }
      ]
    },
    "gallery": {
      "heading": "Made in our kitchen",
      "images": [
        {
          "image": "https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=1200&auto=format&fit=crop&q=75",
          "caption": "Chocolate truffle"
        },
        {
          "image": "https://images.unsplash.com/photo-1486427944299-d1955d23e34d?w=1200&auto=format&fit=crop&q=75",
          "caption": "Cupcakes"
        },
        {
          "image": "https://images.unsplash.com/photo-1488477181946-6428a0291777?w=1200&auto=format&fit=crop&q=75",
          "caption": "Panna cotta"
        },
        {
          "image": "https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=1200&auto=format&fit=crop&q=75",
          "caption": "Croissants"
        },
        {
          "image": "https://images.unsplash.com/photo-1558961363-fa8fdf82db35?w=1200&auto=format&fit=crop&q=75",
          "caption": "Cookies"
        }
      ]
    },
    "cta": {
      "heading": "Planning a celebration?",
      "text": "Share your date, theme and flavour; we'll design a cake just for you.",
      "buttonLabel": "Enquire on WhatsApp",
      "image": "https://images.unsplash.com/photo-1565958011703-44f9829ba187?w=1600&auto=format&fit=crop&q=75"
    },
    "footerBlurb": "Custom cakes, pastries and desserts, baked fresh daily with real butter and fresh fruit.",
    "menuPage": {
      "eyebrow": "The menu",
      "heading": "Cakes, pastries & treats",
      "subheading": "Custom orders need 48 hours' notice. Eggless versions available for most cakes.",
      "image": "https://images.unsplash.com/photo-1517433670267-08bbd4be890f?w=1600&auto=format&fit=crop&q=75",
      "cta": {
        "heading": "Want something custom?",
        "text": "Tell us the occasion and we'll sketch a design for you.",
        "buttonLabel": "Start an order",
        "image": "https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=1600&auto=format&fit=crop&q=75"
      }
    },
    "booking": {
      "heading": "Order or reserve a table",
      "subheading": "Send a request in under a minute; we confirm on WhatsApp.",
      "image": "https://images.unsplash.com/photo-1486427944299-d1955d23e34d?w=1600&auto=format&fit=crop&q=75",
      "formImage": "https://images.unsplash.com/photo-1565958011703-44f9829ba187?w=1200&auto=format&fit=crop&q=75",
      "intro": "Order a custom cake or book a table at our dessert café. Your request opens in WhatsApp.",
      "slots": [
        "11:00 AM",
        "1:00 PM",
        "3:00 PM",
        "5:00 PM",
        "7:00 PM"
      ],
      "maxGuests": 8,
      "note": "Custom cakes need 48 hours' notice."
    },
    "galleryPage": {
      "heading": "Sweet moments",
      "subheading": "A peek into our kitchen and counter.",
      "image": "https://images.unsplash.com/photo-1486427944299-d1955d23e34d?w=1600&auto=format&fit=crop&q=75"
    },
    "visit": {
      "heading": "Come say hello",
      "intro": "Find our pink door in the middle market; parking available nearby.",
      "image": "https://images.unsplash.com/photo-1517433670267-08bbd4be890f?w=1200&auto=format&fit=crop&q=75"
    }
  },
  "palettes": [
    {
      "id": "rose",
      "name": "Rose",
      "colors": {
        "primary": "#C2185B",
        "primaryDark": "#9C1149",
        "secondary": "#F8BBD0"
      },
      "gradient": {
        "enabled": false,
        "from": "#C2185B",
        "to": "#F8BBD0",
        "angle": 135
      }
    },
    {
      "id": "strawberry-milk",
      "name": "Strawberry Milk",
      "colors": {
        "primary": "#C2255C",
        "primaryDark": "#A61E4D",
        "secondary": "#FFC9DE"
      },
      "gradient": {
        "enabled": true,
        "from": "#C2255C",
        "to": "#F06595",
        "angle": 135
      }
    },
    {
      "id": "lavender",
      "name": "Lavender",
      "colors": {
        "primary": "#7048E8",
        "primaryDark": "#5F3DC4",
        "secondary": "#D0BFFF"
      },
      "gradient": {
        "enabled": true,
        "from": "#7048E8",
        "to": "#DA77F2",
        "angle": 120
      }
    },
    {
      "id": "mint",
      "name": "Mint",
      "colors": {
        "primary": "#0C8599",
        "primaryDark": "#0B7285",
        "secondary": "#C3FAE8"
      },
      "gradient": {
        "enabled": false,
        "from": "#0C8599",
        "to": "#C3FAE8",
        "angle": 135
      }
    },
    {
      "id": "caramel",
      "name": "Caramel",
      "colors": {
        "primary": "#A0522D",
        "primaryDark": "#82411F",
        "secondary": "#F5D0A9"
      },
      "gradient": {
        "enabled": false,
        "from": "#A0522D",
        "to": "#F5D0A9",
        "angle": 135
      }
    },
    {
      "id": "blueberry",
      "name": "Blueberry",
      "colors": {
        "primary": "#364FC7",
        "primaryDark": "#2B3EA3",
        "secondary": "#BAC8FF"
      },
      "gradient": {
        "enabled": true,
        "from": "#364FC7",
        "to": "#9775FA",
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

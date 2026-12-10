// Stack House: Café Studio theme (burger). Layouts, fonts, colours and content are fixed
// here by the theme; customers edit only the declared fields.
import type { ThemeManifest } from "@/themes";
import manifestJson from "./manifest.json";
import { buildStudioTheme, type StudioThemeSpec } from "../_studio/build";
import { studioComponents } from "../_studio";

export const manifest = manifestJson as unknown as ThemeManifest;

const spec: StudioThemeSpec = {
  "id": "stack-house",
  "colors": {
    "primary": "#C92A2A",
    "primaryDark": "#A61E1E",
    "secondary": "#FFD43B",
    "background": "#FFFBF0",
    "surface": "#FFF3C4",
    "foreground": "#1A1A1A",
    "muted": "#5C5C5C",
    "dark": "#111111"
  },
  "fonts": {
    "heading": "Anton",
    "body": "Rubik"
  },
  "fontOptions": {
    "heading": [
      "Anton",
      "Bebas Neue",
      "Archivo Black",
      "Oswald",
      "Righteous"
    ],
    "body": [
      "Rubik",
      "Inter",
      "Poppins",
      "DM Sans",
      "Sora"
    ]
  },
  "radius": "Square",
  "brand": {
    "name": "Stack House",
    "logoText": "SH",
    "tagline": "Smash burgers · Shakes · Fries"
  },
  "contact": {
    "phone": "+91 99000 11223",
    "whatsapp": "+91 99000 11223",
    "email": "eat@stackhouse.in",
    "address": "80 Feet Road, Koramangala, Bengaluru 560034"
  },
  "hours": [
    {
      "days": "Mon – Thu",
      "time": "12:00 PM – 11:00 PM"
    },
    {
      "days": "Fri – Sun",
      "time": "12:00 PM – 1:00 AM"
    }
  ],
  "categories": [
    "Burgers",
    "Sides",
    "Shakes",
    "Combos"
  ],
  "menu": [
    {
      "name": "The OG Smash",
      "category": "Burgers",
      "description": "Double smashed patty, American cheese, pickles, house sauce.",
      "price": 289,
      "image": "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=900&auto=format&fit=crop&q=75",
      "diet": "Non-veg",
      "badge": "Bestseller",
      "featured": true
    },
    {
      "name": "Bacon Stack",
      "category": "Burgers",
      "description": "Two patties, crispy bacon, cheddar, BBQ glaze.",
      "price": 369,
      "image": "https://images.unsplash.com/photo-1553979459-d2229ba7433b?w=900&auto=format&fit=crop&q=75",
      "diet": "Non-veg",
      "badge": "",
      "featured": true
    },
    {
      "name": "Garden Crunch",
      "category": "Burgers",
      "description": "Crispy veg patty, lettuce, tomato, chipotle mayo.",
      "price": 229,
      "image": "https://images.unsplash.com/photo-1571091718767-18b5b1457add?w=900&auto=format&fit=crop&q=75",
      "diet": "Veg",
      "badge": "",
      "featured": true
    },
    {
      "name": "Midnight Burger",
      "category": "Burgers",
      "description": "Black bun, jalapeños, pepper jack, smoky mayo.",
      "price": 329,
      "image": "https://images.unsplash.com/photo-1586190848861-99aa4a171e90?w=900&auto=format&fit=crop&q=75",
      "diet": "Non-veg",
      "badge": "Spicy",
      "featured": true
    },
    {
      "name": "Sunny Stack",
      "category": "Burgers",
      "description": "Fried egg, beef patty, cheese, crispy onions.",
      "price": 349,
      "image": "https://images.unsplash.com/photo-1565299507177-b0ac66763828?w=900&auto=format&fit=crop&q=75",
      "diet": "Non-veg",
      "badge": "",
      "featured": true
    },
    {
      "name": "Pulled Jackfruit",
      "category": "Burgers",
      "description": "BBQ jackfruit, red slaw, brioche.",
      "price": 259,
      "image": "https://images.unsplash.com/photo-1481070555726-e2fe8357725c?w=900&auto=format&fit=crop&q=75",
      "diet": "Vegan",
      "badge": "",
      "featured": true
    },
    {
      "name": "Loaded Fries",
      "category": "Sides",
      "description": "Cheese sauce, jalapeños, spring onion.",
      "price": 179,
      "image": "https://images.unsplash.com/photo-1600891964092-4316c288032e?w=900&auto=format&fit=crop&q=75",
      "diet": "Veg",
      "badge": "",
      "featured": false
    },
    {
      "name": "Thick Shakes",
      "category": "Shakes",
      "description": "Chocolate, strawberry or salted caramel.",
      "price": 199,
      "image": "https://images.unsplash.com/photo-1505252585461-04db1eb84625?w=900&auto=format&fit=crop&q=75",
      "diet": "Veg",
      "badge": "",
      "featured": false
    },
    {
      "name": "Burger Box for 2",
      "category": "Combos",
      "description": "Two burgers, fries and two shakes.",
      "price": 899,
      "image": "https://images.unsplash.com/photo-1600891964599-f61ba0e24092?w=900&auto=format&fit=crop&q=75",
      "diet": "Non-veg",
      "badge": "Value",
      "featured": false
    }
  ],
  "layouts": {
    "navbar": "bold",
    "hero": "poster",
    "menu": "tiles",
    "story": "numbers",
    "highlights": "strip",
    "testimonials": "cards",
    "cta": "solid",
    "footer": "big",
    "gallery": "Grid"
  },
  "copy": {
    "navCta": "Order now",
    "hero": {
      "eyebrow": "Smash burgers since 2019",
      "heading": "Stacked.",
      "headingAccent": "Smashed. Sauced.",
      "subheading": "Hand-smashed patties, toasted brioche and our secret house sauce. Dine in, take away or get it delivered hot.",
      "primaryCta": "See the menu",
      "secondaryCta": "Book a table",
      "badge": "4.7★ · 50k+ burgers",
      "image": "https://images.unsplash.com/photo-1586190848861-99aa4a171e90?w=1600&auto=format&fit=crop&q=75"
    },
    "highlights": {
      "items": [
        {
          "icon": "flame",
          "title": "Smashed to order"
        },
        {
          "icon": "beef",
          "title": "Fresh, never frozen"
        },
        {
          "icon": "delivery",
          "title": "Hot delivery"
        },
        {
          "icon": "clock",
          "title": "Open late"
        }
      ]
    },
    "story": {
      "eyebrow": "By the numbers",
      "heading": "Burgers worth crossing town for",
      "body": "We smash every patty to order on a screaming-hot griddle, toast every bun and make our sauces in-house. No shortcuts, just really good burgers.",
      "image": "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=1200&auto=format&fit=crop&q=75",
      "stats": [
        {
          "value": "50k+",
          "label": "Burgers served"
        },
        {
          "value": "4.7★",
          "label": "Rating"
        },
        {
          "value": "12",
          "label": "Signature stacks"
        },
        {
          "value": "30 min",
          "label": "Avg. delivery"
        }
      ]
    },
    "featured": {
      "eyebrow": "The stack",
      "heading": "Crowd favourites"
    },
    "reviews": {
      "heading": "People are talking",
      "items": [
        {
          "name": "Rahul M.",
          "note": "Delivery",
          "quote": "Arrived hot and the bun was still crispy. The OG Smash is ridiculous."
        },
        {
          "name": "Sana T.",
          "note": "Dine-in",
          "quote": "Loaded fries + a salted caramel shake = perfect Friday."
        },
        {
          "name": "Vikram R.",
          "note": "Regular",
          "quote": "Best smash burger in Bengaluru, no contest."
        }
      ]
    },
    "gallery": {
      "heading": "Fresh off the griddle",
      "images": [
        {
          "image": "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=1200&auto=format&fit=crop&q=75",
          "caption": "The OG Smash"
        },
        {
          "image": "https://images.unsplash.com/photo-1553979459-d2229ba7433b?w=1200&auto=format&fit=crop&q=75",
          "caption": "Bacon Stack"
        },
        {
          "image": "https://images.unsplash.com/photo-1565299507177-b0ac66763828?w=1200&auto=format&fit=crop&q=75",
          "caption": "Sunny Stack"
        },
        {
          "image": "https://images.unsplash.com/photo-1571091718767-18b5b1457add?w=1200&auto=format&fit=crop&q=75",
          "caption": "Garden Crunch"
        },
        {
          "image": "https://images.unsplash.com/photo-1505252585461-04db1eb84625?w=1200&auto=format&fit=crop&q=75",
          "caption": "Thick shakes"
        },
        {
          "image": "https://images.unsplash.com/photo-1481070555726-e2fe8357725c?w=1200&auto=format&fit=crop&q=75",
          "caption": "Pulled jackfruit"
        }
      ]
    },
    "cta": {
      "heading": "Hungry? We deliver.",
      "text": "Order on WhatsApp for pickup or delivery within 5 km.",
      "buttonLabel": "Order on WhatsApp",
      "image": "https://images.unsplash.com/photo-1553979459-d2229ba7433b?w=1600&auto=format&fit=crop&q=75"
    },
    "footerBlurb": "Smash burgers, loaded fries and thick shakes. Dine in, take away or delivered hot.",
    "menuPage": {
      "eyebrow": "The menu",
      "heading": "Burgers, sides & shakes",
      "subheading": "Make it a combo with fries and a shake for ₹149 more.",
      "image": "https://images.unsplash.com/photo-1553979459-d2229ba7433b?w=1600&auto=format&fit=crop&q=75",
      "cta": {
        "heading": "Feeding a crowd?",
        "text": "Party boxes for 10–100 people. Order 24 hours ahead.",
        "buttonLabel": "Order a party box",
        "image": "https://images.unsplash.com/photo-1600891964599-f61ba0e24092?w=1600&auto=format&fit=crop&q=75"
      }
    },
    "booking": {
      "heading": "Grab a table",
      "subheading": "Send a request in under a minute; we confirm on WhatsApp.",
      "image": "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=1600&auto=format&fit=crop&q=75",
      "formImage": "https://images.unsplash.com/photo-1553979459-d2229ba7433b?w=1200&auto=format&fit=crop&q=75",
      "intro": "Choose a date, time and party size. Your request opens in WhatsApp so you can send it straight to us.",
      "slots": [
        "12:00 PM",
        "1:30 PM",
        "3:00 PM",
        "7:00 PM",
        "8:30 PM",
        "10:00 PM"
      ],
      "maxGuests": 10,
      "note": "Tables are held for 15 minutes. For bigger groups, please call us."
    },
    "galleryPage": {
      "heading": "Burger porn, honestly",
      "subheading": "No filters needed.",
      "image": "https://images.unsplash.com/photo-1565299507177-b0ac66763828?w=1600&auto=format&fit=crop&q=75"
    },
    "visit": {
      "heading": "Find the stack",
      "intro": "Right on 80 Feet Road. Look for the yellow sign.",
      "image": "https://images.unsplash.com/photo-1586190848861-99aa4a171e90?w=1200&auto=format&fit=crop&q=75"
    }
  },
  "palettes": [
    {
      "id": "ketchup",
      "name": "Ketchup & Mustard",
      "colors": {
        "primary": "#C92A2A",
        "primaryDark": "#A61E1E",
        "secondary": "#FFD43B"
      },
      "gradient": {
        "enabled": false,
        "from": "#C92A2A",
        "to": "#FFD43B",
        "angle": 135
      }
    },
    {
      "id": "flame",
      "name": "Flame",
      "colors": {
        "primary": "#E8590C",
        "primaryDark": "#C2410C",
        "secondary": "#FFD43B"
      },
      "gradient": {
        "enabled": true,
        "from": "#C92A2A",
        "to": "#E8590C",
        "angle": 135
      }
    },
    {
      "id": "blackout",
      "name": "Blackout",
      "colors": {
        "primary": "#212529",
        "primaryDark": "#000000",
        "secondary": "#FFD43B"
      },
      "gradient": {
        "enabled": false,
        "from": "#212529",
        "to": "#FFD43B",
        "angle": 135
      }
    },
    {
      "id": "pickle",
      "name": "Pickle",
      "colors": {
        "primary": "#2B8A3E",
        "primaryDark": "#237032",
        "secondary": "#FFE066"
      },
      "gradient": {
        "enabled": false,
        "from": "#2B8A3E",
        "to": "#FFE066",
        "angle": 135
      }
    },
    {
      "id": "neon",
      "name": "Neon",
      "colors": {
        "primary": "#C2255C",
        "primaryDark": "#A61E4D",
        "secondary": "#74C0FC"
      },
      "gradient": {
        "enabled": true,
        "from": "#C2255C",
        "to": "#7048E8",
        "angle": 120
      }
    },
    {
      "id": "bbq",
      "name": "BBQ",
      "colors": {
        "primary": "#9C3B12",
        "primaryDark": "#7A2E0E",
        "secondary": "#FCC419"
      },
      "gradient": {
        "enabled": false,
        "from": "#9C3B12",
        "to": "#FCC419",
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

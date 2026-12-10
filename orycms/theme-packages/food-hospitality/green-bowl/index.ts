// Green Bowl: Café Studio theme (healthy). Layouts, fonts, colours and content are fixed
// here by the theme; customers edit only the declared fields.
import type { ThemeManifest } from "@/themes";
import manifestJson from "./manifest.json";
import { buildStudioTheme, type StudioThemeSpec } from "../_studio/build";
import { studioComponents } from "../_studio";

export const manifest = manifestJson as unknown as ThemeManifest;

const spec: StudioThemeSpec = {
  "id": "green-bowl",
  "colors": {
    "primary": "#15803D",
    "primaryDark": "#166534",
    "secondary": "#A3E635",
    "background": "#F7FBF3",
    "surface": "#E8F5DD",
    "foreground": "#14261A",
    "muted": "#4E6B57",
    "dark": "#14261A"
  },
  "fonts": {
    "heading": "Bricolage Grotesque",
    "body": "Nunito"
  },
  "fontOptions": {
    "heading": [
      "Bricolage Grotesque",
      "Syne",
      "Sora",
      "Fraunces",
      "Space Grotesk"
    ],
    "body": [
      "Nunito",
      "Inter",
      "DM Sans",
      "Quicksand",
      "Jost"
    ]
  },
  "radius": "Pill",
  "brand": {
    "name": "Green Bowl",
    "logoText": "GB",
    "tagline": "Bowls · Salads · Smoothies"
  },
  "contact": {
    "phone": "+91 99880 22334",
    "whatsapp": "+91 99880 22334",
    "email": "hello@greenbowl.in",
    "address": "Jubilee Hills Road No. 36, Hyderabad 500033"
  },
  "hours": [
    {
      "days": "Mon – Sat",
      "time": "8:00 AM – 9:30 PM"
    },
    {
      "days": "Sunday",
      "time": "9:00 AM – 6:00 PM"
    }
  ],
  "categories": [
    "Bowls",
    "Salads",
    "Smoothies",
    "Breakfast"
  ],
  "menu": [
    {
      "name": "Rainbow Buddha Bowl",
      "category": "Bowls",
      "description": "Chickpeas, avocado, sweet potato, greens, tahini.",
      "price": 395,
      "image": "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=900&auto=format&fit=crop&q=75",
      "diet": "Vegan",
      "badge": "Bestseller",
      "featured": true
    },
    {
      "name": "Salmon Power Bowl",
      "category": "Bowls",
      "description": "Grilled salmon, quinoa, cucumber, egg, citrus greens.",
      "price": 595,
      "image": "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=900&auto=format&fit=crop&q=75",
      "diet": "Non-veg",
      "badge": "High protein",
      "featured": true
    },
    {
      "name": "Garden Crunch Salad",
      "category": "Salads",
      "description": "Seasonal veg, seeds, lemon-herb dressing.",
      "price": 325,
      "image": "https://images.unsplash.com/photo-1540420773420-3366772f4999?w=900&auto=format&fit=crop&q=75",
      "diet": "Vegan",
      "badge": "",
      "featured": true
    },
    {
      "name": "Tropical Fruit Bowl",
      "category": "Breakfast",
      "description": "Mango, berries, banana, granola, honey.",
      "price": 295,
      "image": "https://images.unsplash.com/photo-1490474418585-ba9bad8fd0ea?w=900&auto=format&fit=crop&q=75",
      "diet": "Veg",
      "badge": "",
      "featured": true
    },
    {
      "name": "Banana Oat Smoothie",
      "category": "Smoothies",
      "description": "Banana, oats, dates, almond milk.",
      "price": 225,
      "image": "https://images.unsplash.com/photo-1505252585461-04db1eb84625?w=900&auto=format&fit=crop&q=75",
      "diet": "Vegan",
      "badge": "",
      "featured": true
    },
    {
      "name": "Market Veg Platter",
      "category": "Salads",
      "description": "Hummus, crudités, pita, olives.",
      "price": 345,
      "image": "https://images.unsplash.com/photo-1606787366850-de6330128bfc?w=900&auto=format&fit=crop&q=75",
      "diet": "Vegan",
      "badge": "",
      "featured": true
    },
    {
      "name": "Avocado Toast",
      "category": "Breakfast",
      "description": "Sourdough, smashed avocado, chilli flakes.",
      "price": 315,
      "image": "https://images.unsplash.com/photo-1484723091739-30a097e8f929?w=900&auto=format&fit=crop&q=75",
      "diet": "Vegan",
      "badge": "",
      "featured": false
    }
  ],
  "layouts": {
    "navbar": "minimal",
    "hero": "stacked",
    "menu": "cards",
    "story": "numbers",
    "highlights": "icons",
    "testimonials": "cards",
    "cta": "split",
    "footer": "centered",
    "gallery": "Grid"
  },
  "copy": {
    "navCta": "Book a table",
    "hero": {
      "eyebrow": "Eat the rainbow",
      "heading": "Real food that loves you",
      "headingAccent": "back.",
      "subheading": "Colourful bowls, crunchy salads and cold-pressed smoothies, made fresh to order with local produce.",
      "primaryCta": "See the menu",
      "secondaryCta": "Book a table",
      "badge": "100% fresh, 0% fryers",
      "image": "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=1600&auto=format&fit=crop&q=75"
    },
    "highlights": {
      "eyebrow": "Good stuff only",
      "heading": "Fresh, local, colourful",
      "items": [
        {
          "icon": "sprout",
          "title": "Local produce",
          "text": "Sourced from farms within 100 km."
        },
        {
          "icon": "leaf",
          "title": "Vegan-friendly",
          "text": "Most of the menu is plant-based."
        },
        {
          "icon": "heart",
          "title": "Macro-balanced",
          "text": "Calories and protein on every bowl."
        },
        {
          "icon": "delivery",
          "title": "Meal plans",
          "text": "Weekly plans delivered to your door."
        }
      ]
    },
    "story": {
      "eyebrow": "Our mission",
      "heading": "Healthy food that actually tastes amazing",
      "body": "We were tired of sad salads. So we built a kitchen around big flavours, crunchy textures and seasonal vegetables, and we never use a deep fryer.",
      "image": "https://images.unsplash.com/photo-1606787366850-de6330128bfc?w=1200&auto=format&fit=crop&q=75",
      "stats": [
        {
          "value": "40+",
          "label": "Local farms"
        },
        {
          "value": "0",
          "label": "Deep fryers"
        },
        {
          "value": "12k",
          "label": "Bowls a month"
        },
        {
          "value": "4.8★",
          "label": "Rating"
        }
      ]
    },
    "featured": {
      "eyebrow": "Most loved",
      "heading": "Bowls of the week",
      "intro": "Change any base or protein, just ask."
    },
    "reviews": {
      "heading": "Happy, healthy guests",
      "items": [
        {
          "name": "Sneha R.",
          "note": "Meal plan",
          "quote": "Finally a meal plan that doesn't feel like a punishment. The Buddha bowl is amazing."
        },
        {
          "name": "Karthik V.",
          "note": "Post-gym",
          "quote": "The salmon bowl is the best protein hit in Hyderabad."
        },
        {
          "name": "Lena M.",
          "note": "Weekend brunch",
          "quote": "Fresh, bright and light. The fruit bowl is gorgeous."
        }
      ]
    },
    "gallery": {
      "heading": "Made fresh today",
      "images": [
        {
          "image": "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=1200&auto=format&fit=crop&q=75",
          "caption": "Buddha bowl"
        },
        {
          "image": "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=1200&auto=format&fit=crop&q=75",
          "caption": "Salmon bowl"
        },
        {
          "image": "https://images.unsplash.com/photo-1540420773420-3366772f4999?w=1200&auto=format&fit=crop&q=75",
          "caption": "Garden salad"
        },
        {
          "image": "https://images.unsplash.com/photo-1490474418585-ba9bad8fd0ea?w=1200&auto=format&fit=crop&q=75",
          "caption": "Fruit bowl"
        },
        {
          "image": "https://images.unsplash.com/photo-1505252585461-04db1eb84625?w=1200&auto=format&fit=crop&q=75",
          "caption": "Smoothies"
        },
        {
          "image": "https://images.unsplash.com/photo-1606787366850-de6330128bfc?w=1200&auto=format&fit=crop&q=75",
          "caption": "Fresh produce"
        }
      ]
    },
    "cta": {
      "heading": "Eat well all week",
      "text": "Weekly meal plans with 5, 10 or 20 meals, delivered fresh.",
      "buttonLabel": "Ask about meal plans",
      "image": "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=1600&auto=format&fit=crop&q=75"
    },
    "footerBlurb": "Fresh bowls, salads and smoothies made to order with local produce. No fryers, ever.",
    "menuPage": {
      "eyebrow": "Menu",
      "heading": "Bowls, salads & smoothies",
      "subheading": "Calories and protein listed in store. Gluten-free options marked.",
      "image": "https://images.unsplash.com/photo-1606787366850-de6330128bfc?w=1600&auto=format&fit=crop&q=75",
      "cta": {
        "heading": "Corporate wellness lunches",
        "text": "Healthy team lunches delivered to your office.",
        "buttonLabel": "Get a quote",
        "image": "https://images.unsplash.com/photo-1540420773420-3366772f4999?w=1600&auto=format&fit=crop&q=75"
      }
    },
    "booking": {
      "heading": "Save a table",
      "subheading": "Send a request in under a minute; we confirm on WhatsApp.",
      "image": "https://images.unsplash.com/photo-1540420773420-3366772f4999?w=1600&auto=format&fit=crop&q=75",
      "formImage": "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=1200&auto=format&fit=crop&q=75",
      "intro": "Choose a date, time and party size. Your request opens in WhatsApp so you can send it straight to us.",
      "slots": [
        "8:30 AM",
        "10:00 AM",
        "12:30 PM",
        "2:00 PM",
        "7:00 PM"
      ],
      "maxGuests": 8,
      "note": "Tables are held for 15 minutes. For bigger groups, please call us."
    },
    "galleryPage": {
      "heading": "Colour on a plate",
      "subheading": "Everything made fresh, every day.",
      "image": "https://images.unsplash.com/photo-1490474418585-ba9bad8fd0ea?w=1600&auto=format&fit=crop&q=75"
    },
    "visit": {
      "heading": "Come eat the rainbow",
      "intro": "On Road No. 36, next to the park. Bike parking available.",
      "image": "https://images.unsplash.com/photo-1540420773420-3366772f4999?w=1200&auto=format&fit=crop&q=75"
    }
  },
  "palettes": [
    {
      "id": "fresh",
      "name": "Fresh Green",
      "colors": {
        "primary": "#15803D",
        "primaryDark": "#166534",
        "secondary": "#A3E635"
      },
      "gradient": {
        "enabled": false,
        "from": "#15803D",
        "to": "#A3E635",
        "angle": 135
      }
    },
    {
      "id": "lime",
      "name": "Lime Splash",
      "colors": {
        "primary": "#3F6212",
        "primaryDark": "#365314",
        "secondary": "#BEF264"
      },
      "gradient": {
        "enabled": true,
        "from": "#15803D",
        "to": "#65A30D",
        "angle": 135
      }
    },
    {
      "id": "berry",
      "name": "Berry",
      "colors": {
        "primary": "#BE185D",
        "primaryDark": "#9D174D",
        "secondary": "#F9A8D4"
      },
      "gradient": {
        "enabled": true,
        "from": "#BE185D",
        "to": "#7C3AED",
        "angle": 135
      }
    },
    {
      "id": "ocean",
      "name": "Ocean",
      "colors": {
        "primary": "#0E7490",
        "primaryDark": "#155E75",
        "secondary": "#67E8F9"
      },
      "gradient": {
        "enabled": false,
        "from": "#0E7490",
        "to": "#67E8F9",
        "angle": 135
      }
    },
    {
      "id": "citrus",
      "name": "Citrus",
      "colors": {
        "primary": "#C2410C",
        "primaryDark": "#9A3412",
        "secondary": "#FDE047"
      },
      "gradient": {
        "enabled": true,
        "from": "#C2410C",
        "to": "#CA8A04",
        "angle": 135
      }
    },
    {
      "id": "earth",
      "name": "Earth",
      "colors": {
        "primary": "#78350F",
        "primaryDark": "#5C2809",
        "secondary": "#D9F99D"
      },
      "gradient": {
        "enabled": false,
        "from": "#78350F",
        "to": "#D9F99D",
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

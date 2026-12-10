// Google Fonts the theme renderer can load, with the weights each family actually has.
// Google rejects a request for a weight a family lacks, so every font a theme offers must be
// listed here (enforced by a test over all theme packages).

const FULL = "400;500;600;700;800";

export const FONT_WEIGHTS: Record<string, string> = {
  // Sans / serif text and display families with the full 400–800 range
  Inter: FULL,
  Montserrat: FULL,
  "DM Sans": FULL,
  Manrope: FULL,
  Outfit: FULL,
  Poppins: FULL,
  "Plus Jakarta Sans": FULL,
  Jost: FULL,
  Sora: FULL,
  Nunito: FULL,
  Rubik: FULL,
  Mukta: FULL,
  Syne: FULL,
  "Baloo 2": FULL,
  "Bricolage Grotesque": FULL,
  Cinzel: FULL,
  Fraunces: FULL,
  "Playfair Display": FULL,
  // Partial ranges
  Oswald: "400;500;600;700",
  Fredoka: "400;500;600;700",
  "Space Grotesk": "400;500;600;700",
  Quicksand: "400;500;600;700",
  Teko: "400;500;600;700",
  "Josefin Sans": "400;500;600;700",
  "IBM Plex Mono": "400;500;600;700",
  "Cormorant Garamond": "400;500;600;700",
  Lora: "400;500;600;700",
  "Dancing Script": "400;500;600;700",
  Caveat: "400;500;600;700",
  Kalam: "400;700",
  "Libre Baskerville": "400;700",
  // Single-weight display and script families
  Anton: "400",
  "Bebas Neue": "400",
  "Archivo Black": "400",
  "Abril Fatface": "400",
  "Yeseva One": "400",
  Marcellus: "400",
  Righteous: "400",
  Lobster: "400",
  Pacifico: "400",
  Shrikhand: "400",
  "Rozha One": "400",
  "Great Vibes": "400",
  Parisienne: "400",
  Allura: "400",
  Sacramento: "400",
  "Alex Brush": "400",
  Satisfy: "400",
  "Kaushan Script": "400",
};

export const isKnownFont = (family: string) => Object.prototype.hasOwnProperty.call(FONT_WEIGHTS, family);

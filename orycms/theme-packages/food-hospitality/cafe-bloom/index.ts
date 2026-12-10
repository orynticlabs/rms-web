// Bloom: a modern café theme with script (cursive) accents: centered navigation, full-bleed
// hero, printed-menu layout, centered story and footer. Reservations, gallery, opening hours,
// reviews and banners reuse Hearth's approved sections.
import type { ThemeComponentRegistry, ThemeConfig, ThemeManifest } from "@/themes";
import manifestJson from "./manifest.json";
import configJson from "./theme.config.json";
import Navbar from "./sections/Navbar";
import Hero from "./sections/Hero";
import MenuGrid from "./sections/MenuGrid";
import Story from "./sections/Story";
import ContactFooter from "./sections/ContactFooter";
import Testimonials from "../cafe-hearth/sections/Testimonials";
import GalleryGrid from "../cafe-hearth/sections/GalleryGrid";
import ReservationForm from "../cafe-hearth/sections/ReservationForm";
import OpeningHours from "../cafe-hearth/sections/OpeningHours";
import CtaBanner from "../cafe-hearth/sections/CtaBanner";

// JSON imports widen literal types; the validation layer checks the real values at load.
export const manifest = manifestJson as unknown as ThemeManifest;
export const config = configJson as unknown as ThemeConfig;

export const components: ThemeComponentRegistry = {
  navbar: Navbar,
  hero: Hero,
  story: Story,
  "menu-grid": MenuGrid,
  testimonials: Testimonials,
  "gallery-grid": GalleryGrid,
  "reservation-form": ReservationForm,
  "opening-hours": OpeningHours,
  "cta-banner": CtaBanner,
  "contact-footer": ContactFooter,
};

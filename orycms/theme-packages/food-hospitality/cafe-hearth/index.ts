// Hearth: café & restaurant theme package (manifest, configuration and approved sections).
import type { ThemeComponentRegistry, ThemeConfig, ThemeManifest } from "@/themes";
import manifestJson from "./manifest.json";
import configJson from "./theme.config.json";
import Navbar from "./sections/Navbar";
import Hero from "./sections/Hero";
import Story from "./sections/Story";
import MenuGrid from "./sections/MenuGrid";
import Testimonials from "./sections/Testimonials";
import GalleryGrid from "./sections/GalleryGrid";
import ReservationForm from "./sections/ReservationForm";
import OpeningHours from "./sections/OpeningHours";
import CtaBanner from "./sections/CtaBanner";
import ContactFooter from "./sections/ContactFooter";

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

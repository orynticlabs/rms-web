// Café Studio: one approved component set with several layouts per section. Each theme built on
// it (food-hospitality/*) fixes its own layout combination, fonts, colours and content; layouts
// are structural props, so customers can't change them.
import type { ThemeComponentRegistry } from "@/themes";
import Navbar from "./sections/Navbar";
import Hero from "./sections/Hero";
import Highlights from "./sections/Highlights";
import MenuGrid from "./sections/MenuGrid";
import Story from "./sections/Story";
import Testimonials from "./sections/Testimonials";
import CtaBanner from "./sections/CtaBanner";
import ContactFooter from "./sections/ContactFooter";
import GalleryGrid from "../cafe-hearth/sections/GalleryGrid";
import ReservationForm from "../cafe-hearth/sections/ReservationForm";
import OpeningHours from "../cafe-hearth/sections/OpeningHours";

export const STUDIO_REGISTRY = "cafe-studio";

export const studioComponents: ThemeComponentRegistry = {
  navbar: Navbar,
  hero: Hero,
  highlights: Highlights,
  "menu-grid": MenuGrid,
  story: Story,
  testimonials: Testimonials,
  "cta-banner": CtaBanner,
  "contact-footer": ContactFooter,
  "gallery-grid": GalleryGrid,
  "reservation-form": ReservationForm,
  "opening-hours": OpeningHours,
};

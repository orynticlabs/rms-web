// Theme Hub: the contract every OryCMS website theme package follows.
//
// A theme package = manifest.json (metadata + compatibility) + theme.config.json (editable
// properties, defaults and page/section layout) + a registry of approved React section
// components. Only components compiled into OryCMS are ever rendered; uploaded packages
// contribute metadata and configuration, never executable code.

import type { ComponentType } from "react";
import type { PAGE_TYPES, SECTION_TYPES, THEME_CATEGORIES, THEME_STATUSES } from "./theme.constants";

export type ThemeStatus = (typeof THEME_STATUSES)[number];
export type ThemeCategory = (typeof THEME_CATEGORIES)[number];
export type ThemePageType = (typeof PAGE_TYPES)[number];
export type ThemeSectionType = (typeof SECTION_TYPES)[number];

/** manifest.json */
export interface ThemeManifest {
  /** Globally unique, kebab-case, e.g. "rental-modern". */
  id: string;
  name: string;
  description: string;
  /** Semver, e.g. "1.0.0". */
  version: string;
  category: ThemeCategory;
  status: ThemeStatus;
  /** Product slugs (catalog `product_slug`) this theme is designed for. */
  compatibleProductIds: string[];
  /** Plan ids (`<productSlug>:<plan>`) allowed to use the theme; must belong to a compatible product. */
  eligiblePlanIds: string[];
  supportedPages: ThemePageType[];
  supportedSections: ThemeSectionType[];
  /** Paths under /public, served as static files. */
  previews: { desktop?: string; mobile?: string };
  /** Which renderer contract the package targets. */
  renderer: { name: "orycms-react-theme"; version: string };
  /** Key in the component registry (theme.registry.ts) that provides this theme's sections. */
  componentRegistry: string;
  author?: string;
}

export type ThemeFieldType =
  | "color"
  | "font"
  | "text"
  | "textarea"
  | "image"
  | "boolean"
  | "select"
  | "number"
  /** Array of objects; each item is edited with `itemFields`. */
  | "list"
  /** Array of plain strings. */
  | "stringList"
  /** A link: https://, mailto:, tel: or a path on the site. */
  | "url";

/**
 * One editable property in theme.config.json. For global fields `path` is a dot path into
 * `settings` (e.g. "colors.primary"); for section fields it is a key in the section's `props`;
 * for list item fields it is a key in each item.
 */
export interface ThemeConfigField {
  path: string;
  label: string;
  type: ThemeFieldType;
  group: string;
  required?: boolean;
  /** Allowed values for select/font fields. */
  options?: string[];
  description?: string;
  placeholder?: string;
  /** text/textarea/stringList items. */
  maxLength?: number;
  /** number fields; list/stringList item counts. */
  min?: number;
  max?: number;
  /** list fields: the fields of each item. */
  itemFields?: ThemeConfigField[];
  /** list fields: item property shown as the row title. */
  itemLabel?: string;
}

export type ThemeSettings = {
  colors: Record<string, string>;
  /** accentFont: optional script/display font for flourishes (CSS var --t-font-accent). */
  typography: { headingFont: string; bodyFont: string; accentFont?: string };
  brand: { name: string; logoText: string; tagline?: string; logoImage?: string };
} & Record<string, unknown>;

/** A section instance placed on a page. `props` are the section's editable content defaults. */
export interface ThemeSectionInstance {
  id: string;
  type: ThemeSectionType;
  visible: boolean;
  props: Record<string, unknown>;
}

export interface ThemePageConfig {
  title: string;
  sections: ThemeSectionInstance[];
}

/** theme.config.json */
export interface ThemeConfig {
  themeId: string;
  settings: ThemeSettings;
  /** Editable global settings. */
  fields: ThemeConfigField[];
  /** Editable props per section type (keys of ThemeSectionInstance.props). */
  sectionFields?: Partial<Record<ThemeSectionType, ThemeConfigField[]>>;
  pages: Partial<Record<ThemePageType, ThemePageConfig>>;
  /**
   * Which settings come from the customer's Business Setup (see theme.profile.ts). Omit to use
   * the standard bindings for every declared field they apply to.
   */
  profileBindings?: ProfileBinding[];
  /**
   * Admin-defined colour presets customers can pick (solid or linear gradient). Each sets only
   * declared colour fields (`colors.*`) and, optionally, the `gradient.*` settings.
   */
  palettes?: ThemePalette[];
}

/** Linear gradient used for buttons and accents when enabled (settings.gradient). */
export interface ThemeGradient {
  enabled: boolean;
  from: string;
  to: string;
  /** Degrees, 0–360. */
  angle: number;
}

export interface ThemePalette {
  id: string;
  name: string;
  colors: Record<string, string>;
  gradient?: ThemeGradient;
}

/** Business Setup field a theme setting can be bound to. */
export type ProfileField =
  | "name"
  | "initials"
  | "logo"
  | "phone"
  | "whatsapp"
  | "email"
  | "address"
  | "website"
  | "hours"
  | "social.instagram"
  | "social.facebook"
  | "social.youtube"
  | "social.x"
  | "social.linkedin";

/**
 * A settings path filled from the Business Setup instead of the theme. Not editable in the theme
 * editor unless `overridable` (then a customer value that differs from the theme default wins).
 */
export interface ProfileBinding {
  path: string;
  from: ProfileField;
  overridable?: boolean;
}

/** What every approved section component receives. */
export interface ThemeSectionProps<P = Record<string, unknown>> {
  props: P;
  settings: ThemeSettings;
  /** Pages available on the site, for navigation. */
  pages: { type: ThemePageType; title: string }[];
  activePage: ThemePageType;
  onNavigate?: (page: ThemePageType) => void;
}

export type ThemeSectionComponent = ComponentType<ThemeSectionProps>;

/** Approved React components for a theme package, keyed by section type. */
export type ThemeComponentRegistry = Partial<Record<ThemeSectionType, ThemeSectionComponent>>;

/** Where a registered theme came from: shipped in code, or registered from an uploaded manifest. */
export type ThemeSource = "package" | "registered";

/** A theme as the Theme Hub holds it: manifest + config + where it came from. */
export interface RegisteredTheme {
  manifest: ThemeManifest;
  config: ThemeConfig | null;
  source: ThemeSource;
  registeredAt: string;
  updatedAt: string;
}

export interface ThemeVersionSummary {
  id: string;
  version: string;
  hasConfig: boolean;
  createdAt: string;
  createdBy: string | null;
}

/** A registry theme as the Theme Hub API returns it. */
export interface ServerTheme extends RegisteredTheme {
  activeVersionId: string | null;
  versions: ThemeVersionSummary[];
  /** Customer websites using the theme (selected) and live on it. */
  usage: { storefronts: number; live: number };
}

/* ---------------------------- products & plans --------------------------- */

export interface ProductRef {
  id: string;
  name: string;
  industry: string;
}

export interface PlanRef {
  /** `<productSlug>:<plan>` so plan names that repeat across products stay distinct. */
  id: string;
  productId: string;
  name: string;
  /** 1 = entry plan. */
  tier: number;
}

export interface ProductCompatibility {
  themeId: string;
  productIds: string[];
}

export interface PlanEligibility {
  themeId: string;
  planIds: string[];
}

/* -------------------------------- validation ------------------------------ */

export type ValidationSeverity = "error" | "warning";

export interface ValidationIssue {
  severity: ValidationSeverity;
  /** Stable machine code, e.g. "manifest.id.duplicate". */
  code: string;
  /** Field or area the issue relates to, e.g. "manifest.version". */
  path: string;
  message: string;
}

export interface ValidationResult {
  valid: boolean;
  errors: ValidationIssue[];
  warnings: ValidationIssue[];
  checkedAt: string;
}

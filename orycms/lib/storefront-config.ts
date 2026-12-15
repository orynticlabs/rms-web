import { toThemeMenuItems } from "./menu-types";
import { toPublicMenuItems, type StorefrontPayload } from "./public-api";
import { THEME_PACKAGES, type ThemeConfig } from "@/themes";

// Storefront auto-configuration — turns "what the tenant already told us" into a ready theme
// with no manual work in the theme editor. Every rule applied is also returned as a `decision`
// so the admin "My Website" page can show the tenant exactly what was configured and why.
//
// Precedence, lowest to highest:
//   1. the theme package's shipped defaults
//   2. live business data — business profile, live menu — which overrides theme copy for the
//      fields it owns (brand, contact, hours, menu), so there's one source of truth for each
//
// There used to be a third, higher-precedence layer here: content the tenant saved in the
// catalog theme studio (via the shared Neon DB), plus a final plan-entitlements pass that
// trimmed pages/sections per pricing tier. Both were removed along with this app's dependency on
// the catalog/Neon identity layer — every tenant now gets the theme package's own multi-page
// layout with no menu-item cap, and selects/changes their theme locally (orycms/lib/storefront.ts#selectTheme).

export interface AutoConfigDecision {
  label: string;
  detail: string;
  source: "business-profile" | "menu";
}

export interface ResolvedStorefront {
  outletId: string;
  themeId: string;
  registryKey: string;
  config: ThemeConfig;
  decisions: AutoConfigDecision[];
}

/** "Mon–Fri: 8 AM – 10 PM; Sat–Sun: 9 AM – 11 PM" (or one per line) → theme hours rows. */
function parseHours(hours: string): { days: string; time: string }[] {
  return hours
    .split(/[\n;]+/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const idx = line.indexOf(": ");
      return idx > 0 ? { days: line.slice(0, idx).trim(), time: line.slice(idx + 2).trim() } : { days: "", time: line };
    });
}

function initials(name: string): string {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]!.toUpperCase())
      .join("") || name.slice(0, 2).toUpperCase()
  );
}

/** Replaces `from` with `to` in every string prop of every section (headings, captions, copy). */
function replaceInSectionText(config: ThemeConfig, from: string, to: string): void {
  if (!from || from === to) return;
  const walk = (v: unknown): unknown =>
    typeof v === "string" ? v.split(from).join(to) : Array.isArray(v) ? v.map(walk) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, walk(x)])) : v;
  for (const page of Object.values(config.pages)) {
    if (page) page.sections = page.sections.map((sec) => ({ ...sec, props: walk(sec.props) as Record<string, unknown> }));
  }
}

/** Clears every contact/brand/hours value that still equals the theme package's sample data, so
 * a tenant who hasn't entered their own details yet never shows the sample café's to customers. */
function stripSampleDetails(settings: ThemeConfig["settings"], sample: ThemeConfig["settings"]): void {
  const s = settings as Record<string, unknown> & { brand: ThemeConfig["settings"]["brand"] };
  const sampleContact = (sample.contact ?? {}) as Record<string, unknown>;
  const contact = { ...((s.contact ?? {}) as Record<string, unknown>) };
  for (const key of Object.keys(contact)) if (contact[key] === sampleContact[key]) delete contact[key];
  s.contact = contact;
  if (JSON.stringify(s.hours ?? []) === JSON.stringify(sample.hours ?? [])) s.hours = [];
  if (s.brand.name === sample.brand.name) s.brand = { ...s.brand, name: "Our Menu", logoText: "M" };
  if (s.brand.tagline === sample.brand.tagline) s.brand = { ...s.brand, tagline: "" };
}

/** Builds the themed site from one backend storefront payload (GET /public/sites/:slug or
 * /public/outlets/:id/menu). `fallbackThemeId` is used when the outlet hasn't picked a theme. */
export function resolveStorefront(payload: StorefrontPayload, fallbackThemeId?: string | null): ResolvedStorefront | null {
  const o = payload.outlet;
  const profile = {
    businessName: o.businessName,
    businessLogo: o.logoUrl,
    phone: o.phone,
    address: o.address,
    city: o.city,
    state: o.state,
    pincode: o.pincode,
    businessHours: o.businessHours,
  };
  const menuItems = toPublicMenuItems(payload);

  const themeId = o.themeId ?? fallbackThemeId ?? null;
  const pkg = themeId ? THEME_PACKAGES.find((p) => p.manifest.id === themeId) : undefined;
  if (!themeId || !pkg) return null;

  const decisions: AutoConfigDecision[] = [];

  // 1. Theme content: the package defaults — cloned, never mutate the shared package config.
  const config = structuredClone(pkg.config);

  // 2. Live business data owns these fields.
  const settings = config.settings as ThemeConfig["settings"] & {
    contact?: Record<string, string>;
    hours?: { days: string; time: string }[];
    menu?: unknown;
    social?: Record<string, string>;
  };

  // Theme packages ship a fictional café's name, phone, WhatsApp, email, address, hours and
  // tagline. Any value still identical to the package sample was never really set by this
  // tenant — clear it, so real customers only ever see the tenant's own details (business
  // profile below), or the section renders without it.
  stripSampleDetails(settings, pkg.config.settings);

  if (profile?.businessName) {
    settings.brand = { ...settings.brand, name: profile.businessName, logoText: initials(profile.businessName) };
    if (profile.businessLogo) settings.brand.logoImage = profile.businessLogo;
    // Template copy mentions the sample café by name ("Moments from Saffron & Bean").
    replaceInSectionText(config, pkg.config.settings.brand.name, profile.businessName);
    decisions.push({
      source: "business-profile",
      label: "Business name & logo",
      detail: `Shown as “${profile.businessName}”${profile.businessLogo ? " with your uploaded logo" : " (no logo uploaded yet — initials are used)"}.`,
    });
  }

  if (profile && (profile.phone || profile.address)) {
    const address = [profile.address, profile.city, profile.state, profile.pincode].filter(Boolean).join(", ");
    settings.contact = {
      ...(settings.contact ?? {}),
      ...(profile.phone ? { phone: profile.phone, whatsapp: settings.contact?.whatsapp || profile.phone } : {}),
      ...(address ? { address } : {}),
    };
    decisions.push({
      source: "business-profile",
      label: "Contact details",
      detail: "Phone, WhatsApp and address come from your business profile, so the reservation and contact buttons reach you.",
    });
  }

  if (profile?.businessHours) {
    settings.hours = parseHours(profile.businessHours);
    decisions.push({ source: "business-profile", label: "Opening hours", detail: `“${profile.businessHours}”` });
  }

  settings.menu = toThemeMenuItems(menuItems);
  decisions.push({
    source: "menu",
    label: "Menu",
    detail:
      menuItems.length === 0
        ? "No available menu items yet — add some in Catalog and they'll appear automatically."
        : `${menuItems.length} available item${menuItems.length === 1 ? "" : "s"} from your admin menu, live — changes show up on the next page load.`,
  });

  // The theme's booking form saves into Reservations instead of only opening WhatsApp
  // (cafe-hearth/sections/ReservationForm.tsx) — the one backend's public booking endpoint.
  (config.settings as { booking?: unknown }).booking = { endpoint: `/api/backend/public/outlets/${o.id}/reservations`, tenantId: o.id };

  return { outletId: o.id, themeId, registryKey: pkg.manifest.componentRegistry, config, decisions };
}

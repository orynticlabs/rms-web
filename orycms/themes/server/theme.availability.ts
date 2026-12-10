// Who may use a theme. Pure functions shared by the admin API, the catalog bridge and the
// customer studio, so every surface applies the same rules.

import { COMPONENT_REGISTRIES } from "../theme.registry";
import type { ThemeStatus } from "../theme.types";

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

/** `<productSlug>:<plan slug>`, the plan id format used by manifests and orycms_theme_plans. */
export function planIdFor(productSlug: string, planName: string): string {
  return `${productSlug}:${slug(planName)}`;
}

export interface ThemeAvailabilityInput {
  status: ThemeStatus | string;
  componentRegistry: string;
  hasConfig: boolean;
  productIds: string[];
  planIds: string[];
}

export type Availability = { ok: true } | { ok: false; code: "NOT_PUBLISHED" | "NOT_RENDERABLE" | "PRODUCT" | "NO_PLAN" | "PLAN"; reason: string };

/**
 * Can a customer on `planId` for `productSlug` select (or keep editing) this theme?
 * Only published themes with a configuration and an approved component registry qualify.
 */
export function customerAvailability(theme: ThemeAvailabilityInput, productSlug: string, planId: string | null): Availability {
  if (theme.status !== "published") return { ok: false, code: "NOT_PUBLISHED", reason: "This theme isn't published." };
  if (!theme.hasConfig || !COMPONENT_REGISTRIES[theme.componentRegistry]) {
    return { ok: false, code: "NOT_RENDERABLE", reason: "This theme has no approved components in this build." };
  }
  if (!theme.productIds.includes(productSlug)) return { ok: false, code: "PRODUCT", reason: "This theme isn't available for your product." };
  if (!planId) return { ok: false, code: "NO_PLAN", reason: "We couldn't find an active plan for this purchase." };
  if (!theme.planIds.includes(planId)) return { ok: false, code: "PLAN", reason: "Your plan doesn't include this theme." };
  return { ok: true };
}

/** The "Developed by Oryntic Labs" credit is locked on every plan except Custom/Enterprise. */
export function canRemovePlatformCredit(planName: string | null | undefined): boolean {
  return !!planName && /^(custom|enterprise)$/i.test(planName.trim());
}

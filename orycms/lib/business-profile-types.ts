// Types/constants shared between the server (orycms/lib/business-profile.ts, which imports
// tenant-db.ts -> `pg` and cache.ts -> `ioredis`) and client code (app/admin/settings/page.tsx's
// BusinessProfileCard). Deliberately its own file with NO server imports — same reasoning as
// voice-settings-types.ts: a client component importing a VALUE (not just a type) from a file
// that transitively requires `pg`/`ioredis` pulls Node builtins like `dns` into the browser
// bundle and breaks the build. Keep it this way.

export const BUSINESS_TYPES = ["restaurant", "cafe", "cloud_kitchen", "bakery", "bar", "food_truck", "catering", "other"] as const;
export type BusinessType = (typeof BUSINESS_TYPES)[number];

// ISO 4217 — kept short and India-first since every tenant today is an Indian outlet (GST/FSSAI
// product, same reasoning as analytics.ts's TZ constant), not a claim that this is exhaustive.
export const CURRENCIES = ["INR", "USD", "GBP", "EUR", "AED", "SGD"] as const;
export const TIMEZONES = ["Asia/Kolkata", "Asia/Dubai", "Asia/Singapore", "Europe/London", "America/New_York"] as const;

export const PAN_RE = /^[A-Z]{5}[0-9]{4}[A-Z]$/;
export const BUSINESS_EMAIL_RE = /^\S+@\S+\.\S+$/;

export interface BusinessProfile {
  businessName: string;
  /** Registered/legal entity name, if different from the trading name shown to customers
   * (e.g. "Sharma Foods Pvt Ltd" trading as "Matrix Café"). Optional — most small operators don't
   * have one distinct from businessName. */
  legalBusinessName: string;
  phone: string;
  businessEmail: string | null;
  website: string | null;
  address: string;
  city: string;
  state: string;
  pincode: string;
  /** GST registration — optional, not every small café/cloud kitchen is GST-registered. */
  gstin: string | null;
  /** FSSAI food business license/registration number (India) — required to legally operate a
   * food business, surfaced as its own field so onboarding/compliance can't miss it. */
  fssaiNumber: string | null;
  pan: string | null;
  businessType: BusinessType | null;
  currency: string;
  timezone: string;
  businessHours: string;
}

/** What GET /api/business-profile returns. `restaurantId` is server-generated and never
 * user-editable; `businessLogo` is set only via POST/DELETE /api/business-profile/logo, never PUT. */
export interface BusinessProfileWithLogo extends BusinessProfile {
  businessLogo: string | null;
  restaurantId: string;
}

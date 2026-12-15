import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/session";
import { hasPermission } from "@/lib/permissions";
import { fail } from "@/lib/api";
import {
  getBusinessProfile,
  upsertBusinessProfile,
  BUSINESS_TYPES,
  CURRENCIES,
  TIMEZONES,
  PAN_RE,
  BUSINESS_EMAIL_RE,
  type BusinessProfile,
  type BusinessType,
} from "@/lib/business-profile";
import { GSTIN_RE } from "@/lib/gstin-verify";
import { StepTimer } from "@/lib/request-log";

const FSSAI_RE = /^\d{14}$/;
// Loose on purpose — this only guards against obvious garbage ("not a url at all"), not full RFC
// validation; a business's real website should never be rejected over a pattern edge case.
const WEBSITE_RE = /^https?:\/\/.+\..+/i;

function fail400(timer: StepTimer, route: string, code: string, message: string) {
  timer.log(route, 400);
  return NextResponse.json({ success: false, error: { code, message } }, { status: 400 });
}

// GET is deliberately NOT permission-gated beyond sign-in: every role's Profile page shows the
// Restaurant ID from this same endpoint (app/admin/profile/page.tsx), which isn't sensitive
// settings data — only PUT (actually changing business details) requires "settings" access.
export async function GET() {
  const timer = new StepTimer();
  const user = await getSessionUser();
  timer.mark("session");
  if (!user) {
    timer.log("GET /api/business-profile", 401);
    return NextResponse.json({ success: false, error: { code: "UNAUTHORIZED", message: "Please sign in." } }, { status: 401 });
  }

  const profile = await getBusinessProfile(user.tenantId);
  timer.mark("fetch");
  timer.log("GET /api/business-profile", 200);
  return NextResponse.json({ success: true, data: { profile } });
}

export async function PUT(request: Request) {
  const timer = new StepTimer();
  const user = await getSessionUser();
  timer.mark("session");
  if (!user) {
    timer.log("PUT /api/business-profile", 401);
    return NextResponse.json({ success: false, error: { code: "UNAUTHORIZED", message: "Please sign in." } }, { status: 401 });
  }
  // Owner and Administrator today (orycms/lib/permissions.ts) — every other role can still GET
  // (e.g. to show the business name on a screen) but not change business settings.
  if (!hasPermission(user.role, "settings", "write")) return fail(403, "FORBIDDEN", "Your role doesn't have access to this.");

  const body = await request.json().catch(() => null);
  const str = (v: unknown) => (typeof v === "string" ? v : "");
  const optionalStr = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : null);
  const oneOf = <T extends string>(v: unknown, options: readonly T[]): T | null => (options.includes(v as T) ? (v as T) : null);

  const profile: BusinessProfile = {
    businessName: str(body?.businessName).trim(),
    legalBusinessName: str(body?.legalBusinessName).trim(),
    phone: str(body?.phone).trim(),
    businessEmail: optionalStr(body?.businessEmail)?.toLowerCase() ?? null,
    website: optionalStr(body?.website),
    address: str(body?.address).trim(),
    city: str(body?.city).trim(),
    state: str(body?.state).trim(),
    pincode: str(body?.pincode).trim(),
    gstin: optionalStr(body?.gstin)?.toUpperCase() ?? null,
    fssaiNumber: optionalStr(body?.fssaiNumber),
    pan: optionalStr(body?.pan)?.toUpperCase() ?? null,
    businessType: oneOf(body?.businessType, BUSINESS_TYPES) as BusinessType | null,
    currency: oneOf(body?.currency, CURRENCIES) ?? "INR",
    timezone: oneOf(body?.timezone, TIMEZONES) ?? "Asia/Kolkata",
    businessHours: str(body?.businessHours).trim(),
  };

  const ROUTE = "PUT /api/business-profile";
  if (!profile.businessName) return fail400(timer, ROUTE, "INVALID_NAME", "Business name is required.");
  if (profile.businessEmail && !BUSINESS_EMAIL_RE.test(profile.businessEmail)) return fail400(timer, ROUTE, "INVALID_EMAIL", "Enter a valid business email address.");
  if (profile.website && !WEBSITE_RE.test(profile.website)) return fail400(timer, ROUTE, "INVALID_WEBSITE", "Website must be a full URL, e.g. https://example.com.");
  if (profile.gstin && !GSTIN_RE.test(profile.gstin)) return fail400(timer, ROUTE, "INVALID_GSTIN", "That doesn't look like a valid 15-character GSTIN.");
  if (profile.fssaiNumber && !FSSAI_RE.test(profile.fssaiNumber)) return fail400(timer, ROUTE, "INVALID_FSSAI", "FSSAI license/registration number must be 14 digits.");
  if (profile.pan && !PAN_RE.test(profile.pan)) return fail400(timer, ROUTE, "INVALID_PAN", "Enter a valid 10-character PAN, e.g. ABCDE1234F.");

  const saved = await upsertBusinessProfile(user.tenantId, profile);
  timer.mark("save");
  timer.log(ROUTE, 200);
  return NextResponse.json({ success: true, data: { profile: saved } });
}

import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/session";
import { getBusinessProfile, upsertBusinessProfile, type BusinessProfile } from "@/lib/business-profile";
import { GSTIN_RE } from "@/lib/gstin-verify";
import { StepTimer } from "@/lib/request-log";

const FSSAI_RE = /^\d{14}$/;

export async function GET() {
  const timer = new StepTimer();
  const user = await getSessionUser();
  timer.mark("session");
  if (!user) {
    timer.log("GET /api/business-profile", 401);
    return NextResponse.json({ success: false, error: { code: "UNAUTHORIZED", message: "Please sign in." } }, { status: 401 });
  }

  const profile = await getBusinessProfile(user.id);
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

  const body = await request.json().catch(() => null);
  const str = (v: unknown) => (typeof v === "string" ? v : "");
  const optionalStr = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : null);

  const profile: BusinessProfile = {
    businessName: str(body?.businessName).trim(),
    phone: str(body?.phone).trim(),
    address: str(body?.address).trim(),
    city: str(body?.city).trim(),
    state: str(body?.state).trim(),
    pincode: str(body?.pincode).trim(),
    gstin: optionalStr(body?.gstin)?.toUpperCase() ?? null,
    fssaiNumber: optionalStr(body?.fssaiNumber),
    businessHours: str(body?.businessHours).trim(),
  };

  if (!profile.businessName) {
    timer.log("PUT /api/business-profile", 400);
    return NextResponse.json({ success: false, error: { code: "INVALID_NAME", message: "Business name is required." } }, { status: 400 });
  }
  if (profile.gstin && !GSTIN_RE.test(profile.gstin)) {
    timer.log("PUT /api/business-profile", 400);
    return NextResponse.json({ success: false, error: { code: "INVALID_GSTIN", message: "That doesn't look like a valid 15-character GSTIN." } }, { status: 400 });
  }
  if (profile.fssaiNumber && !FSSAI_RE.test(profile.fssaiNumber)) {
    timer.log("PUT /api/business-profile", 400);
    return NextResponse.json({ success: false, error: { code: "INVALID_FSSAI", message: "FSSAI license/registration number must be 14 digits." } }, { status: 400 });
  }

  const saved = await upsertBusinessProfile(user.id, profile);
  timer.mark("save");
  timer.log("PUT /api/business-profile", 200);
  return NextResponse.json({ success: true, data: { profile: saved } });
}

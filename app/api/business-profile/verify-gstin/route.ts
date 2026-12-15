import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/session";
import { hasPermission } from "@/lib/permissions";
import { fail } from "@/lib/api";
import { verifyGstin, GstinVerifyError, GSTIN_RE } from "@/lib/gstin-verify";
import { checkRateLimit } from "@/lib/rate-limit";
import { StepTimer } from "@/lib/request-log";

const ROUTE = "POST /api/business-profile/verify-gstin";

// New Delhi — neutral India-wide fallback when the browser didn't share a location (Instantpay
// requires lat/long on every call; see orycms/lib/gstin-verify.ts).
const FALLBACK_LAT = 28.6139;
const FALLBACK_LNG = 77.209;

export async function POST(request: Request) {
  const timer = new StepTimer();
  const user = await getSessionUser();
  timer.mark("session");
  if (!user) {
    timer.log(ROUTE, 401);
    return NextResponse.json({ success: false, error: { code: "UNAUTHORIZED", message: "Please sign in." } }, { status: 401 });
  }
  if (!hasPermission(user.role, "settings", "write")) {
    timer.log(ROUTE, 403);
    return fail(403, "FORBIDDEN", "Your role doesn't have access to this.");
  }

  // Paid third-party call — rate-limit per account and per IP, same pattern as login.
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0].trim() || request.headers.get("x-real-ip") || "unknown-client";
  const rate = await checkRateLimit(`restro_gstin_verify_${user.tenantId}`, 10, 60 * 60 * 1000);
  timer.mark("rate-limit");
  if (!rate.allowed) {
    timer.log(ROUTE, 429);
    return NextResponse.json(
      { success: false, error: { code: "RATE_LIMITED", message: `Too many verification attempts. Please wait ${rate.retryAfterSeconds ?? 60} seconds.` } },
      { status: 429 },
    );
  }

  const body = await request.json().catch(() => null);
  const gstin = typeof body?.gstin === "string" ? body.gstin.trim().toUpperCase() : "";
  const latitude = typeof body?.latitude === "number" && Number.isFinite(body.latitude) ? body.latitude : FALLBACK_LAT;
  const longitude = typeof body?.longitude === "number" && Number.isFinite(body.longitude) ? body.longitude : FALLBACK_LNG;

  if (!GSTIN_RE.test(gstin)) {
    timer.log(ROUTE, 400);
    return NextResponse.json({ success: false, error: { code: "INVALID_GSTIN", message: "Enter a valid 15-character GSTIN first." } }, { status: 400 });
  }

  try {
    const result = await verifyGstin(gstin, { endUserIp: ip, latitude, longitude });
    timer.mark("verify");
    timer.log(ROUTE, 200);
    return NextResponse.json({ success: true, data: { result } });
  } catch (err) {
    timer.mark("verify");
    const status = err instanceof GstinVerifyError && err.code === "NOT_CONFIGURED" ? 503 : 502;
    timer.log(ROUTE, status);
    const message = err instanceof GstinVerifyError ? err.message : "GST verification failed. Please try again.";
    return NextResponse.json({ success: false, error: { code: err instanceof GstinVerifyError ? err.code : "VERIFY_FAILED", message } }, { status });
  }
}

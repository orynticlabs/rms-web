import { NextResponse } from "next/server";
import { findUserByEmail } from "@/lib/users";
import { verifyPasswordResetOtp } from "@/lib/password-reset";
import { checkRateLimit } from "@/lib/rate-limit";
import { StepTimer } from "@/lib/request-log";

// POST /api/auth/forgot-password/verify — public. Checks an OTP WITHOUT consuming it, so the
// UI can move the user to the "set new password" step before the final
// POST /api/auth/reset-password re-checks (and this time consumes) the same code.

const ROUTE = "POST /api/auth/forgot-password/verify";
const EMAIL_RE = /^\S+@\S+\.\S+$/;
const GENERIC_INVALID = { success: false as const, error: { code: "INVALID_CODE", message: "Incorrect or expired code." } };

export async function POST(request: Request) {
  const timer = new StepTimer();
  try {
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0].trim() || request.headers.get("x-real-ip") || "unknown-client";
    const body = await request.json().catch(() => null);
    const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
    const otp = typeof body?.otp === "string" ? body.otp.trim() : "";

    const rate = await checkRateLimit(`restro_forgot_verify_ip_${ip}`, 20, 15 * 60 * 1000);
    timer.mark("rate-limit");
    if (!rate.allowed) {
      timer.log(ROUTE, 429);
      return NextResponse.json({ success: false, error: { code: "RATE_LIMITED", message: `Too many attempts. Please wait ${rate.retryAfterSeconds ?? 60} seconds.` } }, { status: 429 });
    }

    if (!email || !EMAIL_RE.test(email) || !/^\d{6}$/.test(otp)) {
      timer.log(ROUTE, 400);
      return NextResponse.json(GENERIC_INVALID, { status: 400 });
    }

    const user = await findUserByEmail(email);
    timer.mark("lookup");
    if (!user) {
      timer.log(ROUTE, 400);
      return NextResponse.json(GENERIC_INVALID, { status: 400 });
    }

    const result = await verifyPasswordResetOtp(user.id, otp);
    timer.mark("verify");
    if (!result.ok) {
      timer.log(ROUTE, 400);
      return NextResponse.json({ success: false, error: { code: "INVALID_CODE", message: result.reason } }, { status: 400 });
    }

    timer.log(ROUTE, 200);
    return NextResponse.json({ success: true, data: { verified: true } });
  } catch (err) {
    console.error("Forgot-password verify failed:", err);
    timer.log(ROUTE, 500);
    return NextResponse.json({ success: false, error: { code: "INTERNAL_ERROR", message: "Something went wrong. Please try again." } }, { status: 500 });
  }
}

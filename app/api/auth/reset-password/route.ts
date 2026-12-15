import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { findUserByEmail, updateUserPassword } from "@/lib/users";
import { verifyPasswordResetOtp, consumePasswordResetOtp } from "@/lib/password-reset";
import { revokeAllSessionsForUser } from "@/lib/session";
import { checkRateLimit } from "@/lib/rate-limit";
import { StepTimer } from "@/lib/request-log";

// POST /api/auth/reset-password — public. Re-checks the OTP (verify/route.ts already checked it
// once, without consuming) and, on success, sets the new password and consumes the code so it
// can't be replayed. Revokes every existing session for the user — a password reset should log
// out any device that still has the old one.

const ROUTE = "POST /api/auth/reset-password";
const EMAIL_RE = /^\S+@\S+\.\S+$/;

export async function POST(request: Request) {
  const timer = new StepTimer();
  try {
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0].trim() || request.headers.get("x-real-ip") || "unknown-client";
    const body = await request.json().catch(() => null);
    const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
    const otp = typeof body?.otp === "string" ? body.otp.trim() : "";
    const newPassword = typeof body?.newPassword === "string" ? body.newPassword : "";

    const rate = await checkRateLimit(`restro_reset_ip_${ip}`, 10, 15 * 60 * 1000);
    timer.mark("rate-limit");
    if (!rate.allowed) {
      timer.log(ROUTE, 429);
      return NextResponse.json({ success: false, error: { code: "RATE_LIMITED", message: `Too many attempts. Please wait ${rate.retryAfterSeconds ?? 60} seconds.` } }, { status: 429 });
    }

    if (!email || !EMAIL_RE.test(email) || !/^\d{6}$/.test(otp)) {
      timer.log(ROUTE, 400);
      return NextResponse.json({ success: false, error: { code: "INVALID_CODE", message: "Incorrect or expired code." } }, { status: 400 });
    }
    if (newPassword.length < 8) {
      timer.log(ROUTE, 400);
      return NextResponse.json({ success: false, error: { code: "WEAK_PASSWORD", message: "Password must be at least 8 characters." } }, { status: 400 });
    }

    const user = await findUserByEmail(email);
    timer.mark("lookup");
    if (!user) {
      timer.log(ROUTE, 400);
      return NextResponse.json({ success: false, error: { code: "INVALID_CODE", message: "Incorrect or expired code." } }, { status: 400 });
    }

    const result = await verifyPasswordResetOtp(user.id, otp);
    timer.mark("verify");
    if (!result.ok) {
      timer.log(ROUTE, 400);
      return NextResponse.json({ success: false, error: { code: "INVALID_CODE", message: result.reason } }, { status: 400 });
    }

    const passwordHash = await bcrypt.hash(newPassword, 10);
    await updateUserPassword(user.email, passwordHash);
    await consumePasswordResetOtp(result.otpId);
    await revokeAllSessionsForUser(user.id);
    timer.mark("update");

    timer.log(ROUTE, 200);
    return NextResponse.json({ success: true, data: { message: "Password updated. Please sign in." } });
  } catch (err) {
    console.error("Reset-password failed:", err);
    timer.log(ROUTE, 500);
    return NextResponse.json({ success: false, error: { code: "INTERNAL_ERROR", message: "Something went wrong. Please try again." } }, { status: 500 });
  }
}

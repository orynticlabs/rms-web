import { NextResponse } from "next/server";
import { findUserByEmail } from "@/lib/users";
import { createPasswordResetOtp } from "@/lib/password-reset";
import { isMailerConfigured, sendMail } from "@/lib/mailer";
import { renderOrynticLabsEmail } from "@/lib/mail-template";
import { checkRateLimit } from "@/lib/rate-limit";
import { StepTimer } from "@/lib/request-log";

// POST /api/auth/forgot-password — public. ALWAYS returns success, whether or not the email
// has an account (no user enumeration) — see login/route.ts's dummy-hash compare for the same
// reasoning applied to login.

const ROUTE = "POST /api/auth/forgot-password";
const EMAIL_RE = /^\S+@\S+\.\S+$/;
// Minimum gap between two sends for the same email — the "Resend code" cooldown shown in the UI.
// Separate from, and much shorter than, the 15-minute/4-attempt cap below: that cap stops abuse
// over the life of a reset attempt, this one just stops a user (or a script) hammering "Resend"
// faster than an email can plausibly arrive.
const RESEND_COOLDOWN_SECONDS = 30;
const GENERIC_OK = { success: true as const, data: { message: "If that email has an account, we've sent a 6-digit code to it.", resendAfterSeconds: RESEND_COOLDOWN_SECONDS } };

export async function POST(request: Request) {
  const timer = new StepTimer();
  try {
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0].trim() || request.headers.get("x-real-ip") || "unknown-client";
    const body = await request.json().catch(() => null);
    const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";

    const rateByIp = await checkRateLimit(`restro_forgot_ip_${ip}`, 10, 15 * 60 * 1000);
    const rateByAccount = email ? await checkRateLimit(`restro_forgot_acc_${email}`, 4, 15 * 60 * 1000) : { allowed: true, remaining: 4, retryAfterSeconds: undefined };
    // Checked (and consumed) even for an email with no account, and before the generic-OK early
    // return below, so a resend-too-soon response looks identical whether or not the address has
    // an account — same no-enumeration reasoning as the rest of this route.
    const resendCooldown = email
      ? await checkRateLimit(`restro_forgot_resend_${email}`, 1, RESEND_COOLDOWN_SECONDS * 1000)
      : { allowed: true, remaining: 1, retryAfterSeconds: undefined };
    timer.mark("rate-limit");
    if (!rateByIp.allowed || !rateByAccount.allowed) {
      const waitTime = rateByAccount.retryAfterSeconds || rateByIp.retryAfterSeconds || 60;
      timer.log(ROUTE, 429);
      return NextResponse.json({ success: false, error: { code: "RATE_LIMITED", message: `Too many requests. Please wait ${waitTime} seconds.` } }, { status: 429 });
    }
    if (!resendCooldown.allowed) {
      const waitTime = resendCooldown.retryAfterSeconds || RESEND_COOLDOWN_SECONDS;
      timer.log(ROUTE, 429);
      return NextResponse.json(
        { success: false, error: { code: "RESEND_COOLDOWN", message: `Please wait ${waitTime} seconds before requesting another code.`, retryAfterSeconds: waitTime } },
        { status: 429 },
      );
    }

    if (!email || !EMAIL_RE.test(email)) {
      timer.log(ROUTE, 200);
      return NextResponse.json(GENERIC_OK);
    }

    const user = await findUserByEmail(email);
    timer.mark("lookup");
    if (!user) {
      timer.log(ROUTE, 200);
      return NextResponse.json(GENERIC_OK);
    }

    const otp = await createPasswordResetOtp(user.id);
    timer.mark("otp");

    if (isMailerConfigured()) {
      const html = renderOrynticLabsEmail({
        heading: "Reset your password",
        paragraphs: ["Use this code to reset your Restaurant & Café OS password."],
        code: otp,
        footnote: "This code expires in 10 minutes.",
      });
      await sendMail(
        user.email,
        "Your password reset code",
        `Your Restaurant & Café OS password reset code is ${otp}. It expires in 10 minutes. If you didn't request this, ignore this email.`,
        html,
      ).catch((err) => console.error("Password reset email failed to send:", err));
    } else {
      console.warn(`SMTP not configured — password reset OTP for ${user.email}: ${otp}`);
    }
    timer.mark("email");

    timer.log(ROUTE, 200);
    // Dev convenience only, mirroring other OryCMS-derived apps' "no provider configured" fallback —
    // never include the code in the response once SMTP is actually configured.
    return NextResponse.json(
      isMailerConfigured() || process.env.NODE_ENV === "production" ? GENERIC_OK : { ...GENERIC_OK, data: { ...GENERIC_OK.data, devOtp: otp } },
    );
  } catch (err) {
    console.error("Forgot-password failed:", err);
    timer.log(ROUTE, 500);
    return NextResponse.json({ success: false, error: { code: "INTERNAL_ERROR", message: "Something went wrong. Please try again." } }, { status: 500 });
  }
}

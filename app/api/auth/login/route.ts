import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { timingSafeEqual } from "node:crypto";
import { findUserByEmail, updateUserPassword } from "@/lib/users";
import { createSession, sessionCookie } from "@/lib/session";
import { checkRateLimit } from "@/lib/rate-limit";
import { StepTimer } from "@/lib/request-log";

// Signs in against this app's own local identity (restaurant_cafe_management_os.users) — see
// AGENTS.md "Build order". Accounts are created with scripts/create-admin-user.mjs.

const ROUTE = "POST /api/auth/login";
const INVALID_LOGIN = "Incorrect email or password.";
const EMAIL_RE = /^\S+@\S+\.\S+$/;

// Pre-computed dummy hash so an unknown email takes the same time as a real bcrypt compare.
const DUMMY_HASH = "$2b$10$abcdefghijklmnopqrstuuABCDEFGHIJKLMNOPQRSTUVWXYZ012";

export async function POST(request: Request) {
  const timer = new StepTimer();
  try {
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0].trim() || request.headers.get("x-real-ip") || "unknown-client";

    const body = await request.json().catch(() => null);
    const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body?.password === "string" ? body.password : "";

    const rateByIp = await checkRateLimit(`restro_login_ip_${ip}`, 10, 15 * 60 * 1000);
    const rateByAccount = email ? await checkRateLimit(`restro_login_acc_${email}`, 6, 15 * 60 * 1000) : { allowed: true, remaining: 6, retryAfterSeconds: undefined };
    timer.mark("rate-limit");
    if (!rateByIp.allowed || !rateByAccount.allowed) {
      const waitTime = rateByAccount.retryAfterSeconds || rateByIp.retryAfterSeconds || 60;
      timer.log(ROUTE, 429);
      return NextResponse.json({ success: false, error: { code: "RATE_LIMITED", message: `Too many unsuccessful login attempts. Please wait ${waitTime} seconds.` } }, { status: 429 });
    }

    if (!email || !EMAIL_RE.test(email)) {
      timer.log(ROUTE, 400);
      return NextResponse.json({ success: false, error: { code: "INVALID_EMAIL", message: "Enter a valid email address." } }, { status: 400 });
    }
    if (!password) {
      timer.log(ROUTE, 400);
      return NextResponse.json({ success: false, error: { code: "INVALID_PASSWORD", message: "Please enter your password." } }, { status: 400 });
    }

    const found = await findUserByEmail(email);
    timer.mark("lookup");
    if (!found) {
      await bcrypt.compare(password, DUMMY_HASH).catch(() => false);
      timer.mark("verify");
      timer.log(ROUTE, 401);
      return NextResponse.json({ success: false, error: { code: "INVALID_LOGIN", message: INVALID_LOGIN } }, { status: 401 });
    }

    // Legacy rows stored without hashing are accepted once (constant-time compare) and
    // immediately re-hashed.
    let isPasswordValid = false;
    const stored = found.passwordHash ?? "";
    if (/^\$2[aby]\$/.test(stored)) {
      isPasswordValid = await bcrypt.compare(password, stored);
    } else if (stored) {
      const a = Buffer.from(stored);
      const b = Buffer.from(password);
      isPasswordValid = a.length === b.length && timingSafeEqual(a, b);
      if (isPasswordValid) await updateUserPassword(found.email, await bcrypt.hash(password, 10));
    } else {
      await bcrypt.compare(password, DUMMY_HASH).catch(() => false);
    }
    timer.mark("verify");

    if (!isPasswordValid) {
      timer.log(ROUTE, 401);
      return NextResponse.json({ success: false, error: { code: "INVALID_LOGIN", message: INVALID_LOGIN } }, { status: 401 });
    }

    const token = await createSession(found.id, request.headers.get("user-agent"));
    timer.mark("session");
    const response = NextResponse.json({
      success: true,
      data: { user: { id: found.id, name: found.name, email: found.email } },
    });
    response.cookies.set(sessionCookie(token));
    timer.log(ROUTE, 200);
    return response;
  } catch (err) {
    console.error("Error in login API:", err);
    timer.log(ROUTE, 500);
    return NextResponse.json({ success: false, error: { code: "SERVER_ERROR", message: "Server error during login." } }, { status: 500 });
  }
}

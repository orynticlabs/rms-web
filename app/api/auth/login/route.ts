import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { timingSafeEqual } from "node:crypto";
import { findUserByEmail, findUserByEmployeeId, updateUserPassword } from "@/lib/users";
import { createSession, sessionCookie } from "@/lib/session";
import { checkRateLimit } from "@/lib/rate-limit";
import { StepTimer } from "@/lib/request-log";

// Signs in against this app's own local identity (restaurant_cafe_management_os.users) — see
// AGENTS.md "Build order". Accounts are created with scripts/create-admin-user.mjs.

const ROUTE = "POST /api/auth/login";
const INVALID_LOGIN = "Incorrect email or password.";
const INVALID_LOGIN_EMPLOYEE = "Incorrect Employee ID or password.";
const EMAIL_RE = /^\S+@\S+\.\S+$/;
const EMPLOYEE_ID_RE = /^\d{5}$/;

// Pre-computed dummy hash so an unknown email takes the same time as a real bcrypt compare.
const DUMMY_HASH = "$2b$10$abcdefghijklmnopqrstuuABCDEFGHIJKLMNOPQRSTUVWXYZ012";

export async function POST(request: Request) {
  const timer = new StepTimer();
  try {
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0].trim() || request.headers.get("x-real-ip") || "unknown-client";

    const body = await request.json().catch(() => null);
    const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
    // Waiter Panel login (app/waiter/login) sends this instead of email — same account, same
    // session/auth below, just a different lookup field. See orycms/lib/users.ts#findUserByEmployeeId.
    const employeeId = typeof body?.employeeId === "string" ? body.employeeId.trim() : "";
    const password = typeof body?.password === "string" ? body.password : "";
    const usingEmployeeId = !email && !!employeeId;
    const identifier = usingEmployeeId ? employeeId : email;
    const invalidLoginMessage = usingEmployeeId ? INVALID_LOGIN_EMPLOYEE : INVALID_LOGIN;

    const rateByIp = await checkRateLimit(`restro_login_ip_${ip}`, 10, 15 * 60 * 1000);
    const rateByAccount = identifier
      ? await checkRateLimit(`restro_login_acc_${identifier}`, 6, 15 * 60 * 1000)
      : { allowed: true, remaining: 6, retryAfterSeconds: undefined };
    timer.mark("rate-limit");
    if (!rateByIp.allowed || !rateByAccount.allowed) {
      const waitTime = rateByAccount.retryAfterSeconds || rateByIp.retryAfterSeconds || 60;
      timer.log(ROUTE, 429);
      return NextResponse.json({ success: false, error: { code: "RATE_LIMITED", message: `Too many unsuccessful login attempts. Please wait ${waitTime} seconds.` } }, { status: 429 });
    }

    if (usingEmployeeId) {
      if (!EMPLOYEE_ID_RE.test(employeeId)) {
        timer.log(ROUTE, 400);
        return NextResponse.json({ success: false, error: { code: "INVALID_EMPLOYEE_ID", message: "Enter your 5-digit Employee ID." } }, { status: 400 });
      }
    } else if (!email || !EMAIL_RE.test(email)) {
      timer.log(ROUTE, 400);
      return NextResponse.json({ success: false, error: { code: "INVALID_EMAIL", message: "Enter a valid email address." } }, { status: 400 });
    }
    if (!password) {
      timer.log(ROUTE, 400);
      return NextResponse.json({ success: false, error: { code: "INVALID_PASSWORD", message: "Please enter your password." } }, { status: 400 });
    }

    const found = usingEmployeeId ? await findUserByEmployeeId(employeeId) : await findUserByEmail(email);
    timer.mark("lookup");
    if (!found) {
      await bcrypt.compare(password, DUMMY_HASH).catch(() => false);
      timer.mark("verify");
      timer.log(ROUTE, 401);
      return NextResponse.json({ success: false, error: { code: "INVALID_LOGIN", message: invalidLoginMessage } }, { status: 401 });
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
      return NextResponse.json({ success: false, error: { code: "INVALID_LOGIN", message: invalidLoginMessage } }, { status: 401 });
    }

    // Checked only after a correct password, same no-enumeration reasoning as everything else in
    // this route — a wrong-password guess learns nothing about whether the account is deactivated.
    if (!found.isActive) {
      timer.log(ROUTE, 403);
      return NextResponse.json(
        { success: false, error: { code: "ACCOUNT_DEACTIVATED", message: "This account has been deactivated. Contact your restaurant's owner." } },
        { status: 403 },
      );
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

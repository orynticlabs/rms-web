import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/session";
import { hasPermission } from "@/lib/permissions";
import { listStaff, createStaffMember } from "@/lib/staff";
import { isStaffRole } from "@/lib/roles";
import { checkRateLimit } from "@/lib/rate-limit";
import { StepTimer } from "@/lib/request-log";

// Gated on the "roles" resource (same one AppSidebar's "Roles & Access" nav item uses for this
// exact page) — Administrator has it too, not just Owner, per the spec's "staff management" line
// for that role. Owner-uniqueness is still protected independently — orycms/lib/staff.ts refuses
// to create a second "owner" role, change anyone's role TO owner, or delete the owner's own row
// (its tenant_id is NULL, which never matches assertBelongsToTenant's lookup) — so even an
// Administrator managing staff here can't touch the Owner account itself.

const EMAIL_RE = /^\S+@\S+\.\S+$/;

export async function GET() {
  const timer = new StepTimer();
  const user = await getSessionUser();
  timer.mark("session");
  if (!user) {
    timer.log("GET /api/staff", 401);
    return NextResponse.json({ success: false, error: { code: "UNAUTHORIZED", message: "Please sign in." } }, { status: 401 });
  }
  if (!hasPermission(user.role, "roles", "read")) {
    timer.log("GET /api/staff", 403);
    return NextResponse.json({ success: false, error: { code: "FORBIDDEN", message: "Your role doesn't have access to staff management." } }, { status: 403 });
  }

  const staff = await listStaff(user.tenantId);
  timer.mark("list");
  timer.log("GET /api/staff", 200);
  return NextResponse.json({ success: true, data: { staff } });
}

export async function POST(request: Request) {
  const timer = new StepTimer();
  const user = await getSessionUser();
  timer.mark("session");
  if (!user) {
    timer.log("POST /api/staff", 401);
    return NextResponse.json({ success: false, error: { code: "UNAUTHORIZED", message: "Please sign in." } }, { status: 401 });
  }
  if (!hasPermission(user.role, "roles", "write")) {
    timer.log("POST /api/staff", 403);
    return NextResponse.json({ success: false, error: { code: "FORBIDDEN", message: "Your role doesn't have access to staff management." } }, { status: 403 });
  }

  // Creating accounts is a sensitive, infrequent admin action — cap it the same way other
  // account-creation-adjacent endpoints are capped elsewhere in this app.
  const rate = await checkRateLimit(`restro_staff_create_${user.tenantId}`, 20, 60 * 60 * 1000);
  timer.mark("rate-limit");
  if (!rate.allowed) {
    timer.log("POST /api/staff", 429);
    return NextResponse.json(
      { success: false, error: { code: "RATE_LIMITED", message: `Too many requests. Please wait ${rate.retryAfterSeconds ?? 60} seconds.` } },
      { status: 429 },
    );
  }

  const body = await request.json().catch(() => null);
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body?.password === "string" ? body.password : "";
  const role = body?.role;

  if (!name) return fail(timer, "POST /api/staff", 400, "INVALID_NAME", "Name is required.");
  if (!EMAIL_RE.test(email)) return fail(timer, "POST /api/staff", 400, "INVALID_EMAIL", "Enter a valid email address.");
  if (password.length < 8) return fail(timer, "POST /api/staff", 400, "WEAK_PASSWORD", "Password must be at least 8 characters.");
  if (!isStaffRole(role) || role === "owner") return fail(timer, "POST /api/staff", 400, "INVALID_ROLE", "Choose a valid role.");

  try {
    const member = await createStaffMember(user.tenantId, { name, email, password, role });
    timer.mark("create");
    timer.log("POST /api/staff", 200);
    return NextResponse.json({ success: true, data: { staff: member } });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Couldn't create that staff account.";
    const isDuplicateEmail = message.includes("duplicate key") || message.includes("users_email_key");
    timer.log("POST /api/staff", isDuplicateEmail ? 409 : 500);
    return NextResponse.json(
      { success: false, error: { code: isDuplicateEmail ? "EMAIL_TAKEN" : "CREATE_FAILED", message: isDuplicateEmail ? "That email is already in use." : message } },
      { status: isDuplicateEmail ? 409 : 500 },
    );
  }
}

function fail(timer: StepTimer, route: string, status: number, code: string, message: string) {
  timer.log(route, status);
  return NextResponse.json({ success: false, error: { code, message } }, { status });
}

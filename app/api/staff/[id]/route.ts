import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/session";
import { hasPermission } from "@/lib/permissions";
import { updateStaffMember, removeStaffMember, type UpdateStaffInput } from "@/lib/staff";
import { isStaffRole } from "@/lib/roles";
import { StepTimer } from "@/lib/request-log";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const timer = new StepTimer();
  const { id } = await params;
  const user = await getSessionUser();
  timer.mark("session");
  if (!user) {
    timer.log("PATCH /api/staff/:id", 401);
    return NextResponse.json({ success: false, error: { code: "UNAUTHORIZED", message: "Please sign in." } }, { status: 401 });
  }
  if (!hasPermission(user.role, "roles", "write")) {
    timer.log("PATCH /api/staff/:id", 403);
    return NextResponse.json({ success: false, error: { code: "FORBIDDEN", message: "Your role doesn't have access to staff management." } }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const input: UpdateStaffInput = {};
  if (typeof body?.name === "string") {
    const name = body.name.trim();
    if (!name) return fail(timer, "PATCH /api/staff/:id", 400, "INVALID_NAME", "Name can't be empty.");
    input.name = name;
  }
  if (body?.role !== undefined) {
    if (!isStaffRole(body.role) || body.role === "owner") return fail(timer, "PATCH /api/staff/:id", 400, "INVALID_ROLE", "Choose a valid role.");
    input.role = body.role;
  }
  if (typeof body?.isActive === "boolean") input.isActive = body.isActive;
  if (Object.keys(input).length === 0) return fail(timer, "PATCH /api/staff/:id", 400, "NO_CHANGES", "Nothing to update.");

  try {
    const member = await updateStaffMember(user.tenantId, id, input);
    timer.mark("update");
    timer.log("PATCH /api/staff/:id", 200);
    return NextResponse.json({ success: true, data: { staff: member } });
  } catch (err) {
    timer.log("PATCH /api/staff/:id", 404);
    return NextResponse.json({ success: false, error: { code: "NOT_FOUND", message: err instanceof Error ? err.message : "Staff member not found." } }, { status: 404 });
  }
}

function fail(timer: StepTimer, route: string, status: number, code: string, message: string) {
  timer.log(route, status);
  return NextResponse.json({ success: false, error: { code, message } }, { status });
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const timer = new StepTimer();
  const { id } = await params;
  const user = await getSessionUser();
  timer.mark("session");
  if (!user) {
    timer.log("DELETE /api/staff/:id", 401);
    return NextResponse.json({ success: false, error: { code: "UNAUTHORIZED", message: "Please sign in." } }, { status: 401 });
  }
  if (!hasPermission(user.role, "roles", "write")) {
    timer.log("DELETE /api/staff/:id", 403);
    return NextResponse.json({ success: false, error: { code: "FORBIDDEN", message: "Your role doesn't have access to staff management." } }, { status: 403 });
  }

  try {
    await removeStaffMember(user.tenantId, id);
    timer.mark("delete");
    timer.log("DELETE /api/staff/:id", 200);
    return NextResponse.json({ success: true });
  } catch (err) {
    timer.log("DELETE /api/staff/:id", 404);
    return NextResponse.json({ success: false, error: { code: "NOT_FOUND", message: err instanceof Error ? err.message : "Staff member not found." } }, { status: 404 });
  }
}

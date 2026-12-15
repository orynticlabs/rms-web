import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/session";
import { hasPermission } from "@/lib/permissions";
import { fail } from "@/lib/api";
import { listCategories, MenuCategoryError, upsertCategory } from "@/lib/menu";
import { StepTimer } from "@/lib/request-log";

export async function GET() {
  const timer = new StepTimer();
  const user = await getSessionUser();
  timer.mark("session");
  if (!user) return NextResponse.json({ success: false, error: { code: "UNAUTHORIZED", message: "Please sign in." } }, { status: 401 });
  if (!hasPermission(user.role, "menu", "read")) return fail(403, "FORBIDDEN", "Your role doesn't have access to this.");

  const categories = await listCategories(user.tenantId);
  timer.mark("fetch");
  timer.log("GET /api/menu/categories", 200);
  return NextResponse.json({ success: true, data: { categories } });
}

export async function POST(request: Request) {
  const timer = new StepTimer();
  const user = await getSessionUser();
  timer.mark("session");
  if (!user) return NextResponse.json({ success: false, error: { code: "UNAUTHORIZED", message: "Please sign in." } }, { status: 401 });
  if (!hasPermission(user.role, "menu", "write")) return fail(403, "FORBIDDEN", "Your role doesn't have access to this.");

  const body = await request.json().catch(() => null);
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  const sortOrder = typeof body?.sortOrder === "number" ? body.sortOrder : 0;
  const parentId = typeof body?.parentId === "string" && body.parentId ? body.parentId : null;
  if (!name) {
    timer.log("POST /api/menu/categories", 400);
    return NextResponse.json({ success: false, error: { code: "INVALID_NAME", message: "Category name is required." } }, { status: 400 });
  }

  try {
    const category = await upsertCategory(user.tenantId, { name, sortOrder, parentId });
    timer.mark("save");
    timer.log("POST /api/menu/categories", 200);
    return NextResponse.json({ success: true, data: { category } });
  } catch (err) {
    timer.log("POST /api/menu/categories", 400);
    return fail(400, "INVALID_PARENT", err instanceof MenuCategoryError ? err.message : "Couldn't save that category.");
  }
}

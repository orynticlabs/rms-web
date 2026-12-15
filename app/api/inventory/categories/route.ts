import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/session";
import { hasPermission } from "@/lib/permissions";
import { fail } from "@/lib/api";
import { listIngredientCategories, upsertIngredientCategory } from "@/lib/inventory";
import { StepTimer } from "@/lib/request-log";

export async function GET() {
  const timer = new StepTimer();
  const user = await getSessionUser();
  timer.mark("session");
  if (!user) return NextResponse.json({ success: false, error: { code: "UNAUTHORIZED", message: "Please sign in." } }, { status: 401 });
  if (!hasPermission(user.role, "inventory", "read")) return fail(403, "FORBIDDEN", "Your role doesn't have access to this.");

  const categories = await listIngredientCategories(user.tenantId);
  timer.mark("fetch");
  timer.log("GET /api/inventory/categories", 200);
  return NextResponse.json({ success: true, data: { categories } });
}

export async function POST(request: Request) {
  const timer = new StepTimer();
  const user = await getSessionUser();
  timer.mark("session");
  if (!user) return NextResponse.json({ success: false, error: { code: "UNAUTHORIZED", message: "Please sign in." } }, { status: 401 });
  if (!hasPermission(user.role, "inventory", "write")) return fail(403, "FORBIDDEN", "Your role doesn't have access to this.");

  const body = await request.json().catch(() => null);
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  const sortOrder = typeof body?.sortOrder === "number" ? body.sortOrder : 0;
  if (!name) {
    timer.log("POST /api/inventory/categories", 400);
    return NextResponse.json({ success: false, error: { code: "INVALID_NAME", message: "Category name is required." } }, { status: 400 });
  }

  const category = await upsertIngredientCategory(user.tenantId, { name, sortOrder });
  timer.mark("save");
  timer.log("POST /api/inventory/categories", 200);
  return NextResponse.json({ success: true, data: { category } });
}

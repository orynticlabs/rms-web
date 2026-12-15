import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/session";
import { hasPermission } from "@/lib/permissions";
import { fail } from "@/lib/api";
import { listIngredients, upsertIngredient } from "@/lib/inventory";
import { StepTimer } from "@/lib/request-log";

export async function GET() {
  const timer = new StepTimer();
  const user = await getSessionUser();
  timer.mark("session");
  if (!user) return NextResponse.json({ success: false, error: { code: "UNAUTHORIZED", message: "Please sign in." } }, { status: 401 });
  if (!hasPermission(user.role, "inventory", "read")) return fail(403, "FORBIDDEN", "Your role doesn't have access to this.");

  const ingredients = await listIngredients(user.tenantId);
  timer.mark("fetch");
  timer.log("GET /api/inventory/ingredients", 200);
  return NextResponse.json({ success: true, data: { ingredients } });
}

export async function POST(request: Request) {
  const timer = new StepTimer();
  const user = await getSessionUser();
  timer.mark("session");
  if (!user) return NextResponse.json({ success: false, error: { code: "UNAUTHORIZED", message: "Please sign in." } }, { status: 401 });
  if (!hasPermission(user.role, "inventory", "write")) return fail(403, "FORBIDDEN", "Your role doesn't have access to this.");

  const body = await request.json().catch(() => null);
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  if (!name) {
    timer.log("POST /api/inventory/ingredients", 400);
    return NextResponse.json({ success: false, error: { code: "INVALID_NAME", message: "Ingredient name is required." } }, { status: 400 });
  }

  const ingredient = await upsertIngredient(user.tenantId, {
    name,
    unit: typeof body?.unit === "string" ? body.unit : "pcs",
    stockQuantity: Number(body?.stockQuantity) || 0,
    minStockQuantity: Number(body?.minStockQuantity) || 0,
    categoryId: typeof body?.categoryId === "string" && body.categoryId ? body.categoryId : null,
  });
  timer.mark("save");
  timer.log("POST /api/inventory/ingredients", 200);
  return NextResponse.json({ success: true, data: { ingredient } });
}

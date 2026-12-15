import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/session";
import { hasPermission } from "@/lib/permissions";
import { fail } from "@/lib/api";
import { deleteIngredient, upsertIngredient } from "@/lib/inventory";

type RouteCtx = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: RouteCtx) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ success: false, error: { code: "UNAUTHORIZED", message: "Please sign in." } }, { status: 401 });
  if (!hasPermission(user.role, "inventory", "write")) return fail(403, "FORBIDDEN", "Your role doesn't have access to this.");

  const { id } = await params;
  const body = await request.json().catch(() => null);
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  if (!name) {
    return NextResponse.json({ success: false, error: { code: "INVALID_NAME", message: "Ingredient name is required." } }, { status: 400 });
  }

  const ingredient = await upsertIngredient(user.tenantId, {
    id,
    name,
    unit: typeof body?.unit === "string" ? body.unit : "pcs",
    stockQuantity: Number(body?.stockQuantity) || 0,
    minStockQuantity: Number(body?.minStockQuantity) || 0,
    categoryId: typeof body?.categoryId === "string" && body.categoryId ? body.categoryId : null,
  });
  return NextResponse.json({ success: true, data: { ingredient } });
}

export async function DELETE(_request: Request, { params }: RouteCtx) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ success: false, error: { code: "UNAUTHORIZED", message: "Please sign in." } }, { status: 401 });
  if (!hasPermission(user.role, "inventory", "write")) return fail(403, "FORBIDDEN", "Your role doesn't have access to this.");

  const { id } = await params;
  await deleteIngredient(user.tenantId, id);
  return NextResponse.json({ success: true });
}

import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/session";
import { hasPermission } from "@/lib/permissions";
import { fail } from "@/lib/api";
import { deleteIngredientCategory, upsertIngredientCategory } from "@/lib/inventory";

type RouteCtx = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: RouteCtx) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ success: false, error: { code: "UNAUTHORIZED", message: "Please sign in." } }, { status: 401 });
  if (!hasPermission(user.role, "inventory", "write")) return fail(403, "FORBIDDEN", "Your role doesn't have access to this.");

  const { id } = await params;
  const body = await request.json().catch(() => null);
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  const sortOrder = typeof body?.sortOrder === "number" ? body.sortOrder : 0;
  if (!name) {
    return NextResponse.json({ success: false, error: { code: "INVALID_NAME", message: "Category name is required." } }, { status: 400 });
  }

  const category = await upsertIngredientCategory(user.tenantId, { id, name, sortOrder });
  return NextResponse.json({ success: true, data: { category } });
}

export async function DELETE(_request: Request, { params }: RouteCtx) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ success: false, error: { code: "UNAUTHORIZED", message: "Please sign in." } }, { status: 401 });
  if (!hasPermission(user.role, "inventory", "write")) return fail(403, "FORBIDDEN", "Your role doesn't have access to this.");

  const { id } = await params;
  await deleteIngredientCategory(user.tenantId, id);
  return NextResponse.json({ success: true });
}

import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/session";
import { hasPermission } from "@/lib/permissions";
import { fail } from "@/lib/api";
import { deleteCategory, MenuCategoryError, upsertCategory } from "@/lib/menu";

type RouteCtx = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: RouteCtx) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ success: false, error: { code: "UNAUTHORIZED", message: "Please sign in." } }, { status: 401 });
  if (!hasPermission(user.role, "menu", "write")) return fail(403, "FORBIDDEN", "Your role doesn't have access to this.");

  const { id } = await params;
  const body = await request.json().catch(() => null);
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  const sortOrder = typeof body?.sortOrder === "number" ? body.sortOrder : 0;
  const parentId = typeof body?.parentId === "string" && body.parentId ? body.parentId : null;
  if (!name) {
    return NextResponse.json({ success: false, error: { code: "INVALID_NAME", message: "Category name is required." } }, { status: 400 });
  }

  try {
    const category = await upsertCategory(user.tenantId, { id, name, sortOrder, parentId });
    return NextResponse.json({ success: true, data: { category } });
  } catch (err) {
    return fail(400, "INVALID_PARENT", err instanceof MenuCategoryError ? err.message : "Couldn't save that category.");
  }
}

export async function DELETE(_request: Request, { params }: RouteCtx) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ success: false, error: { code: "UNAUTHORIZED", message: "Please sign in." } }, { status: 401 });
  if (!hasPermission(user.role, "menu", "write")) return fail(403, "FORBIDDEN", "Your role doesn't have access to this.");

  const { id } = await params;
  await deleteCategory(user.tenantId, id);
  return NextResponse.json({ success: true });
}

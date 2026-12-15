import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/session";
import { hasPermission } from "@/lib/permissions";
import { fail } from "@/lib/api";
import { deleteMenuItem, getMenuItem, setMenuItemAvailability, upsertMenuItem, type MenuItemInput } from "@/lib/menu";

type RouteCtx = { params: Promise<{ id: string }> };

const MAX_IMAGES = 6;

function parseInput(id: string, body: unknown): MenuItemInput | null {
  const b = body as Record<string, unknown> | null;
  const name = typeof b?.name === "string" ? b.name.trim() : "";
  if (!name) return null;

  const ingredients = Array.isArray(b?.ingredients)
    ? (b!.ingredients as unknown[])
        .filter((i): i is { ingredientId: string; quantity: number } => typeof (i as Record<string, unknown>)?.ingredientId === "string")
        .map((i) => ({ ingredientId: i.ingredientId, quantity: Number(i.quantity) || 0 }))
    : [];

  const images = Array.isArray(b?.images) ? (b!.images as unknown[]).filter((i): i is string => typeof i === "string" && !!i).slice(0, MAX_IMAGES) : [];
  const tags = Array.isArray(b?.tags) ? (b!.tags as unknown[]).filter((t): t is string => typeof t === "string" && !!t.trim()).map((t) => t.trim()) : [];
  const prepTimeMinutes = typeof b?.prepTimeMinutes === "number" && b.prepTimeMinutes > 0 ? Math.round(b.prepTimeMinutes) : null;

  return {
    id,
    categoryId: typeof b?.categoryId === "string" && b.categoryId ? b.categoryId : null,
    name,
    description: typeof b?.description === "string" ? b.description : "",
    price: Number(b?.price) || 0,
    images,
    tags,
    prepTimeMinutes,
    isVeg: b?.isVeg !== false,
    isAvailable: b?.isAvailable !== false,
    ingredients,
  };
}

/** Mirrors the required-field markers in app/admin/menu/[itemId]/page.tsx — enforced here too
 * since client-side validation alone can be bypassed by a direct API call. isVeg/isAvailable are
 * plain booleans with a default, so there's no "missing" state to check for those two. */
function validateRequired(input: MenuItemInput): { code: string; message: string } | null {
  if (input.images.length === 0) return { code: "INVALID_IMAGES", message: "Add at least one photo." };
  if (!input.price || input.price <= 0) return { code: "INVALID_PRICE", message: "Price must be greater than 0." };
  if (!input.categoryId) return { code: "INVALID_CATEGORY", message: "Pick a category." };
  if (!input.description.replace(/<[^>]+>/g, "").trim()) return { code: "INVALID_DESCRIPTION", message: "Add a description." };
  return null;
}

export async function GET(_request: Request, { params }: RouteCtx) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ success: false, error: { code: "UNAUTHORIZED", message: "Please sign in." } }, { status: 401 });
  if (!hasPermission(user.role, "menu", "read")) return fail(403, "FORBIDDEN", "Your role doesn't have access to this.");

  const { id } = await params;
  const item = await getMenuItem(user.tenantId, id);
  if (!item) return NextResponse.json({ success: false, error: { code: "NOT_FOUND", message: "Item not found." } }, { status: 404 });
  return NextResponse.json({ success: true, data: { item } });
}

/**
 * `{ isAvailable }` alone — the one-click list toggle — skips the full upsert (no ingredient
 * rewrite, no re-validation of every field). Any other shape does a full update.
 */
export async function PATCH(request: Request, { params }: RouteCtx) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ success: false, error: { code: "UNAUTHORIZED", message: "Please sign in." } }, { status: 401 });
  if (!hasPermission(user.role, "menu", "write")) return fail(403, "FORBIDDEN", "Your role doesn't have access to this.");

  const { id } = await params;
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;

  if (body && typeof body.isAvailable === "boolean" && Object.keys(body).length === 1) {
    await setMenuItemAvailability(user.tenantId, id, body.isAvailable);
    return NextResponse.json({ success: true });
  }

  const input = parseInput(id, body);
  if (!input) {
    return NextResponse.json({ success: false, error: { code: "INVALID_NAME", message: "Item name is required." } }, { status: 400 });
  }
  const invalid = validateRequired(input);
  if (invalid) {
    return NextResponse.json({ success: false, error: invalid }, { status: 400 });
  }

  const item = await upsertMenuItem(user.tenantId, input);
  return NextResponse.json({ success: true, data: { item } });
}

export async function DELETE(_request: Request, { params }: RouteCtx) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ success: false, error: { code: "UNAUTHORIZED", message: "Please sign in." } }, { status: 401 });
  if (!hasPermission(user.role, "menu", "write")) return fail(403, "FORBIDDEN", "Your role doesn't have access to this.");

  const { id } = await params;
  await deleteMenuItem(user.tenantId, id);
  return NextResponse.json({ success: true });
}

import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/session";
import { listMenuItems, upsertMenuItem, type MenuItemInput } from "@/lib/menu";
import { StepTimer } from "@/lib/request-log";

const MAX_IMAGES = 6;

function parseInput(body: unknown): MenuItemInput | null {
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
    id: typeof b?.id === "string" ? b.id : undefined,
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

export async function GET() {
  const timer = new StepTimer();
  const user = await getSessionUser();
  timer.mark("session");
  if (!user) return NextResponse.json({ success: false, error: { code: "UNAUTHORIZED", message: "Please sign in." } }, { status: 401 });

  const items = await listMenuItems(user.id);
  timer.mark("fetch");
  timer.log("GET /api/menu/items", 200);
  return NextResponse.json({ success: true, data: { items } });
}

export async function POST(request: Request) {
  const timer = new StepTimer();
  const user = await getSessionUser();
  timer.mark("session");
  if (!user) return NextResponse.json({ success: false, error: { code: "UNAUTHORIZED", message: "Please sign in." } }, { status: 401 });

  const input = parseInput(await request.json().catch(() => null));
  if (!input) {
    timer.log("POST /api/menu/items", 400);
    return NextResponse.json({ success: false, error: { code: "INVALID_NAME", message: "Item name is required." } }, { status: 400 });
  }
  if (input.price < 0) {
    timer.log("POST /api/menu/items", 400);
    return NextResponse.json({ success: false, error: { code: "INVALID_PRICE", message: "Price can't be negative." } }, { status: 400 });
  }

  const item = await upsertMenuItem(user.id, input);
  timer.mark("save");
  timer.log("POST /api/menu/items", 200);
  return NextResponse.json({ success: true, data: { item } });
}

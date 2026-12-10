import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/session";
import { listCategories, upsertCategory } from "@/lib/menu";
import { StepTimer } from "@/lib/request-log";

export async function GET() {
  const timer = new StepTimer();
  const user = await getSessionUser();
  timer.mark("session");
  if (!user) return NextResponse.json({ success: false, error: { code: "UNAUTHORIZED", message: "Please sign in." } }, { status: 401 });

  const categories = await listCategories(user.id);
  timer.mark("fetch");
  timer.log("GET /api/menu/categories", 200);
  return NextResponse.json({ success: true, data: { categories } });
}

export async function POST(request: Request) {
  const timer = new StepTimer();
  const user = await getSessionUser();
  timer.mark("session");
  if (!user) return NextResponse.json({ success: false, error: { code: "UNAUTHORIZED", message: "Please sign in." } }, { status: 401 });

  const body = await request.json().catch(() => null);
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  const sortOrder = typeof body?.sortOrder === "number" ? body.sortOrder : 0;
  if (!name) {
    timer.log("POST /api/menu/categories", 400);
    return NextResponse.json({ success: false, error: { code: "INVALID_NAME", message: "Category name is required." } }, { status: 400 });
  }

  const category = await upsertCategory(user.id, { name, sortOrder });
  timer.mark("save");
  timer.log("POST /api/menu/categories", 200);
  return NextResponse.json({ success: true, data: { category } });
}

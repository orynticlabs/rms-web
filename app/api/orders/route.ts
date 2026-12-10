import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/session";
import { listOrders } from "@/lib/orders";
import { StepTimer } from "@/lib/request-log";

export async function GET() {
  const timer = new StepTimer();
  const user = await getSessionUser();
  timer.mark("session");
  if (!user) return NextResponse.json({ success: false, error: { code: "UNAUTHORIZED", message: "Please sign in." } }, { status: 401 });

  const orders = await listOrders(user.id);
  timer.mark("fetch");
  timer.log("GET /api/orders", 200);
  return NextResponse.json({ success: true, data: { orders } });
}

import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/session";
import { updateOrderStatus, ORDER_STATUSES } from "@/lib/orders";

type RouteCtx = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: RouteCtx) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ success: false, error: { code: "UNAUTHORIZED", message: "Please sign in." } }, { status: 401 });

  const { id } = await params;
  const body = await request.json().catch(() => null);
  const status = body?.status;
  if (!ORDER_STATUSES.includes(status)) {
    return NextResponse.json({ success: false, error: { code: "INVALID_STATUS", message: "Invalid order status." } }, { status: 400 });
  }

  await updateOrderStatus(user.id, id, status);
  return NextResponse.json({ success: true });
}

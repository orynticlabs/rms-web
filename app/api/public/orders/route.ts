import { NextResponse } from "next/server";
import { OrderError, placeOrder, type PlaceOrderInput } from "@/lib/orders";
import { QR_TOKEN_RE } from "@/lib/table-qr";
import { checkRateLimit } from "@/lib/rate-limit";
import { StepTimer } from "@/lib/request-log";

const ROUTE = "POST /api/public/orders";
const PHONE_RE = /^\+?[0-9\s-]{7,15}$/;
const TABLE_LABEL_RE = /^[A-Za-z0-9][A-Za-z0-9 -]{0,19}$/;

// Public, unauthenticated — a customer on the storefront has no account. tenantId is the same
// value already exposed in /menu/[tenantId] URLs, not a secret; see orycms/lib/orders.ts for why
// withTenant() doesn't need a session, only a tenantId.
export async function POST(request: Request) {
  const timer = new StepTimer();
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0].trim() || request.headers.get("x-real-ip") || "unknown-client";

  // Public write endpoint — rate-limit per IP so this can't be used to spam a tenant's order list.
  const rate = await checkRateLimit(`restro_place_order_${ip}`, 10, 10 * 60 * 1000);
  timer.mark("rate-limit");
  if (!rate.allowed) {
    timer.log(ROUTE, 429);
    return NextResponse.json({ success: false, error: { code: "RATE_LIMITED", message: `Too many orders from this connection. Please wait ${rate.retryAfterSeconds ?? 60} seconds.` } }, { status: 429 });
  }

  const body = await request.json().catch(() => null);
  const tenantId = typeof body?.tenantId === "string" ? body.tenantId : "";
  const customerName = typeof body?.customerName === "string" ? body.customerName.trim() : "";
  const customerPhone = typeof body?.customerPhone === "string" ? body.customerPhone.trim() : "";
  const orderType = body?.orderType === "dine-in" ? "dine-in" : "takeaway";
  const notes = typeof body?.notes === "string" ? body.notes.trim().slice(0, 500) : "";
  const items = Array.isArray(body?.items)
    ? (body.items as unknown[])
        .filter((i): i is { menuItemId: string; quantity: number } => typeof (i as Record<string, unknown>)?.menuItemId === "string")
        .map((i) => ({ menuItemId: i.menuItemId, quantity: Number(i.quantity) || 1 }))
        .slice(0, 50)
    : [];

  if (!tenantId) return NextResponse.json({ success: false, error: { code: "INVALID_TENANT", message: "Missing restaurant reference." } }, { status: 400 });
  if (!customerName) return NextResponse.json({ success: false, error: { code: "INVALID_NAME", message: "Please enter your name." } }, { status: 400 });
  if (!PHONE_RE.test(customerPhone)) return NextResponse.json({ success: false, error: { code: "INVALID_PHONE", message: "Please enter a valid phone number." } }, { status: 400 });
  if (items.length === 0) return NextResponse.json({ success: false, error: { code: "EMPTY_CART", message: "Your cart is empty." } }, { status: 400 });

  // A table QR's token (current links) or a table label (links printed before QR codes existed).
  // Either way the table is resolved server-side inside placeOrder, never trusted from here.
  const rawQr = typeof body?.qrToken === "string" ? body.qrToken : "";
  const qrToken = orderType === "dine-in" && QR_TOKEN_RE.test(rawQr) ? rawQr : null;
  const rawTable = typeof body?.tableLabel === "string" ? body.tableLabel.trim() : "";
  const tableLabel = orderType === "dine-in" && !qrToken && TABLE_LABEL_RE.test(rawTable) ? rawTable : null;

  const input: PlaceOrderInput = { customerName, customerPhone, orderType, qrToken, tableLabel, notes, items };

  try {
    const order = await placeOrder(tenantId, input);
    timer.mark("place-order");
    timer.log(ROUTE, 200);
    return NextResponse.json({ success: true, data: { order } });
  } catch (err) {
    timer.mark("place-order");
    timer.log(ROUTE, 400);
    // Only our own customer-facing messages go back verbatim — never a raw DB error.
    const message = err instanceof OrderError ? err.message : "Couldn't place this order. Please try again.";
    if (!(err instanceof OrderError)) console.error(ROUTE, err);
    return NextResponse.json({ success: false, error: { code: "ORDER_FAILED", message } }, { status: 400 });
  }
}

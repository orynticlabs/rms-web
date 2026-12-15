import { NextResponse } from "next/server";
import { listPublicMenuItems, type MenuItem } from "@/lib/menu";
import { cacheGet, publicMenuCacheKey } from "@/lib/cache";

type RouteCtx = { params: Promise<{ tenantId: string }> };
type PublicMenuPayload = { profile: unknown; items: Omit<MenuItem, "ingredients">[] };

// Polled client-side by app/menu/[tenantId]/PublicMenu.tsx so a customer's already-open menu
// page picks up an admin's edit (price, availability, a new item) without them reloading. Reads
// the SAME cache key the server-rendered page writes (app/menu/[tenantId]/page.tsx) when present,
// so this adds no extra DB load beyond what the page already does — but never writes to that key
// itself: the page's cached payload is shaped { profile, items }, and overwriting it with an
// items-only payload here would silently erase `profile` for the page's own next read.
export async function GET(_request: Request, { params }: RouteCtx) {
  const { tenantId } = await params;

  const cached = await cacheGet<PublicMenuPayload>(publicMenuCacheKey(tenantId));
  if (cached) return NextResponse.json({ success: true, data: { items: cached.items } });

  const items = await listPublicMenuItems(tenantId).catch(() => []);
  return NextResponse.json({ success: true, data: { items } });
}

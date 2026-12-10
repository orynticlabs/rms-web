import { NextResponse } from "next/server";
import { getSiteBySlug } from "@/lib/storefront";
import { resolveStorefront } from "@/lib/storefront-config";

type RouteCtx = { params: Promise<{ slug: string }> };

// Public, unauthenticated: the auto-configured storefront as JSON, for any client that isn't
// the server-rendered app/site/[slug] (a QR menu app, a kiosk, a future mobile app). Same
// resolver as that page, so both always agree. Deliberately omits the "why" decisions — those
// are business-private and live in the authenticated GET /api/site.
export async function GET(_request: Request, { params }: RouteCtx) {
  const { slug } = await params;
  const site = await getSiteBySlug(slug);
  if (!site || site.status !== "ready") {
    return NextResponse.json({ success: false, error: { code: "NOT_FOUND", message: "No website at this address." } }, { status: 404 });
  }

  const storefront = await resolveStorefront(site.tenantId, site.themeId);
  if (!storefront) {
    return NextResponse.json({ success: false, error: { code: "NO_THEME", message: "This website has no theme yet." } }, { status: 404 });
  }

  return NextResponse.json({
    success: true,
    data: {
      themeId: storefront.themeId,
      pages: Object.keys(storefront.config.pages),
      orderUrl: `/menu/${site.tenantId}`,
      config: storefront.config,
    },
  });
}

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

  // A transient DB error here previously bubbled up as an unhandled exception (a raw 500 with no
  // envelope shape) instead of this route's own JSON error contract.
  try {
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
  } catch (err) {
    console.error(`Couldn't resolve storefront for slug "${slug}":`, err);
    return NextResponse.json({ success: false, error: { code: "SERVER_ERROR", message: "Couldn't load this website right now." } }, { status: 500 });
  }
}

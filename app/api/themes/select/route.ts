import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/session";
import { hasPermission } from "@/lib/permissions";
import { fail } from "@/lib/api";
import { getSiteByTenant, selectTheme } from "@/lib/storefront";
import { isThemeInstalled } from "@/themes";

const THEME_LOCKED_MESSAGE = "Your website's public URL has already been generated, so the theme is locked and can't be changed.";

// Picks (or changes) the tenant's website theme — the admin "Website Themes" page's "Use this
// theme" button. Replaces the catalog theme studio, where theme selection used to happen.
//
// Locked once the public URL has actually been generated (storefront_sites.status === "ready",
// set only by a SUCCESSFUL provisionSite() — see app/api/site/provision/route.ts — never by the
// button click itself). This is the single server-side gate: it runs on every request regardless
// of what the UI shows, so a stale tab, a replayed request, or a direct API call can't change a
// locked theme just because the frontend happened to still show "Use this theme" as enabled.
export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ success: false, error: { code: "UNAUTHORIZED", message: "Please sign in." } }, { status: 401 });
  if (!hasPermission(user.role, "website", "write")) return fail(403, "FORBIDDEN", "Your role doesn't have access to this.");

  const body = await request.json().catch(() => null);
  const themeId = typeof body?.themeId === "string" ? body.themeId : "";
  if (!themeId || !isThemeInstalled(themeId)) {
    return NextResponse.json({ success: false, error: { code: "INVALID_THEME", message: "This theme isn't installed in this build." } }, { status: 400 });
  }

  const site = await getSiteByTenant(user.tenantId).catch(() => null);
  if (site?.status === "ready") {
    return NextResponse.json({ success: false, error: { code: "THEME_LOCKED", message: THEME_LOCKED_MESSAGE } }, { status: 409 });
  }

  await selectTheme(user.tenantId, themeId);
  return NextResponse.json({ success: true });
}

import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/session";
import { hasPermission } from "@/lib/permissions";
import { fail } from "@/lib/api";
import { getBusinessProfile } from "@/lib/business-profile";
import { getSiteByTenant, provisionSite, markSiteError } from "@/lib/storefront";
import { isThemeInstalled } from "@/themes";
import { StepTimer } from "@/lib/request-log";

const ROUTE = "POST /api/site/provision";

// The two steps the setup screen (app/admin/site/page.tsx) shows progress for — "checking your
// theme", "generating the link" — map directly onto these two awaits, in order, so the client's
// staged progress UI reflects real completed work, not a fake animation.
export async function POST() {
  const timer = new StepTimer();
  const user = await getSessionUser();
  timer.mark("session");
  if (!user) return NextResponse.json({ success: false, error: { code: "UNAUTHORIZED", message: "Please sign in." } }, { status: 401 });
  if (!hasPermission(user.role, "website", "write")) return fail(403, "FORBIDDEN", "Your role doesn't have access to this.");

  // Step 1: confirm they've picked a theme (Website Themes) and that it's installed here.
  const site = await getSiteByTenant(user.tenantId).catch(() => null);
  if (!site?.themeId) {
    timer.log(ROUTE, 409);
    return NextResponse.json({ success: false, error: { code: "NO_THEME", message: "Pick a theme in Website Themes first." } }, { status: 409 });
  }
  if (!isThemeInstalled(site.themeId)) {
    await markSiteError(user.tenantId, `Theme "${site.themeId}" isn't installed in this build.`);
    timer.mark("integrate");
    timer.log(ROUTE, 422);
    return NextResponse.json(
      { success: false, error: { code: "THEME_NOT_INSTALLED", message: "This theme isn't available yet — pick a different one in Website Themes." } },
      { status: 422 },
    );
  }
  const profile = await getBusinessProfile(user.tenantId).catch(() => null);
  if (!profile?.businessName) {
    timer.mark("integrate");
    timer.log(ROUTE, 409);
    return NextResponse.json({ success: false, error: { code: "NO_BUSINESS_NAME", message: "Add your business name in Settings first." } }, { status: 409 });
  }
  timer.mark("integrate");

  // Step 2: generate (or confirm) the dedicated URL. uniqueSlug()'s check-then-insert isn't
  // atomic, so two tenants racing for the same slugified business name can both pass that check —
  // the loser then hits storefront_sites' real `slug UNIQUE` constraint (Postgres code 23505),
  // which used to bubble up as an unhandled 500 instead of a message telling them what happened.
  let result;
  try {
    result = await provisionSite(user.tenantId, { businessName: profile.businessName, themeId: site.themeId });
  } catch (err) {
    if (err && typeof err === "object" && "code" in err && err.code === "23505") {
      await markSiteError(user.tenantId, "That website address was just taken — try again.");
      timer.mark("generate-url");
      timer.log(ROUTE, 409);
      return NextResponse.json(
        { success: false, error: { code: "SLUG_TAKEN", message: "That website address was just taken by someone else — try again." } },
        { status: 409 },
      );
    }
    throw err;
  }
  timer.mark("generate-url");

  timer.log(ROUTE, 200);
  return NextResponse.json({ success: true, data: { site: result } });
}

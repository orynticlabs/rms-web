import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/session";
import { hasPermission } from "@/lib/permissions";
import { fail } from "@/lib/api";
import { getBusinessProfile } from "@/lib/business-profile";
import { getSiteByTenant, slugify } from "@/lib/storefront";
import { resolveStorefront } from "@/lib/storefront-config";
import { isThemeInstalled } from "@/themes";

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ success: false, error: { code: "UNAUTHORIZED", message: "Please sign in." } }, { status: 401 });
  if (!hasPermission(user.role, "website", "read")) return fail(403, "FORBIDDEN", "Your role doesn't have access to this.");

  const [site, profile] = await Promise.all([getSiteByTenant(user.tenantId), getBusinessProfile(user.tenantId).catch(() => null)]);

  const themeRenderable = !!site?.themeId && isThemeInstalled(site.themeId);
  const ready = themeRenderable && !!profile?.businessName;
  const nextSlug = site?.slug ?? (profile?.businessName ? slugify(profile.businessName) : null);

  const resolved = themeRenderable ? await resolveStorefront(user.tenantId, site?.themeId).catch(() => null) : null;

  return NextResponse.json({
    success: true,
    data: {
      site,
      eligible: ready,
      businessName: profile?.businessName ?? "",
      theme: site?.themeId ? { themeId: site.themeId, renderable: themeRenderable } : null,
      nextSlug,
      decisions: resolved?.decisions ?? [],
    },
  });
}

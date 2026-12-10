import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/session";
import { getBusinessProfile } from "@/lib/business-profile";
import { getSiteByTenant, slugify } from "@/lib/storefront";
import { resolveStorefront } from "@/lib/storefront-config";
import { COMPONENT_REGISTRIES } from "@/themes";

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ success: false, error: { code: "UNAUTHORIZED", message: "Please sign in." } }, { status: 401 });

  const [site, profile] = await Promise.all([getSiteByTenant(user.id), getBusinessProfile(user.id).catch(() => null)]);

  const themeRenderable = !!site?.themeId && !!COMPONENT_REGISTRIES[site.themeId];
  const ready = themeRenderable && !!profile?.businessName;
  const nextSlug = site?.slug ?? (profile?.businessName ? slugify(profile.businessName) : null);

  const resolved = themeRenderable ? await resolveStorefront(user.id, site?.themeId).catch(() => null) : null;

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

import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/session";
import { selectTheme } from "@/lib/storefront";
import { COMPONENT_REGISTRIES } from "@/themes";

// Picks (or changes) the tenant's website theme — the admin "Website Themes" page's "Use this
// theme" button. Replaces the catalog theme studio, where theme selection used to happen.
export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ success: false, error: { code: "UNAUTHORIZED", message: "Please sign in." } }, { status: 401 });

  const body = await request.json().catch(() => null);
  const themeId = typeof body?.themeId === "string" ? body.themeId : "";
  if (!themeId || !COMPONENT_REGISTRIES[themeId]) {
    return NextResponse.json({ success: false, error: { code: "INVALID_THEME", message: "This theme isn't installed in this build." } }, { status: 400 });
  }

  await selectTheme(user.id, themeId);
  return NextResponse.json({ success: true });
}

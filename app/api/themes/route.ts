import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/session";
import { hasPermission } from "@/lib/permissions";
import { fail } from "@/lib/api";
import { getThemeLibrary } from "@/lib/theme-plans";

// The tenant's theme library — every installed theme, with their currently selected one marked.
export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ success: false, error: { code: "UNAUTHORIZED", message: "Please sign in." } }, { status: 401 });
  if (!hasPermission(user.role, "website", "read")) return fail(403, "FORBIDDEN", "Your role doesn't have access to this.");

  return NextResponse.json({ success: true, data: await getThemeLibrary(user.tenantId) });
}

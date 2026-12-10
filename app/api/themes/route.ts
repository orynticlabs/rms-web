import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/session";
import { getThemeLibrary } from "@/lib/theme-plans";

// The tenant's theme library — every installed theme, with their currently selected one marked.
export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ success: false, error: { code: "UNAUTHORIZED", message: "Please sign in." } }, { status: 401 });

  return NextResponse.json({ success: true, data: await getThemeLibrary(user.id) });
}

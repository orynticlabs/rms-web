import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/session";
import { hasPermission } from "@/lib/permissions";
import { setBusinessLogoUrl } from "@/lib/business-profile";
import { isImageKitConfigured, uploadBusinessLogo, deleteBusinessLogo } from "@/lib/imagekit";
import { StepTimer } from "@/lib/request-log";

// Mirrors app/api/profile/avatar/route.ts exactly (same ImageKit backend, same deterministic-
// path-overwrite pattern) — business logo is just a second thing stored there, per-tenant instead
// of per-user. Gated on "settings" write, same as the rest of Owner Settings.

const MAX_BYTES = 5 * 1024 * 1024; // 5MB
const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/svg+xml"]);

export async function POST(request: Request) {
  const timer = new StepTimer();
  const user = await getSessionUser();
  timer.mark("session");
  if (!user) {
    timer.log("POST /api/business-profile/logo", 401);
    return NextResponse.json({ success: false, error: { code: "UNAUTHORIZED", message: "Please sign in." } }, { status: 401 });
  }
  if (!hasPermission(user.role, "settings", "write")) {
    timer.log("POST /api/business-profile/logo", 403);
    return NextResponse.json({ success: false, error: { code: "FORBIDDEN", message: "Your role doesn't have access to this." } }, { status: 403 });
  }

  if (!isImageKitConfigured()) {
    timer.log("POST /api/business-profile/logo", 503);
    return NextResponse.json(
      { success: false, error: { code: "STORAGE_NOT_CONFIGURED", message: "Photo storage isn't configured." } },
      { status: 503 },
    );
  }

  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) {
    timer.log("POST /api/business-profile/logo", 400);
    return NextResponse.json({ success: false, error: { code: "NO_FILE", message: "No file was uploaded." } }, { status: 400 });
  }
  if (!ALLOWED_TYPES.has(file.type)) {
    timer.log("POST /api/business-profile/logo", 400);
    return NextResponse.json(
      { success: false, error: { code: "INVALID_TYPE", message: "Please upload a JPG, PNG, WEBP or SVG image." } },
      { status: 400 },
    );
  }
  if (file.size > MAX_BYTES) {
    timer.log("POST /api/business-profile/logo", 400);
    return NextResponse.json({ success: false, error: { code: "TOO_LARGE", message: "Image must be 5MB or smaller." } }, { status: 400 });
  }

  const buffer = Buffer.from(await file.arrayBuffer());

  try {
    const { url } = await uploadBusinessLogo(user.tenantId, buffer);
    timer.mark("upload");
    await setBusinessLogoUrl(user.tenantId, url);
    timer.mark("save");
    timer.log("POST /api/business-profile/logo", 200);
    return NextResponse.json({ success: true, data: { businessLogo: url } });
  } catch (err) {
    console.error("Business logo upload failed:", err);
    timer.log("POST /api/business-profile/logo", 502);
    return NextResponse.json(
      { success: false, error: { code: "UPLOAD_FAILED", message: "Couldn't upload that logo. Please try again." } },
      { status: 502 },
    );
  }
}

export async function DELETE() {
  const timer = new StepTimer();
  const user = await getSessionUser();
  timer.mark("session");
  if (!user) {
    timer.log("DELETE /api/business-profile/logo", 401);
    return NextResponse.json({ success: false, error: { code: "UNAUTHORIZED", message: "Please sign in." } }, { status: 401 });
  }
  if (!hasPermission(user.role, "settings", "write")) {
    timer.log("DELETE /api/business-profile/logo", 403);
    return NextResponse.json({ success: false, error: { code: "FORBIDDEN", message: "Your role doesn't have access to this." } }, { status: 403 });
  }

  if (isImageKitConfigured()) {
    await deleteBusinessLogo(user.tenantId).catch(() => {});
  }
  await setBusinessLogoUrl(user.tenantId, null);
  timer.mark("clear");
  timer.log("DELETE /api/business-profile/logo", 200);
  return NextResponse.json({ success: true, data: { businessLogo: null } });
}

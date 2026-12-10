import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/session";
import { getTenantPool } from "@/lib/tenant-db";
import { isCloudinaryConfigured, uploadAvatar, deleteAvatar } from "@/lib/cloudinary";
import { StepTimer } from "@/lib/request-log";

const MAX_BYTES = 5 * 1024 * 1024; // 5MB
const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

export async function POST(request: Request) {
  const timer = new StepTimer();
  const user = await getSessionUser();
  timer.mark("session");
  if (!user) {
    timer.log("POST /api/profile/avatar", 401);
    return NextResponse.json({ success: false, error: { code: "UNAUTHORIZED", message: "Please sign in." } }, { status: 401 });
  }

  if (!isCloudinaryConfigured()) {
    timer.log("POST /api/profile/avatar", 503);
    return NextResponse.json(
      { success: false, error: { code: "STORAGE_NOT_CONFIGURED", message: "Photo storage isn't configured." } },
      { status: 503 },
    );
  }

  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) {
    timer.log("POST /api/profile/avatar", 400);
    return NextResponse.json({ success: false, error: { code: "NO_FILE", message: "No file was uploaded." } }, { status: 400 });
  }
  if (!ALLOWED_TYPES.has(file.type)) {
    timer.log("POST /api/profile/avatar", 400);
    return NextResponse.json(
      { success: false, error: { code: "INVALID_TYPE", message: "Please upload a JPG, PNG or WEBP image." } },
      { status: 400 },
    );
  }
  if (file.size > MAX_BYTES) {
    timer.log("POST /api/profile/avatar", 400);
    return NextResponse.json(
      { success: false, error: { code: "TOO_LARGE", message: "Image must be 5MB or smaller." } },
      { status: 400 },
    );
  }

  const buffer = Buffer.from(await file.arrayBuffer());

  try {
    const { url } = await uploadAvatar(user.id, buffer);
    timer.mark("upload");

    await getTenantPool().query(
      `UPDATE restaurant_cafe_management_os.users SET avatar_url = $2, updated_at = NOW() WHERE id = $1`,
      [user.id, url],
    );
    timer.mark("save");

    timer.log("POST /api/profile/avatar", 200);
    return NextResponse.json({ success: true, data: { avatarUrl: url } });
  } catch (err) {
    console.error("Avatar upload failed:", err);
    timer.log("POST /api/profile/avatar", 502);
    return NextResponse.json(
      { success: false, error: { code: "UPLOAD_FAILED", message: "Couldn't upload that photo. Please try again." } },
      { status: 502 },
    );
  }
}

export async function DELETE() {
  const timer = new StepTimer();
  const user = await getSessionUser();
  timer.mark("session");
  if (!user) {
    timer.log("DELETE /api/profile/avatar", 401);
    return NextResponse.json({ success: false, error: { code: "UNAUTHORIZED", message: "Please sign in." } }, { status: 401 });
  }

  if (isCloudinaryConfigured()) {
    await deleteAvatar(user.id).catch(() => {});
  }

  await getTenantPool().query(
    `UPDATE restaurant_cafe_management_os.users SET avatar_url = NULL, updated_at = NOW() WHERE id = $1`,
    [user.id],
  );
  timer.mark("clear");

  timer.log("DELETE /api/profile/avatar", 200);
  return NextResponse.json({ success: true, data: { avatarUrl: null } });
}

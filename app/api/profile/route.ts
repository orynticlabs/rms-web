import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/session";
import { getTenantPool } from "@/lib/tenant-db";
import { StepTimer } from "@/lib/request-log";

// Updates the signed-in user's own row in restaurant_cafe_management_os.users — no RLS on that
// table (it IS the identity layer, see scripts/migrations/009_local_identity.sql), so this is a
// plain query scoped explicitly by `WHERE id = $1` using the session's own user id, same as
// getSessionUser()/createSession() already do.

export async function PATCH(request: Request) {
  const timer = new StepTimer();
  const user = await getSessionUser();
  timer.mark("session");
  if (!user) {
    timer.log("PATCH /api/profile", 401);
    return NextResponse.json({ success: false, error: { code: "UNAUTHORIZED", message: "Please sign in." } }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const str = (v: unknown) => (typeof v === "string" ? v : "");
  const optionalStr = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : null);

  const name = str(body?.name).trim();
  if (!name) {
    timer.log("PATCH /api/profile", 400);
    return NextResponse.json({ success: false, error: { code: "INVALID_NAME", message: "Name is required." } }, { status: 400 });
  }

  const phone = optionalStr(body?.phone);
  const jobTitle = optionalStr(body?.jobTitle);
  const bio = optionalStr(body?.bio);
  const country = optionalStr(body?.country) ?? "India";

  const res = await getTenantPool().query(
    `UPDATE restaurant_cafe_management_os.users
        SET name = $2, phone = $3, job_title = $4, bio = $5, country = $6, updated_at = NOW()
      WHERE id = $1
      RETURNING id, name, email, phone, job_title, bio, avatar_url, country`,
    [user.id, name, phone, jobTitle, bio, country],
  );
  timer.mark("save");

  const row = res.rows[0];
  timer.log("PATCH /api/profile", 200);
  return NextResponse.json({
    success: true,
    data: {
      user: {
        id: row.id,
        name: row.name,
        email: row.email,
        phone: row.phone,
        jobTitle: row.job_title,
        bio: row.bio,
        avatarUrl: row.avatar_url,
        country: row.country,
      },
    },
  });
}

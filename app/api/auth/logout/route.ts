import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { revokeSession, SESSION_COOKIE } from "@/lib/session";
import { StepTimer } from "@/lib/request-log";

export async function POST() {
  const timer = new StepTimer();
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  await revokeSession(token);
  timer.mark("revoke");
  const response = NextResponse.json({ success: true });
  response.cookies.delete(SESSION_COOKIE);
  timer.log("POST /api/auth/logout", 200);
  return response;
}

import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/session";
import { StepTimer } from "@/lib/request-log";

export async function GET() {
  const timer = new StepTimer();
  const user = await getSessionUser();
  timer.mark("session-lookup");
  timer.log("GET /api/auth/me", 200);
  return NextResponse.json({ success: true, data: { user } });
}

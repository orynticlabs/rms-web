import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/session";
import { BIO_MAX_CHARS, isAiSummarizeConfigured, summarizeText } from "@/lib/ai-summarize";
import { checkRateLimit } from "@/lib/rate-limit";
import { StepTimer } from "@/lib/request-log";

// POST /api/profile/summarize-bio — turns whatever "About" context the user typed (a few words
// or a long paragraph) into a polished bio that fits the 1000-char bio limit
// (scripts/migrations/010_user_profile_fields.sql has no length constraint of its own; 1000 is
// enforced here and in PATCH /api/profile, see that route's comment).

export async function POST(request: Request) {
  const timer = new StepTimer();
  const user = await getSessionUser();
  timer.mark("session");
  if (!user) {
    timer.log("POST /api/profile/summarize-bio", 401);
    return NextResponse.json({ success: false, error: { code: "UNAUTHORIZED", message: "Please sign in." } }, { status: 401 });
  }

  if (!isAiSummarizeConfigured()) {
    timer.log("POST /api/profile/summarize-bio", 503);
    return NextResponse.json(
      { success: false, error: { code: "AI_NOT_CONFIGURED", message: "AI summarize isn't configured yet." } },
      { status: 503 },
    );
  }

  // A handful of summarize attempts per user per 15 minutes is plenty for a profile field nobody
  // edits often, and bounds cost on a paid inference API if a client loops on it.
  const rate = await checkRateLimit(`restro_summarize_bio_${user.id}`, 10, 15 * 60 * 1000);
  timer.mark("rate-limit");
  if (!rate.allowed) {
    timer.log("POST /api/profile/summarize-bio", 429);
    return NextResponse.json(
      { success: false, error: { code: "RATE_LIMITED", message: `Too many requests. Please wait ${rate.retryAfterSeconds ?? 60} seconds.` } },
      { status: 429 },
    );
  }

  const body = await request.json().catch(() => null);
  const text = typeof body?.text === "string" ? body.text.trim() : "";
  if (!text) {
    timer.log("POST /api/profile/summarize-bio", 400);
    return NextResponse.json({ success: false, error: { code: "EMPTY_TEXT", message: "Nothing to summarize yet." } }, { status: 400 });
  }

  try {
    const summary = await summarizeText(text, BIO_MAX_CHARS);
    timer.mark("summarize");
    timer.log("POST /api/profile/summarize-bio", 200);
    return NextResponse.json({ success: true, data: { summary } });
  } catch (err) {
    console.error("Bio summarize failed:", err);
    timer.log("POST /api/profile/summarize-bio", 502);
    return NextResponse.json(
      { success: false, error: { code: "SUMMARIZE_FAILED", message: "Couldn't summarize that right now. Please try again." } },
      { status: 502 },
    );
  }
}

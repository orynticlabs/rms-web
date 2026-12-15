import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/session";
import { getOverview } from "@/lib/analytics";
import { generateInsights, isAiInsightsConfigured, type Insight } from "@/lib/ai-insights";
import { buildActivity, buildStatus } from "@/lib/live-activity";
import { cacheGet, cacheSet } from "@/lib/cache";
import { StepTimer } from "@/lib/request-log";

// GET /api/insights — everything the sidebar panel (InsightsPanel.tsx) shows: the AI-generated
// insight cards, a real "today's status" snapshot, and a real recent-activity feed — all derived
// from this tenant's actual data, nothing hardcoded. Only the AI insight cards are cached (5
// minutes per tenant): they're the one part that costs a paid inference call, and "real-time"
// there means "reflects the last few minutes," not "re-run the model on every render." Status
// and activity are cheap aggregate reads, same as the Overview dashboard, so they're always fresh.
const CACHE_TTL_SECONDS = 5 * 60;
const insightsCacheKey = (tenantId: string) => `ai_insights:${tenantId}`;

export async function GET() {
  const timer = new StepTimer();
  const user = await getSessionUser();
  timer.mark("session");
  if (!user) {
    timer.log("GET /api/insights", 401);
    return NextResponse.json({ success: false, error: { code: "UNAUTHORIZED", message: "Please sign in." } }, { status: 401 });
  }

  const overview = await getOverview(user.tenantId);
  timer.mark("overview");
  const [status, activity] = [buildStatus(overview), await buildActivity(user.tenantId, overview)];
  timer.mark("activity");

  if (!isAiInsightsConfigured()) {
    timer.log("GET /api/insights", 200);
    // Not an error — most installs simply haven't set NEEV_* yet. The AI section just shows
    // nothing instead of an empty-looking failure state; status/activity are real either way.
    return NextResponse.json({ success: true, data: { insights: [], configured: false, status, activity } });
  }

  const cached = await cacheGet<Insight[]>(insightsCacheKey(user.tenantId));
  if (cached) {
    timer.log("GET /api/insights", 200);
    return NextResponse.json({ success: true, data: { insights: cached, configured: true, status, activity } });
  }

  try {
    const insights = await generateInsights(overview);
    timer.mark("generate");
    await cacheSet(insightsCacheKey(user.tenantId), insights, CACHE_TTL_SECONDS);
    timer.log("GET /api/insights", 200);
    return NextResponse.json({ success: true, data: { insights, configured: true, status, activity } });
  } catch (err) {
    console.error("AI insights generation failed:", err);
    timer.log("GET /api/insights", 502);
    // Fails soft, same reasoning as the "not configured" branch above — a broken AI call should
    // never be the reason the whole admin sidebar looks broken.
    return NextResponse.json({ success: true, data: { insights: [], configured: true, error: true, status, activity } });
  }
}

import { requirePermission, fail, ok } from "@/lib/api";
import { isAiConfigured, summarizeMenuDescription } from "@/lib/ai";
import { checkRateLimit } from "@/lib/rate-limit";

// "AI summarize" button next to the Description field (app/admin/menu/[itemId]/page.tsx) — turns
// a dish name + rough notes into a short, ready-to-publish menu description.
export async function POST(request: Request) {
  const gate = await requirePermission("menu", "write");
  if (gate.error) return gate.error;
  if (!isAiConfigured()) return fail(503, "AI_NOT_CONFIGURED", "AI features aren't set up yet — ask your administrator to configure Neevcloud AI (NEEV_INFERENCE_BASE_URL/NEEV_INFERENCE_MODEL/NEEV_API_KEY).");

  const rate = await checkRateLimit(`menu_ai_describe_${gate.user.tenantId}`, 20, 10 * 60 * 1000);
  if (!rate.allowed) return fail(429, "RATE_LIMITED", `Please wait ${rate.retryAfterSeconds ?? 60} seconds.`);

  const body = await request.json().catch(() => null);
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  const notes = typeof body?.notes === "string" ? body.notes.trim().slice(0, 1000) : "";
  if (!name) return fail(400, "INVALID_NAME", "Add the dish name first.");

  try {
    const description = await summarizeMenuDescription(name, notes);
    return ok({ description });
  } catch (err) {
    return fail(502, "AI_ERROR", err instanceof Error ? err.message : "AI request failed.");
  }
}

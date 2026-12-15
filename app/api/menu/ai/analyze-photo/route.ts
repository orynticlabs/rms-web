import { requirePermission, fail, ok } from "@/lib/api";
import { analyzeMenuPhoto, isAiConfigured } from "@/lib/ai";
import { checkRateLimit } from "@/lib/rate-limit";
import { listIngredients } from "@/lib/inventory";
import { StepTimer } from "@/lib/request-log";

// Runs right after a photo is uploaded in the Menu Items editor (app/admin/menu/[itemId]/page.tsx)
// when the item is still otherwise blank — drafts name, description and ingredients from the
// photo itself, so adding an item can start from a picture instead of typing everything by hand.

const ROUTE = "POST /api/menu/ai/analyze-photo";
const MAX_BYTES = 5 * 1024 * 1024; // 5MB — matches the storage upload's own cap
const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

export async function POST(request: Request) {
  const timer = new StepTimer();
  const gate = await requirePermission("menu", "write");
  if (gate.error) return gate.error;
  if (!isAiConfigured()) return fail(503, "AI_NOT_CONFIGURED", "AI features aren't set up yet — ask your administrator to configure Neevcloud AI (NEEV_INFERENCE_BASE_URL/NEEV_INFERENCE_MODEL/NEEV_API_KEY).");

  const rate = await checkRateLimit(`menu_ai_analyze_${gate.user.tenantId}`, 20, 10 * 60 * 1000);
  if (!rate.allowed) return fail(429, "RATE_LIMITED", `Please wait ${rate.retryAfterSeconds ?? 60} seconds.`);

  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return fail(400, "NO_FILE", "No photo was given.");
  if (!ALLOWED_TYPES.has(file.type)) return fail(400, "INVALID_TYPE", "Please use a JPG, PNG or WEBP photo.");
  if (file.size > MAX_BYTES) return fail(400, "TOO_LARGE", "Photo must be 5MB or smaller.");

  const available = await listIngredients(gate.user.tenantId);

  try {
    const buffer = Buffer.from(await file.arrayBuffer());
    const result = await analyzeMenuPhoto(buffer.toString("base64"), file.type, available);
    timer.mark("analyze");
    timer.log(ROUTE, 200);
    return ok(result);
  } catch (err) {
    timer.log(ROUTE, 502);
    return fail(502, "AI_ERROR", err instanceof Error ? err.message : "Couldn't analyze that photo.");
  }
}

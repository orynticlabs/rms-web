import { requirePermission, fail, ok } from "@/lib/api";
import { isAiConfigured, suggestMenuIngredients } from "@/lib/ai";
import { checkRateLimit } from "@/lib/rate-limit";
import { listIngredients } from "@/lib/inventory";

// "AI suggest" button next to Ingredients (app/admin/menu/[itemId]/page.tsx) — picks likely
// ingredients for a dish from the tenant's OWN inventory list; never invents a new ingredient.
export async function POST(request: Request) {
  const gate = await requirePermission("menu", "write");
  if (gate.error) return gate.error;
  if (!isAiConfigured()) return fail(503, "AI_NOT_CONFIGURED", "AI features aren't set up yet — ask your administrator to configure Neevcloud AI (NEEV_INFERENCE_BASE_URL/NEEV_INFERENCE_MODEL/NEEV_API_KEY).");

  const rate = await checkRateLimit(`menu_ai_ingredients_${gate.user.tenantId}`, 20, 10 * 60 * 1000);
  if (!rate.allowed) return fail(429, "RATE_LIMITED", `Please wait ${rate.retryAfterSeconds ?? 60} seconds.`);

  const body = await request.json().catch(() => null);
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  const description = typeof body?.description === "string" ? body.description.trim().slice(0, 2000) : "";
  if (!name) return fail(400, "INVALID_NAME", "Add the dish name first.");

  const available = await listIngredients(gate.user.tenantId);
  if (available.length === 0) return ok({ ingredients: [] });

  try {
    const ingredients = await suggestMenuIngredients(name, description.replace(/<[^>]+>/g, " "), available);
    return ok({ ingredients });
  } catch (err) {
    return fail(502, "AI_ERROR", err instanceof Error ? err.message : "AI request failed.");
  }
}

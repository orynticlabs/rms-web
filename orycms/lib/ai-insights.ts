import type { RestaurantOverview } from "./analytics";

// The sidebar's "AI Insights" cards (orycms/components/dashboard/InsightsPanel.tsx) — turns this
// tenant's real getOverview() numbers (today's sales/orders, top items, low stock, table
// turnover, kitchen prep time) into 2-3 short, specific call-outs via the same Neevcloud
// inference used by the Profile page's bio summarizer (see orycms/lib/ai-summarize.ts). Separate
// file because the prompt/shape are specific to this one feature, not shared.

export interface Insight {
  tone: "opportunity" | "risk" | "info";
  title: string;
  body: string;
}

export function isAiInsightsConfigured(): boolean {
  return Boolean(process.env.NEEV_INFERENCE_BASE_URL && process.env.NEEV_INFERENCE_MODEL && process.env.NEEV_API_KEY);
}

/** Condenses the overview into the small, numbers-only text block the model reasons over —
 * never the raw object, so there's no chance of leaking fields (recent order customer names,
 * etc.) the insights panel has no business repeating back as prose. */
function summarizeOverview(o: RestaurantOverview): string {
  const lines: string[] = [];
  lines.push(
    `Today: ₹${o.today.sales} in sales (${o.today.salesDelta >= 0 ? "+" : ""}${o.today.salesDelta}% vs yesterday same time), ` +
      `${o.today.orders} orders (${o.today.activeOrders} active now), average order value ₹${o.today.aov} ` +
      `(${o.today.aovDelta >= 0 ? "+" : ""}${o.today.aovDelta}%), ${o.today.dineIn} dine-in orders ` +
      `(${o.today.dineInDelta >= 0 ? "+" : ""}${o.today.dineInDelta}%), ${o.today.reservations} reservations ` +
      `(${o.today.reservationsPending} pending).`,
  );
  if (o.topItems.length > 0) {
    lines.push(`Top-selling items today: ${o.topItems.map((i) => `${i.name} (${i.qty})`).join(", ")}.`);
  }
  if (o.lowStock.length > 0) {
    lines.push(`Low stock: ${o.lowStock.map((i) => `${i.name} — ${i.left} left (par ${i.par})`).join("; ")}.`);
  }
  lines.push(`Tables: ${o.tables.occupied}/${o.tables.total} occupied, turnover ${o.tables.turnover} today.`);
  if (o.kitchen.avgPrepMinutes !== null) {
    lines.push(`Average kitchen prep time today: ${o.kitchen.avgPrepMinutes} minutes.`);
  }
  const delayed = o.kitchen.tickets.filter((t) => t.minutes >= 12);
  if (delayed.length > 0) {
    lines.push(`Slow tickets today: ${delayed.map((t) => `${t.kot} (${t.items}, ${t.minutes} min)`).join("; ")}.`);
  }
  return lines.join("\n");
}

/**
 * Asks the model for 2-3 short insights grounded only in the numbers given. The model's output
 * is treated as untrusted structured data, not executable instructions: parsed strictly, every
 * field type-checked, anything malformed dropped rather than surfaced.
 */
export async function generateInsights(overview: RestaurantOverview): Promise<Insight[]> {
  const baseUrl = process.env.NEEV_INFERENCE_BASE_URL;
  const model = process.env.NEEV_INFERENCE_MODEL;
  const apiKey = process.env.NEEV_API_KEY;
  if (!baseUrl || !model || !apiKey) {
    throw new Error("AI insights isn't configured (NEEV_INFERENCE_BASE_URL / NEEV_INFERENCE_MODEL / NEEV_API_KEY).");
  }

  const dataSummary = summarizeOverview(overview);

  const res = await fetch(`${baseUrl.replace(/\/+$/, "")}/chat/completions`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({
      model,
      messages: [
        {
          role: "system",
          content:
            "You are a restaurant operations analyst. Given today's real numbers for one restaurant, write at most 3 short, " +
            "specific, actionable insights a busy owner can act on right now. Use ONLY the numbers given — never invent an " +
            'item, number, or trend not present in the data. If there is genuinely nothing notable, return fewer insights ' +
            'or an empty list rather than inventing one. Reply with ONLY a JSON array, no markdown fences, no prose, shaped ' +
            'exactly like: [{"tone":"opportunity"|"risk"|"info","title":"short title, 6 words max","body":"one sentence, specific, with the real number"}]',
        },
        { role: "user", content: dataSummary },
      ],
      temperature: 0.3,
    }),
  });

  if (!res.ok) {
    throw new Error(`Neevcloud inference request failed (${res.status}).`);
  }

  const body = (await res.json()) as { choices?: { message?: { content?: string } }[] };
  const raw = body.choices?.[0]?.message?.content?.trim();
  if (!raw) throw new Error("Neevcloud inference returned no content.");

  // Models sometimes wrap JSON in ```json fences despite being told not to — strip before parsing.
  const jsonText = raw.replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/i, "");

  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    throw new Error("Neevcloud inference returned non-JSON content.");
  }

  if (!Array.isArray(parsed)) return [];

  const TONES = new Set(["opportunity", "risk", "info"]);
  return parsed
    .filter(
      (item): item is Insight =>
        typeof item === "object" &&
        item !== null &&
        TONES.has((item as Record<string, unknown>).tone as string) &&
        typeof (item as Record<string, unknown>).title === "string" &&
        typeof (item as Record<string, unknown>).body === "string",
    )
    .slice(0, 3);
}

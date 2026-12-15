// Neevcloud inference (OpenAI-compatible chat completions) — used only for the Profile page's
// "Summarize with AI" button on the About/bio field. See .env.local for the three config vars;
// nothing else in this app calls this endpoint, so keep this file single-purpose rather than
// building out a general-purpose AI client nothing else needs yet.
//
// Despite the name, this isn't only for shortening: a user who types a few words of context
// (e.g. "cafe owner, 10 years, loves coffee") wants that turned into an actual short bio just as
// much as someone who pastes a long paragraph wants it condensed — both are "give it some
// context, get a polished About back" from the user's point of view, so one prompt covers both
// directions rather than only trimming text that's already over the limit.

// Shared with PATCH /api/profile (hard limit on the bio column) and the summarize route below
// (the target length the model is asked to fit within).
export const BIO_MAX_CHARS = 1000;

export function isAiSummarizeConfigured(): boolean {
  return Boolean(process.env.NEEV_INFERENCE_BASE_URL && process.env.NEEV_INFERENCE_MODEL && process.env.NEEV_API_KEY);
}

/**
 * Turns whatever `text` the user gave — a few words of context or a long paragraph — into a
 * polished bio of at most `maxChars` characters via the configured model. The prompt asks for a
 * result under the limit, not a hint the model might ignore — so the result is still
 * hard-truncated to `maxChars` afterward, same "model output is a suggestion, not a guarantee"
 * rule as every other LLM call.
 */
export async function summarizeText(text: string, maxChars: number): Promise<string> {
  const baseUrl = process.env.NEEV_INFERENCE_BASE_URL;
  const model = process.env.NEEV_INFERENCE_MODEL;
  const apiKey = process.env.NEEV_API_KEY;
  if (!baseUrl || !model || !apiKey) {
    throw new Error("AI summarize isn't configured (NEEV_INFERENCE_BASE_URL / NEEV_INFERENCE_MODEL / NEEV_API_KEY).");
  }

  const res = await fetch(`${baseUrl.replace(/\/+$/, "")}/chat/completions`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({
      model,
      messages: [
        {
          role: "system",
          content:
            `Turn the user's input into a short "About" bio, under ${maxChars} characters, for a restaurant/cafe staff profile. ` +
            "If it's already a few full sentences, condense it. If it's just a few words or notes, expand them into natural, " +
            "well-written sentences. Either way, use only the facts the user actually gave — never invent details, numbers or " +
            "achievements they didn't mention. Write in first person. Plain text only, no quotes, no markdown.",
        },
        { role: "user", content: text },
      ],
      temperature: 0.4,
    }),
  });

  if (!res.ok) {
    throw new Error(`Neevcloud inference request failed (${res.status}).`);
  }

  const body = (await res.json()) as { choices?: { message?: { content?: string } }[] };
  const summary = body.choices?.[0]?.message?.content?.trim();
  if (!summary) throw new Error("Neevcloud inference returned no content.");

  return summary.length > maxChars ? summary.slice(0, maxChars).trim() : summary;
}

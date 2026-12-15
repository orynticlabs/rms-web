"use client";

// Order Voice Engine — turns a new/cancelled order into spoken audio via the browser's built-in
// Web Speech API (SpeechSynthesis), not an external TTS service: this is meant to run on
// whatever device is actually sitting in the restaurant (a kitchen display tablet, the POS
// terminal, a laptop driving a speaker) — see the feature spec's "restaurant speaker / kitchen
// display / POS device" outputs. No API key, no network call, works offline, and the "device" in
// the spec's workflow is simply whichever browser tab has this page open.
//
// Browsers don't reliably label voices by language variant or gender, so "English/Hinglish/Hindi"
// and "Male/Female" are best-effort selection, not a guarantee — see pickVoice()'s own comment.

import type { VoiceAnnouncementSettings } from "./voice-settings-types";

export interface AnnounceableOrderItem {
  name: string;
  quantity: number;
}

export interface AnnounceableOrder {
  shortId: string;
  tableLabel: string | null;
  orderType: "dine-in" | "takeaway";
  items: AnnounceableOrderItem[];
}

export function isVoiceSupported(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

/** A short two-tone beep via WebAudio — used ahead of the voice when `newOrderSound` is
 * "beep_voice", purely to catch attention in a noisy kitchen before the sentence starts. */
function playBeep(volume: number): Promise<void> {
  return new Promise((resolve) => {
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      const gain = ctx.createGain();
      gain.gain.value = Math.min(1, Math.max(0, volume / 100)) * 0.3;
      gain.connect(ctx.destination);

      const tone = (freq: number, start: number, duration: number) => {
        const osc = ctx.createOscillator();
        osc.type = "sine";
        osc.frequency.value = freq;
        osc.connect(gain);
        osc.start(ctx.currentTime + start);
        osc.stop(ctx.currentTime + start + duration);
      };
      tone(880, 0, 0.12);
      tone(1175, 0.15, 0.15);

      setTimeout(() => {
        ctx.close().catch(() => {});
        resolve();
      }, 350);
    } catch {
      resolve();
    }
  });
}

// No browser exposes a real gender field on SpeechSynthesisVoice, so gender is inferred from the
// voice's own name against known vendor naming conventions — macOS/iOS, Windows SAPI, Google
// Chrome's bundled voices, and Microsoft Edge's "Online (Natural)" voices all use recognizable
// first names. This list is deliberately long: the old, short list only matched a handful of
// voices, so on most machines NEITHER list matched anything and gender was picked essentially at
// random (whatever pool[0] happened to be) — that's the real bug behind "the wrong voice plays".
const FEMALE_HINTS = [
  "female", "woman",
  // macOS / iOS
  "samantha", "victoria", "allison", "ava", "susan", "karen", "moira", "tessa", "fiona", "kate", "serena", "nicky", "zoe",
  // Windows SAPI / Narrator
  "zira", "hazel", "catherine", "michelle", "jenny", "aria", "sonia", "libby",
  // Google / Chrome OS
  "google uk english female", "google us english", "google हिन्दी",
  // Microsoft Edge "Online (Natural)" voices
  "ava online", "emma online", "jenny online", "aria online", "michelle online", "ananya", "neerja",
];
const MALE_HINTS = [
  "male", "man",
  // macOS / iOS
  "daniel", "david", "alex", "fred", "aaron", "arthur", "nathan", "oliver", "rishi", "lee",
  // Windows SAPI / Narrator
  "mark", "james", "george", "ryan", "guy", "christopher",
  // Google / Chrome OS
  "google uk english male",
  // Microsoft Edge "Online (Natural)" voices
  "guy online", "ryan online", "christopher online", "prabhat", "madhur",
];

/**
 * Best-effort voice match. Three-tier fallback once narrowed to the right language: (1) a voice
 * whose name hints the requested gender, (2) the first voice that ISN'T clearly the OPPOSITE
 * gender (so asking for male at least avoids a voice named "Samantha" when nothing male-ish
 * exists), (3) the first voice in that language at all. Exported so the Settings page's "Test
 * announcement" can show exactly which voice got picked — this used to be entirely invisible, so
 * a wrong-sounding voice had no way to be diagnosed as "no matching voice installed" vs. "a real
 * bug" without one.
 */
export function pickVoice(
  language: VoiceAnnouncementSettings["language"],
  gender: VoiceAnnouncementSettings["voiceGender"],
  voiceName?: VoiceAnnouncementSettings["voiceName"],
): SpeechSynthesisVoice | null {
  const voices = window.speechSynthesis.getVoices();
  if (voices.length === 0) return null;

  // An explicit named voice (e.g. "Maya") always wins over the language/gender heuristic below —
  // the owner picked it by name specifically because the heuristic can't be guaranteed.
  if (voiceName?.trim()) {
    const needle = voiceName.trim().toLowerCase();
    const named = voices.find((v) => v.name.toLowerCase() === needle) ?? voices.find((v) => v.name.toLowerCase().includes(needle));
    if (named) return named;
  }

  // Hinglish has no real BCP-47 tag — an Indian English voice reading Latin-script Hindi-English
  // mixed text is the closest a browser voice gets to it.
  const langPrefix = language === "hindi" ? "hi" : "en";
  const candidates = voices.filter((v) => v.lang.toLowerCase().startsWith(langPrefix));
  const pool = candidates.length > 0 ? candidates : voices;

  const hints = gender === "male" ? MALE_HINTS : FEMALE_HINTS;
  const oppositeHints = gender === "male" ? FEMALE_HINTS : MALE_HINTS;

  const matched = pool.find((v) => hints.some((h) => v.name.toLowerCase().includes(h)));
  if (matched) return matched;

  const notOpposite = pool.find((v) => !oppositeHints.some((h) => v.name.toLowerCase().includes(h)));
  return notOpposite ?? pool[0] ?? null;
}

function itemsPhrase(items: AnnounceableOrderItem[]): string {
  return items.map((i) => `${i.quantity} ${i.name}`).join(", ");
}

/** Hinglish/Hindi here means the fixed phrases around the order — item names and quantities stay
 * as written on the menu (same real-world convention as how delivery-platform voice alerts speak
 * English item names inside a Hindi sentence), since translating "Paneer Tikka" would be more
 * confusing to kitchen staff than helpful. */
export function buildAnnouncementText(
  order: AnnounceableOrder,
  settings: Pick<VoiceAnnouncementSettings, "language" | "detailLevel">,
  kind: "new" | "cancelled" | "modified" = "new",
): string {
  const where = order.orderType === "dine-in" && order.tableLabel ? `table ${order.tableLabel}` : "takeaway";
  const itemCount = order.items.reduce((sum, i) => sum + i.quantity, 0);

  if (kind === "cancelled") {
    if (settings.language === "hindi") return `ऑर्डर कैंसिल हुआ, ${where}, ऑर्डर नंबर ${order.shortId}।`;
    if (settings.language === "hinglish") return `Order cancel ho gaya, ${where}, order number ${order.shortId}.`;
    return `Order cancelled, ${where}, order number ${order.shortId}.`;
  }
  if (kind === "modified") {
    if (settings.language === "hindi") return `ऑर्डर अपडेट हुआ, ${where}, ऑर्डर नंबर ${order.shortId}।`;
    if (settings.language === "hinglish") return `Order update hua hai, ${where}, order number ${order.shortId}.`;
    return `Order updated, ${where}, order number ${order.shortId}.`;
  }

  const full = settings.detailLevel === "full";
  if (settings.language === "hindi") {
    return full
      ? `नया ऑर्डर, ${where}। ${itemsPhrase(order.items)}।`
      : `नया ऑर्डर, ${where}, ${itemCount} आइटम।`;
  }
  if (settings.language === "hinglish") {
    return full ? `Naya order, ${where}. ${itemsPhrase(order.items)}.` : `Naya order, ${where}, ${itemCount} items.`;
  }
  return full ? `New order, ${where}. ${itemsPhrase(order.items)}.` : `New order, ${where}, ${itemCount} items.`;
}

/** Speaks `text` according to settings (voice/volume/repeat), resolving once every repeat has
 * finished. A no-op (resolves immediately) if this browser has no SpeechSynthesis support. */
export async function speak(text: string, settings: VoiceAnnouncementSettings): Promise<void> {
  if (!isVoiceSupported()) return;

  if (settings.newOrderSound === "beep_voice") {
    await playBeep(settings.volume);
  }

  const voice = pickVoice(settings.language, settings.voiceGender, settings.voiceName);
  const speakOnce = () =>
    new Promise<void>((resolve) => {
      const utterance = new SpeechSynthesisUtterance(text);
      if (voice) utterance.voice = voice;
      utterance.lang = voice?.lang ?? (settings.language === "hindi" ? "hi-IN" : "en-IN");
      utterance.volume = Math.min(1, Math.max(0, settings.volume / 100));
      utterance.onend = () => resolve();
      utterance.onerror = () => resolve();
      window.speechSynthesis.speak(utterance);
    });

  for (let i = 0; i < settings.repeatCount; i++) {
    // eslint-disable-next-line no-await-in-loop -- repeats must play sequentially, not overlap
    await speakOnce();
  }
}

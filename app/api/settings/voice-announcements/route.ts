import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/session";
import { hasPermission } from "@/lib/permissions";
import { fail } from "@/lib/api";
import { getVoiceSettings, updateVoiceSettings } from "@/lib/voice-settings";
import type {
  VoiceAnnouncementSettings,
  VoiceLanguage,
  VoiceGender,
  VoiceOrderSource,
  VoiceDetailLevel,
  NewOrderSound,
} from "@/lib/voice-settings-types";
import { StepTimer } from "@/lib/request-log";

const LANGUAGES: VoiceLanguage[] = ["english", "hinglish", "hindi"];
const GENDERS: VoiceGender[] = ["male", "female"];
const SOURCES: VoiceOrderSource[] = ["all", "dine_in", "online", "platforms"];
const DETAIL_LEVELS: VoiceDetailLevel[] = ["full", "short"];
const SOUNDS: NewOrderSound[] = ["beep_voice", "voice_only"];

// GET is deliberately NOT permission-gated beyond sign-in: every role's useVoiceAnnouncer() hook
// (Orders/Kitchen/POS pages) reads these settings to know whether/how to speak an announcement —
// only PUT (actually changing the settings) requires "settings" access.
export async function GET() {
  const timer = new StepTimer();
  const user = await getSessionUser();
  timer.mark("session");
  if (!user) {
    timer.log("GET /api/settings/voice-announcements", 401);
    return NextResponse.json({ success: false, error: { code: "UNAUTHORIZED", message: "Please sign in." } }, { status: 401 });
  }

  const settings = await getVoiceSettings(user.tenantId);
  timer.mark("fetch");
  timer.log("GET /api/settings/voice-announcements", 200);
  return NextResponse.json({ success: true, data: { settings } });
}

export async function PUT(request: Request) {
  const timer = new StepTimer();
  const user = await getSessionUser();
  timer.mark("session");
  if (!user) {
    timer.log("PUT /api/settings/voice-announcements", 401);
    return NextResponse.json({ success: false, error: { code: "UNAUTHORIZED", message: "Please sign in." } }, { status: 401 });
  }
  if (!hasPermission(user.role, "settings", "write")) return fail(403, "FORBIDDEN", "Your role doesn't have access to this.");

  const body = await request.json().catch(() => null);
  const inOneOf = <T extends string>(v: unknown, options: T[], fallback: T): T => (options.includes(v as T) ? (v as T) : fallback);

  const settings: VoiceAnnouncementSettings = {
    enabled: Boolean(body?.enabled),
    language: inOneOf(body?.language, LANGUAGES, "english"),
    voiceGender: inOneOf(body?.voiceGender, GENDERS, "female"),
    voiceName: typeof body?.voiceName === "string" && body.voiceName.trim() ? body.voiceName.trim().slice(0, 100) : null,
    orderSource: inOneOf(body?.orderSource, SOURCES, "all"),
    volume: Math.min(100, Math.max(0, Math.round(Number(body?.volume) || 0))),
    repeatCount: Math.min(3, Math.max(1, Math.round(Number(body?.repeatCount) || 1))),
    detailLevel: inOneOf(body?.detailLevel, DETAIL_LEVELS, "short"),
    newOrderSound: inOneOf(body?.newOrderSound, SOUNDS, "beep_voice"),
    announceCancellation: Boolean(body?.announceCancellation),
    announceModification: Boolean(body?.announceModification),
  };

  const saved = await updateVoiceSettings(user.tenantId, settings);
  timer.mark("save");
  timer.log("PUT /api/settings/voice-announcements", 200);
  return NextResponse.json({ success: true, data: { settings: saved } });
}

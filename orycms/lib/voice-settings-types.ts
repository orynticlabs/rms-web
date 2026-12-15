// Types and defaults shared between the server (orycms/lib/voice-settings.ts, which talks to
// Postgres via `pg`) and client code (orycms/hooks/use-voice-announcer.ts,
// app/admin/settings/page.tsx's VoiceAnnouncementsCard). Deliberately its own file with NO
// server imports: voice-settings.ts imports `pg` (via tenant-db.ts), and a client component
// importing anything — even just a value like DEFAULT_VOICE_SETTINGS — from a file that
// transitively requires `pg` pulls Node builtins like `dns` into the browser bundle and breaks
// the build. Keep it this way; don't import tenant-db.ts (or anything that does) from here.

export type VoiceLanguage = "english" | "hinglish" | "hindi";
export type VoiceGender = "male" | "female";
export type VoiceOrderSource = "all" | "dine_in" | "online" | "platforms";
export type VoiceDetailLevel = "full" | "short";
export type NewOrderSound = "beep_voice" | "voice_only";

export interface VoiceAnnouncementSettings {
  enabled: boolean;
  language: VoiceLanguage;
  voiceGender: VoiceGender;
  /** An exact (or partial, case-insensitive) match against this browser's installed voice names
   * — e.g. "Maya", "Tara" — takes priority over language/gender when set. null/empty falls back
   * to the language/gender heuristic. Only ever as good as what's actually installed on the
   * device playing the announcement; see Settings' "Test announcement" for what's available. */
  voiceName: string | null;
  orderSource: VoiceOrderSource;
  volume: number; // 0-100
  repeatCount: number; // 1-3
  detailLevel: VoiceDetailLevel;
  newOrderSound: NewOrderSound;
  announceCancellation: boolean;
  announceModification: boolean;
}

export const DEFAULT_VOICE_SETTINGS: VoiceAnnouncementSettings = {
  enabled: true,
  language: "english",
  voiceGender: "female",
  voiceName: null,
  orderSource: "all",
  volume: 80,
  repeatCount: 1,
  detailLevel: "short",
  newOrderSound: "beep_voice",
  announceCancellation: true,
  announceModification: true,
};

-- An explicit preferred voice name (e.g. "Maya", "Tara") takes priority over the
-- language/gender heuristic in orycms/lib/voice-announcer.ts#pickVoice — lets an owner pick the
-- exact installed voice by name instead of guessing via Male/Female.
ALTER TABLE "restaurant_cafe_management_os"."voice_announcement_settings"
  ADD COLUMN IF NOT EXISTS voice_name text;

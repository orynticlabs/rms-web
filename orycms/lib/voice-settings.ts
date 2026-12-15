import { withTenant } from "./tenant-db";
import { DEFAULT_VOICE_SETTINGS, type VoiceAnnouncementSettings } from "./voice-settings-types";

// restaurant_cafe_management_os.voice_announcement_settings — see
// scripts/migrations/014_voice_announcement_settings.sql. One row per tenant, lazily created on
// first read (same ensure-row-exists pattern as business-profile.ts's restaurant_id — a tenant
// should see sane defaults on first visit to the settings page, not an empty form).
//
// Server-only (imports tenant-db.ts -> `pg`) — never import this file from client code. Types
// and defaults live in voice-settings-types.ts specifically so client code (the settings UI, the
// voice-announcer hook) can use them without pulling this file's `pg` dependency into the browser
// bundle; see that file's own comment.

export type { VoiceAnnouncementSettings } from "./voice-settings-types";

const ROW = `
  SELECT enabled, language, voice_gender AS "voiceGender", voice_name AS "voiceName", order_source AS "orderSource", volume,
         repeat_count AS "repeatCount", detail_level AS "detailLevel", new_order_sound AS "newOrderSound",
         announce_cancellation AS "announceCancellation", announce_modification AS "announceModification"
    FROM restaurant_cafe_management_os.voice_announcement_settings
   WHERE tenant_id = $1
`;

export async function getVoiceSettings(tenantId: string): Promise<VoiceAnnouncementSettings> {
  return withTenant(tenantId, async (client) => {
    const res = await client.query(ROW, [tenantId]);
    if (res.rows[0]) return res.rows[0] as VoiceAnnouncementSettings;

    await client.query(
      `INSERT INTO restaurant_cafe_management_os.voice_announcement_settings (tenant_id) VALUES ($1) ON CONFLICT (tenant_id) DO NOTHING`,
      [tenantId],
    );
    const inserted = await client.query(ROW, [tenantId]);
    return (inserted.rows[0] as VoiceAnnouncementSettings) ?? DEFAULT_VOICE_SETTINGS;
  });
}

export async function updateVoiceSettings(tenantId: string, settings: VoiceAnnouncementSettings): Promise<VoiceAnnouncementSettings> {
  await withTenant(tenantId, (client) =>
    client.query(
      `INSERT INTO restaurant_cafe_management_os.voice_announcement_settings
         (tenant_id, enabled, language, voice_gender, voice_name, order_source, volume, repeat_count, detail_level, new_order_sound, announce_cancellation, announce_modification)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
       ON CONFLICT (tenant_id) DO UPDATE SET
         enabled = EXCLUDED.enabled,
         language = EXCLUDED.language,
         voice_gender = EXCLUDED.voice_gender,
         voice_name = EXCLUDED.voice_name,
         order_source = EXCLUDED.order_source,
         volume = EXCLUDED.volume,
         repeat_count = EXCLUDED.repeat_count,
         detail_level = EXCLUDED.detail_level,
         new_order_sound = EXCLUDED.new_order_sound,
         announce_cancellation = EXCLUDED.announce_cancellation,
         announce_modification = EXCLUDED.announce_modification,
         updated_at = now()`,
      [
        tenantId,
        settings.enabled,
        settings.language,
        settings.voiceGender,
        settings.voiceName?.trim() || null,
        settings.orderSource,
        settings.volume,
        settings.repeatCount,
        settings.detailLevel,
        settings.newOrderSound,
        settings.announceCancellation,
        settings.announceModification,
      ],
    ),
  );
  return getVoiceSettings(tenantId);
}

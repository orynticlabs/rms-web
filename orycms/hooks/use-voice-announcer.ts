"use client";

import { useCallback, useEffect, useRef } from "react";
import { buildAnnouncementText, isVoiceSupported, speak, type AnnounceableOrder } from "@/lib/voice-announcer";
import { DEFAULT_VOICE_SETTINGS, type VoiceAnnouncementSettings, type VoiceOrderSource } from "@/lib/voice-settings-types";

/** Maps a real order to the setting's "Order source" bucket. This app has two genuinely separate
 * order origins today — a customer self-ordering from the public storefront/QR menu
 * (orycms/lib/orders.ts, "online" here), and a staff member entering it at the POS terminal
 * ("dine_in" here, regardless of whether that particular order is dine-in or takeaway, since
 * either way a human typed it in on-site). There is no real delivery-platform (Zomato/Swiggy)
 * integration anywhere in this codebase, so "platforms" exists as a selectable filter option
 * (matching the feature spec) but nothing ever actually fires it — picking it effectively mutes
 * announcements until that integration exists for real. */
export type AnnounceOrigin = "storefront" | "pos";

function originToSource(origin: AnnounceOrigin): VoiceOrderSource {
  return origin === "pos" ? "dine_in" : "online";
}

export function useVoiceAnnouncer() {
  const settingsRef = useRef<VoiceAnnouncementSettings>(DEFAULT_VOICE_SETTINGS);
  const loadedRef = useRef(false);

  useEffect(() => {
    // Warms up the browser's voice list — on first page load `getVoices()` can return an empty
    // array until this event fires, which would otherwise make the very first announcement fall
    // back to a generic default voice even when a better match exists.
    if (isVoiceSupported()) window.speechSynthesis.getVoices();

    fetch("/api/settings/voice-announcements", { cache: "no-store" })
      .then((res) => res.json())
      .then((body: { success?: boolean; data?: { settings: VoiceAnnouncementSettings } }) => {
        if (body?.success && body.data?.settings) settingsRef.current = body.data.settings;
      })
      .catch(() => {})
      .finally(() => {
        loadedRef.current = true;
      });
  }, []);

  const shouldAnnounce = useCallback((origin: AnnounceOrigin) => {
    const s = settingsRef.current;
    if (!s.enabled || !isVoiceSupported()) return false;
    return s.orderSource === "all" || s.orderSource === originToSource(origin);
  }, []);

  const announceNewOrder = useCallback(
    (order: AnnounceableOrder, origin: AnnounceOrigin) => {
      if (!shouldAnnounce(origin)) return;
      const text = buildAnnouncementText(order, settingsRef.current, "new");
      void speak(text, settingsRef.current);
    },
    [shouldAnnounce],
  );

  const announceCancellation = useCallback(
    (order: AnnounceableOrder, origin: AnnounceOrigin) => {
      if (!shouldAnnounce(origin) || !settingsRef.current.announceCancellation) return;
      const text = buildAnnouncementText(order, settingsRef.current, "cancelled");
      void speak(text, settingsRef.current);
    },
    [shouldAnnounce],
  );

  const announceModification = useCallback(
    (order: AnnounceableOrder, origin: AnnounceOrigin) => {
      if (!shouldAnnounce(origin) || !settingsRef.current.announceModification) return;
      const text = buildAnnouncementText(order, settingsRef.current, "modified");
      void speak(text, settingsRef.current);
    },
    [shouldAnnounce],
  );

  return { announceNewOrder, announceCancellation, announceModification };
}

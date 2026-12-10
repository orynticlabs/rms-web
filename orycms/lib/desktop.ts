"use client";

// Typed access to the bridge electron/preload.ts exposes via contextBridge. Undefined in a
// plain browser tab — every helper here is written to degrade safely (no bridge = no desktop
// token persistence, not an error) rather than assume Electron.

export interface RestroDesktopBridge {
  isDesktop: true;
  platform: string;
  auth: {
    getToken(): Promise<string | null>;
    setToken(token: string): Promise<boolean>;
    clearToken(): Promise<boolean>;
  };
}

declare global {
  interface Window {
    restroDesktop?: RestroDesktopBridge;
  }
}

export function getDesktopBridge(): RestroDesktopBridge | null {
  if (typeof window === "undefined") return null;
  return window.restroDesktop ?? null;
}

export function isDesktopApp(): boolean {
  return getDesktopBridge()?.isDesktop === true;
}

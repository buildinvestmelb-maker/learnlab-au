export const APP_ID = "learnlab-au" as const;
export const APP_VERSION = "1.0.0" as const;
export const THEME_STORAGE_KEY = "da-f-theme";

export type ThemeMode = "dark" | "light";
export type CompanionAppId = "feasolab-au" | "homelab-au" | "cutsheet-au";

export interface SyncedOsProject {
  name: string;
  state?: string;
  devMarginPct?: number;
  grossFloorAreaSqm?: number;
}

export type ChildToHostMessage =
  | { type: "APP_READY"; appId: typeof APP_ID; version: typeof APP_VERSION }
  | { type: "APP_FOCUS"; appId: typeof APP_ID }
  | {
      type: "OPEN_APP";
      targetAppId: CompanionAppId;
      appId: CompanionAppId;
      sourceAppId: typeof APP_ID;
    }
  | {
      type: "NOTIFY";
      appId: typeof APP_ID;
      level: "info" | "success" | "warning";
      message: string;
    };

export interface HostToChildMessage {
  type: "OS_INIT" | "OS_THEME_SYNC" | "OS_PROJECT_SYNC" | "OS_RENDER_STATE";
  theme?: unknown;
  project?: unknown;
}

export const COMPANION_APPS: ReadonlyArray<{ id: CompanionAppId; label: string }> = [
  { id: "feasolab-au", label: "Feaso Lab. DA" },
  { id: "homelab-au", label: "HomeLab. DA" },
  { id: "cutsheet-au", label: "Map Lab. DA" },
];

let cachedHostOrigin = "*";

export function isEmbeddedInOs(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.parent !== window;
  } catch {
    return true;
  }
}

export function setCachedHostOrigin(origin: string): void {
  if (origin && origin !== "null") {
    cachedHostOrigin = origin;
  }
}

export function postToHost(message: ChildToHostMessage): boolean {
  if (typeof window === "undefined" || !window.parent || window.parent === window) {
    return false;
  }
  try {
    window.parent.postMessage(message, cachedHostOrigin || "*");
    return true;
  } catch {
    try {
      window.parent.postMessage(message, "*");
      return true;
    } catch {
      return false;
    }
  }
}

export function notifyAppReady(): boolean {
  return postToHost({ type: "APP_READY", appId: APP_ID, version: APP_VERSION });
}

export function notifyAppFocus(): boolean {
  return postToHost({ type: "APP_FOCUS", appId: APP_ID });
}

export function openCompanionApp(targetAppId: CompanionAppId): boolean {
  return postToHost({
    type: "OPEN_APP",
    targetAppId,
    appId: targetAppId,
    sourceAppId: APP_ID,
  });
}

export function notifyOsToast(
  message: string,
  level: "info" | "success" | "warning" = "info"
): boolean {
  return postToHost({
    type: "NOTIFY",
    appId: APP_ID,
    level,
    message,
  });
}

export function parseTheme(value: unknown): ThemeMode | null {
  return value === "dark" || value === "light" ? value : null;
}

export function applyThemeMode(theme: ThemeMode): void {
  if (typeof document === "undefined" || typeof window === "undefined") return;
  document.documentElement.setAttribute("data-theme", theme);
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Ignore storage restrictions inside sandboxed frames
  }
}

export function parseSyncedProject(raw: unknown): SyncedOsProject | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;
  const name = typeof obj.name === "string" ? obj.name.trim().slice(0, 120) : "";
  const location =
    obj.location && typeof obj.location === "object"
      ? (obj.location as Record<string, unknown>)
      : null;
  const state =
    location && typeof location.state === "string"
      ? location.state.trim().slice(0, 24)
      : undefined;
  if (!name && !state) return null;
  return { name: name || "Active DA site", state };
}

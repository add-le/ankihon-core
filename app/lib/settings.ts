export interface Settings {
  /** Address of AnkiConnect, e.g. http://localhost:8765 */
  ankiConnectUrl: string;
  /** AnkiConnect's `apiKey` setting, empty when it has none. */
  apiKey: string;
}

export const defaultSettings: Settings = {
  ankiConnectUrl: "http://localhost:8765",
  apiKey: "",
};

const storageKey = "ankihon:settings";

/** Reads the settings saved in this browser, or the defaults. */
export function loadSettings(): Settings {
  if (typeof window === "undefined") return defaultSettings;

  try {
    const saved: Partial<Settings> = JSON.parse(
      window.localStorage.getItem(storageKey) ?? "{}"
    );
    return {
      ankiConnectUrl:
        typeof saved.ankiConnectUrl === "string" && saved.ankiConnectUrl
          ? saved.ankiConnectUrl
          : defaultSettings.ankiConnectUrl,
      apiKey: typeof saved.apiKey === "string" ? saved.apiKey : "",
    };
  } catch {
    return defaultSettings;
  }
}

export function saveSettings(settings: Settings): void {
  window.localStorage.setItem(storageKey, JSON.stringify(settings));
}

/**
 * Browsers may block http:// requests from an https:// page (mixed content),
 * except to the local machine.
 */
export function isBlockedByMixedContent(ankiConnectUrl: string): boolean {
  if (typeof window === "undefined") return false;
  try {
    const url = new URL(ankiConnectUrl);
    return (
      window.location.protocol === "https:" &&
      url.protocol === "http:" &&
      !["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)
    );
  } catch {
    return false;
  }
}

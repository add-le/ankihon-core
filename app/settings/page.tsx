"use client";

import {
  defaultSettings,
  isBlockedByMixedContent,
  loadSettings,
  saveSettings,
  type Settings,
} from "@/app/lib/settings";
import { Store } from "@/app/store";
import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

export default function SettingsPage() {
  const router = useRouter();
  // Read after mounting: localStorage does not exist in the static export.
  const [settings, setSettings] = useState<Settings>();
  const [error, setError] = useState<string>();
  const [formKey, setFormKey] = useState(0);

  useEffect(() => setSettings(loadSettings()), []);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    const data = new FormData(event.target as HTMLFormElement);
    const ankiConnectUrl = String(data.get("url") ?? "").trim();
    const apiKey = String(data.get("apiKey") ?? "").trim();

    try {
      const { protocol } = new URL(ankiConnectUrl);
      if (protocol !== "http:" && protocol !== "https:") throw new Error();
    } catch {
      setError(`Not an http or https address: "${ankiConnectUrl}".`);
      return;
    }

    saveSettings({ ankiConnectUrl, apiKey });
    // Connect again with the new settings.
    Store.setState({ connection: { status: "idle" }, cards: null });
    router.push("/main/learn");
  }

  function handleReset(): void {
    setError(undefined);
    // Remount the fields with the default values; Save keeps them.
    setSettings(defaultSettings);
    setFormKey((key) => key + 1);
  }

  return (
    <div className="m-4">
      <div className="h-12 w-12">
        <Link href="/main/learn" aria-label="Back">
          <khk-button
            variant="quiet"
            shape="circular"
            full
            class="flex w-full h-full"
          >
            <ChevronLeft />
          </khk-button>
        </Link>
      </div>
      <h1 className="mb-4 mt-2 text-2xl font-bold text-zinc-50">Settings</h1>
      {settings && (
        <form
          key={formKey}
          className="flex flex-col gap-4"
          onSubmit={handleSubmit}
        >
          <khk-textfield
            required
            name="url"
            label="AnkiConnect address"
            placeholder={defaultSettings.ankiConnectUrl}
            value={settings.ankiConnectUrl}
            description="Anki on this computer: http://localhost:8765. Anki on another computer: its address on your network, e.g. http://192.168.1.20:8765, with webBindAddress set to 0.0.0.0 in AnkiConnect."
          />
          <khk-textfield
            name="apiKey"
            label="API key (optional)"
            value={settings.apiKey}
            description="Only if you set apiKey in AnkiConnect's config. Saved in this browser only."
          />
          {isBlockedByMixedContent(settings.ankiConnectUrl) && (
            <p className="text-sm text-amber-400">
              This page is served over https: the browser may block http
              addresses other than localhost.
            </p>
          )}
          {error && (
            <p role="alert" className="text-sm text-red-400">
              {error}
            </p>
          )}
          <div className="flex gap-3">
            <khk-button type="submit" variant="accent">
              Save
            </khk-button>
            <khk-button variant="outline" onClick={handleReset}>
              Reset to default
            </khk-button>
          </div>
        </form>
      )}
    </div>
  );
}

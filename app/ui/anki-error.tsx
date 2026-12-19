"use client";

import { isBlockedByMixedContent, loadSettings } from "@/app/lib/settings";
import Link from "next/link";

/** Shown when AnkiConnect does not answer or refuses this site. */
export default function AnkiError({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  const { ankiConnectUrl } = loadSettings();
  const origin = window.location.origin;

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-5 p-6">
      <h1 className="text-2xl font-bold text-zinc-50">Anki is not reachable</h1>
      <p role="alert" className="text-sm text-red-400">
        {message}
      </p>
      <ol className="flex list-decimal flex-col gap-3 pl-5 text-sm text-zinc-300">
        <li>Start Anki on your computer, with the AnkiConnect add-on.</li>
        <li>
          Allow this site in AnkiConnect (Tools → Add-ons → AnkiConnect →
          Config), then restart Anki:
          <code className="mt-1 block rounded bg-zinc-900 p-2 text-xs text-zinc-50">
            &quot;webCorsOriginList&quot;: [&quot;http://localhost&quot;,
            &quot;{origin}&quot;]
          </code>
          Anki may also ask you to allow it when you press Retry. If your
          browser asks to access devices on your local network, allow it.
        </li>
        <li>
          Check the AnkiConnect address in Settings. It is now{" "}
          <code className="text-zinc-50">{ankiConnectUrl}</code>.
        </li>
      </ol>
      {isBlockedByMixedContent(ankiConnectUrl) && (
        <p className="text-sm text-amber-400">
          This page is served over https, so the browser may block requests to
          an http address other than localhost. If it does, serve the app from
          your computer over http (see the README).
        </p>
      )}
      <div className="flex gap-3">
        <khk-button variant="accent" onClick={onRetry}>
          Retry
        </khk-button>
        <Link href="/settings">
          <khk-button variant="outline">Settings</khk-button>
        </Link>
      </div>
    </main>
  );
}

"use client";

import { connect, Store } from "@/app/store";
import AnkiError from "@/app/ui/anki-error";
import { useEffect } from "react";

/** The app pages need Anki: connect first, or explain what is wrong. */
export default function MainLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const connection = Store((state) => state.connection);

  useEffect(() => {
    if (connection.status === "idle") void connect();
  }, [connection.status]);

  if (connection.status === "ready") return children;
  if (connection.status === "error") {
    return <AnkiError message={connection.message} onRetry={connect} />;
  }
  return (
    <p className="flex h-dvh items-center justify-center text-zinc-400">
      Connecting to Anki…
    </p>
  );
}

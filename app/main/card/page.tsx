"use client";

import { createNote } from "@/app/lib/anki";
import { debounce } from "@/app/lib/debounce";
import { errorMessage } from "@/app/lib/errors";
import { suggestKana } from "@/app/lib/kana";
import { Share } from "@/app/share";
import { ChevronLeft } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";

type Field = React.MutableRefObject<HTMLKhkTextfieldElement | null>;
type Message = { kind: "error" | "info"; text: string };

function valueOf(field: Field): string {
  return field.current?.value?.trim() ?? "";
}

export default function CardPage() {
  const japaneseInput: Field = useRef(null);
  const englishInput: Field = useRef(null);
  const kanaInput: Field = useRef(null);

  // Which fields hold a translation the user has not touched since.
  const filled = useRef({ japanese: false, english: false });
  // The user typed the reading of the current word: keep it.
  const kanaEdited = useRef(false);
  // Last texts sent to Google, so the same text is not translated twice.
  const translated = useRef({ japanese: "", english: "" });

  const [canSave, setCanSave] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<Message>();

  // Created once, so the debounce delay survives re-renders.
  const translators = useMemo(() => {
    function updateCanSave(): void {
      setCanSave(Boolean(valueOf(japaneseInput) && valueOf(englishInput)));
    }

    function fillKana(japanese: string, romaji?: string): void {
      if (kanaInput.current && !kanaEdited.current) {
        kanaInput.current.value = suggestKana(japanese, romaji);
      }
    }

    function showError(error: unknown): void {
      setMessage({
        kind: "error",
        text: `Translation failed: ${errorMessage(error)} Type again to retry, or fill in the fields yourself.`,
      });
    }

    async function fromJapanese(): Promise<void> {
      const japanese = valueOf(japaneseInput);
      if (!japanese || japanese === translated.current.japanese) return;
      translated.current.japanese = japanese;

      try {
        const result = await Share.services.translate.translate(
          japanese,
          "ja",
          "en"
        );
        // Drop the answer if the text changed while waiting.
        if (valueOf(japaneseInput) !== japanese) return;
        fillKana(japanese, result.japaneseRomaji);
        if (
          englishInput.current &&
          (!valueOf(englishInput) || filled.current.english)
        ) {
          englishInput.current.value = result.text;
          filled.current.english = true;
          translated.current.english = result.text;
        }
        updateCanSave();
      } catch (error) {
        translated.current.japanese = "";
        showError(error);
      }
    }

    async function fromEnglish(): Promise<void> {
      const english = valueOf(englishInput);
      if (!english || english === translated.current.english) return;
      translated.current.english = english;
      // Keep a Japanese text the user typed.
      if (valueOf(japaneseInput) && !filled.current.japanese) return;

      try {
        const result = await Share.services.translate.translate(
          english,
          "en",
          "ja"
        );
        if (valueOf(englishInput) !== english) return;
        if (valueOf(japaneseInput) && !filled.current.japanese) return;
        if (japaneseInput.current) {
          japaneseInput.current.value = result.text;
          filled.current.japanese = true;
          translated.current.japanese = result.text;
        }
        fillKana(result.text, result.japaneseRomaji);
        updateCanSave();
      } catch (error) {
        translated.current.english = "";
        showError(error);
      }
    }

    return {
      updateCanSave,
      japanese: debounce(800, () => void fromJapanese()),
      english: debounce(800, () => void fromEnglish()),
    };
  }, []);

  useEffect(
    () => () => {
      translators.japanese.cancel();
      translators.english.cancel();
    },
    [translators]
  );

  function handleJapaneseInput(): void {
    filled.current.japanese = false;
    // The reading belongs to the old word: clear it until the new one comes.
    kanaEdited.current = false;
    if (kanaInput.current) kanaInput.current.value = "";
    translators.japanese();
  }

  function handleEnglishInput(): void {
    filled.current.english = false;
    translators.english();
  }

  function handleKanaInput(): void {
    // An empty field goes back to the suggested reading.
    kanaEdited.current = valueOf(kanaInput) !== "";
  }

  async function handleSubmit(
    event: React.FormEvent<HTMLFormElement>
  ): Promise<void> {
    event.preventDefault();
    const form = event.target as HTMLFormElement;
    const kanji = valueOf(japaneseInput);
    const translation = valueOf(englishInput);
    if (!kanji || !translation || saving) return;

    setSaving(true);
    setMessage(undefined);
    try {
      let kana = valueOf(kanaInput);
      if (!kana && !kanaEdited.current) {
        // The reading was not there yet (still typing, or Google failed).
        translators.japanese.cancel();
        kana = suggestKana(
          kanji,
          (
            await Share.services.translate
              .translate(kanji, "ja", "en")
              .catch(() => undefined)
          )?.japaneseRomaji
        );
      }

      await createNote({ kanji, translation, kana });

      // Clear the form for the next word.
      translators.japanese.cancel();
      translators.english.cancel();
      form.reset();
      filled.current = { japanese: false, english: false };
      translated.current = { japanese: "", english: "" };
      kanaEdited.current = false;
      setCanSave(false);
      setMessage({ kind: "info", text: `Added ${kanji} to Anki.` });
    } catch (error) {
      setMessage({ kind: "error", text: errorMessage(error) });
    } finally {
      setSaving(false);
    }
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
      <div className="flex flex-col items-center">
        <Image
          width={100}
          height={100}
          src="images/cards/placeholder.png"
          title="Designed by Freepik"
          alt="placeholder"
          priority
        />

        {/* No `required` on the fields: SAVE stays disabled until both are
            filled, and kohaku 0.0.26 throws in setValidity on form.reset(). */}
        <form
          className="flex flex-col gap-3 w-full"
          onSubmit={handleSubmit}
          onInput={translators.updateCanSave}
        >
          <khk-textfield
            ref={(input?: HTMLKhkTextfieldElement | null) => {
              japaneseInput.current = input ?? null;
            }}
            name="front"
            lang="ja"
            placeholder="Japanese"
            label="Japanese"
            onInput={handleJapaneseInput}
          />
          <khk-textfield
            ref={(input?: HTMLKhkTextfieldElement | null) => {
              kanaInput.current = input ?? null;
            }}
            name="kana"
            lang="ja"
            placeholder="Reading (kana)"
            label="Reading"
            description="Suggested from Google's romanisation: check it."
            onInput={handleKanaInput}
          />
          <khk-textfield
            ref={(input?: HTMLKhkTextfieldElement | null) => {
              englishInput.current = input ?? null;
            }}
            name="back"
            lang="en"
            placeholder="English"
            label="English"
            onInput={handleEnglishInput}
          />

          {message && (
            <p
              role={message.kind === "error" ? "alert" : "status"}
              className={`text-sm ${
                message.kind === "error" ? "text-red-400" : "text-green-400"
              }`}
            >
              {message.text}
            </p>
          )}

          <khk-button
            class="mt-2"
            full
            type="submit"
            disabled={!canSave || saving ? true : undefined}
            is-loading={saving ? true : undefined}
          >
            SAVE
          </khk-button>
        </form>
      </div>
    </div>
  );
}

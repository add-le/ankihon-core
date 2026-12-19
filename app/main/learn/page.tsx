"use client";

import { answerCard } from "@/app/lib/anki";
import { errorMessage } from "@/app/lib/errors";
import { getJapaneseVoice, speak } from "@/app/lib/speech";
import { loadCards, Store, type Card } from "@/app/store";
import Flashcard from "@/app/ui/flashcard";
import { Plus, Settings, Volume2 } from "lucide-react";
import Link from "next/link";
import { capitalize } from "radash";
import { useCallback, useEffect, useRef, useState } from "react";

type Grade = "again" | "good";

// A drag longer than this grades the card; a shorter move is a tap.
const swipeDistance = 100;
const tapDistance = 8;

export default function Learn() {
  const cards = Store((state) => state.cards);
  const [flippedId, setFlippedId] = useState<number | null>(null);
  const [dragX, setDragX] = useState(0);
  const [error, setError] = useState<string>();
  // undefined while loading, null when the device has no Japanese voice
  const [voice, setVoice] = useState<SpeechSynthesisVoice | null>();
  const answering = useRef(new Set<number>());
  const drag = useRef<{
    pointerId: number;
    startX: number;
    dragging: boolean;
    /** Started on a button of the card: a tap is the button's click. */
    onButton: boolean;
  } | null>(null);

  const card = cards?.[0];
  const flipped = card !== undefined && flippedId === card.id;

  useEffect(() => {
    void loadCards();
  }, []);

  useEffect(() => {
    let mounted = true;
    void getJapaneseVoice().then((found) => mounted && setVoice(found));
    return () => {
      mounted = false;
    };
  }, []);

  const read = useCallback(
    (text: string) => {
      if (voice) speak(text, voice);
    },
    [voice]
  );

  const flip = useCallback(() => {
    if (!card || flipped) return;
    setFlippedId(card.id);
    read(card.kanji);
  }, [card, flipped, read]);

  const answer = useCallback(async (target: Card, grade: Grade) => {
    // A second swipe, click or key for the same card is ignored.
    if (answering.current.has(target.id)) return;
    answering.current.add(target.id);
    setError(undefined);
    Store.setState((state) => ({
      cards: state.cards?.filter((c) => c.id !== target.id) ?? null,
    }));

    try {
      await answerCard(target.id, grade);
    } catch (e) {
      // Put the card back on top so it can be answered again.
      Store.setState((state) => ({
        cards: [target, ...(state.cards ?? []).filter((c) => c.id !== target.id)],
      }));
      setError(`Anki did not save your answer for ${target.kanji}: ${errorMessage(e)}`);
    } finally {
      answering.current.delete(target.id);
    }
  }, []);

  const grade = useCallback(
    (value: Grade) => {
      if (card && flipped) void answer(card, value);
    },
    [card, flipped, answer]
  );

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent): void {
      if (event.altKey || event.ctrlKey || event.metaKey || event.repeat) return;
      const target = event.composedPath()[0];
      if (
        target instanceof HTMLElement &&
        (target.isContentEditable ||
          ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName))
      ) {
        return;
      }

      if (event.key === " ") flip();
      else if (event.key === "1" || event.key === "ArrowLeft") grade("again");
      else if (event.key === "2" || event.key === "ArrowRight") grade("good");
      else return;
      // Stop Space from also pressing a focused button.
      event.preventDefault();
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [flip, grade]);

  function handlePointerDown(event: React.PointerEvent<HTMLDivElement>): void {
    if (!event.isPrimary || event.button !== 0) return;
    drag.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      dragging: false,
      onButton: Boolean(
        (event.target as Element).closest("khk-button, button, a")
      ),
    };
  }

  function handlePointerMove(event: React.PointerEvent<HTMLDivElement>): void {
    const current = drag.current;
    if (!current || current.pointerId !== event.pointerId || !flipped) return;
    const distance = event.clientX - current.startX;
    if (!current.dragging && Math.abs(distance) > tapDistance) {
      current.dragging = true;
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    if (current.dragging) setDragX(distance);
  }

  function handlePointerUp(event: React.PointerEvent<HTMLDivElement>): void {
    const current = drag.current;
    drag.current = null;
    if (!current || current.pointerId !== event.pointerId) return;
    const distance = event.clientX - current.startX;
    setDragX(0);

    if (!current.dragging) {
      if (!current.onButton && Math.abs(distance) <= tapDistance) flip();
    } else if (distance <= -swipeDistance) {
      grade("again");
    } else if (distance >= swipeDistance) {
      grade("good");
    }
  }

  function handlePointerCancel(): void {
    drag.current = null;
    setDragX(0);
  }

  // The top card and the one under it; the top card is drawn last.
  const stack = (cards ?? []).slice(0, 2).reverse();

  return (
    <div className="flex h-dvh w-dvw flex-col items-center">
      <div className="flex w-full justify-end p-4">
        <div className="h-11 w-11">
          <Link href="/settings" aria-label="Settings">
            <khk-button
              variant="quiet"
              full
              shape="circular"
              class="flex h-full w-full"
            >
              <Settings size={20} />
            </khk-button>
          </Link>
        </div>
      </div>

      <div className="relative flex w-full min-h-0 flex-1 items-center justify-center">
        {cards === null && <p className="text-zinc-400">Loading cards…</p>}
        {cards?.length === 0 && (
          <p className="m-8 font-medium">
            🎉 Congratulations! You have finished this deck for now.
          </p>
        )}
        {stack.map((item) => {
          const isTop = item.id === card?.id;
          const isFlipped = isTop && flipped;
          return (
            <div
              key={item.id}
              className={`absolute h-full max-h-[34rem] w-72 max-w-[85dvw] touch-none select-none rounded-3xl text-2xl text-zinc-50 shadow-2xl transition-transform duration-300 ease-in-out ${
                isTop ? "z-50 cursor-pointer" : "scale-75 opacity-70"
              }`}
              style={
                isTop && dragX
                  ? {
                      transform: `translateX(${dragX}px) rotate(${dragX / 20}deg)`,
                      transition: "none",
                    }
                  : undefined
              }
              onPointerDown={isTop ? handlePointerDown : undefined}
              onPointerMove={isTop ? handlePointerMove : undefined}
              onPointerUp={isTop ? handlePointerUp : undefined}
              onPointerCancel={isTop ? handlePointerCancel : undefined}
            >
              <div className="h-full w-full perspective-1000">
                <div
                  className={`transform-style-3d relative h-full w-full text-center shadow-md ${
                    isFlipped ? "transform rotate-y-180" : ""
                  }`}
                  style={{ transition: "transform 0.6s ease" }}
                >
                  <div className="absolute h-full w-full backface-hidden">
                    <Flashcard className="flex h-full w-full flex-col items-center justify-center">
                      <p className="text-4xl font-bold text-zinc-50">
                        {capitalize(item.translation)}
                      </p>
                    </Flashcard>
                  </div>
                  <div className="absolute h-full w-full backface-hidden transform rotate-y-180">
                    <Flashcard className="flex h-full w-full flex-col items-center justify-center">
                      <p className="p-3 font-medium text-zinc-300">
                        {capitalize(item.translation)}
                      </p>
                      <div className="flex items-center gap-1">
                        {voice && (
                          <khk-button
                            variant="quiet"
                            full
                            class="h-full"
                            aria-label="Read aloud"
                            onClick={() => read(item.kanji)}
                          >
                            <Volume2 size={18} />
                          </khk-button>
                        )}
                        <p lang="ja" className="text-4xl font-bold text-zinc-50">
                          {item.kanji}
                        </p>
                      </div>
                      <p
                        lang="ja"
                        className="p-1 text-sm font-bold text-zinc-400"
                      >
                        {item.kana}
                      </p>
                    </Flashcard>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex w-72 max-w-[85dvw] flex-col items-center gap-2 py-4">
        {error && (
          <p role="alert" className="text-center text-sm text-red-400">
            {error}
          </p>
        )}
        {card && (
          <div className="flex h-10 w-full gap-3">
            {flipped ? (
              <>
                <khk-button
                  key="again"
                  class="flex-1"
                  full
                  variant="danger"
                  onClick={() => grade("again")}
                >
                  Again
                </khk-button>
                <khk-button
                  key="good"
                  class="flex-1"
                  full
                  variant="success"
                  onClick={() => grade("good")}
                >
                  Good
                </khk-button>
              </>
            ) : (
              <khk-button key="show" class="flex-1" full onClick={flip}>
                Show answer
              </khk-button>
            )}
          </div>
        )}
        {card && (
          <p className="hidden text-center text-xs text-zinc-500 sm:block">
            Space: show answer · 1 or ←: Again · 2 or →: Good
          </p>
        )}
        {voice === null && (
          <p className="text-center text-xs text-zinc-500">
            No Japanese voice on this device: words are not read aloud.
          </p>
        )}
      </div>

      <div className="absolute bottom-0 right-0 m-4">
        <div className="h-11 w-11">
          <Link href="/main/card" aria-label="Add a card">
            <khk-button
              variant="outline"
              full
              shape="circular"
              class="flex h-full w-full"
            >
              <Plus />
            </khk-button>
          </Link>
        </div>
      </div>
      <div className="mb-2 w-fit">
        <p className="text-xs text-zinc-600">
          Icons designed by{" "}
          <a
            className="underline"
            href="https://www.freepik.com/"
            target="_blank"
          >
            Freepik
          </a>
        </p>
      </div>
    </div>
  );
}

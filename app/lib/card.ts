import type { CardInfo } from "../services/anki-connect.service";
import type { Card } from "../store";

export type CardFields = "Translation" | "Kanji" | "Kana";

// Anki's own order: learning cards, then reviews, then new cards.
// `due` only compares within a group (Unix time, day number, position).
const queueRank: Record<number, number> = { 1: 0, 3: 1, 2: 1, 0: 2 };

/** Turns AnkiConnect's card infos into cards, the most due first. */
export function toCards(cards: Partial<CardInfo<CardFields>>[]): Card[] {
  return cards
    .filter(
      (card): card is CardInfo<CardFields> => typeof card.cardId === "number"
    )
    .sort(
      (a, b) =>
        (queueRank[a.queue] ?? 3) - (queueRank[b.queue] ?? 3) || a.due - b.due
    )
    .map((card) => ({
      id: card.cardId,
      translation: card.fields.Translation?.value ?? "",
      kanji: card.fields.Kanji?.value ?? "",
      kana: card.fields.Kana?.value ?? "",
    }));
}

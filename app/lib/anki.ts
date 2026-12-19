import type { PermissionResponse } from "../services/anki-connect.service";
import { Share } from "../share";
import type { Card } from "../store";
import { toCards, type CardFields } from "./card";
import { loadSettings } from "./settings";

const ankihonDeckName = "Ankihon: Master Japanese, One Flashcard at a Time!";
const ankihonModelName = "Ankihon";

/**
 * Checks that Anki answers and trusts this site, then creates the Ankihon
 * deck and note type if they are missing.
 */
export async function connectToAnki(): Promise<void> {
  const access = await requestAccess();
  if (access?.permission === "denied") {
    throw new Error(`Anki denied access to ${window.location.origin}.`);
  }
  if (access?.requireApikey && !loadSettings().apiKey) {
    throw new Error("AnkiConnect asks for an API key: add it in Settings.");
  }

  await getAnkihonDeck();
  await getAnkihonModel();
}

/**
 * Asks AnkiConnect for access. Servers without this action (AnkiConnect
 * Android, older AnkiConnect versions) answer "unsupported action": then the
 * other calls decide whether the app may talk to Anki.
 */
async function requestAccess(): Promise<PermissionResponse | null> {
  try {
    return await Share.services.ankiConnect.requestPermission();
  } catch (error) {
    if (error instanceof Error && /unsupported action/i.test(error.message)) {
      return null;
    }
    throw error;
  }
}

async function getAnkihonDeck(): Promise<number> {
  const decks = await Share.services.ankiConnect.deckNamesAndIds();
  if (ankihonDeckName in decks) {
    return decks[ankihonDeckName];
  }
  return Share.services.ankiConnect.createDeck(ankihonDeckName);
}

async function getAnkihonModel(): Promise<number> {
  const models = await Share.services.ankiConnect.modelNamesAndIds();
  if (ankihonModelName in models) {
    // Existing note types are kept as they are, whatever their field order.
    return models[ankihonModelName];
  }
  return createAnkihonModel();
}

async function createAnkihonModel(): Promise<number> {
  return (
    await Share.services.ankiConnect.createModel({
      modelName: ankihonModelName,
      // Anki checks duplicates on the first field: the word, not its meaning
      // (見る and 観る can both mean "to see").
      inOrderFields: ["Kanji", "Translation", "Kana"],
      css: 'body,html{height:100%}.card{height:95%;display:flex;align-items:center;justify-content:center;font-family:arial;font-size:20px;text-align:center;color:#000;background-color:#fff}.translation_front{font-family:"Arial";font-size:24px;color:#fafafa;font-weight:700}.kana_back,.kanji_back,.translation_back{font-family:"Arial";font-size:16px;color:#d4d4d8;font-weight:700}.kana_back,.kanji_back{font-size:36px;color:#fafafa}.kana_back{font-size:14px;color:#a1a1a1}',
      isCloze: false,
      cardTemplates: [
        {
          Name: "Default Template",
          Front: '<div class="translation_front">{{Translation}}</div>',
          Back: '<div class="translation_back">{{Translation}}</div><div class="kanji_back">{{Kanji}}</div><div class="kana_back">{{Kana}}</div>',
        },
      ],
    })
  ).id;
}

/** Adds a card to the Ankihon deck; throws a readable error on duplicates. */
export async function createNote(note: {
  kanji: string;
  translation: string;
  kana: string;
}): Promise<number> {
  try {
    return await Share.services.ankiConnect.addNote({
      deckName: ankihonDeckName,
      modelName: ankihonModelName,
      fields: {
        Kanji: note.kanji,
        Translation: note.translation,
        Kana: note.kana,
      },
      options: {
        allowDuplicate: false,
        duplicateScope: "deck",
        duplicateScopeOptions: {
          deckName: ankihonDeckName,
          checkChildren: false,
          checkAllModels: false,
        },
      },
      tags: ["Ankihon"],
    });
  } catch (error) {
    if (!(error instanceof Error) || !/duplicate/i.test(error.message)) {
      throw error;
    }
    const [firstField] = await Share.services.ankiConnect
      .modelFieldNames(ankihonModelName)
      .catch(() => [] as string[]);
    if (firstField === "Translation") {
      // Note types created before Kanji came first check the meaning.
      throw new Error(
        `Anki already has a card meaning "${note.translation}". Your Ankihon note type checks duplicates on its first field, Translation: make the English more precise.`
      );
    }
    throw new Error(`Anki already has a card for ${note.kanji}.`);
  }
}

/** Cards to study now: due reviews and learning cards, then new cards. */
export async function getCardsToStudy(): Promise<Card[]> {
  const ids = await Share.services.ankiConnect.findCards(
    `deck:"${ankihonDeckName}" (is:due OR is:new) -is:suspended -is:buried`
  );
  if (!ids.length) return [];
  return toCards(await Share.services.ankiConnect.cardsInfo<CardFields>(ids));
}

export async function answerCard(
  cardId: number,
  grade: "good" | "again"
): Promise<void> {
  const [answered] = await Share.services.ankiConnect.answerCards([
    { cardId, ease: grade === "again" ? 1 : 3 },
  ]);
  if (answered !== true) {
    throw new Error("Anki could not find this card.");
  }
}

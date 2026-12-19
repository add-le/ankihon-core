import { isKana, toHiragana } from "wanakana";

// Google writes long vowels with macrons (Tōkyō, Kōhī), which wanakana keeps
// as they are. ō is usually おう (東京) but sometimes おお (大きい): the
// reading is a suggestion the user can correct.
const longVowels: [RegExp, string][] = [
  [/[āâ]/g, "aa"],
  [/[īî]/g, "ii"],
  [/[ūû]/g, "uu"],
  [/[ēê]/g, "ee"],
  [/[ōô]/g, "ou"],
];

export function romajiToHiragana(romaji: string): string {
  let plain = romaji.normalize("NFC").toLowerCase().replace(/\s+/g, "");
  for (const [vowel, kana] of longVowels) {
    plain = plain.replace(vowel, kana);
  }
  return toHiragana(plain);
}

/**
 * Suggests the reading of a Japanese text: the text itself when it is already
 * kana, else its romanisation turned into hiragana.
 */
export function suggestKana(japanese: string, romaji?: string): string {
  const text = japanese.trim();
  if (!text) return "";
  if (isKana(text)) return text;
  return romaji ? romajiToHiragana(romaji) : "";
}

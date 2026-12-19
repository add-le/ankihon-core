export type Language = "ja" | "en";

export interface Translation {
  text: string;
  /** Romanisation of the Japanese side (source or target), e.g. "Neko". */
  japaneseRomaji?: string;
}

// The endpoint of Google's dictionary browser extension. It needs no key and
// allows any origin, but it is unofficial: it can change or rate-limit
// without notice, so every caller must handle errors.
const endpoint = "https://clients5.google.com/translate_a/single";
// It also answers HTTP 500 to some requests that work when sent again.
const attempts = 3;

export class TranslateService {
  public async translate(
    text: string,
    from: Language,
    to: Language
  ): Promise<Translation> {
    const url = new URL(endpoint);
    url.search = new URLSearchParams([
      ["client", "dict-chrome-ex"],
      ["sl", from],
      ["tl", to],
      ["dt", "t"], // translation
      ["dt", "rm"], // romanisation
      ["q", text],
    ]).toString();

    for (let attempt = 1; ; attempt++) {
      let response: Response | undefined;
      try {
        response = await fetch(url);
      } catch (error) {
        if (attempt === attempts) {
          throw new Error("Google Translate could not be reached.", {
            cause: error,
          });
        }
      }

      if (response?.ok) {
        return parseTranslation(await response.json(), from);
      }
      if (response && (response.status < 500 || attempt === attempts)) {
        throw new Error(
          response.status === 429
            ? "Google Translate refused: too many requests, try again later."
            : `Google Translate answered HTTP ${response.status}.`
        );
      }
      // A network error or HTTP 5xx: wait a little, then send it again.
      await new Promise((resolve) => setTimeout(resolve, 300 * attempt));
    }
  }
}

/**
 * Reads an answer such as
 * `[[["cat","猫",null,null,2],[null,null,null,"Neko"]],…]` (ja → en) or
 * `[[["猫","cat",null,null,10],[null,null,"Neko","kat"]],…]` (en → ja):
 * translated segments, then one row [null, null, target romanisation,
 * source romanisation].
 */
export function parseTranslation(data: unknown, from: Language): Translation {
  const rows =
    Array.isArray(data) && Array.isArray(data[0])
      ? (data[0] as unknown[]).filter((row): row is unknown[] =>
          Array.isArray(row)
        )
      : [];

  const text = rows
    .map((row) => row[0])
    .filter((segment): segment is string => typeof segment === "string")
    .join("")
    .trim();
  if (!text) {
    throw new Error("Google Translate sent an answer this app cannot read.");
  }

  const romanisation = rows.find((row) => row[0] == null && row[1] == null);
  const romaji = romanisation?.[from === "ja" ? 3 : 2];

  return {
    text,
    japaneseRomaji: typeof romaji === "string" ? romaji : undefined,
  };
}

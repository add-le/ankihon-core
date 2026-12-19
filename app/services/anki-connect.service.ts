import { loadSettings } from "../lib/settings";

type Action =
  | "addNote"
  | "answerCards"
  | "cardsInfo"
  | "createDeck"
  | "createModel"
  | "deckNamesAndIds"
  | "findCards"
  | "modelFieldNames"
  | "modelNamesAndIds"
  | "requestPermission";

type AnkiResponse<T> = { result: T; error: string | null };

export type PermissionResponse =
  | { permission: "granted"; requireApikey: boolean; version: number }
  | { permission: "denied" };

type CreateModelParams = {
  modelName: string;
  inOrderFields: string[];
  css: string;
  isCloze: boolean;
  cardTemplates: {
    Name: string;
    Front: string;
    Back: string;
  }[];
};
type CreateModelResponse = { id: number; name: string };

type AddNoteParams = {
  deckName: string;
  modelName: string;
  fields: Record<string, string>;
  options: {
    allowDuplicate: boolean;
    duplicateScope: "deck" | "collection";
    duplicateScopeOptions: {
      deckName: string;
      checkChildren: boolean;
      checkAllModels: boolean;
    };
  };
  tags: string[];
};

export type CardInfo<Fields extends string> = {
  cardId: number;
  deckName: string;
  modelName: string;
  fields: Partial<Record<Fields, { value: string; order: number }>>;
  note: number;
  /** 0 new, 1 learning, 2 review, 3 learning (next day), negative: suspended or buried */
  queue: number;
  /** New: position. Review: day number. Learning: Unix time in seconds. */
  due: number;
};

type AnswerCardsParams = {
  cardId: number;
  ease: 1 | 2 | 3 | 4;
}[];

export class AnkiConnectService {
  private async invoke<T = unknown>(
    action: Action,
    params?: Record<string, unknown>
  ): Promise<T> {
    // Read at each call, so a change in Settings applies at once.
    const { ankiConnectUrl, apiKey } = loadSettings();

    let response: Response;
    try {
      response = await fetch(ankiConnectUrl, {
        headers: { "Content-Type": "application/json" },
        method: "POST",
        body: JSON.stringify({
          action,
          version: 6,
          params,
          ...(apiKey ? { key: apiKey } : {}),
        }),
      });
    } catch (error) {
      throw new Error(`Could not reach AnkiConnect at ${ankiConnectUrl}.`, {
        cause: error,
      });
    }

    if (response.status === 403) {
      throw new Error(
        `AnkiConnect refused requests from ${window.location.origin}.`
      );
    }
    if (!response.ok) {
      throw new Error(`AnkiConnect answered HTTP ${response.status}.`);
    }

    const { result, error } = (await response.json()) as AnkiResponse<T>;
    if (error) {
      throw new Error(`AnkiConnect: ${error}`);
    }

    return result;
  }

  /** Asks Anki to trust this origin (Anki may show a dialog). */
  public async requestPermission(): Promise<PermissionResponse> {
    return this.invoke<PermissionResponse>("requestPermission");
  }

  /** Names and IDs of all decks. */
  public async deckNamesAndIds(): Promise<Record<string, number>> {
    return this.invoke<Record<string, number>>("deckNamesAndIds");
  }

  /** Creates a deck and returns its ID. */
  public async createDeck(deck: string): Promise<number> {
    return this.invoke<number>("createDeck", { deck });
  }

  /** Names and IDs of all note types. */
  public async modelNamesAndIds(): Promise<Record<string, number>> {
    return this.invoke<Record<string, number>>("modelNamesAndIds");
  }

  /** Field names of a note type, in order. */
  public async modelFieldNames(modelName: string): Promise<string[]> {
    return this.invoke<string[]>("modelFieldNames", { modelName });
  }

  /** Creates a note type. */
  public async createModel(
    params: CreateModelParams
  ): Promise<CreateModelResponse> {
    return this.invoke<CreateModelResponse>("createModel", params);
  }

  /** Adds a note and returns its ID. */
  public async addNote(note: AddNoteParams): Promise<number> {
    return this.invoke<number>("addNote", { note });
  }

  /** Card IDs matching an Anki search query. */
  public async findCards(query: string): Promise<number[]> {
    return this.invoke<number[]>("findCards", { query });
  }

  /** Information about cards; a missing card comes back as `{}`. */
  public async cardsInfo<Fields extends string>(
    cards: number[]
  ): Promise<Partial<CardInfo<Fields>>[]> {
    return this.invoke<Partial<CardInfo<Fields>>[]>("cardsInfo", { cards });
  }

  /** Answers cards; one boolean per answer, false when the card is missing. */
  public async answerCards(answers: AnswerCardsParams): Promise<boolean[]> {
    return this.invoke<boolean[]>("answerCards", { answers });
  }
}

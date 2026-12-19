import { create } from "zustand";
import { connectToAnki, getCardsToStudy } from "./lib/anki";
import { errorMessage } from "./lib/errors";

export interface Card {
  id: number;
  kana: string;
  kanji: string;
  translation: string;
}

export type Connection =
  | { status: "idle" | "connecting" | "ready" }
  | { status: "error"; message: string };

interface IStore {
  /** Cards to study, the most due first; null until loaded. */
  cards: Card[] | null;
  connection: Connection;
}

export const Store = create<IStore>(() => ({
  cards: null,
  connection: { status: "idle" },
}));

/** Connects to Anki once; the app pages wait for it. */
export async function connect(): Promise<void> {
  if (Store.getState().connection.status === "connecting") return;
  Store.setState({ connection: { status: "connecting" } });
  try {
    await connectToAnki();
    Store.setState({ connection: { status: "ready" } });
  } catch (error) {
    Store.setState({
      connection: { status: "error", message: errorMessage(error) },
    });
  }
}

export async function loadCards(): Promise<void> {
  Store.setState({ cards: null });
  try {
    Store.setState({ cards: await getCardsToStudy() });
  } catch (error) {
    Store.setState({
      connection: { status: "error", message: errorMessage(error) },
    });
  }
}

// Lista de palabras: leer todas, editar y eliminar.
import { State } from "ts-fsrs";
import { supabase } from "./supabase";
import { addDays, startOfDay } from "./dates";

export type WordCard = {
  id: string;
  word: string;
  translation: string;
  example: string | null;
  due: string;
  state: State;
  reps: number;
  lapses: number;
  created_at: string;
};

export const MAX_EXAMPLE_LENGTH = 200;

export async function getAllCards(): Promise<WordCard[]> {
  const { data, error } = await supabase
    .from("cards")
    .select("id, word, translation, example, due, state, reps, lapses, created_at")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data as WordCard[];
}

export type MutationResult = "ok" | "offline" | "failed";

const failure = (): MutationResult => (navigator.onLine ? "failed" : "offline");

export async function updateCard(
  id: string,
  changes: { translation: string; example: string | null },
): Promise<MutationResult> {
  if (!navigator.onLine) return "offline";
  const { data, error } = await supabase.from("cards").update(changes).eq("id", id).select("id");
  if (error || !data?.length) return failure();
  return "ok";
}

export async function deleteCard(id: string): Promise<MutationResult> {
  if (!navigator.onLine) return "offline";
  // .select() devuelve las filas borradas: si RLS no permite borrar, llega vacío.
  const { data, error } = await supabase.from("cards").delete().eq("id", id).select("id");
  if (error || !data?.length) return failure();
  return "ok";
}

/** Minúsculas y sin tildes, para buscar "ingles" y encontrar "inglés". */
export function normalize(text: string): string {
  return text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
}

export type WordFilter = "all" | "today" | "new";

export function matchesFilter(card: WordCard, filter: WordFilter, now = new Date()): boolean {
  if (filter === "today") return new Date(card.due) < addDays(startOfDay(now), 1);
  if (filter === "new") return card.state === State.New;
  return true;
}

export const STATE_BADGES: Record<State, { label: string; className: string }> = {
  [State.New]: { label: "Nueva", className: "bg-notice text-muted" },
  [State.Learning]: { label: "Aprendiendo", className: "bg-accent-soft text-accent" },
  [State.Review]: { label: "En repaso", className: "bg-success-bg text-success" },
  [State.Relearning]: { label: "Reaprendiendo", className: "bg-danger-bg text-danger" },
};

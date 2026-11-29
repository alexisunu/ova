// Agregar palabras: traducción con la Edge Function y guardado en `cards`.
import { FunctionsFetchError, FunctionsHttpError } from "@supabase/supabase-js";
import { supabase } from "./supabase";
import { startOfDay } from "./dates";
import type { RecentCard } from "./today";

export const MAX_TRANSLATION_LENGTH = 120;

export type CardDraft = {
  word: string;
  translation: string;
  example: string | null;
};

export type TranslateResult =
  | { kind: "ok"; draft: CardDraft }
  | { kind: "suggestion"; suggestion: string }
  | { kind: "notFound" }
  | { kind: "rateLimited" }
  | { kind: "offline" }
  | { kind: "failed" };

type TranslateResponse = {
  valid: boolean;
  word: string;
  translation: string;
  example: string;
  suggestion: string;
};

function isTranslateResponse(x: unknown): x is TranslateResponse {
  if (typeof x !== "object" || x === null) return false;
  const r = x as Record<string, unknown>;
  return (
    typeof r.valid === "boolean" &&
    ["word", "translation", "example", "suggestion"].every((k) => typeof r[k] === "string")
  );
}

const failure = (): TranslateResult => ({ kind: navigator.onLine ? "failed" : "offline" });

export async function translateWord(word: string): Promise<TranslateResult> {
  if (!navigator.onLine) return { kind: "offline" };

  const { data, error } = await supabase.functions.invoke("translate", { body: { word } });

  if (error) {
    if (error instanceof FunctionsHttpError) {
      const status = (error.context as Response).status;
      return status === 429 ? { kind: "rateLimited" } : { kind: "failed" };
    }
    if (error instanceof FunctionsFetchError) return failure();
    return { kind: "failed" };
  }

  if (!isTranslateResponse(data)) return { kind: "failed" };

  if (data.valid) {
    const translation = data.translation.trim().slice(0, MAX_TRANSLATION_LENGTH);
    if (!data.word.trim() || !translation) return { kind: "failed" };
    return {
      kind: "ok",
      draft: {
        word: data.word.trim(),
        translation,
        example: data.example.trim() || null,
      },
    };
  }

  const suggestion = data.suggestion.trim();
  if (suggestion && suggestion.toLowerCase() !== word.toLowerCase()) {
    return { kind: "suggestion", suggestion };
  }
  return { kind: "notFound" };
}

/** Escapa los comodines de LIKE para buscar la palabra tal cual. */
function escapeLike(text: string) {
  return text.replace(/[\\%_]/g, "\\$&");
}

/** Busca una palabra ya guardada (sin distinguir mayúsculas). */
export async function findCardByWord(word: string): Promise<{ id: string; word: string } | null> {
  const { data, error } = await supabase
    .from("cards")
    .select("id, word")
    .ilike("word", escapeLike(word))
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export type InsertResult = "ok" | "duplicate" | "offline" | "failed";

/** Guarda la tarjeta; los campos FSRS usan los valores por defecto de la tabla. */
export async function insertCard(draft: CardDraft): Promise<InsertResult> {
  if (!navigator.onLine) return "offline";
  const { error } = await supabase.from("cards").insert(draft);
  if (!error) return "ok";
  if (error.code === "23505") return "duplicate";
  return navigator.onLine ? "failed" : "offline";
}

export async function getCardsAddedToday(): Promise<RecentCard[]> {
  const { data, error } = await supabase
    .from("cards")
    .select("id, word, translation, due")
    .gte("created_at", startOfDay(new Date()).toISOString())
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data as RecentCard[];
}

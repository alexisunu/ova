// Lógica del repaso diario con ts-fsrs (v6).
// Los campos de Card coinciden 1:1 con las columnas FSRS de la tabla `cards`.
import {
  fsrs,
  generatorParameters,
  Rating,
  type Card,
  type Grade,
  type ReviewLog,
} from "ts-fsrs";
import type { SupabaseClient } from "@supabase/supabase-js";

export const scheduler = fsrs(
  generatorParameters({
    request_retention: 0.9, // 90 % de probabilidad de recordar al repasar
    enable_fuzz: true, // evita que muchas tarjetas caigan el mismo día
    enable_short_term: true, // pasos de aprendizaje: 1 min y 10 min
  }),
);

export type CardRow = Omit<Card, "due" | "last_review"> & {
  id: string;
  word: string;
  translation: string;
  example: string | null;
  due: string;
  last_review: string | null;
};

const FSRS_COLUMNS =
  "id, word, translation, example, due, stability, difficulty, state, reps, lapses, scheduled_days, learning_steps, last_review";

function toCard(row: CardRow): Card {
  return {
    due: new Date(row.due),
    stability: row.stability,
    difficulty: row.difficulty,
    state: row.state,
    reps: row.reps,
    lapses: row.lapses,
    scheduled_days: row.scheduled_days,
    learning_steps: row.learning_steps,
    last_review: row.last_review ? new Date(row.last_review) : undefined,
  };
}

function toRow(card: Card) {
  return {
    due: card.due.toISOString(),
    stability: card.stability,
    difficulty: card.difficulty,
    state: card.state,
    reps: card.reps,
    lapses: card.lapses,
    scheduled_days: card.scheduled_days,
    learning_steps: card.learning_steps,
    last_review: card.last_review?.toISOString() ?? null,
  };
}

/** Tarjetas pendientes de hoy, las más atrasadas primero. */
export async function getDueCards(db: SupabaseClient): Promise<CardRow[]> {
  const { data, error } = await db
    .from("cards")
    .select(FSRS_COLUMNS)
    .lte("due", new Date().toISOString())
    .order("due");
  if (error) throw error;
  return data as CardRow[];
}

/** Texto del intervalo de cada botón: "1 min", "10 min", "3 días", "2 meses"... */
export function previewIntervals(row: CardRow, now = new Date()) {
  const preview = scheduler.repeat(toCard(row), now);
  const label = (due: Date) => {
    const min = Math.round((due.getTime() - now.getTime()) / 60000);
    if (min < 60) return `${Math.max(min, 1)} min`;
    if (min < 1440) return `${Math.round(min / 60)} h`;
    const d = Math.round(min / 1440);
    if (d < 30) return d === 1 ? "1 día" : `${d} días`;
    if (d < 365) {
      const months = Math.round(d / 30);
      return months === 1 ? "1 mes" : `${months} meses`;
    }
    const years = Math.round(d / 36.5) / 10; // un decimal: "1,5 años"
    return `${years.toLocaleString("es")} ${years === 1 ? "año" : "años"}`;
  };
  return {
    [Rating.Again]: label(preview[Rating.Again].card.due),
    [Rating.Hard]: label(preview[Rating.Hard].card.due),
    [Rating.Good]: label(preview[Rating.Good].card.due),
    [Rating.Easy]: label(preview[Rating.Easy].card.due),
  };
}

/**
 * Guarda la calificación en `review_logs` (historial para estadísticas futuras).
 * Si falla, no rompe el repaso: registra el error y devuelve null.
 */
async function insertLog(db: SupabaseClient, cardId: string, log: ReviewLog) {
  const { data, error } = await db
    .from("review_logs")
    .insert({
      card_id: cardId,
      rating: log.rating,
      state: log.state,
      due: log.due.toISOString(),
      stability: log.stability,
      difficulty: log.difficulty,
      scheduled_days: log.scheduled_days,
      learning_steps: log.learning_steps,
      review: log.review.toISOString(),
    })
    .select("id")
    .single();
  if (error) {
    console.error("No se pudo guardar el historial del repaso", error);
    return null;
  }
  return data.id as number;
}

export type RateResult = {
  row: CardRow;
  /** Id del registro en `review_logs`, o null si no se pudo guardar. */
  logId: number | null;
};

/** Califica la tarjeta, la guarda, registra el historial y devuelve la fila actualizada. */
export async function rateCard(
  db: SupabaseClient,
  row: CardRow,
  grade: Grade,
): Promise<RateResult> {
  const { card, log } = scheduler.next(toCard(row), new Date(), grade);
  const update = toRow(card);
  const { error } = await db.from("cards").update(update).eq("id", row.id);
  if (error) throw error;
  const logId = await insertLog(db, row.id, log);
  return { row: { ...row, ...update }, logId };
}

/**
 * Deshacer: vuelve a escribir el estado FSRS anterior de la tarjeta
 * y borra el registro del historial de esa calificación.
 */
export async function undoRating(db: SupabaseClient, previous: CardRow, logId: number | null) {
  const { error } = await db
    .from("cards")
    .update(toRow(toCard(previous)))
    .eq("id", previous.id);
  if (error) throw error;

  if (logId === null) return;
  const { error: logError } = await db.from("review_logs").delete().eq("id", logId);
  // La tarjeta ya quedó restaurada: un fallo aquí solo se registra.
  if (logError) console.error("No se pudo borrar el historial del repaso", logError);
}

/**
 * Cola de la sesión. Si una tarjeta vuelve a vencer dentro de la sesión
 * (pasos de 1 o 10 min), se reinserta al final. Cuando solo quedan tarjetas
 * en aprendizaje, se muestra la siguiente aunque falten unos minutos.
 */
export function requeue(queue: CardRow[], rated: CardRow): CardRow[] {
  const rest = queue.filter((c) => c.id !== rated.id);
  const withinSession = new Date(rated.due).getTime() - Date.now() <= 20 * 60000;
  return withinSession ? [...rest, rated] : rest;
}

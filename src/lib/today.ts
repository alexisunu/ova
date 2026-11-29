// Consultas de la pantalla Hoy. Solo lectura; la lógica FSRS vive en review.ts.
import type { SupabaseClient } from "@supabase/supabase-js";
import { addDays, startOfDay } from "./dates";

export type TodaySummary = {
  /** Tarjetas con due <= ahora. */
  pending: number;
  /** Tarjetas repasadas hoy que ya no están pendientes. */
  done: number;
  /** pending + done: el total del día. */
  total: number;
  /** Vencen más tarde hoy (pasos de aprendizaje de 1 y 10 min). */
  laterToday: number;
  /** Vencen mañana. */
  tomorrow: number;
  /** Total de palabras guardadas. */
  totalCards: number;
};

export type RecentCard = {
  id: string;
  word: string;
  translation: string;
  due: string;
};

export async function getTodaySummary(db: SupabaseClient): Promise<TodaySummary> {
  const now = new Date();
  const today = startOfDay(now);
  const tomorrow = addDays(today, 1);
  const dayAfter = addDays(today, 2);
  const iso = (d: Date) => d.toISOString();

  const [dueRes, reviewedRes, laterRes, tomorrowRes, allRes] = await Promise.all([
    db.from("cards").select("id").lte("due", iso(now)),
    db.from("cards").select("id").gte("last_review", iso(today)),
    db
      .from("cards")
      .select("id", { count: "exact", head: true })
      .gt("due", iso(now))
      .lt("due", iso(tomorrow)),
    db
      .from("cards")
      .select("id", { count: "exact", head: true })
      .gte("due", iso(tomorrow))
      .lt("due", iso(dayAfter)),
    db.from("cards").select("id", { count: "exact", head: true }),
  ]);

  for (const res of [dueRes, reviewedRes, laterRes, tomorrowRes, allRes]) {
    if (res.error) throw res.error;
  }

  // Una tarjeta repasada hoy que vuelve a vencer cuenta como pendiente, no como hecha.
  const dueIds = new Set((dueRes.data ?? []).map((c) => c.id as string));
  const done = (reviewedRes.data ?? []).filter((c) => !dueIds.has(c.id as string)).length;
  const pending = dueIds.size;

  return {
    pending,
    done,
    total: pending + done,
    laterToday: laterRes.count ?? 0,
    tomorrow: tomorrowRes.count ?? 0,
    totalCards: allRes.count ?? 0,
  };
}

export async function getRecentCards(db: SupabaseClient, limit = 2): Promise<RecentCard[]> {
  const { data, error } = await db
    .from("cards")
    .select("id, word, translation, due")
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw error;
  return data as RecentCard[];
}

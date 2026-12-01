import { useEffect, useState } from "react";
import { Rating, type Grade } from "ts-fsrs";
import { supabase } from "../lib/supabase";
import { getDueCards, rateCard, requeue, undoRating, type CardRow } from "../lib/review";
import { getTodaySummary } from "../lib/today";

export type RatingCounts = Record<Grade, number>;
export type SessionError = "offline" | "failed";

type LastAction = {
  previous: CardRow;
  /** Registro de `review_logs` de esa calificación (null si no se guardó). */
  logId: number | null;
  /** Si fue la primera calificación de la tarjeta en esta sesión. */
  wasFirst: boolean;
  /** Si la tarjeta salió de la cola (no se reinsertó). */
  leftQueue: boolean;
};

const emptyCounts = (): RatingCounts => ({
  [Rating.Again]: 0,
  [Rating.Hard]: 0,
  [Rating.Good]: 0,
  [Rating.Easy]: 0,
});

/** Sesión de repaso: cola, frente/reverso, progreso, calificar y deshacer. */
export function useReviewSession() {
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [reloadKey, setReloadKey] = useState(0);
  const [queue, setQueue] = useState<CardRow[]>([]);
  const [revealed, setRevealed] = useState(false);
  // Cambia con cada tarjeta mostrada; sirve de key para no "girar" hacia la siguiente.
  const [step, setStep] = useState(0);
  const [done, setDone] = useState(0);
  const [total, setTotal] = useState(0);
  // Primera calificación de cada tarjeta en la sesión (para los contadores finales).
  const [firstRatings, setFirstRatings] = useState<Map<string, Grade>>(new Map());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<SessionError | null>(null);
  const [lastAction, setLastAction] = useState<LastAction | null>(null);

  useEffect(() => {
    let cancelled = false;
    Promise.all([getDueCards(supabase), getTodaySummary(supabase)])
      .then(([cards, summary]) => {
        if (cancelled) return;
        setQueue(cards);
        setDone(summary.done);
        setTotal(summary.done + cards.length);
        setStatus("ready");
      })
      .catch(() => {
        if (!cancelled) setStatus("error");
      });
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  function reload() {
    setStatus("loading");
    setReloadKey((k) => k + 1);
  }

  const current = queue[0] ?? null;

  function reveal() {
    if (current && !revealed) setRevealed(true);
  }

  const failure = (): SessionError => (navigator.onLine ? "failed" : "offline");

  async function rate(grade: Grade) {
    if (!current || !revealed || busy) return;
    setBusy(true);
    setError(null);
    try {
      const { row: rated, logId } = await rateCard(supabase, current, grade);
      const next = requeue(queue, rated);
      const leftQueue = !next.some((c) => c.id === rated.id);
      const wasFirst = !firstRatings.has(current.id);

      setQueue(next);
      if (leftQueue) setDone((n) => n + 1);
      if (wasFirst) setFirstRatings((m) => new Map(m).set(current.id, grade));
      setLastAction({ previous: current, logId, wasFirst, leftQueue });
      setRevealed(false);
      setStep((s) => s + 1);
    } catch {
      setError(failure());
    } finally {
      setBusy(false);
    }
  }

  async function undo() {
    if (!lastAction || busy) return;
    const { previous, logId, wasFirst, leftQueue } = lastAction;
    setBusy(true);
    setError(null);
    try {
      await undoRating(supabase, previous, logId);
      setQueue((q) => [previous, ...q.filter((c) => c.id !== previous.id)]);
      if (leftQueue) setDone((n) => n - 1);
      if (wasFirst) {
        setFirstRatings((m) => {
          const copy = new Map(m);
          copy.delete(previous.id);
          return copy;
        });
      }
      setLastAction(null);
      setRevealed(false);
      setStep((s) => s + 1);
    } catch {
      setError(failure());
    } finally {
      setBusy(false);
    }
  }

  const counts = emptyCounts();
  for (const grade of firstRatings.values()) counts[grade] += 1;

  return {
    status,
    reload,
    current,
    revealed,
    step,
    done,
    total,
    busy,
    error,
    canUndo: lastAction !== null,
    finished: status === "ready" && current === null,
    reviewedCount: firstRatings.size,
    counts,
    reveal,
    rate,
    undo,
  };
}

export type ReviewSession = ReturnType<typeof useReviewSession>;

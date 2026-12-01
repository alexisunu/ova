import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { getTodaySummary } from "../lib/today";
import type { RatingCounts, SessionError } from "../hooks/useReviewSession";
import { RATINGS } from "../lib/ratings";
import { PlusCircleIcon } from "./icons";
import { ReviewErrorNotice } from "./ReviewErrorNotice";
import { UndoButton } from "./UndoButton";

type ReviewDoneProps = {
  reviewedCount: number;
  counts: RatingCounts;
  /** Si hay una calificación de esta sesión que se puede deshacer. */
  canUndo: boolean;
  onUndo: () => void;
  busy: boolean;
  error: SessionError | null;
  onHome: () => void;
  onAddWords: () => void;
};

// "Listo por hoy": resumen de la sesión.
export function ReviewDone({
  reviewedCount,
  counts,
  canUndo,
  onUndo,
  busy,
  error,
  onHome,
  onAddWords,
}: ReviewDoneProps) {
  const [tomorrow, setTomorrow] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    getTodaySummary(supabase)
      .then((s) => {
        if (!cancelled) setTomorrow(s.tomorrow);
      })
      .catch(() => {
        // Sin el dato, solo se omite la frase de mañana.
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const first =
    reviewedCount === 0
      ? "No tienes tarjetas pendientes."
      : `Repasaste ${reviewedCount} ${reviewedCount === 1 ? "tarjeta" : "tarjetas"}.`;
  const second =
    tomorrow && tomorrow > 0
      ? ` Mañana ${tomorrow === 1 ? "te espera 1" : `te esperan ${tomorrow}`}.`
      : "";

  return (
    <main className="mx-auto flex min-h-svh max-w-md flex-col px-4 pt-10 pb-[calc(24px+env(safe-area-inset-bottom))]">
      {/* Mismo lugar que en la sesión; al deshacer, la tarjeta vuelve a mostrarse. */}
      <div className="h-6">{canUndo && <UndoButton onClick={onUndo} disabled={busy} />}</div>

      <section className="flex flex-1 flex-col items-center justify-center text-center">
        <svg viewBox="0 0 110 110" className="size-[110px]" aria-hidden="true">
          <circle cx="55" cy="55" r="48" fill="none" strokeWidth="14" className="stroke-accent" />
          <path
            d="M37 56l12 12 24-26"
            fill="none"
            strokeWidth="8"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="stroke-text"
          />
        </svg>
        <h1 className="mt-8 text-[40px] leading-tight font-semibold tracking-tight">
          Listo por hoy
        </h1>
        <p className="mt-2 text-base text-muted">
          {first}
          {second}
        </p>

        {reviewedCount > 0 && (
          <ul className="mt-8 grid w-full grid-cols-4 gap-2">
            {RATINGS.map(({ grade, label, className }) => (
              <li
                key={grade}
                className={`flex h-[80px] flex-col items-center justify-center rounded-2xl ${className}`}
              >
                <span className="text-[26px] leading-tight font-semibold">{counts[grade]}</span>
                <span className="text-sm">{label}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="flex flex-col gap-2 pt-8">
        {error && (
          <div className="mb-2">
            <ReviewErrorNotice error={error} />
          </div>
        )}
        <button
          type="button"
          onClick={onHome}
          className="h-[52px] rounded-xl bg-primary text-[17px] font-semibold text-on-primary transition active:scale-[0.99]"
        >
          Volver al inicio
        </button>
        <button
          type="button"
          onClick={onAddWords}
          className="flex h-[52px] items-center justify-center gap-2 rounded-xl border border-border bg-surface text-[17px] font-medium text-text"
        >
          <PlusCircleIcon />
          Agregar palabras
        </button>
      </div>
    </main>
  );
}

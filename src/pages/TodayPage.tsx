import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { formatDue, formatLongDate } from "../lib/dates";
import {
  getRecentCards,
  getTodaySummary,
  type RecentCard,
  type TodaySummary,
} from "../lib/today";
import { Wordmark } from "../components/Wordmark";
import { AddWordField } from "../components/AddWordField";
import { WordRow } from "../components/WordRow";
import { Notice } from "../components/Notice";
import { AlertIcon, ArrowRightIcon, WifiOffIcon } from "../components/icons";

type TodayPageProps = {
  onStartReview: () => void;
  onAddWord: (word: string) => void;
  onSeeAll: () => void;
};

type TodayData = { summary: TodaySummary; recent: RecentCard[] };
type Status = "loading" | "ready" | "error" | "offline";

export function TodayPage({ onStartReview, onAddWord, onSeeAll }: TodayPageProps) {
  const [data, setData] = useState<TodayData | null>(null);
  const [status, setStatus] = useState<Status>("loading");
  const [reloadKey, setReloadKey] = useState(0);
  const [word, setWord] = useState("");

  useEffect(() => {
    let cancelled = false;
    Promise.all([getTodaySummary(supabase), getRecentCards(supabase)])
      .then(([summary, recent]) => {
        if (cancelled) return;
        setData({ summary, recent });
        setStatus("ready");
      })
      .catch(() => {
        if (!cancelled) setStatus(navigator.onLine ? "error" : "offline");
      });
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  // Recargar al volver a la app (puede haber cambiado el día) o al recuperar la conexión.
  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState === "visible") setReloadKey((k) => k + 1);
    };
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("online", refresh);
    return () => {
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("online", refresh);
    };
  }, []);

  function retry() {
    setStatus("loading");
    setReloadKey((k) => k + 1);
  }

  const isEmpty = data !== null && data.summary.pending === 0;

  return (
    <main className="mx-auto flex min-h-svh max-w-md flex-col px-4 pt-12 pb-[calc(96px+env(safe-area-inset-bottom))]">
      <header className="flex items-center justify-between">
        <Wordmark className="h-[17px] text-text" />
        <p className="text-[15px] text-muted">{formatLongDate(new Date())}</p>
      </header>

      {(status === "error" || status === "offline") && (
        <div className="mt-6">
          {status === "offline" ? (
            <Notice icon={<WifiOffIcon />}>
              Sin conexión. Conéctate para ver tus tarjetas.
            </Notice>
          ) : (
            <Notice
              tone="danger"
              icon={<AlertIcon />}
              action={
                <button
                  type="button"
                  onClick={retry}
                  className="shrink-0 rounded-xl border border-border bg-surface px-3 py-2 text-[15px] font-medium text-text"
                >
                  Reintentar
                </button>
              }
            >
              No se pudieron cargar tus tarjetas.
            </Notice>
          )}
        </div>
      )}

      {data === null && status === "loading" && <TodaySkeleton />}

      {data !== null && !isEmpty && (
        <>
          <DayCard summary={data.summary} onStartReview={onStartReview} />

          <section className="mt-9">
            <h2 className="mb-2 text-[15px] text-muted">Agregar una palabra</h2>
            <AddWordField value={word} onChange={setWord} onSubmit={onAddWord} />
          </section>

          {data.recent.length > 0 && (
            <section className="mt-10">
              <div className="mb-4 flex items-baseline justify-between">
                <h2 className="text-lg font-semibold">Agregadas hace poco</h2>
                <button
                  type="button"
                  onClick={onSeeAll}
                  className="text-[15px] font-medium text-accent"
                >
                  Ver todas
                </button>
              </div>
              <ul className="flex flex-col gap-2">
                {data.recent.map((card) => (
                  <WordRow
                    key={card.id}
                    word={card.word}
                    translation={card.translation}
                    meta={formatDue(card.due)}
                  />
                ))}
              </ul>
            </section>
          )}
        </>
      )}

      {data !== null && isEmpty && (
        <>
          <EmptyState summary={data.summary} />
          <section>
            <h2 className="mb-2 text-[15px] text-muted">Agregar una palabra</h2>
            <AddWordField value={word} onChange={setWord} onSubmit={onAddWord} />
          </section>
        </>
      )}
    </main>
  );
}

function plural(n: number, one: string, many: string) {
  return n === 1 ? one : many;
}

function DayCard({
  summary,
  onStartReview,
}: {
  summary: TodaySummary;
  onStartReview: () => void;
}) {
  const { total, done } = summary;
  const progress = total > 0 ? (done / total) * 100 : 0;

  return (
    <section className="mt-10 rounded-3xl border border-line bg-surface p-6">
      <p className="text-[15px] text-muted">Hoy tienes</p>
      <p className="mt-1 text-[40px] leading-tight font-semibold tracking-tight">
        {total} {plural(total, "tarjeta", "tarjetas")}
      </p>

      <div className="mt-5 flex items-baseline justify-between text-[15px]">
        <span className="text-muted">Repaso de hoy</span>
        <span className="font-semibold">
          {done} de {total}
        </span>
      </div>
      <div
        role="progressbar"
        aria-label="Repaso de hoy"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={done}
        className="mt-3 h-2 overflow-hidden rounded-full bg-track"
      >
        <div
          className="h-full rounded-full bg-accent transition-[width]"
          style={{ width: `${progress}%` }}
        />
      </div>

      <button
        type="button"
        onClick={onStartReview}
        className="mt-6 flex h-[52px] w-full items-center justify-center gap-3 rounded-xl bg-primary text-[17px] font-semibold text-on-primary transition active:scale-[0.99]"
      >
        {done > 0 ? "Continuar repaso" : "Empezar repaso"}
        <ArrowRightIcon />
      </button>
    </section>
  );
}

function emptyMessage({ totalCards, done, laterToday, tomorrow }: TodaySummary): string {
  if (totalCards === 0) return "Aún no tienes palabras. Agrega la primera.";

  const parts: string[] = [];
  if (done > 0) parts.push(`Ya repasaste ${done} hoy.`);
  if (laterToday > 0) {
    parts.push(`Más tarde ${plural(laterToday, "vuelve", "vuelven")} ${laterToday}.`);
  } else if (tomorrow > 0) {
    parts.push(`Mañana ${plural(tomorrow, "vuelve", "vuelven")} ${tomorrow}.`);
  }
  parts.push(
    parts.length > 0 ? "Mientras, agrega una palabra nueva." : "Agrega una palabra nueva.",
  );
  return parts.join(" ");
}

function EmptyState({ summary }: { summary: TodaySummary }) {
  return (
    <section className="flex flex-1 flex-col items-center justify-center py-12 text-center">
      <svg viewBox="0 0 104 104" className="size-[104px]" aria-hidden="true">
        <circle cx="52" cy="52" r="44" fill="none" strokeWidth="16" className="stroke-accent/15" />
        <circle cx="52" cy="52" r="14" className="fill-accent" />
      </svg>
      <h1 className="mt-8 text-[26px] font-semibold">No tienes tarjetas para hoy</h1>
      <p className="mt-2 max-w-xs text-base text-muted">{emptyMessage(summary)}</p>
    </section>
  );
}

function TodaySkeleton() {
  return (
    <div aria-busy="true" aria-label="Cargando" className="animate-pulse">
      <div className="mt-10 h-[245px] rounded-3xl bg-track" />
      <div className="mt-9 h-5 w-40 rounded bg-track" />
      <div className="mt-3 h-[45px] rounded-xl bg-track" />
      <div className="mt-10 h-[68px] rounded-2xl bg-track" />
      <div className="mt-2 h-[68px] rounded-2xl bg-track" />
    </div>
  );
}

import { useEffect } from "react";
import { Rating, type Grade } from "ts-fsrs";
import { useReviewSession } from "../hooks/useReviewSession";
import { previewIntervals } from "../lib/review";
import { canSpeak, speak } from "../lib/speech";
import { Flashcard } from "../components/Flashcard";
import { RatingButtons } from "../components/RatingButtons";
import { ReviewDone } from "../components/ReviewDone";
import { Notice } from "../components/Notice";
import { AlertIcon, CloseIcon, SpeakerIcon, UndoIcon, WifiOffIcon } from "../components/icons";

type ReviewPageProps = {
  onExit: () => void;
  onAddWords: () => void;
};

const KEY_TO_GRADE: Record<string, Grade> = {
  "1": Rating.Again,
  "2": Rating.Hard,
  "3": Rating.Good,
  "4": Rating.Easy,
};

export function ReviewPage({ onExit, onAddWords }: ReviewPageProps) {
  const session = useReviewSession();
  const { current, revealed, reveal, rate } = session;

  // Atajos de teclado: Espacio/Enter muestran la traducción; 1–4 califican.
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
      const target = event.target as HTMLElement | null;
      if (target?.closest("input, textarea")) return;

      if (!revealed && (event.key === " " || event.key === "Enter")) {
        // Si hay un botón enfocado, que lo maneje el propio botón.
        if (target?.closest("button")) return;
        event.preventDefault();
        reveal();
      } else if (revealed && event.key in KEY_TO_GRADE) {
        event.preventDefault();
        rate(KEY_TO_GRADE[event.key]);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [revealed, reveal, rate]);

  if (session.finished) {
    return (
      <ReviewDone
        reviewedCount={session.reviewedCount}
        counts={session.counts}
        onHome={onExit}
        onAddWords={onAddWords}
      />
    );
  }

  const progress = session.total > 0 ? (session.done / session.total) * 100 : 0;
  const speakText = revealed && current?.example ? current.example : current?.word;
  const speakLabel = revealed && current?.example ? "Escuchar el ejemplo" : "Escuchar";

  return (
    <main className="mx-auto flex min-h-svh max-w-md flex-col px-4 pt-8 pb-[calc(24px+env(safe-area-inset-bottom))]">
      <header className="flex items-start gap-4">
        <button
          type="button"
          onClick={onExit}
          aria-label="Salir del repaso"
          className="-ml-2 flex size-10 shrink-0 items-center justify-center rounded-full"
        >
          <CloseIcon className="size-6" />
        </button>
        <div className="flex-1 pt-1">
          <div className="flex items-baseline justify-between text-[15px]">
            <span className="text-muted">Repaso</span>
            {session.status === "ready" && (
              <span className="font-semibold">
                {session.done} de {session.total}
              </span>
            )}
          </div>
          <div
            role="progressbar"
            aria-label="Progreso del repaso"
            aria-valuemin={0}
            aria-valuemax={session.total}
            aria-valuenow={session.done}
            className="mt-2 h-2 overflow-hidden rounded-full bg-track"
          >
            <div
              className="h-full rounded-full bg-accent transition-[width] duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
          <div className="mt-2 h-6">
            {session.canUndo && (
              <button
                type="button"
                onClick={session.undo}
                disabled={session.busy}
                className="flex items-center gap-1.5 text-sm text-muted hover:text-text disabled:opacity-50"
              >
                <UndoIcon className="size-4" />
                Deshacer
              </button>
            )}
          </div>
        </div>
      </header>

      {session.status === "error" && (
        <div className="mt-6">
          <Notice
            tone="danger"
            icon={<AlertIcon />}
            action={
              <button
                type="button"
                onClick={session.reload}
                className="rounded-xl border border-border bg-surface px-3 py-2 text-[15px] font-medium text-text"
              >
                Reintentar
              </button>
            }
          >
            No se pudieron cargar tus tarjetas.
          </Notice>
        </div>
      )}

      <section className="flex flex-1 flex-col items-center justify-center px-4 py-8">
        {session.status === "loading" && (
          <div className="h-[300px] w-full animate-pulse rounded-[28px] bg-track" aria-busy="true" />
        )}

        {current && (
          <>
            <Flashcard key={session.step} card={current} revealed={revealed} />
            {canSpeak && speakText && (
              <button
                type="button"
                onClick={() => speak(speakText)}
                className="mt-6 flex items-center gap-2 text-[17px] font-medium text-text"
              >
                <SpeakerIcon />
                {speakLabel}
              </button>
            )}
          </>
        )}
      </section>

      {current && (
        <div>
          {session.error && (
            <div className="mb-4">
              {session.error === "offline" ? (
                <Notice icon={<WifiOffIcon />}>
                  Sin conexión. Conéctate para guardar tu repaso.
                </Notice>
              ) : (
                <Notice tone="danger" icon={<AlertIcon />}>
                  No se pudo guardar. Revisa tu conexión e intenta de nuevo.
                </Notice>
              )}
            </div>
          )}

          {revealed ? (
            <>
              <p className="mb-4 text-center text-[15px] text-muted">
                ¿Qué tan bien la recordaste?
              </p>
              <RatingButtons
                intervals={previewIntervals(current)}
                onRate={rate}
                disabled={session.busy}
              />
            </>
          ) : (
            <button
              type="button"
              onClick={reveal}
              className="h-[52px] w-full rounded-xl bg-primary text-[17px] font-semibold text-on-primary transition active:scale-[0.99]"
            >
              Ver traducción
            </button>
          )}
        </div>
      )}
    </main>
  );
}

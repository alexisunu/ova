import { useEffect, useRef, useState } from "react";
import type { AddNotice, AddWordFlow } from "../hooks/useAddWord";
import { getCardsAddedToday } from "../lib/cards";
import { formatDue } from "../lib/dates";
import type { RecentCard } from "../lib/today";
import { AddWordField } from "../components/AddWordField";
import { CardPreview } from "../components/CardPreview";
import { Notice } from "../components/Notice";
import { WordRow } from "../components/WordRow";
import {
  AlertIcon,
  CheckIcon,
  ClockIcon,
  CloseIcon,
  SearchMinusIcon,
  SpinnerIcon,
  WifiOffIcon,
} from "../components/icons";

type AddPageProps = {
  flow: AddWordFlow;
  onSeeCard: (id: string | null) => void;
};

const PAGE = "mx-auto flex min-h-svh max-w-md flex-col px-4 pt-12 pb-[calc(96px+env(safe-area-inset-bottom))]";

export function AddPage({ flow, onSeeCard }: AddPageProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const { phase, notice } = flow;

  if (phase.kind === "preview") {
    const canSave = phase.draft.translation.trim() !== "" && !phase.saving;
    return (
      <main className={PAGE}>
        <header className="flex items-center justify-between">
          <h1 className="text-[28px] font-semibold">Revisa la tarjeta</h1>
          <button
            type="button"
            onClick={flow.discard}
            disabled={phase.saving}
            aria-label="Descartar"
            className="-mr-2 flex size-10 items-center justify-center rounded-full"
          >
            <CloseIcon className="size-6" />
          </button>
        </header>

        <div className="mt-6">
          <CardPreview
            draft={phase.draft}
            onTranslationChange={flow.updateTranslation}
            readOnly={phase.saving}
          />
        </div>

        <div className="mt-auto flex flex-col gap-2 pt-8">
          {phase.saveError && (
            <div className="mb-2">
              {phase.saveError === "offline" ? (
                <Notice icon={<WifiOffIcon />}>
                  Sin conexión. Conéctate para traducir y guardar palabras.
                </Notice>
              ) : (
                <Notice tone="danger" icon={<AlertIcon />}>
                  No se pudo guardar. Intenta de nuevo.
                </Notice>
              )}
            </div>
          )}
          <button
            type="button"
            onClick={flow.save}
            disabled={!canSave}
            className="flex h-[52px] items-center justify-center gap-3 rounded-xl bg-primary text-[17px] font-semibold text-on-primary transition active:scale-[0.99] disabled:bg-disabled disabled:text-on-disabled"
          >
            <CheckIcon />
            {phase.saving ? "Guardando…" : "Guardar tarjeta"}
          </button>
          <button
            type="button"
            onClick={flow.discard}
            disabled={phase.saving}
            className="h-12 text-[17px] font-medium text-text disabled:opacity-50"
          >
            Descartar
          </button>
        </div>
      </main>
    );
  }

  const translating = phase.kind === "translating";

  function correctItMyself() {
    flow.dismissNotice();
    inputRef.current?.focus();
    inputRef.current?.select();
  }

  return (
    <main className={PAGE}>
      <h1 className="text-[28px] font-semibold">Agregar palabra</h1>
      {!translating && !notice && (
        <p className="mt-2 text-base text-muted">
          Escribe una palabra en inglés. La traducimos y te mostramos la tarjeta antes de
          guardarla.
        </p>
      )}

      <label htmlFor="add-word" className="mt-8 mb-2 text-[15px] text-muted">
        Palabra en inglés
      </label>
      <AddWordField
        value={flow.input}
        onChange={flow.setInput}
        onSubmit={flow.submit}
        busyLabel={translating ? "Traduciendo…" : undefined}
        inputRef={inputRef}
        id="add-word"
      />

      <div className="mt-7">
        {translating ? (
          <TranslatingCard />
        ) : notice ? (
          <AddNoticeView
            notice={notice}
            onUseSuggestion={flow.submit}
            onCorrect={correctItMyself}
            onRetry={flow.submit}
            onSeeCard={onSeeCard}
          />
        ) : (
          <Tips />
        )}
      </div>

      {!translating && <AddedToday refreshKey={flow.savedCount} />}
    </main>
  );
}

function AddNoticeView({
  notice,
  onUseSuggestion,
  onCorrect,
  onRetry,
  onSeeCard,
}: {
  notice: AddNotice;
  onUseSuggestion: (word: string) => void;
  onCorrect: () => void;
  onRetry: (word: string) => void;
  onSeeCard: (id: string | null) => void;
}) {
  switch (notice.kind) {
    case "saved":
      return (
        <Notice icon={<CheckIcon />}>
          Guardaste <strong className="font-semibold">{notice.word}</strong>. Ya está en tu repaso
          de hoy.
        </Notice>
      );
    case "duplicate":
      return (
        <Notice
          icon={<CheckIcon />}
          action={
            <button type="button" onClick={() => onSeeCard(notice.id)} className="text-[15px] font-medium text-accent">
              Ver tarjeta
            </button>
          }
        >
          Ya tienes <strong className="font-semibold">{notice.word}</strong> en tus palabras.
        </Notice>
      );
    case "suggestion":
      return (
        <Notice
          tone="accent"
          icon={<AlertIcon />}
          footer={
            <>
              <button
                type="button"
                onClick={() => onUseSuggestion(notice.suggestion)}
                className="h-9 rounded-xl bg-primary px-4 text-[15px] font-semibold text-on-primary"
              >
                Usar {notice.suggestion}
              </button>
              <button type="button" onClick={onCorrect} className="text-[15px] font-medium">
                Corregirla yo
              </button>
            </>
          }
        >
          No encontré «{notice.original}». ¿Quisiste decir{" "}
          <strong className="font-semibold">{notice.suggestion}</strong>?
        </Notice>
      );
    case "notFound":
      return (
        <Notice tone="danger" icon={<SearchMinusIcon />}>
          No encontré esa palabra. Revisa cómo la escribiste.
        </Notice>
      );
    case "rateLimited":
      return (
        <Notice icon={<ClockIcon />}>
          Hiciste muchas consultas seguidas. Intenta en un minuto.
        </Notice>
      );
    case "offline":
      return (
        <Notice icon={<WifiOffIcon />}>
          Sin conexión. Conéctate para traducir y guardar palabras.
        </Notice>
      );
    case "failed":
      return (
        <Notice
          tone="danger"
          icon={<AlertIcon />}
          action={
            <button
              type="button"
              onClick={() => onRetry(notice.word)}
              className="rounded-xl border border-border bg-surface px-3 py-2 text-[15px] font-medium text-text"
            >
              Reintentar
            </button>
          }
        >
          No se pudo traducir. Intenta de nuevo.
        </Notice>
      );
  }
}

function Tips() {
  const tips = [
    "Traducción con hasta tres significados",
    "Una frase de ejemplo en inglés",
    "Puedes corregir la traducción antes de guardar",
  ];
  return (
    <ol className="flex flex-col gap-4 rounded-3xl border border-line bg-surface p-5">
      {tips.map((tip, i) => (
        <li key={tip} className="flex items-center gap-3">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-accent-soft text-sm font-semibold text-accent">
            {i + 1}
          </span>
          <span className="text-base">{tip}</span>
        </li>
      ))}
    </ol>
  );
}

function TranslatingCard() {
  return (
    <div aria-busy="true">
      <div className="animate-pulse rounded-3xl border border-line bg-surface p-6">
        <div className="flex items-start justify-between">
          <div className="h-9 w-40 rounded-xl bg-track" />
          <div className="size-11 rounded-2xl bg-track" />
        </div>
        <div className="mt-6 h-3 w-20 rounded-full bg-track" />
        <div className="mt-3 h-[45px] rounded-xl bg-track" />
        <div className="mt-6 h-3 w-16 rounded-full bg-track" />
        <div className="mt-3 h-4 w-11/12 rounded-full bg-track" />
        <div className="mt-2 h-4 w-3/5 rounded-full bg-track" />
      </div>
      <p className="mt-6 flex items-center justify-center gap-2 text-[15px] text-muted" role="status">
        <SpinnerIcon className="animate-spin" />
        Buscando traducción y ejemplo
      </p>
    </div>
  );
}

function AddedToday({ refreshKey }: { refreshKey: number }) {
  const [cards, setCards] = useState<RecentCard[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    getCardsAddedToday()
      .then((data) => {
        if (!cancelled) setCards(data);
      })
      .catch(() => {
        // Si falla, simplemente no se muestra la sección.
        if (!cancelled) setCards([]);
      });
    return () => {
      cancelled = true;
    };
  }, [refreshKey]);

  if (cards === null) {
    return (
      <div className="mt-10 animate-pulse" aria-busy="true">
        <div className="h-5 w-32 rounded bg-track" />
        <div className="mt-4 h-[68px] rounded-2xl bg-track" />
        <div className="mt-2 h-[68px] rounded-2xl bg-track" />
      </div>
    );
  }
  if (cards.length === 0) return null;

  return (
    <section className="mt-10">
      <h2 className="mb-4 text-lg font-semibold">Agregadas hoy</h2>
      <ul className="flex flex-col gap-2">
        {cards.map((card) => (
          <WordRow key={card.id} word={card.word} translation={card.translation} meta={formatDue(card.due)} />
        ))}
      </ul>
    </section>
  );
}

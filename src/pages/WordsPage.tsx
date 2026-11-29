import { useEffect, useMemo, useState } from "react";
import {
  getAllCards,
  matchesFilter,
  normalize,
  type WordCard,
  type WordFilter,
} from "../lib/words";
import { formatDue } from "../lib/dates";
import { WordRow } from "../components/WordRow";
import { Notice } from "../components/Notice";
import { AlertIcon, SearchIcon, WifiOffIcon } from "../components/icons";
import { WordDetailPage } from "./WordDetailPage";

type WordsPageProps = {
  openCardId: string | null;
  onOpenCard: (id: string | null) => void;
  onAddWord: () => void;
};

type Status = "loading" | "ready" | "error" | "offline";

const PAGE = "mx-auto flex min-h-svh max-w-md flex-col px-4 pt-12 pb-[calc(96px+env(safe-area-inset-bottom))]";

export function WordsPage({ openCardId, onOpenCard, onAddWord }: WordsPageProps) {
  const [cards, setCards] = useState<WordCard[] | null>(null);
  const [status, setStatus] = useState<Status>("loading");
  const [reloadKey, setReloadKey] = useState(0);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<WordFilter>("all");

  useEffect(() => {
    let cancelled = false;
    getAllCards()
      .then((data) => {
        if (cancelled) return;
        setCards(data);
        setStatus("ready");
      })
      .catch(() => {
        if (!cancelled) setStatus(navigator.onLine ? "error" : "offline");
      });
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const counts = useMemo(() => {
    const list = cards ?? [];
    return {
      today: list.filter((c) => matchesFilter(c, "today")).length,
      new: list.filter((c) => matchesFilter(c, "new")).length,
    };
  }, [cards]);

  const visible = useMemo(() => {
    const q = normalize(query.trim());
    return (cards ?? []).filter(
      (c) =>
        matchesFilter(c, filter) &&
        (!q || normalize(c.word).includes(q) || normalize(c.translation).includes(q)),
    );
  }, [cards, query, filter]);

  const openCard = openCardId ? cards?.find((c) => c.id === openCardId) : undefined;

  if (openCard) {
    return (
      <WordDetailPage
        key={openCard.id}
        card={openCard}
        onBack={() => onOpenCard(null)}
        onSaved={(updated) =>
          setCards((list) => list?.map((c) => (c.id === updated.id ? updated : c)) ?? null)
        }
        onDeleted={(id) => {
          setCards((list) => list?.filter((c) => c.id !== id) ?? null);
          onOpenCard(null);
        }}
      />
    );
  }

  function retry() {
    setStatus("loading");
    setReloadKey((k) => k + 1);
  }

  const total = cards?.length ?? 0;
  const chips: { id: WordFilter; label: string }[] = [
    { id: "all", label: "Todas" },
    { id: "today", label: `Para hoy · ${counts.today}` },
    { id: "new", label: `Nuevas · ${counts.new}` },
  ];

  return (
    <main className={PAGE}>
      <header className="flex items-baseline justify-between">
        <h1 className="text-[28px] font-semibold">Mis palabras</h1>
        {cards && (
          <p className="text-[15px] text-muted">
            {total} {total === 1 ? "palabra" : "palabras"}
          </p>
        )}
      </header>

      <div className="relative mt-5">
        <SearchIcon className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-muted" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar en inglés o español"
          aria-label="Buscar en inglés o español"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          className="h-[45px] w-full rounded-xl border border-border bg-surface pr-4 pl-12 text-base text-text outline-none transition placeholder:text-muted focus:border-accent focus:ring-2 focus:ring-accent/25"
        />
      </div>

      <div className="mt-4 flex gap-2 overflow-x-auto" role="group" aria-label="Filtros">
        {chips.map((chip) => {
          const active = chip.id === filter;
          return (
            <button
              key={chip.id}
              type="button"
              onClick={() => setFilter(chip.id)}
              aria-pressed={active}
              className={`h-9 shrink-0 rounded-full border px-4 text-[15px] font-medium transition ${
                active ? "border-primary bg-primary text-on-primary" : "border-border bg-surface text-text"
              }`}
            >
              {chip.label}
            </button>
          );
        })}
      </div>

      <div className="mt-4">
        {status === "offline" && (
          <Notice icon={<WifiOffIcon />}>Sin conexión. Conéctate para ver tus palabras.</Notice>
        )}
        {status === "error" && (
          <Notice
            tone="danger"
            icon={<AlertIcon />}
            action={
              <button
                type="button"
                onClick={retry}
                className="rounded-xl border border-border bg-surface px-3 py-2 text-[15px] font-medium text-text"
              >
                Reintentar
              </button>
            }
          >
            No se pudieron cargar tus palabras.
          </Notice>
        )}

        {status === "loading" && !cards && (
          <div className="flex animate-pulse flex-col gap-2" aria-busy="true">
            {Array.from({ length: 5 }, (_, i) => (
              <div key={i} className="h-[68px] rounded-2xl bg-track" />
            ))}
          </div>
        )}

        {cards && total === 0 && (
          <div className="flex flex-col items-center py-16 text-center">
            <p className="text-lg font-semibold">Aún no tienes palabras.</p>
            <button
              type="button"
              onClick={onAddWord}
              className="mt-5 h-[48px] rounded-xl bg-primary px-6 text-[17px] font-semibold text-on-primary"
            >
              Agregar palabra
            </button>
          </div>
        )}

        {cards && total > 0 && visible.length === 0 && (
          <p className="py-16 text-center text-base text-muted">
            {query.trim()
              ? `No encontré palabras con «${query.trim()}».`
              : filter === "today"
                ? "No tienes palabras para hoy."
                : "No tienes palabras nuevas."}
          </p>
        )}

        {visible.length > 0 && (
          <ul className="flex flex-col gap-2">
            {visible.map((card) => (
              <WordRow
                key={card.id}
                word={card.word}
                translation={card.translation}
                meta={formatDue(card.due)}
                onClick={() => onOpenCard(card.id)}
              />
            ))}
          </ul>
        )}
      </div>
    </main>
  );
}

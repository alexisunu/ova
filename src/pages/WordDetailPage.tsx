import { useEffect, useRef, useState } from "react";
import { MAX_TRANSLATION_LENGTH } from "../lib/cards";
import { formatDue, formatShortDate } from "../lib/dates";
import { canSpeak, speak } from "../lib/speech";
import {
  deleteCard,
  MAX_EXAMPLE_LENGTH,
  STATE_BADGES,
  updateCard,
  type MutationResult,
  type WordCard,
} from "../lib/words";
import { BottomSheet } from "../components/BottomSheet";
import { Notice } from "../components/Notice";
import {
  AlertIcon,
  CheckIcon,
  ChevronLeftIcon,
  SpeakerIcon,
  TrashIcon,
  WifiOffIcon,
} from "../components/icons";

type WordDetailPageProps = {
  card: WordCard;
  onBack: () => void;
  onSaved: (card: WordCard) => void;
  onDeleted: (id: string) => void;
};

type Sheet = "delete" | "leave" | null;
type ActionError = { action: "save" | "delete"; result: Exclude<MutationResult, "ok"> };

const clean = (text: string) => text.trim().replace(/\s+/g, " ");

export function WordDetailPage({ card, onBack, onSaved, onDeleted }: WordDetailPageProps) {
  const [translation, setTranslation] = useState(card.translation);
  const [example, setExample] = useState(card.example ?? "");
  const [busy, setBusy] = useState<"save" | "delete" | null>(null);
  const [justSaved, setJustSaved] = useState(false);
  const [error, setError] = useState<ActionError | null>(null);
  const [sheet, setSheet] = useState<Sheet>(null);
  const savedTimer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(savedTimer.current), []);

  const nextTranslation = clean(translation);
  const nextExample = clean(example) || null;
  const dirty = nextTranslation !== card.translation || nextExample !== card.example;
  const canSave = dirty && nextTranslation !== "" && busy === null;
  const badge = STATE_BADGES[card.state];

  function back() {
    if (dirty) setSheet("leave");
    else onBack();
  }

  async function save() {
    if (!canSave) return;
    setBusy("save");
    setError(null);
    const result = await updateCard(card.id, { translation: nextTranslation, example: nextExample });
    setBusy(null);
    if (result !== "ok") return setError({ action: "save", result });
    setTranslation(nextTranslation);
    setExample(nextExample ?? "");
    onSaved({ ...card, translation: nextTranslation, example: nextExample });
    setJustSaved(true);
    window.clearTimeout(savedTimer.current);
    savedTimer.current = window.setTimeout(() => setJustSaved(false), 2000);
  }

  async function remove() {
    setBusy("delete");
    setError(null);
    const result = await deleteCard(card.id);
    setBusy(null);
    setSheet(null);
    if (result !== "ok") return setError({ action: "delete", result });
    onDeleted(card.id);
  }

  const stats = [
    { label: "Próximo repaso", value: formatDue(card.due) },
    { label: "Agregada", value: formatShortDate(card.created_at) },
    { label: "Repasos", value: String(card.reps) },
    { label: "Olvidos", value: String(card.lapses) },
  ];

  return (
    <main className="mx-auto flex min-h-svh max-w-md flex-col px-4 pt-10 pb-[calc(96px+env(safe-area-inset-bottom))]">
      <button
        type="button"
        onClick={back}
        className="-ml-1 flex items-center gap-2 self-start text-[17px] font-medium"
      >
        <ChevronLeftIcon className="size-5" />
        Mis palabras
      </button>

      <div className="mt-6 flex items-start justify-between gap-4">
        <div className="min-w-0">
          <span
            className={`inline-block rounded-lg px-2 py-1 text-[13px] font-semibold tracking-wide uppercase ${badge.className}`}
          >
            {badge.label}
          </span>
          <h1 lang="en" className="mt-2 text-[40px] leading-tight font-semibold tracking-tight break-words">
            {card.word}
          </h1>
        </div>
        {canSpeak && (
          <button
            type="button"
            onClick={() => speak(card.word)}
            aria-label={`Escuchar ${card.word}`}
            className="mt-3 flex size-11 shrink-0 items-center justify-center rounded-2xl border border-border"
          >
            <SpeakerIcon />
          </button>
        )}
      </div>

      <label htmlFor="detail-translation" className="mt-6 mb-2 text-[15px] text-muted">
        Traducción
      </label>
      <input
        id="detail-translation"
        type="text"
        value={translation}
        onChange={(e) => setTranslation(e.target.value)}
        maxLength={MAX_TRANSLATION_LENGTH}
        readOnly={busy !== null}
        aria-invalid={nextTranslation === ""}
        className={`h-[45px] w-full rounded-xl border bg-surface px-4 text-base text-text outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/25 ${
          nextTranslation === "" ? "border-danger" : "border-border"
        }`}
      />
      {nextTranslation === "" && (
        <p className="mt-2 text-sm text-danger">Escribe al menos una traducción.</p>
      )}

      <label htmlFor="detail-example" className="mt-5 mb-2 text-[15px] text-muted">
        Ejemplo
      </label>
      <textarea
        id="detail-example"
        lang="en"
        value={example}
        onChange={(e) => setExample(e.target.value)}
        maxLength={MAX_EXAMPLE_LENGTH}
        readOnly={busy !== null}
        rows={2}
        placeholder="Una frase en inglés (opcional)"
        className="w-full resize-none rounded-xl border border-border bg-surface px-4 py-3 text-base text-text italic outline-none transition placeholder:not-italic placeholder:text-muted focus:border-accent focus:ring-2 focus:ring-accent/25"
      />

      <dl className="mt-5 grid grid-cols-2 gap-2">
        {stats.map((s) => (
          <div key={s.label} className="rounded-2xl border border-line bg-surface px-4 py-3">
            <dt className="text-sm text-muted">{s.label}</dt>
            <dd className="mt-0.5 text-lg font-medium">{s.value}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-auto flex flex-col gap-2 pt-8">
        {error && (
          <div className="mb-2">
            {error.result === "offline" ? (
              <Notice icon={<WifiOffIcon />}>Sin conexión. Conéctate para guardar cambios.</Notice>
            ) : (
              <Notice tone="danger" icon={<AlertIcon />}>
                {error.action === "save"
                  ? "No se pudieron guardar los cambios. Intenta de nuevo."
                  : "No se pudo eliminar la palabra. Intenta de nuevo."}
              </Notice>
            )}
          </div>
        )}
        <button
          type="button"
          onClick={save}
          disabled={!canSave}
          className="flex h-[52px] items-center justify-center gap-2 rounded-xl bg-primary text-[17px] font-semibold text-on-primary transition active:scale-[0.99] disabled:bg-disabled disabled:text-on-disabled"
        >
          {busy === "save" ? (
            "Guardando…"
          ) : justSaved && !dirty ? (
            <>
              <CheckIcon /> Guardado
            </>
          ) : (
            "Guardar cambios"
          )}
        </button>
        <button
          type="button"
          onClick={() => setSheet("delete")}
          disabled={busy !== null}
          className="flex h-12 items-center justify-center gap-2 text-[17px] font-medium text-danger disabled:opacity-50"
        >
          <TrashIcon />
          Eliminar palabra
        </button>
      </div>

      <BottomSheet
        open={sheet === "delete"}
        onClose={() => busy === null && setSheet(null)}
        labelledBy="delete-title"
      >
        <div className="flex items-start gap-4">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-danger-bg text-danger">
            <TrashIcon />
          </span>
          <div>
            <h2 id="delete-title" className="text-[22px] leading-tight font-semibold">
              ¿Eliminar {card.word}?
            </h2>
            <p className="mt-1 text-[15px] text-muted">
              Se borran la tarjeta y su progreso de repaso. No se puede deshacer.
            </p>
          </div>
        </div>
        <div className="mt-6 flex flex-col gap-2">
          <button
            type="button"
            onClick={remove}
            disabled={busy !== null}
            className="h-[52px] rounded-xl bg-danger text-[17px] font-semibold text-surface disabled:opacity-60"
          >
            {busy === "delete" ? "Eliminando…" : "Eliminar"}
          </button>
          <button
            type="button"
            onClick={() => setSheet(null)}
            disabled={busy !== null}
            className="h-[52px] rounded-xl border border-border bg-surface text-[17px] font-medium"
          >
            Cancelar
          </button>
        </div>
      </BottomSheet>

      <BottomSheet open={sheet === "leave"} onClose={() => setSheet(null)} labelledBy="leave-title">
        <h2 id="leave-title" className="text-[22px] leading-tight font-semibold">
          ¿Salir sin guardar?
        </h2>
        <p className="mt-1 text-[15px] text-muted">Se perderán los cambios que hiciste.</p>
        <div className="mt-6 flex flex-col gap-2">
          <button
            type="button"
            onClick={onBack}
            className="h-[52px] rounded-xl bg-primary text-[17px] font-semibold text-on-primary"
          >
            Salir
          </button>
          <button
            type="button"
            onClick={() => setSheet(null)}
            className="h-[52px] rounded-xl border border-border bg-surface text-[17px] font-medium"
          >
            Seguir editando
          </button>
        </div>
      </BottomSheet>
    </main>
  );
}

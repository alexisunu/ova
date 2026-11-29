import { MAX_TRANSLATION_LENGTH, type CardDraft } from "../lib/cards";
import { canSpeak, speak } from "../lib/speech";
import { SpeakerIcon } from "./icons";

type CardPreviewProps = {
  draft: CardDraft;
  onTranslationChange: (value: string) => void;
  readOnly?: boolean;
};

// Tarjeta de "Revisa la tarjeta": palabra, traducción editable y ejemplo.
export function CardPreview({ draft, onTranslationChange, readOnly }: CardPreviewProps) {
  const empty = draft.translation.trim() === "";

  return (
    <section className="rounded-3xl border border-line bg-surface p-6 shadow-[0_8px_24px_-12px_rgb(0_0_0/0.12)]">
      <div className="flex items-start justify-between gap-4">
        <h2 lang="en" className="min-w-0 text-[40px] leading-tight font-semibold tracking-tight break-words">
          {draft.word}
        </h2>
        {canSpeak && (
          <button
            type="button"
            onClick={() => speak(draft.word)}
            aria-label={`Escuchar ${draft.word}`}
            className="flex size-11 shrink-0 items-center justify-center rounded-2xl border border-border text-text"
          >
            <SpeakerIcon />
          </button>
        )}
      </div>

      <label htmlFor="translation" className="mt-6 mb-2 block text-[15px] text-muted">
        Traducción
      </label>
      <input
        id="translation"
        type="text"
        value={draft.translation}
        onChange={(e) => onTranslationChange(e.target.value)}
        maxLength={MAX_TRANSLATION_LENGTH}
        readOnly={readOnly}
        aria-invalid={empty}
        aria-describedby="translation-help"
        className={`h-[45px] w-full rounded-xl border bg-surface px-4 text-base text-text outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/25 ${
          empty ? "border-danger" : "border-border"
        }`}
      />
      <p id="translation-help" className={`mt-2 text-sm ${empty ? "text-danger" : "text-muted"}`}>
        {empty ? "Escribe al menos una traducción." : "Puedes editarla antes de guardar."}
      </p>

      {draft.example && (
        <>
          <p className="mt-6 text-[15px] text-muted">Ejemplo</p>
          <p lang="en" className="mt-2 text-lg italic">
            {draft.example}
          </p>
        </>
      )}
    </section>
  );
}

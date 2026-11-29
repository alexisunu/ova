import type { FormEvent, Ref } from "react";

export const MAX_WORD_LENGTH = 60;

type AddWordFieldProps = {
  value: string;
  onChange: (value: string) => void;
  onSubmit: (word: string) => void;
  /** Texto del botón mientras se trabaja (p. ej. "Traduciendo…"); bloquea el campo. */
  busyLabel?: string;
  inputRef?: Ref<HTMLInputElement>;
  /** id del input, para enlazarlo con una <label> externa. */
  id?: string;
};

// Campo "Agregar una palabra" con su botón. Se usa en Hoy y en Agregar.
export function AddWordField({ value, onChange, onSubmit, busyLabel, inputRef, id }: AddWordFieldProps) {
  const word = value.trim();
  const busy = Boolean(busyLabel);
  const tooLong = word.length > MAX_WORD_LENGTH;
  const canSubmit = word.length > 0 && !tooLong && !busy;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (canSubmit) onSubmit(word);
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <div className="flex gap-2">
        <input
          ref={inputRef}
          id={id}
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Escribe una palabra en inglés"
          aria-label={id ? undefined : "Palabra en inglés"}
          aria-invalid={tooLong}
          aria-describedby={tooLong ? "word-error" : undefined}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="go"
          readOnly={busy}
          className={`h-[45px] min-w-0 flex-1 rounded-xl border bg-surface px-4 text-base text-text outline-none transition placeholder:text-muted focus:border-accent focus:ring-2 focus:ring-accent/25 ${
            tooLong ? "border-danger" : "border-border"
          }`}
        />
        <button
          type="submit"
          disabled={!canSubmit}
          className="h-[45px] shrink-0 rounded-xl bg-primary px-4 text-[17px] font-semibold text-on-primary transition active:scale-[0.98] disabled:bg-disabled disabled:text-on-disabled"
        >
          {busyLabel ?? "Agregar"}
        </button>
      </div>
      {tooLong && (
        <p id="word-error" className="mt-2 text-[15px] text-danger">
          Escribe una palabra o expresión de máximo {MAX_WORD_LENGTH} caracteres.
        </p>
      )}
    </form>
  );
}

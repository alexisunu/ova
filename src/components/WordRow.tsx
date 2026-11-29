type WordRowProps = {
  word: string;
  translation: string;
  meta: string;
  /** Si se pasa, la fila es un botón (p. ej. para abrir el detalle). */
  onClick?: () => void;
};

// Fila de palabra: palabra, traducción y un dato a la derecha (p. ej. "Mañana").
export function WordRow({ word, translation, meta, onClick }: WordRowProps) {
  const content = (
    <>
      <div className="min-w-0 flex-1">
        <p lang="en" className="truncate text-lg font-medium">
          {word}
        </p>
        <p className="truncate text-[15px] text-muted">{translation}</p>
      </div>
      <span className="shrink-0 text-sm text-muted">{meta}</span>
    </>
  );
  const box = "flex w-full items-center gap-3 rounded-2xl border border-line bg-surface px-4 py-3 text-left";

  return (
    <li>
      {onClick ? (
        <button type="button" onClick={onClick} className={`${box} transition active:scale-[0.99]`}>
          {content}
        </button>
      ) : (
        <div className={box}>{content}</div>
      )}
    </li>
  );
}

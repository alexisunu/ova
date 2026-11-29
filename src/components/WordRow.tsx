type WordRowProps = {
  word: string;
  translation: string;
  meta: string;
};

// Fila de palabra: palabra, traducción y un dato a la derecha (p. ej. "Mañana").
export function WordRow({ word, translation, meta }: WordRowProps) {
  return (
    <li className="flex items-center gap-3 rounded-2xl border border-line bg-surface px-4 py-3">
      <div className="min-w-0 flex-1">
        <p className="truncate text-lg font-medium">{word}</p>
        <p className="truncate text-[15px] text-muted">{translation}</p>
      </div>
      <span className="shrink-0 text-sm text-muted">{meta}</span>
    </li>
  );
}

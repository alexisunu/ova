import { useRef, useState } from "react";
import { findCardByWord, insertCard, translateWord, type CardDraft } from "../lib/cards";

export type AddNotice =
  | { kind: "duplicate"; word: string; id: string | null }
  | { kind: "suggestion"; original: string; suggestion: string }
  | { kind: "notFound" }
  | { kind: "rateLimited" }
  | { kind: "failed"; word: string }
  | { kind: "offline" }
  | { kind: "saved"; word: string };

export type SaveError = "offline" | "failed";

export type AddPhase =
  | { kind: "idle" }
  | { kind: "translating"; word: string }
  | { kind: "preview"; draft: CardDraft; saving: boolean; saveError: SaveError | null };

/**
 * Estado del flujo "Agregar palabra". Vive en App para que la vista previa
 * y una traducción en curso no se pierdan al cambiar de pestaña.
 */
export function useAddWord() {
  const [input, setInputState] = useState("");
  const [phase, setPhase] = useState<AddPhase>({ kind: "idle" });
  const [notice, setNotice] = useState<AddNotice | null>(null);
  // Sube cada vez que se guarda una tarjeta, para recargar "Agregadas hoy".
  const [savedCount, setSavedCount] = useState(0);
  // Ignora respuestas de traducciones que ya no son la actual.
  const requestId = useRef(0);

  function setInput(value: string) {
    setInputState(value);
    if (notice && notice.kind !== "saved") setNotice(null);
  }

  async function submit(rawWord: string) {
    const word = rawWord.trim().replace(/\s+/g, " ");
    if (!word) return;
    const id = ++requestId.current;
    setInputState(word);
    setNotice(null);
    setPhase({ kind: "translating", word });

    const finish = (next: AddNotice | null, nextPhase: AddPhase = { kind: "idle" }) => {
      if (id !== requestId.current) return;
      setNotice(next);
      setPhase(nextPhase);
    };

    // Si ya existe, no gastamos una llamada a la IA.
    try {
      const existing = await findCardByWord(word);
      if (existing) return finish({ kind: "duplicate", word: existing.word, id: existing.id });
    } catch {
      return finish(navigator.onLine ? { kind: "failed", word } : { kind: "offline" });
    }

    const result = await translateWord(word);
    switch (result.kind) {
      case "ok":
        return finish(null, { kind: "preview", draft: result.draft, saving: false, saveError: null });
      case "suggestion":
        return finish({ kind: "suggestion", original: word, suggestion: result.suggestion });
      case "notFound":
        return finish({ kind: "notFound" });
      case "rateLimited":
        return finish({ kind: "rateLimited" });
      case "offline":
        return finish({ kind: "offline" });
      case "failed":
        return finish({ kind: "failed", word });
    }
  }

  function dismissNotice() {
    setNotice(null);
  }

  function updateTranslation(translation: string) {
    setPhase((p) =>
      p.kind === "preview" ? { ...p, draft: { ...p.draft, translation }, saveError: null } : p,
    );
  }

  function discard() {
    setPhase({ kind: "idle" });
    setNotice(null);
  }

  async function save() {
    if (phase.kind !== "preview" || phase.saving) return;
    const draft = {
      ...phase.draft,
      translation: phase.draft.translation.trim().replace(/\s+/g, " "),
    };
    if (!draft.translation) return;

    setPhase({ ...phase, draft, saving: true, saveError: null });
    const result = await insertCard(draft);

    if (result === "ok") {
      setPhase({ kind: "idle" });
      setInputState("");
      setNotice({ kind: "saved", word: draft.word });
      setSavedCount((n) => n + 1);
    } else if (result === "duplicate") {
      // Se buscó antes de traducir, pero la IA pudo normalizar la palabra.
      const existing = await findCardByWord(draft.word).catch(() => null);
      setPhase({ kind: "idle" });
      setInputState("");
      setNotice({ kind: "duplicate", word: existing?.word ?? draft.word, id: existing?.id ?? null });
    } else {
      setPhase({ kind: "preview", draft, saving: false, saveError: result });
    }
  }

  return {
    input,
    phase,
    notice,
    savedCount,
    setInput,
    submit,
    dismissNotice,
    updateTranslation,
    discard,
    save,
  };
}

export type AddWordFlow = ReturnType<typeof useAddWord>;

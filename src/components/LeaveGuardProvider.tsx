import { useCallback, useMemo, useRef, useState, type ReactNode } from "react";
import { LeaveGuardContext, type LeaveGuard } from "../hooks/useLeaveGuard";
import { BottomSheet } from "./BottomSheet";

// Aviso "Tienes cambios sin guardar" para cualquier navegación dentro de la app.
export function LeaveGuardProvider({ children }: { children: ReactNode }) {
  // Ref y no estado: marcar cambios no debe volver a renderizar toda la app.
  const dirtyRef = useRef(false);
  const [pending, setPending] = useState<(() => void) | null>(null);

  const setDirty = useCallback((dirty: boolean) => {
    dirtyRef.current = dirty;
  }, []);

  const confirmLeave = useCallback((action: () => void) => {
    if (dirtyRef.current) setPending(() => action);
    else action();
  }, []);

  const guard = useMemo<LeaveGuard>(() => ({ setDirty, confirmLeave }), [setDirty, confirmLeave]);

  function discard() {
    const action = pending;
    setPending(null);
    dirtyRef.current = false;
    action?.();
  }

  return (
    <LeaveGuardContext.Provider value={guard}>
      {children}

      <BottomSheet open={pending !== null} onClose={() => setPending(null)} labelledBy="leave-title">
        <h2 id="leave-title" className="text-[22px] leading-tight font-semibold">
          Tienes cambios sin guardar
        </h2>
        <p className="mt-1 text-[15px] text-muted">Se perderán los cambios que hiciste.</p>
        <div className="mt-6 flex flex-col gap-2">
          <button
            type="button"
            onClick={discard}
            className="h-[52px] rounded-xl bg-primary text-[17px] font-semibold text-on-primary"
          >
            Descartar
          </button>
          <button
            type="button"
            onClick={() => setPending(null)}
            className="h-[52px] rounded-xl border border-border bg-surface text-[17px] font-medium"
          >
            Seguir editando
          </button>
        </div>
      </BottomSheet>
    </LeaveGuardContext.Provider>
  );
}

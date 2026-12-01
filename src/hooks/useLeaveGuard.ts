import { createContext, useContext, useEffect } from "react";

export type LeaveGuard = {
  /** Marca si la pantalla actual tiene cambios sin guardar. */
  setDirty: (dirty: boolean) => void;
  /** Ejecuta la navegación, o pregunta antes si hay cambios sin guardar. */
  confirmLeave: (action: () => void) => void;
};

export const LeaveGuardContext = createContext<LeaveGuard | null>(null);

export function useLeaveGuard(): LeaveGuard {
  const guard = useContext(LeaveGuardContext);
  if (!guard) throw new Error("useLeaveGuard necesita LeaveGuardProvider");
  return guard;
}

/** Registra los cambios sin guardar de una pantalla (aviso de la app y beforeunload). */
export function useUnsavedChanges(dirty: boolean) {
  const { setDirty } = useLeaveGuard();

  useEffect(() => {
    setDirty(dirty);
    return () => setDirty(false);
  }, [dirty, setDirty]);

  // Cerrar o recargar la página: el navegador muestra su propio aviso.
  useEffect(() => {
    if (!dirty) return;
    function onBeforeUnload(event: BeforeUnloadEvent) {
      event.preventDefault();
      event.returnValue = "";
    }
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [dirty]);
}

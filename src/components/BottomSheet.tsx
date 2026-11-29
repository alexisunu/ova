import { useEffect, useRef, type ReactNode } from "react";

type BottomSheetProps = {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  labelledBy: string;
};

// Panel inferior modal con <dialog> nativo: Esc cierra y el foco queda dentro.
export function BottomSheet({ open, onClose, children, labelledBy }: BottomSheetProps) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={labelledBy}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        // Tocar el fondo (fuera del panel) cierra.
        if (e.target === e.currentTarget) onClose();
      }}
      className="m-0 mt-auto max-h-none w-full max-w-none bg-transparent p-0 text-text backdrop:bg-black/40 open:flex open:justify-center"
    >
      <div className="w-full max-w-md rounded-t-3xl bg-surface px-4 pt-3 pb-[calc(24px+env(safe-area-inset-bottom))]">
        <div className="mx-auto mb-5 h-1 w-10 rounded-full bg-line" aria-hidden="true" />
        {children}
      </div>
    </dialog>
  );
}

import { UndoIcon } from "./icons";

type UndoButtonProps = {
  onClick: () => void;
  disabled?: boolean;
};

// Botón "Deshacer" de la sesión de repaso y de "Listo por hoy".
export function UndoButton({ onClick, disabled }: UndoButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="flex items-center gap-1.5 text-sm text-muted hover:text-text disabled:opacity-50"
    >
      <UndoIcon className="size-4" />
      Deshacer
    </button>
  );
}

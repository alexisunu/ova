import type { SessionError } from "../hooks/useReviewSession";
import { Notice } from "./Notice";
import { AlertIcon, WifiOffIcon } from "./icons";

// Aviso cuando no se pudo guardar (o deshacer) una calificación.
export function ReviewErrorNotice({ error }: { error: SessionError }) {
  return error === "offline" ? (
    <Notice icon={<WifiOffIcon />}>Sin conexión. Conéctate para guardar tu repaso.</Notice>
  ) : (
    <Notice tone="danger" icon={<AlertIcon />}>
      No se pudo guardar. Revisa tu conexión e intenta de nuevo.
    </Notice>
  );
}

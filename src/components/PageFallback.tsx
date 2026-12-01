import { Logo } from "./Logo";

// Mientras carga el código de una pantalla: el logo, solo si tarda.
export function PageFallback() {
  return (
    <div className="flex min-h-svh animate-fade-in-late items-center justify-center" aria-busy="true">
      <Logo size={64} />
    </div>
  );
}

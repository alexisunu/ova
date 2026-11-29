// Nombre "ova" dibujado en SVG (la "a" de un solo piso no existe en Jost empaquetada).
export function Wordmark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 102 34"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="5"
      role="img"
      aria-label="ova"
    >
      <circle cx="16" cy="17" r="13" />
      <path d="M35 4l12.5 27L60 4" strokeLinejoin="round" />
      <circle cx="82" cy="17" r="13" />
      <path d="M97.5 3v29" />
    </svg>
  );
}

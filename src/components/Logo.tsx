type LogoProps = {
  size?: number;
  className?: string;
};

// Logo de Ova: cuadrado morado con un aro blanco.
export function Logo({ size = 72, className }: LogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 72 72"
      className={className}
      aria-hidden="true"
    >
      <rect width="72" height="72" rx="16" className="fill-accent" />
      <circle cx="36" cy="36" r="18" fill="none" stroke="#fff" strokeWidth="7" />
      <circle cx="36" cy="36" r="7" fill="#fff" />
    </svg>
  );
}

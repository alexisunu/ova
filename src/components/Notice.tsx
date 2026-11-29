import type { ReactNode } from "react";

type NoticeProps = {
  tone?: "neutral" | "danger" | "accent";
  icon: ReactNode;
  children: ReactNode;
  /** Acción a la derecha del texto (p. ej. "Reintentar"). */
  action?: ReactNode;
  /** Botones debajo del texto (p. ej. "Usar receive"). */
  footer?: ReactNode;
};

const TONES = {
  neutral: { box: "bg-notice text-text", icon: "" },
  danger: { box: "bg-danger-bg text-danger", icon: "" },
  accent: { box: "bg-accent-soft text-text", icon: "text-accent" },
};

// Caja de aviso como en el mockup "Mensajes del formulario".
export function Notice({ tone = "neutral", icon, children, action, footer }: NoticeProps) {
  const styles = TONES[tone];

  return (
    <div
      role={tone === "danger" ? "alert" : "status"}
      className={`flex items-start gap-4 rounded-2xl px-4 py-4 ${styles.box}`}
    >
      <span className={`mt-px shrink-0 [&>svg]:size-5 ${styles.icon}`}>{icon}</span>
      <div className="min-w-0 flex-1">
        <p className="text-[15px] leading-snug">{children}</p>
        {footer && <div className="mt-3 flex flex-wrap items-center gap-4">{footer}</div>}
      </div>
      {action && <div className="shrink-0 self-center">{action}</div>}
    </div>
  );
}

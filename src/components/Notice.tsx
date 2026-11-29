import type { ReactNode } from "react";

type NoticeProps = {
  tone?: "neutral" | "danger";
  icon: ReactNode;
  children: ReactNode;
  action?: ReactNode;
};

// Caja de aviso como en el mockup "Mensajes del formulario".
export function Notice({ tone = "neutral", icon, children, action }: NoticeProps) {
  const toneClasses =
    tone === "danger" ? "bg-danger-bg text-danger" : "bg-notice text-text";

  return (
    <div
      role={tone === "danger" ? "alert" : "status"}
      className={`flex items-center gap-4 rounded-2xl px-4 py-4 ${toneClasses}`}
    >
      <span className="shrink-0 [&>svg]:size-5">{icon}</span>
      <p className="flex-1 text-[15px] leading-snug">{children}</p>
      {action}
    </div>
  );
}

import type { ReactNode } from "react";

type PlaceholderPageProps = {
  title: string;
  children?: ReactNode;
};

// Pantalla temporal para las secciones que llegan en próximos pasos.
export function PlaceholderPage({ title, children }: PlaceholderPageProps) {
  return (
    <main className="mx-auto flex max-w-md flex-col gap-3 px-4 pt-12 pb-28">
      <h1 className="text-[28px] font-semibold">{title}</h1>
      <p className="text-muted">Esta pantalla llega en un próximo paso.</p>
      {children}
    </main>
  );
}

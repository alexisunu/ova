import type { ComponentType, SVGProps } from "react";
import { CalendarIcon, ListIcon, PlusCircleIcon, SlidersIcon } from "./icons";

export type Tab = "today" | "add" | "words" | "settings";

const TABS: { id: Tab; label: string; Icon: ComponentType<SVGProps<SVGSVGElement>> }[] = [
  { id: "today", label: "Hoy", Icon: CalendarIcon },
  { id: "add", label: "Agregar", Icon: PlusCircleIcon },
  { id: "words", label: "Palabras", Icon: ListIcon },
  { id: "settings", label: "Ajustes", Icon: SlidersIcon },
];

type TabBarProps = {
  active: Tab;
  onChange: (tab: Tab) => void;
};

export function TabBar({ active, onChange }: TabBarProps) {
  return (
    <nav
      aria-label="Secciones"
      className="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-tabbar pb-[env(safe-area-inset-bottom)]"
    >
      <ul className="mx-auto grid max-w-md grid-cols-4">
        {TABS.map(({ id, label, Icon }) => {
          const isActive = id === active;
          return (
            <li key={id}>
              <button
                type="button"
                onClick={() => onChange(id)}
                aria-current={isActive ? "page" : undefined}
                className={`flex h-[72px] w-full flex-col items-center justify-center gap-1 text-[13px] ${
                  isActive ? "font-semibold text-accent" : "text-muted"
                }`}
              >
                <Icon className="size-6" />
                {label}
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

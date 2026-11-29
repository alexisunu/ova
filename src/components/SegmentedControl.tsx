import type { ReactNode } from "react";

type Option<T extends string> = { value: T; label: string; icon?: ReactNode };

type SegmentedControlProps<T extends string> = {
  label: string;
  options: Option<T>[];
  value: T;
  onChange: (value: T) => void;
  size?: "md" | "sm";
};

// Selector de opciones (Sistema / Claro / Oscuro, Normal / Lenta).
export function SegmentedControl<T extends string>({
  label,
  options,
  value,
  onChange,
  size = "md",
}: SegmentedControlProps<T>) {
  const height = size === "md" ? "h-11" : "h-9";
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className="grid auto-cols-fr grid-flow-col gap-1 rounded-2xl bg-notice p-1"
    >
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(option.value)}
            className={`flex ${height} items-center justify-center gap-2 rounded-xl px-3 text-[16px] transition ${
              active
                ? "bg-surface font-semibold text-text shadow-[0_1px_3px_rgb(0_0_0/0.12)]"
                : "text-muted"
            }`}
          >
            {option.icon}
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

import type { Grade } from "ts-fsrs";
import { RATINGS } from "../lib/ratings";

type RatingButtonsProps = {
  intervals: Record<Grade, string>;
  onRate: (grade: Grade) => void;
  disabled?: boolean;
};

export function RatingButtons({ intervals, onRate, disabled }: RatingButtonsProps) {
  return (
    <div className="grid grid-cols-4 gap-2">
      {RATINGS.map(({ grade, label, className }, i) => (
        <button
          key={grade}
          type="button"
          onClick={() => onRate(grade)}
          disabled={disabled}
          aria-keyshortcuts={String(i + 1)}
          className={`flex h-[58px] flex-col items-center justify-center rounded-2xl transition active:scale-[0.97] disabled:opacity-60 ${className}`}
        >
          <span className="text-[17px] leading-tight font-semibold">{label}</span>
          <span className="text-sm">{intervals[grade]}</span>
        </button>
      ))}
    </div>
  );
}

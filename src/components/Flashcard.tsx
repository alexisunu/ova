import type { CardRow } from "../lib/review";

type FlashcardProps = {
  card: CardRow;
  revealed: boolean;
};

// Texto más pequeño si es largo, para que quepa en la tarjeta.
const sizeFor = (text: string, big: string, small: string) => (text.length > 22 ? small : big);

// Tarjeta con giro 3D. Con "reducir movimiento" cambia con un fundido.
export function Flashcard({ card, revealed }: FlashcardProps) {
  const face =
    "absolute inset-0 flex flex-col items-center justify-center rounded-[28px] bg-accent-soft p-8 text-center backface-hidden motion-reduce:transition-opacity motion-reduce:duration-200";

  return (
    <div className="perspective-distant h-[300px] w-full">
      <div
        className={`relative h-full w-full transform-3d motion-safe:transition-transform motion-safe:duration-500 ${
          revealed ? "motion-safe:rotate-y-180" : ""
        }`}
      >
        <div
          className={`${face} shadow-[0_12px_32px_-16px_rgb(0_0_0/0.25)] ${revealed ? "motion-reduce:opacity-0" : ""}`}
          aria-hidden={revealed}
        >
          <p
            lang="en"
            className={`font-semibold tracking-tight break-words ${sizeFor(card.word, "text-[40px] leading-tight", "text-[30px] leading-tight")}`}
          >
            {card.word}
          </p>
        </div>

        <div
          className={`${face} shadow-[0_12px_32px_-16px_rgb(0_0_0/0.25)] motion-safe:rotate-y-180 ${revealed ? "" : "motion-reduce:opacity-0"}`}
          aria-hidden={!revealed}
        >
          <p
            className={`font-semibold break-words ${sizeFor(card.translation, "text-[32px] leading-tight", "text-[26px] leading-tight")}`}
          >
            {card.translation}
          </p>
          {card.example && (
            <p lang="en" className="mt-4 text-lg italic">
              {card.example}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

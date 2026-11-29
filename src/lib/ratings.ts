import { Rating, type Grade } from "ts-fsrs";

// Botones de calificación: texto y colores (se usan en el repaso y en el resumen).
export const RATINGS: { grade: Grade; label: string; className: string }[] = [
  { grade: Rating.Again, label: "Otra vez", className: "bg-danger-bg text-danger" },
  { grade: Rating.Hard, label: "Difícil", className: "bg-notice text-text" },
  { grade: Rating.Good, label: "Bien", className: "bg-accent text-on-accent" },
  { grade: Rating.Easy, label: "Fácil", className: "bg-success-bg text-success" },
];

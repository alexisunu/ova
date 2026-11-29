// Utilidades de fecha en la hora local del dispositivo.

export function startOfDay(date: Date): Date {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

export function addDays(date: Date, days: number): Date {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

/** "Sábado 28 de noviembre" */
export function formatLongDate(date: Date): string {
  const parts = new Intl.DateTimeFormat("es", {
    weekday: "long",
    day: "numeric",
    month: "long",
  }).formatToParts(date);
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((p) => p.type === type)?.value ?? "";
  const weekday = get("weekday");
  return `${weekday.charAt(0).toUpperCase()}${weekday.slice(1)} ${get("day")} de ${get("month")}`;
}

/** Cuándo toca repasar: "Hoy", "Mañana", "En 3 días", "En 2 meses", "En 1 año". */
export function formatDue(due: string | Date, now = new Date()): string {
  const days = Math.round(
    (startOfDay(new Date(due)).getTime() - startOfDay(now).getTime()) / 86_400_000,
  );
  if (days <= 0) return "Hoy";
  if (days === 1) return "Mañana";
  if (days < 30) return `En ${days} días`;
  if (days < 365) {
    const months = Math.round(days / 30);
    return months === 1 ? "En 1 mes" : `En ${months} meses`;
  }
  const years = Math.round(days / 365);
  return years === 1 ? "En 1 año" : `En ${years} años`;
}

/** "12 de noviembre" (con el año si no es el actual: "12 de noviembre de 2025"). */
export function formatShortDate(value: string | Date, now = new Date()): string {
  const date = new Date(value);
  return new Intl.DateTimeFormat("es", {
    day: "numeric",
    month: "long",
    ...(date.getFullYear() !== now.getFullYear() ? { year: "numeric" } : {}),
  }).format(date);
}

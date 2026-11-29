// Ajustes del dispositivo (localStorage): tema y velocidad de la voz.

export type ThemePreference = "system" | "light" | "dark";
export type SpeechRate = "normal" | "slow";

export type Settings = {
  theme: ThemePreference;
  speechRate: SpeechRate;
};

export const SPEECH_RATE_VALUES: Record<SpeechRate, number> = { normal: 1, slow: 0.7 };

const THEME_KEY = "ova-theme";
const RATE_KEY = "ova-speech-rate";
// Deben coincidir con los <meta name="theme-color"> de index.html.
const THEME_COLORS = { light: "#f7f7f9", dark: "#141317" };

function readItem(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeItem(key: string, value: string | null) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    // Sin almacenamiento (modo privado): el ajuste dura solo esta sesión.
  }
}

function read(): Settings {
  const theme = readItem(THEME_KEY);
  return {
    theme: theme === "light" || theme === "dark" ? theme : "system",
    speechRate: readItem(RATE_KEY) === "slow" ? "slow" : "normal",
  };
}

let current = read();
const listeners = new Set<() => void>();

function update(next: Settings) {
  current = next;
  listeners.forEach((fn) => fn());
}

/** Instantánea estable de los ajustes (para useSyncExternalStore). */
export function getSettings(): Settings {
  return current;
}

export function subscribeSettings(fn: () => void) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/** Aplica el tema al documento y a la barra del navegador. */
function applyTheme(theme: ThemePreference) {
  const root = document.documentElement;
  const metas = document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]');
  if (theme === "system") {
    delete root.dataset.theme;
    metas.forEach((m) => {
      const dark = m.media.includes("dark");
      m.content = dark ? THEME_COLORS.dark : THEME_COLORS.light;
    });
  } else {
    root.dataset.theme = theme;
    metas.forEach((m) => (m.content = THEME_COLORS[theme]));
  }
}

export function setTheme(theme: ThemePreference) {
  writeItem(THEME_KEY, theme === "system" ? null : theme);
  applyTheme(theme);
  update({ ...current, theme });
}

export function setSpeechRate(speechRate: SpeechRate) {
  writeItem(RATE_KEY, speechRate === "normal" ? null : speechRate);
  update({ ...current, speechRate });
}

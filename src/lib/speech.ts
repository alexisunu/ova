// Pronunciación con la síntesis de voz del navegador.
import { getSettings, SPEECH_RATE_VALUES } from "./settings";

export const canSpeak = typeof window !== "undefined" && "speechSynthesis" in window;

/** Voz en inglés de EE. UU., si el dispositivo tiene una. */
export function findEnglishVoice(): SpeechSynthesisVoice | undefined {
  if (!canSpeak) return undefined;
  return window.speechSynthesis
    .getVoices()
    .find((v) => v.lang.replace("_", "-") === "en-US");
}

export function speak(text: string) {
  if (!canSpeak) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "en-US";
  utterance.rate = SPEECH_RATE_VALUES[getSettings().speechRate];
  const voice = findEnglishVoice();
  if (voice) utterance.voice = voice;
  window.speechSynthesis.speak(utterance);
}

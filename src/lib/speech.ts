// Pronunciación con la síntesis de voz del navegador.

export const canSpeak = typeof window !== "undefined" && "speechSynthesis" in window;

export function speak(text: string) {
  if (!canSpeak) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "en-US";
  const voice = window.speechSynthesis
    .getVoices()
    .find((v) => v.lang.replace("_", "-") === "en-US");
  if (voice) utterance.voice = voice;
  window.speechSynthesis.speak(utterance);
}

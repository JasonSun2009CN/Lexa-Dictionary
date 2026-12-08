import type { Accent } from "../types";

let current: HTMLAudioElement | null = null;

function speakWithSystem(word: string, accent: Accent) {
  if (!("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(word);
  utterance.lang = accent === "uk" ? "en-GB" : "en-US";
  utterance.rate = 0.92;
  const voices = window.speechSynthesis.getVoices();
  const voice =
    voices.find((v) => v.lang === utterance.lang) ||
    voices.find((v) => v.lang?.startsWith("en"));
  if (voice) utterance.voice = voice;
  window.speechSynthesis.speak(utterance);
}

export async function pronounce(word: string, accent: Accent = "us") {
  const clean = word.trim();
  if (!clean) return;
  if (current) {
    current.pause();
    current = null;
  }
  try {
    const url = `https://dict.youdao.com/dictvoice?audio=${encodeURIComponent(clean)}&type=${
      accent === "uk" ? 1 : 2
    }`;
    const audio = new Audio(url);
    audio.volume = 0.9;
    current = audio;
    await audio.play();
  } catch {
    speakWithSystem(clean, accent);
  }
}

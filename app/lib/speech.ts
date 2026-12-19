let voices: Promise<SpeechSynthesisVoice[]> | undefined;

/**
 * The browser's voices. Some browsers load them later and fire
 * `voiceschanged`; give up after `timeout` ms when there are none.
 */
function getVoices(timeout = 3000): Promise<SpeechSynthesisVoice[]> {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    return Promise.resolve([]);
  }

  voices ??= new Promise((resolve) => {
    const synth = window.speechSynthesis;
    const timer = setTimeout(finish, timeout);

    function finish(): void {
      clearTimeout(timer);
      synth.removeEventListener("voiceschanged", onChange);
      resolve(synth.getVoices());
    }
    function onChange(): void {
      if (synth.getVoices().length) finish();
    }

    synth.addEventListener("voiceschanged", onChange);
    onChange();
  });

  return voices;
}

/** A Japanese voice, or null when the device has none. */
export async function getJapaneseVoice(): Promise<SpeechSynthesisVoice | null> {
  const all = await getVoices();
  return all.find((voice) => /^ja([-_]|$)/i.test(voice.lang)) ?? null;
}

export function speak(text: string, voice: SpeechSynthesisVoice): void {
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.voice = voice;
  utterance.lang = voice.lang;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(utterance);
}

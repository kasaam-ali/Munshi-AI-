let activeAudio: HTMLAudioElement | null = null;

export function stopUrduSpeech(): void {
  if (activeAudio) {
    activeAudio.pause();
    activeAudio.currentTime = 0;
    activeAudio = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

export interface SpeakCallbacks {
  onStart?: () => void;
  onEnd?: () => void;
  onError?: () => void;
}

function fallbackSpeechSynthesis(text: string, callbacks?: SpeakCallbacks): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    callbacks?.onEnd?.();
    return;
  }
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'ur-PK';
    utterance.rate = 0.95;
    utterance.onstart = () => callbacks?.onStart?.();
    utterance.onend = () => callbacks?.onEnd?.();
    utterance.onerror = () => callbacks?.onEnd?.();
    window.speechSynthesis.speak(utterance);
  } catch {
    callbacks?.onError?.();
    callbacks?.onEnd?.();
  }
}

/**
 * Plays Urdu audio from `/api/v1/tts?text=...` (Gemini 3.8 Flash TTS WAV)
 * and automatically falls back to browser Web SpeechSynthesis if offline/unavailable.
 */
export async function speakUrdu(text: string, callbacks?: SpeakCallbacks): Promise<void> {
  const clean = text?.trim();
  if (!clean) {
    callbacks?.onEnd?.();
    return;
  }

  stopUrduSpeech();

  const ttsUrl = `/api/v1/tts?text=${encodeURIComponent(clean)}`;
  const audio = new Audio(ttsUrl);
  activeAudio = audio;

  let settled = false;

  const cleanup = () => {
    if (activeAudio === audio) {
      activeAudio = null;
    }
  };

  audio.onplay = () => {
    if (!settled) callbacks?.onStart?.();
  };

  audio.onended = () => {
    settled = true;
    cleanup();
    callbacks?.onEnd?.();
  };

  audio.onerror = () => {
    if (settled) return;
    settled = true;
    cleanup();
    fallbackSpeechSynthesis(clean, callbacks);
  };

  try {
    callbacks?.onStart?.();
    await audio.play();
  } catch {
    if (!settled) {
      settled = true;
      cleanup();
      fallbackSpeechSynthesis(clean, callbacks);
    }
  }
}

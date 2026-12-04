let activeAudio: HTMLAudioElement | null = null;
const ttsBlobUrlCache = new Map<string, string>();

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
  onLoading?: () => void;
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
 * Fetches Urdu WAV from `/api/v1/tts?text=...` (Gemini 3.8 Flash TTS), caches the
 * blob URL in memory for instant replay, and falls back to Web SpeechSynthesis.
 */
export async function speakUrdu(text: string, callbacks?: SpeakCallbacks): Promise<void> {
  const clean = text?.trim();
  if (!clean) {
    callbacks?.onEnd?.();
    return;
  }

  stopUrduSpeech();

  try {
    let objectUrl = ttsBlobUrlCache.get(clean);
    if (!objectUrl) {
      callbacks?.onLoading?.();
      const ttsUrl = `/api/v1/tts?text=${encodeURIComponent(clean.slice(0, 1000))}`;
      const resp = await fetch(ttsUrl);
      if (!resp.ok) {
        throw new Error(`TTS HTTP ${resp.status}`);
      }
      const blob = await resp.blob();
      // Backend returns a 12,844-byte 0.4s silent WAV if all TTS models fail; fall back to browser speech
      if (blob.size <= 13500) {
        throw new Error('Silent fallback WAV received');
      }
      objectUrl = URL.createObjectURL(blob);
      ttsBlobUrlCache.set(clean, objectUrl);
    }

    const audio = new Audio(objectUrl);
    activeAudio = audio;

    audio.onplay = () => callbacks?.onStart?.();
    audio.onended = () => {
      if (activeAudio === audio) activeAudio = null;
      callbacks?.onEnd?.();
    };
    audio.onerror = () => {
      if (activeAudio === audio) activeAudio = null;
      fallbackSpeechSynthesis(clean, callbacks);
    };

    callbacks?.onStart?.();
    await audio.play();
  } catch {
    fallbackSpeechSynthesis(clean, callbacks);
  }
}

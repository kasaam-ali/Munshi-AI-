import React, { useEffect, useState } from 'react';
import { Play, Square, Volume2 } from 'lucide-react';
import { speakUrdu, stopUrduSpeech } from '../lib/speech';

interface AudioBriefPlayerProps {
  text: string;
  buttonLabel?: string;
  title?: string;
}

export const AudioBriefPlayer: React.FC<AudioBriefPlayerProps> = ({
  text,
  buttonLabel = 'Munshi Brief Sunein',
  title = 'Munshi Urdu Audio Brief',
}) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoadingAudio, setIsLoadingAudio] = useState(false);
  const [scriptMode, setScriptMode] = useState<'roman' | 'urdu'>('roman');
  const [urduText, setUrduText] = useState<string | null>(null);
  const [isTranslating, setIsTranslating] = useState(false);

  useEffect(() => {
    setUrduText(null);
    setScriptMode('roman');
  }, [text]);

  useEffect(() => {
    return () => {
      stopUrduSpeech();
    };
  }, []);

  const displayedText = scriptMode === 'urdu' && urduText ? urduText : text;
  const hasArabicScript = /[\u0600-\u06FF]/.test(displayedText || '');

  const handleToggleScript = async (target: 'roman' | 'urdu') => {
    setScriptMode(target);
    if (target === 'urdu' && !urduText && text.trim()) {
      setIsTranslating(true);
      try {
        const res = await fetch(
          `/api/v1/translate-brief?target=urdu&text=${encodeURIComponent(text)}`
        );
        if (res.ok) {
          const data = (await res.json()) as { text?: string };
          if (data.text) setUrduText(data.text);
        }
      } catch {
        // Keep original text on network error
      } finally {
        setIsTranslating(false);
      }
    }
  };

  const handleTogglePlay = () => {
    if (isPlaying || isLoadingAudio) {
      stopUrduSpeech();
      setIsLoadingAudio(false);
      setIsPlaying(false);
    } else {
      void speakUrdu(displayedText, {
        onLoading: () => setIsLoadingAudio(true),
        onStart: () => {
          setIsLoadingAudio(false);
          setIsPlaying(true);
        },
        onEnd: () => {
          setIsLoadingAudio(false);
          setIsPlaying(false);
        },
        onError: () => {
          setIsLoadingAudio(false);
          setIsPlaying(false);
        },
      });
    }
  };

  return (
    <div className="rounded-xl border border-[#E5E2D9] bg-[#FFFFFF] p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3.5">
        <div className="flex items-center gap-2">
          <Volume2 strokeWidth={1.75} className="h-4 w-4 text-[#0F6E4F]" aria-hidden="true" />
          <span className="text-sm font-semibold tracking-[-0.01em] text-[#141413]">
            {title}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Roman Urdu <-> Urdu Script Toggle */}
          <div
            role="group"
            aria-label="Script Toggle"
            className="inline-flex rounded-lg border border-[#E5E2D9] bg-[#FAF9F5] p-0.5"
          >
            <button
              type="button"
              onClick={() => void handleToggleScript('roman')}
              className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors ${
                scriptMode === 'roman'
                  ? 'bg-[#FFFFFF] text-[#141413] shadow-[0_1px_2px_rgba(0,0,0,0.04)]'
                  : 'text-[#6B6860] hover:text-[#141413]'
              }`}
            >
              Roman
            </button>
            <button
              type="button"
              onClick={() => void handleToggleScript('urdu')}
              className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors ${
                scriptMode === 'urdu'
                  ? 'bg-[#FFFFFF] text-[#141413] shadow-[0_1px_2px_rgba(0,0,0,0.04)]'
                  : 'text-[#6B6860] hover:text-[#141413]'
              }`}
            >
              اردو
            </button>
          </div>

          <button
            type="button"
            onClick={handleTogglePlay}
            className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-medium transition-colors focus:outline-none ${
              isPlaying
                ? 'bg-[#C81E1E] text-[#FFFFFF] hover:bg-[#C81E1E]/90'
                : 'bg-[#141413] text-[#FFFFFF] hover:bg-[#2A2927]'
            }`}
          >
            {isLoadingAudio ? (
              <>
                <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-[#FFFFFF] border-t-transparent" />
                <span>Audio Tayyar Ho Raha Hai...</span>
              </>
            ) : isPlaying ? (
              <>
                <Square strokeWidth={1.75} className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                <span>Rokein</span>
              </>
            ) : (
              <>
                <Play strokeWidth={1.75} className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                <span>{buttonLabel}</span>
              </>
            )}
          </button>
        </div>
      </div>

      <p
        dir={hasArabicScript ? 'rtl' : 'ltr'}
        className={`rounded-lg border border-[#E5E2D9] bg-[#FAF9F5] px-4 py-3 text-sm sm:text-base text-[#141413] ${
          hasArabicScript ? 'urdu-text' : 'leading-relaxed'
        }`}
      >
        {isTranslating ? 'Urdu mein convert ho raha hai...' : displayedText}
      </p>
    </div>
  );
};

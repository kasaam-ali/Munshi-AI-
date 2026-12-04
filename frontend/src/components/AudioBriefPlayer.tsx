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
  const [isLoading, setIsLoading] = useState(false);
  const hasArabicScript = /[\u0600-\u06FF]/.test(text || '');

  useEffect(() => {
    return () => {
      stopUrduSpeech();
    };
  }, []);

  const handleToggle = () => {
    if (isPlaying || isLoading) {
      stopUrduSpeech();
      setIsLoading(false);
      setIsPlaying(false);
    } else {
      void speakUrdu(text, {
        onLoading: () => setIsLoading(true),
        onStart: () => {
          setIsLoading(false);
          setIsPlaying(true);
        },
        onEnd: () => {
          setIsLoading(false);
          setIsPlaying(false);
        },
        onError: () => {
          setIsLoading(false);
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
        <button
          type="button"
          onClick={handleToggle}
          className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-medium transition-colors focus:outline-none ${
            isPlaying
              ? 'bg-[#C81E1E] text-[#FFFFFF] hover:bg-[#C81E1E]/90'
              : 'bg-[#141413] text-[#FFFFFF] hover:bg-[#2A2927]'
          }`}
        >
          {isLoading ? (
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

      <p
        dir={hasArabicScript ? 'rtl' : 'ltr'}
        className={`rounded-lg border border-[#E5E2D9] bg-[#FAF9F5] px-4 py-3 text-sm sm:text-base text-[#141413] ${
          hasArabicScript ? 'urdu-text' : 'leading-relaxed'
        }`}
      >
        {text}
      </p>
    </div>
  );
};

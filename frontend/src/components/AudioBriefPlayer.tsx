import React, { useEffect, useState } from 'react';
import { Play, Square, Volume2 } from 'lucide-react';
import { speakUrdu, stopUrduSpeech } from '../lib/speech';
import { useLanguage } from '../lib/i18n';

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
  const { t } = useLanguage();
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
    <div className="rounded-2xl border border-[#2B4C7E]/20 bg-[#1E3A5F] p-5 sm:p-6 text-white shadow-[0_12px_32px_-16px_rgba(30,58,95,0.35)]">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#274B7A] border border-white/10">
            <Volume2 strokeWidth={1.75} className="h-4 w-4 text-[#10D475]" aria-hidden="true" />
          </div>
          <div>
            <span className="text-sm font-semibold tracking-[-0.01em] text-white">
              {title}
            </span>
            {isPlaying && (
              <div className="mt-1 flex items-end gap-1 h-3" aria-hidden="true">
                {[0, 120, 240, 80, 180].map((delay, idx) => (
                  <span
                    key={idx}
                    className="w-1 h-3 rounded-full bg-[#10D475] origin-bottom animate-[eqBar_0.8s_ease-in-out_infinite]"
                    style={{ animationDelay: `${delay}ms` }}
                  />
                ))}
              </div>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={handleToggle}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-colors focus:outline-none ${
            isPlaying
              ? 'bg-[#DC2626] text-white hover:bg-[#DC2626]/90'
              : 'bg-[#009B52] text-white hover:bg-[#009B52]/90 shadow-[0_0_20px_-4px_rgba(16,212,117,0.45)]'
          }`}
        >
          {isLoading ? (
            <>
              <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />
              <span>{t.audioPreparing}</span>
            </>
          ) : isPlaying ? (
            <>
              <Square strokeWidth={1.75} className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
              <span>{t.stopBtn}</span>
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
        className={`rounded-xl border border-white/10 bg-[#274B7A]/60 px-4 py-3.5 text-sm sm:text-base text-[#F4F7FB] ${
          hasArabicScript ? 'urdu-text' : 'leading-relaxed'
        }`}
      >
        {text}
      </p>
    </div>
  );
};

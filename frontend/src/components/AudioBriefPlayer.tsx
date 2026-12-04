import React, { useEffect, useState } from 'react';
import { Volume2, Square } from 'lucide-react';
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

  useEffect(() => {
    return () => {
      stopUrduSpeech();
    };
  }, []);

  const handleToggle = () => {
    if (isPlaying) {
      stopUrduSpeech();
      setIsPlaying(false);
    } else {
      void speakUrdu(text, {
        onStart: () => setIsPlaying(true),
        onEnd: () => setIsPlaying(false),
        onError: () => setIsPlaying(false),
      });
    }
  };

  return (
    <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#047857] text-white">
            <Volume2 className="h-4 w-4" aria-hidden="true" />
          </div>
          <span className="text-sm font-bold text-slate-900">{title}</span>
        </div>
        <button
          type="button"
          onClick={handleToggle}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold shadow-sm transition focus:outline-none focus:ring-2 focus:ring-offset-1 ${
            isPlaying
              ? 'bg-[#DC2626] text-white hover:bg-red-700 focus:ring-red-500'
              : 'bg-[#047857] text-white hover:bg-[#065F46] focus:ring-[#047857]'
          }`}
        >
          {isPlaying ? (
            <>
              <Square className="h-4 w-4 fill-current" aria-hidden="true" />
              <span>Rokein</span>
            </>
          ) : (
            <>
              <Volume2 className="h-4 w-4" aria-hidden="true" />
              <span>{buttonLabel}</span>
            </>
          )}
        </button>
      </div>

      <p className="urdu-text rounded-xl bg-white/90 px-4 py-3 text-base sm:text-lg text-slate-800 border border-emerald-100 shadow-inner">
        {text}
      </p>
    </div>
  );
};

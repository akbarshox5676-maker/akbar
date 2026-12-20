import { useEffect, useState } from 'react';
import type { Language } from '../types/chess';

interface SplashIntroProps {
  language: Language;
  durationMs?: number;
  onComplete: () => void;
}

export function SplashIntro({
  language,
  durationMs = 4000,
  onComplete,
}: SplashIntroProps) {
  const isUz = language === 'uz';
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const start = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - start;
      const ratio = Math.min(1, elapsed / durationMs);
      setProgress(ratio * 100);
      if (ratio < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    const doneTimer = window.setTimeout(() => {
      onComplete();
    }, durationMs);

    return () => {
      cancelAnimationFrame(rafId);
      window.clearTimeout(doneTimer);
    };
  }, [durationMs, onComplete]);

  return (
    <div className="fixed inset-0 z-50 bg-[#0b1523] text-white flex flex-col items-center justify-center px-6 select-none overflow-hidden">
      {/* Subtle winter icy radial spotlight behind logo */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 50% 44%, rgba(125, 211, 252, 0.22) 0%, rgba(129, 182, 76, 0.14) 28%, rgba(11, 21, 35, 0.96) 66%)',
        }}
        aria-hidden="true"
      />

      <div className="relative z-10 flex flex-col items-center text-center gap-6 animate-[fadeIn_500ms_ease-out]">
        {/* Chess Logo Mark with Frosted Rim */}
        <div className="relative">
          <div
            className="absolute -inset-5 rounded-[38px] bg-[#7dd3fc]/28 blur-2xl"
            aria-hidden="true"
          />
          <div className="relative p-2.5 rounded-[30px] ice-rim bg-white/10 backdrop-blur-xl">
            <svg
              viewBox="0 0 96 96"
              className="w-24 h-24 sm:w-28 sm:h-28 drop-shadow-[0_14px_32px_rgba(129,182,76,0.38)]"
              aria-label="CrownBoard Chess Logo"
            >
              <rect width="96" height="96" rx="22" fill="#81b64c" />
              <path
                d="M48 18c-6.4 0-11.5 4.8-11.5 11 0 3.7 1.8 7 4.6 9-6.1 3.1-9.2 9.5-7.8 16.1.6 3.3 2.5 6.1 5 8.1-7.6 3.3-12.8 10.3-14.2 17.8h47.8c-1.4-7.5-6.6-14.5-14.2-17.8 2.5-2 4.4-4.8 5-8.1 1.4-6.6-1.7-13-7.8-16.1 2.8-2 4.6-5.3 4.6-9 0-6.2-5.1-11-11.5-11z"
                fill="#192110"
              />
            </svg>
          </div>
        </div>

        <div className="space-y-1.5">
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">
            Crown<span className="text-[#81b64c]">Board</span>
          </h1>
          <p className="text-xs sm:text-sm text-[#a6a9a2]">
            {isUz
              ? 'Shaxmat olamiga xush kelibsiz'
              : 'Online Chess Arena & Tactics'}
          </p>
        </div>

        {/* 4-second loading progress bar */}
        <div className="w-48 sm:w-56 space-y-2 pt-2">
          <div className="h-1.5 w-full rounded-full bg-white/12 overflow-hidden">
            <div
              className="h-full rounded-full bg-[#81b64c] transition-[width] duration-75 ease-linear"
              style={{ width: `${progress}%` }}
            />
          </div>
          <button
            type="button"
            onClick={onComplete}
            className="text-[11px] font-semibold text-white/55 hover:text-white transition-colors cursor-pointer"
          >
            {isUz ? "O'tkazib yuborish →" : 'Continue →'}
          </button>
        </div>
      </div>
    </div>
  );
}

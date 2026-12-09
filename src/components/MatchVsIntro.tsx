import { useEffect } from 'react';
import { Gem } from 'lucide-react';
import type { Language, PlayerProfile } from '../types/chess';
import { CountryFlag } from './CountryFlag';

interface MatchVsIntroProps {
  me: PlayerProfile;
  opponent: PlayerProfile;
  timeControlLabel: string;
  language: Language;
  durationMs?: number;
  onComplete: () => void;
}

export function MatchVsIntro({
  me,
  opponent,
  timeControlLabel,
  language,
  durationMs = 2600,
  onComplete,
}: MatchVsIntroProps) {
  const isUz = language === 'uz';

  useEffect(() => {
    const timer = window.setTimeout(onComplete, durationMs);
    return () => window.clearTimeout(timer);
  }, [durationMs, onComplete]);

  const oppName = opponent.nickname || opponent.name;
  const myName = me.nickname || me.name;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-3 sm:p-6 select-none">
      <div className="relative w-full max-w-[920px] aspect-[16/9] min-h-[340px] rounded-3xl overflow-hidden shadow-2xl border border-white/15 animate-[fadeIn_320ms_ease-out]">
        {/* Left Diagonal Dark Slate Band (Opponent) */}
        <div
          className="absolute inset-0 bg-[#3a3c3b]"
          aria-hidden="true"
        />

        {/* Center Cream Wedge */}
        <div
          className="absolute inset-0 bg-[#ded7c2]"
          style={{
            clipPath: 'polygon(27% 0%, 73% 0%, 58% 100%, 42% 100%)',
          }}
          aria-hidden="true"
        />

        {/* Right Diagonal Steel-Blue Band (Me) */}
        <div
          className="absolute inset-0 bg-[#668ca8]"
          style={{
            clipPath: 'polygon(73% 0%, 100% 0%, 100% 100%, 58% 100%)',
          }}
          aria-hidden="true"
        />

        {/* Top Header Row: Opponent Nickname (Top Left) · Title · My Nickname (Top Right) */}
        <div className="relative z-10 flex items-start justify-between gap-3 px-4 sm:px-7 pt-4 sm:pt-6">
          {/* Top Left: Opponent Nickname */}
          <div className="flex items-center gap-2.5 min-w-0 max-w-[36%]">
            <img
              src={opponent.avatarUrl}
              alt={oppName}
              className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl object-cover ring-2 ring-[#81b64c] shrink-0"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="font-display text-sm sm:text-lg font-bold text-white truncate drop-shadow">
                  {oppName}
                </span>
                {opponent.isPremium && <Gem className="w-3.5 h-3.5 text-[#38bdf8] shrink-0" />}
                <CountryFlag code={opponent.country} label={opponent.countryName} />
              </div>
              <div className="text-[11px] sm:text-xs font-mono-tabular font-semibold text-[#b8deb0]">
                {opponent.rating}
              </div>
            </div>
          </div>

          {/* Center Editorial Match Title */}
          <div className="text-center hidden sm:block pt-1">
            <div className="font-display text-base font-bold tracking-tight text-[#1f1e1a]">
              CrownBoard 1v1
            </div>
            <div className="text-[11px] font-semibold text-[#47443c] font-mono-tabular">
              {timeControlLabel}
            </div>
          </div>

          {/* Top Right: My Nickname */}
          <div className="flex items-center justify-end gap-2.5 min-w-0 max-w-[36%] text-right">
            <div className="min-w-0">
              <div className="flex items-center justify-end gap-1.5">
                <CountryFlag code={me.country} label={me.countryName} />
                {me.isPremium && <Gem className="w-3.5 h-3.5 text-[#38bdf8] shrink-0" />}
                <span className="font-display text-sm sm:text-lg font-bold text-white truncate drop-shadow">
                  {myName}
                </span>
              </div>
              <div className="text-[11px] sm:text-xs font-mono-tabular font-semibold text-white/90">
                {me.rating}
              </div>
            </div>
            <img
              src={me.avatarUrl}
              alt={myName}
              className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl object-cover ring-2 ring-white/80 shrink-0"
            />
          </div>
        </div>

        {/* Center Emblems Row matching the 3-column VS composition */}
        <div className="relative z-10 h-[62%] grid grid-cols-3 items-center px-4 sm:px-10">
          {/* Left: Green Chess Pawn Emblem */}
          <div className="flex items-center justify-center relative">
            <svg
              viewBox="0 0 120 140"
              className="w-20 h-24 sm:w-32 sm:h-36 drop-shadow-[0_10px_24px_rgba(0,0,0,0.45)]"
              aria-hidden="true"
            >
              <circle cx="60" cy="30" r="18" fill="#6f9c3d" />
              <path
                d="M42 48h36l-6 14 14 42H34l14-42-6-14z"
                fill="#5d8931"
              />
              <rect x="26" y="102" width="68" height="16" rx="8" fill="#6f9c3d" />
              <ellipse cx="53" cy="24" rx="5" ry="6" fill="#90bd59" opacity="0.7" />
            </svg>
            <span
              className="absolute -right-2 sm:right-0 font-display text-2xl sm:text-4xl font-black italic text-[#d6382b] drop-shadow"
              aria-hidden="true"
            >
              VS
            </span>
          </div>

          {/* Center: Bold Black Knight Outline Emblem */}
          <div className="flex items-center justify-center">
            <svg
              viewBox="0 0 120 120"
              className="w-24 h-24 sm:w-36 sm:h-36"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M72 95c-18 6-39-2-47-19-8-18-1-40 16-49l5-10 10 5c15-2 30 7 35 22l7 13-11 11-18-6c-4 8-2 17 4 23"
                stroke="#111111"
                strokeWidth="7"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle cx="64" cy="40" r="3.5" fill="#111111" />
            </svg>
          </div>

          {/* Right: Blue Stepped Chess Tile Emblem */}
          <div className="flex items-center justify-center relative">
            <span
              className="absolute -left-2 sm:left-0 font-display text-2xl sm:text-4xl font-black italic text-[#d6382b] drop-shadow"
              aria-hidden="true"
            >
              VS
            </span>
            <svg
              viewBox="0 0 120 120"
              className="w-20 h-20 sm:w-32 sm:h-32 drop-shadow-[0_10px_24px_rgba(0,0,0,0.35)]"
              aria-hidden="true"
            >
              <rect x="10" y="10" width="100" height="100" rx="22" fill="#4672c4" />
              <rect x="28" y="68" width="22" height="22" fill="#82a5e0" />
              <rect x="50" y="48" width="22" height="22" fill="#82a5e0" />
              <rect x="72" y="28" width="22" height="22" fill="#82a5e0" />
            </svg>
          </div>
        </div>

        {/* Bottom Subtle Action */}
        <div className="relative z-10 flex items-center justify-center pb-3">
          <button
            type="button"
            onClick={onComplete}
            className="px-4 py-1.5 rounded-xl bg-black/50 hover:bg-black/70 text-white text-xs font-bold backdrop-blur-md cursor-pointer"
          >
            {isUz ? 'O‘yinni boshlash →' : 'Start Match →'}
          </button>
        </div>
      </div>
    </div>
  );
}

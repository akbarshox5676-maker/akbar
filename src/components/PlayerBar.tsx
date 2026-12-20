import { useState } from 'react';
import type { Color, PieceSymbol } from 'chess.js';
import { Clock } from 'lucide-react';
import type { PlayerProfile } from '../types/chess';
import { ChessPiece } from './ChessPiece';
import { CountryFlag } from './CountryFlag';

interface PlayerBarProps {
  player: PlayerProfile | null;
  color: Color;
  timeTenths: number;
  isActiveTurn: boolean;
  isGameRunning: boolean;
  isThinking?: boolean;
  waitingLabel?: string;
  capturedPieces: PieceSymbol[];
  materialAdvantage: number;
}

function formatClock(tenths: number): string {
  const safe = Math.max(0, tenths);
  const totalSeconds = Math.floor(safe / 10);
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;

  if (safe < 200) {
    const t = safe % 10;
    return `${mins}:${secs.toString().padStart(2, '0')}.${t}`;
  }
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

export function PlayerBar({
  player,
  color,
  timeTenths,
  isActiveTurn,
  isGameRunning,
  isThinking = false,
  waitingLabel,
  capturedPieces,
  materialAdvantage,
}: PlayerBarProps) {
  const [imgError, setImgError] = useState(false);
  const isLowTime = timeTenths < 200 && timeTenths > 0;
  const isFlagged = timeTenths <= 0;
  const capturedColor: Color = color === 'w' ? 'b' : 'w';

  if (!player) {
    return (
      <div className="flex items-center justify-between gap-2 sm:gap-3 py-1.5 px-2.5 sm:py-2 sm:px-3 rounded-2xl ios-glass-subtle w-full">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-black/[0.06] dark:bg-white/[0.08] border border-dashed border-black/20 dark:border-white/20 flex items-center justify-center text-xs font-bold text-[#6e736d] dark:text-[#949a93] shrink-0">
            ?
          </div>
          <div className="min-w-0">
            <div className="text-xs sm:text-sm font-semibold text-[#3c403b] dark:text-[#c7ccc6] truncate">
              {waitingLabel || 'Waiting for opponent...'}
            </div>
            <div className="text-[11px] sm:text-xs text-[#6e736d] dark:text-[#8d948c]">
              {color === 'w' ? 'White seat open' : 'Black seat open'}
            </div>
          </div>
        </div>
        <div className="px-2.5 py-1.5 sm:px-3.5 sm:py-2 rounded-xl ios-glass-subtle font-mono-tabular text-base sm:text-lg font-bold text-[#6e736d] dark:text-[#8d948c] shrink-0">
          {formatClock(timeTenths)}
        </div>
      </div>
    );
  }

  const initials = player.name
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="flex items-center justify-between gap-2 sm:gap-3 py-1.5 px-2.5 sm:py-2 sm:px-3 rounded-2xl ios-glass-subtle w-full">
      {/* Player identity + captured pieces */}
      <div className="flex items-center gap-2 sm:gap-3 min-w-0">
        <div className="relative w-8 h-8 sm:w-10 sm:h-10 rounded-xl overflow-hidden bg-black/10 dark:bg-white/10 border border-white/40 dark:border-white/15 shrink-0">
          {!imgError ? (
            <img
              src={player.avatarUrl}
              alt={`${player.name} avatar`}
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-xs font-semibold">
              {initials}
            </div>
          )}
        </div>

        <div className="min-w-0 flex flex-col justify-center">
          <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
            {player.title && (
              <span className="text-[11px] sm:text-xs font-bold tracking-tight text-[#c43e3e] shrink-0">
                {player.title}
              </span>
            )}
            <span className="text-xs sm:text-sm font-semibold text-[#161816] dark:text-[#f2f4f0] truncate">
              {player.name}
            </span>
            <CountryFlag code={player.country} label={player.countryName} />
            <span className="text-[11px] sm:text-xs font-mono-tabular text-[#5e625d] dark:text-[#9ea49e] shrink-0">
              {player.rating}
            </span>
          </div>

          <div className="flex items-center gap-2 min-h-[20px] mt-0.5">
            {capturedPieces.length > 0 ? (
              <div className="flex items-center -space-x-1.5">
                {capturedPieces.map((piece, index) => (
                  <span key={`${piece}-${index}`} className="w-4 h-4 inline-block">
                    <ChessPiece type={piece} color={capturedColor} />
                  </span>
                ))}
              </div>
            ) : (
              <span className="text-xs text-[#5e625d] dark:text-[#8d948c]">
                {color === 'w' ? 'White' : 'Black'}
                {isActiveTurn && isGameRunning
                  ? isThinking
                    ? ' · Thinking'
                    : ' · To move'
                  : player.connected === false
                  ? ' · Reconnecting'
                  : ''}
              </span>
            )}

            {capturedPieces.length > 0 && materialAdvantage > 0 && (
              <span className="text-xs font-mono-tabular font-semibold text-[#3c403b] dark:text-[#c7ccc6]">
                +{materialAdvantage}
              </span>
            )}

            {capturedPieces.length > 0 && isActiveTurn && isGameRunning && (
              <span className="text-xs text-[#4e7a24] dark:text-[#81b64c] font-medium whitespace-nowrap">
                · {isThinking ? 'Thinking' : 'To move'}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Countdown Clock */}
      <div
        className={`flex items-center gap-1.5 sm:gap-2 px-2.5 py-1.5 sm:px-3.5 sm:py-2 rounded-xl font-mono-tabular text-base sm:text-xl font-bold tracking-tight transition-all duration-150 shrink-0 border ${
          isFlagged
            ? 'bg-[#7f1d1d] text-white border-[#ef4444]/40'
            : isActiveTurn && isGameRunning && isLowTime
            ? 'bg-[#991b1b] text-white border-[#ef4444]/50'
            : isActiveTurn && isGameRunning
            ? 'bg-[#181a18] text-[#f2f4f0] dark:bg-[#f2f4f0] dark:text-[#161816] border-black/15 dark:border-white/30 shadow-sm'
            : 'ios-glass-subtle text-[#686d67] dark:text-[#949a93]'
        }`}
        aria-label={`${player.name} clock ${formatClock(timeTenths)}`}
      >
        <Clock
          className={`w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 ${
            isActiveTurn && isGameRunning
              ? isLowTime || isFlagged
                ? 'text-white'
                : 'text-[#9ea49e] dark:text-[#525651]'
              : 'text-[#7c817b] dark:text-[#6e736d]'
          }`}
        />
        <span>{formatClock(timeTenths)}</span>
      </div>
    </div>
  );
}

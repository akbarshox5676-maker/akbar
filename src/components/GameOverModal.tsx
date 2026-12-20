import { Activity, RotateCcw, Trophy } from 'lucide-react';
import type { GameMode, GameResult, Language } from '../types/chess';

interface GameOverModalProps {
  result: GameResult | null;
  openingName: string;
  totalMoves: number;
  gameMode: GameMode;
  rematchCount?: number;
  eloDelta?: number;
  newRating?: number;
  language?: Language;
  onPlayAgain: () => void;
  onRematch?: () => void;
  onReviewBoard: () => void;
  onAnalyzeGame?: () => void;
}

export function GameOverModal({
  result,
  openingName,
  totalMoves,
  gameMode,
  rematchCount = 0,
  eloDelta,
  newRating,
  language = 'en',
  onPlayAgain,
  onRematch,
  onReviewBoard,
  onAnalyzeGame,
}: GameOverModalProps) {
  if (!result) return null;
  const isUz = language === 'uz';

  const title =
    result.winner === 'w'
      ? isUz
        ? 'Oqlar g‘alaba qozondi'
        : 'White Wins'
      : result.winner === 'b'
      ? isUz
        ? 'Qoralar g‘alaba qozondi'
        : 'Black Wins'
      : isUz
      ? 'Durang'
      : 'Game Drawn';

  return (
    <div
      className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onReviewBoard}
    >
      <div
        className="w-full max-w-sm ios-glass rounded-3xl overflow-hidden text-[#161816] dark:text-[#f2f4f0]"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="game-over-title"
      >
        <div className="p-6 text-center space-y-3">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-[#81b64c]/20 border border-[#81b64c]/40 flex items-center justify-center text-[#4e7a24] dark:text-[#81b64c]">
            <Trophy className="w-6 h-6" />
          </div>
          <div>
            <h2 id="game-over-title" className="text-xl font-bold">
              {title}
            </h2>
            <p className="text-sm text-[#4a4e49] dark:text-[#b8beb7] mt-1">{result.summary}</p>
          </div>

          {typeof eloDelta === 'number' && typeof newRating === 'number' && eloDelta !== 0 && (
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl ios-glass-subtle text-xs font-mono-tabular font-bold">
              <span>{isUz ? 'Reyting:' : 'Rating:'}</span>
              <span>{newRating}</span>
              <span
                className={
                  eloDelta > 0
                    ? 'text-[#4e7a24] dark:text-[#92d156]'
                    : 'text-[#b91c1c] dark:text-[#f87171]'
                }
              >
                ({eloDelta > 0 ? `+${eloDelta}` : eloDelta})
              </span>
            </div>
          )}

          <div className="pt-2 border-t border-black/[0.08] dark:border-white/[0.08] flex items-center justify-center gap-2 text-xs text-[#5e625d] dark:text-[#949a93]">
            <span className="truncate">{openingName}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular shrink-0">
              {Math.ceil(totalMoves / 2)} {isUz ? 'yurish' : 'moves'}
            </span>
          </div>
        </div>

        <div className="px-5 py-4 bg-white/35 dark:bg-black/25 border-t border-black/[0.08] dark:border-white/[0.08] space-y-2.5">
          {onAnalyzeGame && totalMoves > 0 && (
            <button
              type="button"
              onClick={() => {
                onReviewBoard();
                onAnalyzeGame();
              }}
              className="w-full px-4 py-2.5 text-xs font-bold text-[#141a0d] bg-[#81b64c]/25 hover:bg-[#81b64c]/40 border border-[#81b64c]/50 text-[#315214] dark:text-[#b2eb79] rounded-xl transition-colors cursor-pointer whitespace-nowrap inline-flex items-center justify-center gap-1.5"
            >
              <Activity className="w-3.5 h-3.5" />
              <span>{isUz ? 'O‘yin Tahlili (Game Review)' : 'Analyze Game'}</span>
            </button>
          )}

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onReviewBoard}
              className="flex-1 px-4 py-2.5 text-xs font-semibold ios-glass-subtle hover:bg-white/70 dark:hover:bg-white/[0.12] rounded-xl transition-colors cursor-pointer whitespace-nowrap"
            >
              {isUz ? 'Taxtani ko‘rish' : 'Review Board'}
            </button>
            {gameMode === 'online' && onRematch ? (
              <button
                type="button"
                onClick={onRematch}
                className="flex-1 px-4 py-2.5 text-xs font-bold text-[#141a0d] bg-[#81b64c] hover:bg-[#95c75f] rounded-xl transition-colors cursor-pointer whitespace-nowrap inline-flex items-center justify-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>
                  {rematchCount > 0
                    ? isUz
                      ? 'Revansh qabul'
                      : 'Accept Rematch'
                    : isUz
                    ? 'Revansh'
                    : 'Rematch'}
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onPlayAgain}
                className="flex-1 px-4 py-2.5 text-xs font-bold text-[#141a0d] bg-[#81b64c] hover:bg-[#95c75f] rounded-xl transition-colors cursor-pointer whitespace-nowrap"
              >
                {isUz ? 'Yana o‘ynash' : 'Play Again'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

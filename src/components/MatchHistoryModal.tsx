import { Activity, History, Trash2, X } from 'lucide-react';
import type { Language, SavedGameRecord } from '../types/chess';

interface MatchHistoryModalProps {
  isOpen: boolean;
  games: SavedGameRecord[];
  language: Language;
  onClose: () => void;
  onReviewGame: (game: SavedGameRecord) => void;
  onDeleteGame: (gameId: string) => void;
}

export function MatchHistoryModal({
  isOpen,
  games,
  language,
  onClose,
  onReviewGame,
  onDeleteGame,
}: MatchHistoryModalProps) {
  if (!isOpen) return null;
  const isUz = language === 'uz';

  const formatDate = (iso: string) => {
    try {
      const d = new Date(iso);
      return d.toLocaleDateString(isUz ? 'uz-UZ' : 'en-US', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return '';
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[86vh] ios-glass rounded-3xl overflow-hidden flex flex-col text-[#161816] dark:text-[#f2f4f0]"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        <div className="px-5 py-4 border-b border-black/[0.08] dark:border-white/[0.08] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#81b64c]/20 text-[#4e7a24] dark:text-[#81b64c] flex items-center justify-center">
              <History className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold">
                {isUz ? 'O‘yinlar Arxivi' : 'Match Archive'}
              </h2>
              <p className="text-xs text-[#5e625d] dark:text-[#9ea49e] font-mono-tabular">
                {games.length} {isUz ? 'ta saqlangan partiya' : 'saved matches'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl hover:bg-black/[0.06] dark:hover:bg-white/[0.1] cursor-pointer"
            aria-label="Close archive"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 overflow-y-auto chess-scroll space-y-2.5 flex-1">
          {games.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#5e625d] dark:text-[#9ea49e] ios-glass-subtle rounded-2xl">
              {isUz
                ? 'Hali tugallangan partiyalar yo‘q. Bot yoki onlayn o‘ynaganingizda barcha partiyalar shu yerda saqlanadi.'
                : 'No finished matches archived yet. Complete a Bot or Online game to review it here.'}
            </div>
          ) : (
            games.map((g) => {
              const resultColor =
                g.result === 'win'
                  ? 'text-[#4e7a24] dark:text-[#92d156]'
                  : g.result === 'loss'
                  ? 'text-[#b91c1c] dark:text-[#f87171]'
                  : 'text-[#5e625d] dark:text-[#cbd5e1]';
              const resultText =
                g.result === 'win'
                  ? isUz
                    ? 'G‘alaba'
                    : 'Win'
                  : g.result === 'loss'
                  ? isUz
                    ? 'Mag‘lubiyat'
                    : 'Loss'
                  : isUz
                  ? 'Durang'
                  : 'Draw';

              return (
                <div
                  key={g.id}
                  className="p-3.5 rounded-2xl ios-glass-subtle flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className={`text-xs font-bold ${resultColor}`}>{resultText}</span>
                      <span className="text-xs font-bold truncate">
                        vs {g.opponentName} ({g.opponentRating})
                      </span>
                      {g.eloDelta !== 0 && (
                        <span
                          className={`text-[11px] font-mono-tabular font-bold ${
                            g.eloDelta > 0
                              ? 'text-[#4e7a24] dark:text-[#92d156]'
                              : 'text-[#b91c1c] dark:text-[#f87171]'
                          }`}
                        >
                          {g.eloDelta > 0 ? `+${g.eloDelta}` : g.eloDelta}
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-[#5e625d] dark:text-[#9ea49e] truncate">
                      {g.opening} · {Math.ceil(g.moveCount / 2)}{' '}
                      {isUz ? 'yurish' : 'moves'} · {g.reason} · {formatDate(g.createdAt)}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onReviewGame(g)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#81b64c] hover:bg-[#95c75f] text-[#141a0d] text-xs font-bold cursor-pointer whitespace-nowrap"
                    >
                      <Activity className="w-3.5 h-3.5" />
                      <span>{isUz ? 'Tahlil' : 'Review'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteGame(g.id)}
                      className="p-2 rounded-xl ios-glass-subtle hover:bg-[#dc2626]/18 text-[#5e625d] hover:text-[#dc2626] dark:text-[#9ea49e] dark:hover:text-[#f87171] cursor-pointer"
                      aria-label="Delete saved game"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}

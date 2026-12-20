import { Check, Gift, Snowflake, X } from 'lucide-react';
import type { DailyMissionState, Language } from '../types/chess';

interface DailyMissionsModalProps {
  isOpen: boolean;
  missions: DailyMissionState;
  language: Language;
  onClose: () => void;
  onClaimReward: (missionId: string, coins: number) => void;
}

interface MissionDef {
  id: string;
  title: string;
  titleUz: string;
  target: number;
  rewardCoins: number;
  getProgress: (m: DailyMissionState) => number;
}

const DAILY_MISSION_DEFS: MissionDef[] = [
  {
    id: 'solve_2_puzzles',
    title: 'Solve 2 tactical puzzles',
    titleUz: '2 ta taktik masala yechish',
    target: 2,
    rewardCoins: 40,
    getProgress: (m) => m.puzzlesSolved,
  },
  {
    id: 'play_1_match',
    title: 'Finish 1 chess match',
    titleUz: '1 ta shaxmat partiyasini yakunlash',
    target: 1,
    rewardCoins: 50,
    getProgress: (m) => m.matchesPlayed,
  },
  {
    id: 'win_1_match',
    title: 'Win 1 match against any opponent',
    titleUz: 'Istalgan raqib ustidan 1 ta g‘alaba',
    target: 1,
    rewardCoins: 80,
    getProgress: (m) => m.matchesWon,
  },
  {
    id: 'play_puzzle_rush',
    title: 'Complete a Puzzle Rush run',
    titleUz: '1 marta Tezkor Masala Poygasida qatnashish',
    target: 1,
    rewardCoins: 60,
    getProgress: (m) => m.rushPlayed,
  },
];

export function DailyMissionsModal({
  isOpen,
  missions,
  language,
  onClose,
  onClaimReward,
}: DailyMissionsModalProps) {
  if (!isOpen) return null;
  const isUz = language === 'uz';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label="Daily Winter Missions"
    >
      <div className="w-full max-w-[540px] max-h-[90vh] overflow-y-auto chess-scroll rounded-3xl ios-glass p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-[#38bdf8]/20 text-[#0284c7] dark:text-[#7dd3fc] flex items-center justify-center">
              <Gift className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold">
                {isUz ? 'Kunlik Qishki Missiyalar' : 'Daily Winter Missions'}
              </h2>
              <p className="text-xs text-[#5e625d] dark:text-[#9cb1c7]">
                {missions.dateKey} ·{' '}
                <span className="font-mono-tabular font-semibold text-[#0284c7] dark:text-[#7dd3fc]">
                  {missions.frostCoins} {isUz ? 'Muz tanga' : 'Frost Coins'}
                </span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl ios-glass-subtle hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
            aria-label="Close Daily Missions"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-3">
          {DAILY_MISSION_DEFS.map((def) => {
            const current = Math.min(def.target, def.getProgress(missions));
            const pct = Math.round((current / def.target) * 100);
            const completed = current >= def.target;
            const claimed = missions.claimedIds.includes(def.id);

            return (
              <div
                key={def.id}
                className="rounded-2xl ios-glass-subtle p-4 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-sm font-semibold">
                      {isUz ? def.titleUz : def.title}
                    </div>
                    <div className="text-xs text-[#5e625d] dark:text-[#9cb1c7] font-mono-tabular flex items-center gap-1.5 mt-0.5">
                      <span>
                        {current}/{def.target}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 text-[#0284c7] dark:text-[#7dd3fc]">
                        <Snowflake className="w-3 h-3" />+{def.rewardCoins}
                      </span>
                    </div>
                  </div>

                  {claimed ? (
                    <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-black/[0.06] dark:bg-white/[0.08] text-xs font-semibold text-[#5e625d] dark:text-[#9cb1c7] shrink-0">
                      <Check className="w-3.5 h-3.5 text-[#81b64c]" />
                      <span>{isUz ? 'Olindi' : 'Claimed'}</span>
                    </span>
                  ) : completed ? (
                    <button
                      type="button"
                      onClick={() => onClaimReward(def.id, def.rewardCoins)}
                      className="px-3.5 py-1.5 rounded-xl bg-[#81b64c] hover:bg-[#95c75f] text-[#141a0d] text-xs font-bold cursor-pointer shrink-0 whitespace-nowrap"
                    >
                      {isUz ? 'Sovg‘ani olish' : 'Claim'}
                    </button>
                  ) : (
                    <span className="text-xs font-mono-tabular text-[#5e625d] dark:text-[#9cb1c7] shrink-0">
                      {pct}%
                    </span>
                  )}
                </div>

                <div className="h-2 rounded-full bg-black/[0.08] dark:bg-white/[0.08] overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      completed ? 'bg-[#81b64c]' : 'bg-[#38bdf8]'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

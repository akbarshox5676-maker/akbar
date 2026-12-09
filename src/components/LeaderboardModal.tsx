import { useEffect, useMemo, useState } from 'react';
import { Crown, Gem, Medal, Trophy, X } from 'lucide-react';
import { fetchFirestoreLeaderboard } from '../firebase';
import type { Language, LeaderboardEntry, PlayerProfile } from '../types/chess';
import { CountryFlag } from './CountryFlag';

interface LeaderboardModalProps {
  isOpen: boolean;
  language: Language;
  currentUser: PlayerProfile;
  clientId: string;
  onClose: () => void;
}

type RatingTab = 'rapid' | 'blitz' | 'bullet';

export function LeaderboardModal({
  isOpen,
  language,
  currentUser,
  clientId,
  onClose,
}: LeaderboardModalProps) {
  const isUz = language === 'uz';
  const [tab, setTab] = useState<RatingTab>('rapid');
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(false);

  const selfUid = currentUser.uid || clientId;
  const selfName = currentUser.nickname || currentUser.name;

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    setLoading(true);

    const rapid = currentUser.rating || 1500;
    const syncPayload = {
      uid: selfUid,
      name: selfName,
      rating: rapid,
      blitzRating: Math.max(400, rapid - 120),
      bulletRating: Math.max(400, rapid - 210),
      wins: 12,
      country: currentUser.country,
      countryName: currentUser.countryName,
      avatarUrl: currentUser.avatarUrl,
      isPremium: Boolean(currentUser.isPremium),
    };

    Promise.all([
      fetch('/api/leaderboard/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(syncPayload),
      })
        .then((r) => (r.ok ? r.json() : { entries: [] }))
        .catch(() => ({ entries: [] })),
      fetchFirestoreLeaderboard().catch(() => []),
    ])
      .then(([apiRes, fbEntries]: [{ entries?: LeaderboardEntry[] }, LeaderboardEntry[]]) => {
        if (!active) return;
        const map = new Map<string, LeaderboardEntry>();
        for (const item of apiRes.entries ?? []) {
          map.set(item.uid, item);
        }
        for (const item of fbEntries) {
          map.set(item.uid, item);
        }
        if (!map.has(selfUid)) {
          map.set(selfUid, syncPayload);
        }
        setEntries(Array.from(map.values()));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [
    currentUser.avatarUrl,
    currentUser.country,
    currentUser.countryName,
    currentUser.isPremium,
    currentUser.rating,
    isOpen,
    selfName,
    selfUid,
  ]);

  const sortedEntries = useMemo(() => {
    const scoreOf = (e: LeaderboardEntry) =>
      tab === 'blitz' ? e.blitzRating : tab === 'bullet' ? e.bulletRating : e.rating;
    return [...entries].sort((a, b) => scoreOf(b) - scoreOf(a));
  }, [entries, tab]);

  if (!isOpen) return null;

  const myRank = sortedEntries.findIndex((e) => e.uid === selfUid) + 1;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl ios-glass rounded-3xl overflow-hidden text-[#161816] dark:text-[#f2f4f0] max-h-[88vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        <div className="px-5 py-4 border-b border-black/[0.07] dark:border-white/[0.08] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#eab308]/20 text-[#b45309] dark:text-[#facc15] flex items-center justify-center">
              <Trophy className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold">
                {isUz ? 'Shaxmat Reyting Jadvali' : 'Chess Leaderboard'}
              </h2>
              <p className="text-xs text-[#5e625d] dark:text-[#9ea49e]">
                {myRank > 0
                  ? isUz
                    ? `Sizning o‘rningiz: #${myRank}`
                    : `Your current rank: #${myRank}`
                  : isUz
                  ? 'Top klub o‘yinchilari va grossmeysterlar'
                  : 'Top rated club players & grandmasters'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-[#5e625d] dark:text-[#949a93] hover:bg-black/[0.06] dark:hover:bg-white/[0.08] cursor-pointer"
            aria-label="Close leaderboard"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-5 pt-3 shrink-0">
          <div className="grid grid-cols-3 p-1 rounded-xl ios-glass-subtle">
            {([
              { id: 'rapid', label: 'Rapid' },
              { id: 'blitz', label: 'Blitz' },
              { id: 'bullet', label: 'Bullet' },
            ] as const).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  tab === item.id
                    ? 'bg-[#81b64c] text-[#141a0d]'
                    : 'text-[#444843] dark:text-[#b4bab3]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <div className="p-5 overflow-y-auto chess-scroll space-y-2">
          {loading && entries.length === 0 ? (
            <div className="py-10 text-center text-xs text-[#5e625d] dark:text-[#9ea49e]">
              {isUz ? 'Reyting yuklanmoqda...' : 'Loading leaderboard...'}
            </div>
          ) : (
            sortedEntries.map((entry, idx) => {
              const rank = idx + 1;
              const isMe = entry.uid === selfUid;
              const score =
                tab === 'blitz'
                  ? entry.blitzRating
                  : tab === 'bullet'
                  ? entry.bulletRating
                  : entry.rating;

              return (
                <div
                  key={entry.uid}
                  className={`px-3.5 py-2.5 rounded-2xl flex items-center justify-between gap-3 border ${
                    isMe
                      ? 'bg-[#81b64c]/18 border-[#81b64c]/60'
                      : 'ios-glass-subtle border-transparent'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-7 text-center font-mono-tabular text-sm font-extrabold shrink-0">
                      {rank === 1 ? (
                        <Crown className="w-5 h-5 text-[#eab308] mx-auto" />
                      ) : rank <= 3 ? (
                        <Medal
                          className={`w-4 h-4 mx-auto ${
                            rank === 2 ? 'text-[#94a3b8]' : 'text-[#d97706]'
                          }`}
                        />
                      ) : (
                        <span className="text-[#5e625d] dark:text-[#9ea49e]">#{rank}</span>
                      )}
                    </div>

                    <img
                      src={entry.avatarUrl}
                      alt={entry.name}
                      className="w-9 h-9 rounded-xl object-cover border border-white/25 shrink-0"
                    />

                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 min-w-0">
                        {entry.title && (
                          <span className="text-[11px] font-bold text-[#c43e3e] shrink-0">
                            {entry.title}
                          </span>
                        )}
                        <span className="text-sm font-bold truncate">{entry.name}</span>
                        {entry.isPremium && (
                          <Gem className="w-3.5 h-3.5 text-[#38bdf8] shrink-0" />
                        )}
                        <CountryFlag code={entry.country} label={entry.countryName} />
                      </div>
                      <div className="text-[11px] text-[#5e625d] dark:text-[#9ea49e] font-mono-tabular">
                        {entry.wins} {isUz ? 'g‘alaba' : 'wins'} · {entry.countryName}
                      </div>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <div className="font-display text-base font-extrabold font-mono-tabular">
                      {score}
                    </div>
                    <div className="text-[10px] text-[#5e625d] dark:text-[#9ea49e] uppercase">
                      {tab}
                    </div>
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

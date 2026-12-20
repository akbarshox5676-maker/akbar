import { useEffect, useState } from 'react';
import { Clock, Swords, Trophy, Users, X } from 'lucide-react';
import type {
  Language,
  PlayerProfile,
  TimeControlId,
  TournamentItem,
} from '../types/chess';
import { CountryFlag } from './CountryFlag';

interface TournamentsModalProps {
  isOpen: boolean;
  player: PlayerProfile;
  language: Language;
  isOffline: boolean;
  onClose: () => void;
  onJoinedTournament: (tournament: TournamentItem) => void;
  onPlayTournamentMatch: (timeControlId: TimeControlId) => void;
}

const FALLBACK_TOURNAMENTS: TournamentItem[] = [
  {
    id: 'arena_samarkand_blitz',
    title: 'Samarkand Blitz Arena',
    titleUz: 'Samarqand Blits Arenasi',
    timeControlId: 'blitz_3',
    formatLabel: '3+0 Blitz',
    durationMinutes: 60,
    playersCount: 148,
    startsInLabel: 'Live now',
    startsInLabelUz: 'Jonli davom etmoqda',
    prizeLabel: 'Diamond Badge + 250 XP',
    joined: false,
    standings: [
      { name: 'NordicKing', score: 26, rating: 2640, country: 'NO' },
      { name: 'TashkentBlitz', score: 22, rating: 2490, country: 'UZ' },
      { name: 'PragueKnight', score: 19, rating: 2375, country: 'CZ' },
    ],
  },
  {
    id: 'arena_imperial_bullet',
    title: 'Roman Bullet Sprint',
    titleUz: 'Rim Bullet Turniri',
    timeControlId: 'bullet_1',
    formatLabel: '1+0 Bullet',
    durationMinutes: 45,
    playersCount: 94,
    startsInLabel: 'Starts in 12m',
    startsInLabelUz: '12 daqiqadan so‘ng',
    prizeLabel: 'Speed Crown Trophy',
    joined: false,
    standings: [
      { name: 'HyperBulletUZ', score: 31, rating: 2520, country: 'UZ' },
      { name: 'ParisGambit', score: 27, rating: 2410, country: 'FR' },
    ],
  },
];

export function TournamentsModal({
  isOpen,
  player,
  language,
  isOffline,
  onClose,
  onJoinedTournament,
  onPlayTournamentMatch,
}: TournamentsModalProps) {
  const isUz = language === 'uz';
  const [tournaments, setTournaments] = useState<TournamentItem[]>(FALLBACK_TOURNAMENTS);
  const [joiningId, setJoiningId] = useState<string | null>(null);

  const userKey = player.uid || player.nickname || player.name || 'guest';

  useEffect(() => {
    if (!isOpen || isOffline) return;
    let active = true;
    fetch(`/api/tournaments?userId=${encodeURIComponent(userKey)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { tournaments?: TournamentItem[] } | null) => {
        if (active && data?.tournaments?.length) {
          setTournaments(data.tournaments);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [isOpen, isOffline, userKey]);

  if (!isOpen) return null;

  const handleJoin = async (item: TournamentItem) => {
    setJoiningId(item.id);
    try {
      if (!isOffline) {
        const resp = await fetch(`/api/tournaments/${item.id}/join`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            userId: userKey,
            name: player.nickname || player.name || 'Player',
            rating: player.rating || 1500,
            country: player.country || 'UZ',
          }),
        });
        if (resp.ok) {
          const data = (await resp.json()) as { tournaments?: TournamentItem[] };
          if (data.tournaments?.length) {
            setTournaments(data.tournaments);
          }
        }
      } else {
        setTournaments((prev) =>
          prev.map((t) =>
            t.id === item.id ? { ...t, joined: true, playersCount: t.playersCount + 1 } : t
          )
        );
      }
      onJoinedTournament(item);
    } finally {
      setJoiningId(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[88vh] ios-glass rounded-3xl overflow-hidden flex flex-col text-[#161816] dark:text-[#f2f4f0]"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        <div className="px-5 py-4 border-b border-black/[0.08] dark:border-white/[0.08] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#eab308]/20 text-[#b45309] dark:text-[#facc15] flex items-center justify-center">
              <Trophy className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold">
                {isUz ? 'Arena Turnirlari' : 'Arena Tournaments'}
              </h2>
              <p className="text-xs text-[#5e625d] dark:text-[#9ea49e]">
                {isUz
                  ? 'Blitz, Bullet va Rapid musobaqalarida qatnashing'
                  : 'Join live Blitz, Bullet & Rapid arenas and compete for crowns'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl hover:bg-black/[0.06] dark:hover:bg-white/[0.1] cursor-pointer"
            aria-label="Close tournaments"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-3.5 overflow-y-auto chess-scroll flex-1">
          {tournaments.map((t) => (
            <div
              key={t.id}
              className="p-4 rounded-2xl ios-glass-subtle space-y-3 border border-black/[0.06] dark:border-white/[0.08]"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-sm font-bold">{isUz ? t.titleUz : t.title}</h3>
                    <span className="text-[11px] font-mono-tabular font-semibold text-[#4e7a24] dark:text-[#92d156]">
                      {t.formatLabel}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#5e625d] dark:text-[#9ea49e]">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      {isUz ? t.startsInLabelUz : t.startsInLabel}
                    </span>
                    <span className="inline-flex items-center gap-1 font-mono-tabular">
                      <Users className="w-3.5 h-3.5" />
                      {t.playersCount}
                    </span>
                    <span>{t.prizeLabel}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {t.joined ? (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onPlayTournamentMatch(t.timeControlId);
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#81b64c] hover:bg-[#95c75f] text-[#141a0d] text-xs font-bold cursor-pointer whitespace-nowrap"
                    >
                      <Swords className="w-3.5 h-3.5" />
                      <span>{isUz ? 'Arena o‘yini' : 'Play Arena'}</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={joiningId === t.id}
                      onClick={() => handleJoin(t)}
                      className="px-4 py-2 rounded-xl bg-[#81b64c] hover:bg-[#95c75f] disabled:opacity-50 text-[#141a0d] text-xs font-bold cursor-pointer whitespace-nowrap"
                    >
                      {joiningId === t.id
                        ? isUz
                          ? 'Ulanmoqda...'
                          : 'Joining...'
                        : isUz
                        ? 'Qo‘shilish'
                        : 'Join Arena'}
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2 border-t border-black/[0.06] dark:border-white/[0.07]">
                {t.standings.slice(0, 3).map((s, idx) => (
                  <div
                    key={`${t.id}-${s.name}`}
                    className="px-2.5 py-1.5 rounded-xl bg-black/[0.04] dark:bg-white/[0.05] flex items-center justify-between gap-2 text-[11px]"
                  >
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="font-mono-tabular font-bold text-[#5e625d] dark:text-[#9ea49e]">
                        #{idx + 1}
                      </span>
                      <CountryFlag code={s.country} label={s.country} />
                      <span className="font-semibold truncate">{s.name}</span>
                    </div>
                    <span className="font-mono-tabular font-bold text-[#4e7a24] dark:text-[#92d156]">
                      {s.score} pt
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

import { useState } from 'react';
import type { Color } from 'chess.js';
import {
  Bot,
  Check,
  ChevronRight,
  Clock,
  Flame,
  GraduationCap,
  Link2,
  Puzzle,
  Star,
  Swords,
  Tv,
  UserPlus,
  Users,
  WifiOff,
  X,
  Zap,
} from 'lucide-react';
import { SOCIAL_FRIENDS, type SocialFriend } from '../data/chessContent';
import type {
  BoardThemeId,
  BotDifficulty,
  Language,
  NavSection,
  PieceStyleId,
  PlayerProfile,
  TimeControlId,
} from '../types/chess';
import { BoardThemePicker } from './BoardThemePicker';
import { CountryFlag } from './CountryFlag';
import { PieceStylePicker } from './PieceStylePicker';

interface PlayMenuHubProps {
  language: Language;
  player: PlayerProfile;
  isOffline: boolean;
  wsConnected: boolean;
  boardTheme: BoardThemeId;
  pieceStyle: PieceStyleId;
  defaultDifficulty: BotDifficulty;
  defaultTimeControl: TimeControlId;
  activeRoomCode?: string | null;
  onSelectBoardTheme: (theme: BoardThemeId) => void;
  onSelectPieceStyle: (styleId: PieceStyleId) => void;
  onStartBotMatch: (cfg: {
    difficulty: BotDifficulty;
    timeControlId: TimeControlId;
    playerColor: Color;
  }) => void;
  onStartLocalMatch: (timeControlId: TimeControlId) => void;
  onChallengeFriend: (friend: SocialFriend) => void;
  onCreateInviteRoom: () => void;
  onJoinOnlineRoom: (code: string) => void;
  onOpenOnlineModal: () => void;
  onNavigateSection: (section: NavSection) => void;
}

export function PlayMenuHub({
  language,
  player,
  isOffline,
  wsConnected,
  boardTheme,
  pieceStyle,
  defaultDifficulty,
  defaultTimeControl,
  activeRoomCode = null,
  onSelectBoardTheme,
  onSelectPieceStyle,
  onStartBotMatch,
  onStartLocalMatch,
  onChallengeFriend,
  onCreateInviteRoom,
  onJoinOnlineRoom,
  onOpenOnlineModal,
  onNavigateSection,
}: PlayMenuHubProps) {
  const isUz = language === 'uz';
  const [showRecommended, setShowRecommended] = useState(true);
  const [quickPlayOpen, setQuickPlayOpen] = useState(false);
  const [joinCode, setJoinCode] = useState('');
  const [copiedInvite, setCopiedInvite] = useState(false);

  const handleCopyInvite = () => {
    if (!activeRoomCode) return;
    const url = new URL(window.location.href);
    url.searchParams.set('room', activeRoomCode);
    navigator.clipboard?.writeText(url.toString()).catch(() => {});
    setCopiedInvite(true);
    window.setTimeout(() => setCopiedInvite(false), 1800);
  };

  const rapidRating = player.rating || 1500;
  const blitzRating = Math.max(400, rapidRating - 120);
  const bulletRating = Math.max(400, rapidRating - 210);
  const puzzleRating = rapidRating + 145;

  const recommendedOpponent = SOCIAL_FRIENDS[0];

  const handlePrimaryPlayClick = () => {
    if (isOffline) {
      onStartBotMatch({
        difficulty: defaultDifficulty,
        timeControlId: defaultTimeControl,
        playerColor: 'w',
      });
      return;
    }
    setQuickPlayOpen((o) => !o);
  };

  return (
    <div className="max-w-[1040px] mx-auto space-y-5 pb-20">
      {/* Offline notice if offline */}
      {isOffline && (
        <div className="px-4 py-2.5 rounded-2xl bg-[#f59e0b]/18 border border-[#f59e0b]/40 flex items-center justify-between gap-3 text-xs font-semibold text-[#92400e] dark:text-[#fcd34d]">
          <div className="flex items-center gap-2">
            <WifiOff className="w-4 h-4 shrink-0" />
            <span>
              {isUz
                ? 'Oflayn rejim · Hozircha Bot bilan o‘ynashingiz mumkin'
                : 'Offline mode · Play vs Bot is ready'}
            </span>
          </div>
          <button
            type="button"
            onClick={() =>
              onStartBotMatch({
                difficulty: defaultDifficulty,
                timeControlId: defaultTimeControl,
                playerColor: 'w',
              })
            }
            className="px-3 py-1 rounded-lg bg-[#81b64c] text-[#141a0d] font-bold cursor-pointer"
          >
            {isUz ? 'Botga kirish' : 'Play Bot'}
          </button>
        </div>
      )}

      {/* Featured Horizontal Carousel Cards (Learn + Daily Puzzle + Watch Live) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        {/* Card 1: Learn */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#2a2735] via-[#26252b] to-[#1e1d20] text-white p-4 flex flex-col justify-between min-h-[146px] border border-white/10 shadow-md">
          <div
            className="absolute -right-6 -bottom-6 w-36 h-36 rounded-2xl rotate-12 bg-[#6d4aff]/25 border border-[#8b6eff]/30 flex items-center justify-center pointer-events-none"
            aria-hidden="true"
          >
            <GraduationCap className="w-14 h-14 text-[#b39dff]/70" />
          </div>

          <div className="relative z-10 space-y-1">
            <div className="flex items-center gap-2">
              <GraduationCap className="w-5 h-5 text-[#38bdf8]" />
              <span className="font-display text-lg font-bold">
                {isUz ? "O'rganish" : 'Learn'}
              </span>
            </div>
            <p className="text-xs text-white/75 font-medium">
              {isUz ? 'Rokirovka va Markaz nazorati' : 'Prevent Castling & Center Control'}
            </p>
          </div>

          <div className="relative z-10 pt-3">
            <button
              type="button"
              onClick={() => onNavigateSection('learn')}
              className="px-4 py-2 rounded-xl bg-[#81b64c] hover:bg-[#95c75f] text-white text-xs font-bold shadow-sm transition-colors cursor-pointer"
            >
              {isUz ? 'Keyingi dars' : 'Next Lesson'}
            </button>
          </div>
        </div>

        {/* Card 2: Daily Puzzle */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#282b24] via-[#252622] to-[#1e1e1c] text-white p-4 flex flex-col justify-between min-h-[146px] border border-white/10 shadow-md">
          <div
            className="absolute -right-5 -bottom-5 w-32 h-32 rounded-2xl -rotate-6 bg-[#81b64c]/20 border border-[#81b64c]/30 flex items-center justify-center pointer-events-none"
            aria-hidden="true"
          >
            <Puzzle className="w-12 h-12 text-[#81b64c]/70" />
          </div>

          <div className="relative z-10 space-y-1">
            <div className="flex items-center gap-2">
              <Puzzle className="w-5 h-5 text-[#81b64c]" />
              <span className="font-display text-lg font-bold">
                {isUz ? 'Kunlik Masala' : 'Daily Puzzle'}
              </span>
            </div>
            <p className="text-xs text-white/75 font-medium font-mono-tabular">
              {isUz ? '14,280 o‘yinchi yechdi' : 'Solved by 14,280 players'}
            </p>
          </div>

          <div className="relative z-10 pt-3">
            <button
              type="button"
              onClick={() => onNavigateSection('puzzles')}
              className="px-4 py-2 rounded-xl bg-[#81b64c] hover:bg-[#95c75f] text-white text-xs font-bold shadow-sm transition-colors cursor-pointer"
            >
              {isUz ? 'Masalani yechish' : 'Solve Puzzle'}
            </button>
          </div>
        </div>

        {/* Card 3: Watch Live Video */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#2d2324] via-[#262323] to-[#1d1c1b] text-white p-4 flex flex-col justify-between min-h-[146px] border border-white/10 shadow-md">
          <div
            className="absolute -right-5 -bottom-5 w-32 h-32 rounded-2xl rotate-6 bg-[#ef4444]/18 border border-[#ef4444]/30 flex items-center justify-center pointer-events-none"
            aria-hidden="true"
          >
            <Tv className="w-12 h-12 text-[#f87171]/70" />
          </div>

          <div className="relative z-10 space-y-1">
            <div className="flex items-center gap-2">
              <Tv className="w-5 h-5 text-[#f87171]" />
              <span className="font-display text-lg font-bold">
                {isUz ? 'Jonli Efir' : 'Watch Live'}
              </span>
            </div>
            <p className="text-xs text-white/75 font-medium">
              {isUz ? 'FIDE & Onlayn turnir videolari' : 'FIDE & live master streams'}
            </p>
          </div>

          <div className="relative z-10 pt-3">
            <button
              type="button"
              onClick={() => onNavigateSection('watch')}
              className="px-4 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold transition-colors cursor-pointer"
            >
              {isUz ? 'Videoni ochish' : 'Watch Stream'}
            </button>
          </div>
        </div>
      </div>

      {/* Recommended Match (matches Chess.com screenshot card) */}
      {showRecommended && (
        <section className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-base font-bold">
              {isUz ? 'Tavsiya etilgan o‘yin' : 'Recommended Match'}
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              <PieceStylePicker
                currentStyle={pieceStyle}
                language={language}
                onSelectStyle={onSelectPieceStyle}
              />
              <BoardThemePicker
                currentTheme={boardTheme}
                language={language}
                onSelectTheme={onSelectBoardTheme}
              />
            </div>
          </div>

          <div className="relative rounded-2xl bg-white/80 dark:bg-[#2a2926] border border-black/[0.08] dark:border-white/[0.08] p-3.5 flex items-center justify-between gap-4 shadow-sm">
            <button
              type="button"
              onClick={() => setShowRecommended(false)}
              className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-[#e5e7e2] dark:bg-[#3c3b37] text-[#4b5049] dark:text-[#d0d3cd] flex items-center justify-center shadow cursor-pointer"
              aria-label="Dismiss recommended match"
            >
              <X className="w-3.5 h-3.5" />
            </button>

            <div className="flex items-center gap-3.5 min-w-0">
              {/* Chessboard-framed avatar */}
              <div
                className="p-1.5 rounded-xl shrink-0"
                style={{
                  backgroundImage:
                    'conic-gradient(#769656 90deg, #eeeed2 90deg 180deg, #769656 180deg 270deg, #eeeed2 270deg)',
                  backgroundSize: '18px 18px',
                }}
              >
                <img
                  src="/src/assets/images/avatar_grandmaster_1796818611564.jpg"
                  alt={recommendedOpponent.name}
                  className="w-12 h-12 rounded-lg object-cover ring-1 ring-black/20"
                />
              </div>

              <div className="min-w-0 space-y-0.5">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-sm truncate">
                    {recommendedOpponent.name}
                  </span>
                  <CountryFlag
                    code={recommendedOpponent.country}
                    label={recommendedOpponent.countryName}
                  />
                </div>
                <div className="text-xs text-[#5e625d] dark:text-[#a8a7a3] font-mono-tabular">
                  10 min Rapid · {recommendedOpponent.rating}
                </div>
                <div className="inline-block px-2 py-0.5 rounded bg-[#81b64c]/22 text-[#4e7a24] dark:text-[#9ad45e] text-[10px] font-bold tracking-wide">
                  {isUz ? 'MOS DARAJA' : 'SIMILAR SKILL'}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onChallengeFriend(recommendedOpponent)}
              className="w-14 h-12 rounded-xl bg-[#81b64c] hover:bg-[#95c75f] text-white flex items-center justify-center shadow-sm transition-colors cursor-pointer shrink-0"
              title={isUz ? 'O‘yinni boshlash' : 'Start recommended match'}
              aria-label="Start recommended match"
            >
              <Swords className="w-5 h-5" />
            </button>
          </div>
        </section>
      )}

      {/* Ratings Grid (Blitz / Rapid / Bullet / Puzzles) */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-base font-bold">
            {isUz ? 'Reytinglar' : 'Ratings'}
          </h2>
          <button
            type="button"
            onClick={() => onNavigateSection('profile')}
            className="text-xs font-semibold text-[#5e625d] dark:text-[#a8a7a3] hover:text-[#81b64c] cursor-pointer"
          >
            {isUz ? 'Barchasi' : 'View All'}
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <button
            type="button"
            onClick={() =>
              onStartBotMatch({
                difficulty: defaultDifficulty,
                timeControlId: 'blitz_3',
                playerColor: 'w',
              })
            }
            className="rounded-2xl bg-white/80 dark:bg-[#2a2926] border border-black/[0.07] dark:border-white/[0.07] p-4 flex flex-col items-center justify-center gap-1.5 hover:border-[#81b64c]/60 transition-colors cursor-pointer"
          >
            <Zap className="w-7 h-7 text-[#facc15] fill-[#facc15]" />
            <div className="font-display text-xl font-bold font-mono-tabular">
              {blitzRating}
            </div>
            <div className="text-xs text-[#5e625d] dark:text-[#a8a7a3]">Blitz</div>
          </button>

          <button
            type="button"
            onClick={() =>
              onStartBotMatch({
                difficulty: defaultDifficulty,
                timeControlId: 'rapid_10',
                playerColor: 'w',
              })
            }
            className="rounded-2xl bg-white/80 dark:bg-[#2a2926] border border-black/[0.07] dark:border-white/[0.07] p-4 flex flex-col items-center justify-center gap-1.5 hover:border-[#81b64c]/60 transition-colors cursor-pointer"
          >
            <Clock className="w-7 h-7 text-[#81b64c]" />
            <div className="font-display text-xl font-bold font-mono-tabular">
              {rapidRating}
            </div>
            <div className="text-xs text-[#5e625d] dark:text-[#a8a7a3]">Rapid</div>
          </button>

          <button
            type="button"
            onClick={() =>
              onStartBotMatch({
                difficulty: defaultDifficulty,
                timeControlId: 'bullet_1',
                playerColor: 'w',
              })
            }
            className="rounded-2xl bg-white/80 dark:bg-[#2a2926] border border-black/[0.07] dark:border-white/[0.07] p-4 flex flex-col items-center justify-center gap-1.5 hover:border-[#81b64c]/60 transition-colors cursor-pointer"
          >
            <Flame className="w-7 h-7 text-[#eab308]" />
            <div className="font-display text-xl font-bold font-mono-tabular">
              {bulletRating}
            </div>
            <div className="text-xs text-[#5e625d] dark:text-[#a8a7a3]">Bullet</div>
          </button>

          <button
            type="button"
            onClick={() => onNavigateSection('puzzles')}
            className="rounded-2xl bg-white/80 dark:bg-[#2a2926] border border-black/[0.07] dark:border-white/[0.07] p-4 flex flex-col items-center justify-center gap-1.5 hover:border-[#81b64c]/60 transition-colors cursor-pointer"
          >
            <Star className="w-7 h-7 text-[#f59e0b] fill-[#f59e0b]" />
            <div className="font-display text-xl font-bold font-mono-tabular">
              {puzzleRating}
            </div>
            <div className="text-xs text-[#5e625d] dark:text-[#a8a7a3]">
              {isUz ? 'Masalalar' : 'Puzzles'}
            </div>
          </button>
        </div>
      </section>

      {/* Friends Strip + Invite Real Friend 1v1 */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h2 className="font-display text-base font-bold">
              {isUz ? "Do'stlar" : 'Friends'}
            </h2>
            <span className="px-1.5 py-0.5 rounded bg-black/[0.08] dark:bg-white/[0.12] text-[11px] font-mono-tabular font-semibold">
              {SOCIAL_FRIENDS.length}
            </span>
          </div>
          <button
            type="button"
            onClick={() => onNavigateSection('social')}
            className="text-xs font-semibold text-[#5e625d] dark:text-[#a8a7a3] hover:text-[#81b64c] cursor-pointer"
          >
            {isUz ? 'Barchasi' : 'View All'}
          </button>
        </div>

        {!isOffline && (
          <div className="rounded-2xl bg-white/85 dark:bg-[#2a2926] border border-[#81b64c]/35 p-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-[#81b64c]/20 text-[#548329] dark:text-[#81b64c] flex items-center justify-center shrink-0">
                <UserPlus className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold">
                  {isUz ? 'O‘rtog‘ingizni 1v1 taklif qiling' : 'Invite a Real Friend (1v1)'}
                </div>
                <div className="text-[11px] text-[#5e625d] dark:text-[#a8a7a3] truncate">
                  {activeRoomCode
                    ? isUz
                      ? `Faol xona kodi: ${activeRoomCode}`
                      : `Active room code: ${activeRoomCode}`
                    : isUz
                    ? 'Link orqali birga bir shaxmat o‘ynang'
                    : 'Share a private link or join by room code'}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {activeRoomCode ? (
                <button
                  type="button"
                  onClick={handleCopyInvite}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#81b64c] hover:bg-[#95c75f] text-[#141a0d] text-xs font-bold cursor-pointer"
                >
                  {copiedInvite ? (
                    <Check className="w-3.5 h-3.5" />
                  ) : (
                    <Link2 className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {copiedInvite
                      ? isUz
                        ? 'Nusxalandi'
                        : 'Copied'
                      : isUz
                      ? 'Taklif havolasi'
                      : 'Copy Invite Link'}
                  </span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onCreateInviteRoom}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#81b64c] hover:bg-[#95c75f] text-[#141a0d] text-xs font-bold cursor-pointer"
                >
                  <Link2 className="w-3.5 h-3.5" />
                  <span>{isUz ? 'Taklif havolasi olish' : 'Create Invite Link'}</span>
                </button>
              )}

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const clean = joinCode.trim().toUpperCase();
                  if (clean) {
                    onJoinOnlineRoom(clean);
                    setJoinCode('');
                  }
                }}
                className="flex items-center gap-1.5"
              >
                <input
                  type="text"
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  placeholder={isUz ? 'Kod' : 'Room code'}
                  maxLength={8}
                  className="w-24 sm:w-28 px-2.5 py-2 rounded-xl bg-black/[0.05] dark:bg-white/[0.08] border border-black/10 dark:border-white/10 text-xs font-mono-tabular uppercase outline-none focus:border-[#81b64c]"
                />
                <button
                  type="submit"
                  disabled={!joinCode.trim()}
                  className="px-3 py-2 rounded-xl bg-black/80 dark:bg-white/15 hover:bg-black dark:hover:bg-white/25 disabled:opacity-40 text-white text-xs font-bold cursor-pointer"
                >
                  {isUz ? 'Kirish' : 'Join'}
                </button>
              </form>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {SOCIAL_FRIENDS.slice(0, 4).map((friend) => (
            <div
              key={friend.id}
              className="rounded-2xl bg-white/80 dark:bg-[#2a2926] border border-black/[0.07] dark:border-white/[0.07] p-3.5 flex items-center justify-between gap-2"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-bold truncate">{friend.name}</span>
                  <CountryFlag code={friend.country} label={friend.countryName} />
                </div>
                <div className="text-[11px] text-[#5e625d] dark:text-[#9c9b97] font-mono-tabular">
                  {friend.rating} · {friend.status}
                </div>
              </div>
              <button
                type="button"
                onClick={() => onChallengeFriend(friend)}
                className="px-2.5 py-1.5 rounded-lg bg-[#81b64c]/20 hover:bg-[#81b64c]/35 text-[#4b7820] dark:text-[#9fd764] text-[11px] font-bold cursor-pointer shrink-0"
              >
                {isUz ? "O'ynash" : 'Play'}
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Expandable Mode Picker above Primary Play CTA */}
      {quickPlayOpen && (
        <div className="rounded-2xl bg-white/90 dark:bg-[#2b2926] border border-[#81b64c]/40 p-4 grid grid-cols-1 sm:grid-cols-3 gap-2.5 shadow-lg">
          <button
            type="button"
            onClick={() => {
              setQuickPlayOpen(false);
              onOpenOnlineModal();
            }}
            className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-[#81b64c]/18 hover:bg-[#81b64c]/28 border border-[#81b64c]/45 text-left cursor-pointer"
          >
            <div>
              <div className="text-sm font-bold flex items-center gap-1.5">
                <span
                  className={`w-2 h-2 rounded-full ${
                    wsConnected ? 'bg-[#81b64c]' : 'bg-[#f59e0b]'
                  }`}
                />
                <span>{isUz ? 'Onlayn (2 kishi)' : 'Play Online 2P'}</span>
              </div>
              <div className="text-[11px] text-[#5e625d] dark:text-[#a8a7a3]">
                {isUz ? 'Real raqib yoki xona kodi' : 'Live matchmaking or room link'}
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-[#81b64c]" />
          </button>

          <button
            type="button"
            onClick={() => {
              setQuickPlayOpen(false);
              onStartBotMatch({
                difficulty: defaultDifficulty,
                timeControlId: defaultTimeControl,
                playerColor: 'w',
              });
            }}
            className="flex items-center justify-between gap-3 p-3.5 rounded-xl ios-glass-subtle hover:bg-black/[0.05] dark:hover:bg-white/[0.08] text-left cursor-pointer"
          >
            <div className="flex items-center gap-2.5">
              <Bot className="w-5 h-5 text-[#81b64c] shrink-0" />
              <div>
                <div className="text-sm font-bold">
                  {isUz ? 'Bot bilan o‘ynash' : 'Play vs Bot'}
                </div>
                <div className="text-[11px] text-[#5e625d] dark:text-[#a8a7a3]">
                  {isUz ? 'Oflayn ham ishlaydi' : 'Available online & offline'}
                </div>
              </div>
            </div>
            <ChevronRight className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => {
              setQuickPlayOpen(false);
              onStartLocalMatch(defaultTimeControl);
            }}
            className="flex items-center justify-between gap-3 p-3.5 rounded-xl ios-glass-subtle hover:bg-black/[0.05] dark:hover:bg-white/[0.08] text-left cursor-pointer"
          >
            <div className="flex items-center gap-2.5">
              <Users className="w-5 h-5 text-[#81b64c] shrink-0" />
              <div>
                <div className="text-sm font-bold">
                  {isUz ? 'Yonma-yon (2 kishi)' : 'Pass & Play'}
                </div>
                <div className="text-[11px] text-[#5e625d] dark:text-[#a8a7a3]">
                  {isUz ? 'Bitta qurilmada o‘yin' : 'Two players, one board'}
                </div>
              </div>
            </div>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Signature Big Green Play Button (matching screenshot) */}
      <button
        type="button"
        onClick={handlePrimaryPlayClick}
        className="w-full py-3.5 rounded-2xl bg-[#81b64c] hover:bg-[#91c45c] active:scale-[0.99] text-white font-display text-lg font-extrabold tracking-wide shadow-[0_6px_0_#5b8831] transition-all cursor-pointer"
      >
        {isOffline
          ? isUz
            ? 'Bot bilan o‘ynash'
            : 'Play vs Bot'
          : isUz
          ? "O'ynash"
          : 'Play'}
      </button>
    </div>
  );
}

import { useRef, useState } from 'react';
import type { Color } from 'chess.js';
import {
  Bot,
  Check,
  ChevronRight,
  Clock,
  Flame,
  Gift,
  History,
  Link2,
  Shield,
  Star,
  Swords,
  Timer,
  Trophy,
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
import { FrozenFrameEdges } from './FrozenFrameEdges';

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
  onOpenTournaments?: () => void;
  onOpenHistory?: () => void;
  onOpenPuzzleRush?: () => void;
  onOpenMissions?: () => void;
  onOpenClubs?: () => void;
  onOpenChessClock?: () => void;
  frostCoins?: number;
  onQuickConnect?: (tc: TimeControlId) => void;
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
  onOpenTournaments,
  onOpenHistory,
  onOpenPuzzleRush,
  onOpenMissions,
  onOpenClubs,
  onOpenChessClock,
  frostCoins = 0,
  onQuickConnect,
}: PlayMenuHubProps) {
  const isUz = language === 'uz';
  const [showRecommended, setShowRecommended] = useState(true);
  const [quickPlayOpen, setQuickPlayOpen] = useState(false);
  const [botLevel, setBotLevel] = useState<BotDifficulty>(defaultDifficulty);
  const [botSide, setBotSide] = useState<'w' | 'b' | 'random'>('w');
  const [joinCode, setJoinCode] = useState('');
  const [copiedInvite, setCopiedInvite] = useState(false);
  const [featuredIndex, setFeaturedIndex] = useState(0);
  const carouselRef = useRef<HTMLDivElement | null>(null);

  const handleCarouselScroll = () => {
    const el = carouselRef.current;
    if (!el) return;
    const cardWidth = el.clientWidth * 0.9;
    if (cardWidth <= 0) return;
    const nextIdx = Math.min(2, Math.max(0, Math.round(el.scrollLeft / cardWidth)));
    setFeaturedIndex(nextIdx);
  };

  const scrollToFeatured = (idx: number) => {
    const el = carouselRef.current;
    if (!el) return;
    const child = el.children[idx] as HTMLElement | undefined;
    if (child) {
      child.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
    setFeaturedIndex(idx);
  };

  const launchBotGame = () => {
    const color: Color =
      botSide === 'random' ? (Math.random() < 0.5 ? 'w' : 'b') : botSide;
    onStartBotMatch({
      difficulty: botLevel,
      timeControlId: defaultTimeControl,
      playerColor: color,
    });
  };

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

  const [recommendedOpponent] = useState<SocialFriend>(
    () => SOCIAL_FRIENDS[Math.floor(Math.random() * SOCIAL_FRIENDS.length)]
  );

  const handlePrimaryPlayClick = () => {
    if (isOffline) {
      onStartBotMatch({
        difficulty: defaultDifficulty,
        timeControlId: defaultTimeControl,
        playerColor: 'w',
      });
      return;
    }
    if (wsConnected && onQuickConnect) {
      onQuickConnect(defaultTimeControl);
      return;
    }
    setQuickPlayOpen((o) => !o);
  };

  return (
    <div className="max-w-[1040px] mx-auto space-y-4 sm:space-y-5 pb-24">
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

      {/* Signature Big Green Play Button at the top */}
      <button
        type="button"
        onClick={handlePrimaryPlayClick}
        className="w-full py-3.5 rounded-2xl bg-[#81b64c] hover:bg-[#91c45c] active:scale-[0.99] text-white font-display text-lg font-extrabold tracking-wide shadow-[0_6px_0_#5b8831] transition-all cursor-pointer flex items-center justify-center gap-2"
      >
        <Swords className="w-5 h-5" />
        <span>
          {isOffline
            ? isUz
              ? 'Bot bilan o‘ynash'
              : 'Play vs Bot'
            : isUz
            ? "O'ynash"
            : 'Play'}
        </span>
      </button>

      {/* Expandable Mode Picker if disconnected */}
      {quickPlayOpen && (
        <div className="rounded-2xl ios-glass p-3 grid grid-cols-1 sm:grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => {
              setQuickPlayOpen(false);
              onOpenOnlineModal();
            }}
            className="flex items-center justify-between gap-2 p-3 rounded-xl bg-[#81b64c]/18 hover:bg-[#81b64c]/28 border border-[#81b64c]/45 text-left cursor-pointer"
          >
            <div>
              <div className="text-xs font-bold flex items-center gap-1.5">
                <span
                  className={`w-2 h-2 rounded-full ${
                    wsConnected ? 'bg-[#81b64c]' : 'bg-[#f59e0b]'
                  }`}
                />
                <span>{isUz ? 'Onlayn (1v1)' : 'Online 1v1'}</span>
              </div>
              <div className="text-[11px] text-[#5e625d] dark:text-[#a8a7a3]">
                {isUz ? 'Xona kodi yoki tezkor' : 'Room code or quick match'}
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-[#81b64c]" />
          </button>

          <button
            type="button"
            onClick={() => {
              setQuickPlayOpen(false);
              launchBotGame();
            }}
            className="flex items-center justify-between gap-2 p-3 rounded-xl ios-glass-subtle hover:bg-black/[0.05] dark:hover:bg-white/[0.08] text-left cursor-pointer"
          >
            <div className="flex items-center gap-2">
              <Bot className="w-4 h-4 text-[#38bdf8] shrink-0" />
              <div className="text-xs font-bold">
                {isUz ? 'Robot bilan' : 'Play vs Bot'}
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
            className="flex items-center justify-between gap-2 p-3 rounded-xl ios-glass-subtle hover:bg-black/[0.05] dark:hover:bg-white/[0.08] text-left cursor-pointer"
          >
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-[#81b64c] shrink-0" />
              <div className="text-xs font-bold">
                {isUz ? '2 kishi (1 ekran)' : 'Pass & Play'}
              </div>
            </div>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Compact 2-Column Split: Left = Robot (Bot), Right = Human (1v1 / Join Room) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {/* LEFT: Compact Robot / Bot Card */}
        <section className="rounded-2xl ios-glass p-3 sm:p-3.5 flex flex-col justify-between gap-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-[#38bdf8]/20 text-[#0284c7] dark:text-[#7dd3fc] flex items-center justify-center shrink-0">
                <Bot className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h2 className="font-display text-sm font-bold truncate">
                  {isUz ? 'Robot' : 'Vs Bot'}
                </h2>
                <p className="text-[11px] text-[#5e625d] dark:text-[#9cb1c7] truncate">
                  {isUz ? 'Oflayn ham ishlaydi' : 'Online & offline'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={launchBotGame}
              className="px-3.5 py-2 min-h-[38px] rounded-xl bg-[#38bdf8]/22 hover:bg-[#38bdf8]/35 text-[#0369a1] dark:text-[#7dd3fc] border border-[#38bdf8]/35 text-xs font-extrabold cursor-pointer whitespace-nowrap shrink-0 transition-colors"
            >
              {isUz ? 'Boshlash' : 'Play Bot'}
            </button>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            <div className="grid grid-cols-3 gap-1 p-0.5 rounded-lg ios-glass-subtle">
              {(
                [
                  { id: 'casual', uz: 'Oson', en: 'Easy' },
                  { id: 'club', uz: "O'rta", en: 'Mid' },
                  { id: 'master', uz: 'Qiyin', en: 'Hard' },
                ] as const
              ).map((lvl) => (
                <button
                  key={lvl.id}
                  type="button"
                  onClick={() => setBotLevel(lvl.id)}
                  className={`py-1.5 px-1 rounded-md text-[10px] font-bold transition-colors cursor-pointer truncate ${
                    botLevel === lvl.id
                      ? 'bg-[#81b64c]/30 text-[#161816] dark:text-white ring-1 ring-[#81b64c]/60'
                      : 'text-[#5e625d] dark:text-[#9cb1c7]'
                  }`}
                >
                  {isUz ? lvl.uz : lvl.en}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-3 gap-1 p-0.5 rounded-lg ios-glass-subtle">
              {(
                [
                  { id: 'w', uz: 'Oq', en: 'W' },
                  { id: 'b', uz: 'Qora', en: 'B' },
                  { id: 'random', uz: 'R', en: 'R' },
                ] as const
              ).map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setBotSide(s.id)}
                  className={`py-1.5 px-1 rounded-md text-[10px] font-bold transition-colors cursor-pointer truncate ${
                    botSide === s.id
                      ? 'bg-white/90 dark:bg-white/15 text-[#161816] dark:text-white shadow-xs'
                      : 'text-[#5e625d] dark:text-[#9cb1c7]'
                  }`}
                >
                  {isUz ? s.uz : s.en}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* RIGHT: Human 1v1 / Online Join Room Card */}
        <section className="rounded-2xl ios-glass p-3 sm:p-3.5 flex flex-col justify-between gap-2.5 border border-[#81b64c]/30">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-[#81b64c]/20 text-[#4b7820] dark:text-[#9fd764] flex items-center justify-center shrink-0">
                <Users className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h2 className="font-display text-sm font-bold truncate flex items-center gap-1.5">
                  <span>{isUz ? 'Odam bilan (1v1)' : 'Play Human (1v1)'}</span>
                  <span
                    className={`w-2 h-2 rounded-full shrink-0 ${
                      !isOffline && wsConnected ? 'bg-[#81b64c]' : 'bg-[#f59e0b]'
                    }`}
                    title={!isOffline && wsConnected ? 'Online' : 'Offline / Connecting'}
                  />
                </h2>
                <p className="text-[11px] text-[#5e625d] dark:text-[#9cb1c7] truncate">
                  {activeRoomCode
                    ? `${isUz ? 'Xona' : 'Room'}: ${activeRoomCode}`
                    : isUz
                    ? 'Xona oching yoki kod bilan kiring'
                    : 'Create room or join by code'}
                </p>
              </div>
            </div>

            {activeRoomCode ? (
              <button
                type="button"
                onClick={handleCopyInvite}
                className="inline-flex items-center gap-1 px-3 py-2 min-h-[38px] rounded-xl bg-[#81b64c] hover:bg-[#95c75f] text-[#141a0d] text-xs font-extrabold cursor-pointer whitespace-nowrap shrink-0"
              >
                {copiedInvite ? <Check className="w-3.5 h-3.5" /> : <Link2 className="w-3.5 h-3.5" />}
                <span>{copiedInvite ? (isUz ? 'Olindi' : 'Copied') : activeRoomCode}</span>
              </button>
            ) : (
              <button
                type="button"
                disabled={isOffline}
                onClick={onCreateInviteRoom}
                className="inline-flex items-center gap-1 px-3 py-2 min-h-[38px] rounded-xl bg-[#81b64c] hover:bg-[#95c75f] disabled:opacity-45 text-[#141a0d] text-xs font-extrabold cursor-pointer whitespace-nowrap shrink-0"
              >
                <Link2 className="w-3.5 h-3.5" />
                <span>{isUz ? 'Xona' : 'Create'}</span>
              </button>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              const raw = joinCode.trim();
              if (!raw) return;
              const match = raw.match(/[?&]room=([a-zA-Z0-9_-]+)/i);
              const cleaned = (match?.[1] ?? raw).replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
              if (cleaned) {
                onJoinOnlineRoom(cleaned);
                setJoinCode('');
              }
            }}
            className="flex items-center gap-1.5"
          >
            <input
              type="text"
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value)}
              placeholder={isUz ? 'Xona kodi yoki havola' : 'Room code or link'}
              maxLength={240}
              className="flex-1 min-w-0 px-2.5 py-2 rounded-lg bg-black/[0.05] dark:bg-white/[0.08] border border-black/10 dark:border-white/10 text-xs font-mono-tabular uppercase outline-none focus:border-[#81b64c]"
            />
            <button
              type="submit"
              disabled={isOffline || !joinCode.trim()}
              className="px-3 py-2 rounded-lg bg-black/80 dark:bg-white/15 hover:bg-black dark:hover:bg-white/25 disabled:opacity-40 text-white text-xs font-bold cursor-pointer whitespace-nowrap shrink-0"
            >
              {isUz ? 'Kirish' : 'Join'}
            </button>
            <button
              type="button"
              disabled={isOffline}
              onClick={onOpenOnlineModal}
              className="px-2.5 py-2 rounded-lg ios-glass-subtle hover:bg-white/70 dark:hover:bg-white/15 disabled:opacity-40 text-[11px] font-bold cursor-pointer whitespace-nowrap shrink-0"
              title={isUz ? 'Onlayn xonalar' : 'Online lobbies'}
            >
              {isUz ? '1v1' : 'Lobby'}
            </button>
          </form>
        </section>
      </div>

      {/* Featured Category Cards: 1-card swipe carousel on mobile, 3-column grid on desktop */}
      <div className="space-y-2">
        <div
          ref={carouselRef}
          onScroll={handleCarouselScroll}
          className="flex overflow-x-auto snap-x snap-mandatory gap-3 -mx-2.5 px-2.5 no-scrollbar md:mx-0 md:px-0 md:grid md:grid-cols-3 md:gap-3.5 md:overflow-visible"
        >
          {/* Card 1: Learn */}
          <div className="relative overflow-hidden shrink-0 w-[92%] snap-center md:w-auto md:shrink rounded-2xl bg-gradient-to-br from-[#14203b] via-[#17284a] to-[#0f182e] text-white p-4 pt-5 flex flex-col justify-between min-h-[160px] ice-frame-edge">
            <FrozenFrameEdges variant="card" alwaysDarkSurface />
            <div className="relative z-10 flex items-start justify-between gap-3">
              <div className="space-y-1 min-w-0">
                <span className="font-display text-lg font-bold block tracking-tight">
                  {isUz ? "O'rganish" : 'Learn'}
                </span>
                <p className="text-xs text-[#cfe7fb]/85 font-medium leading-snug">
                  {isUz ? 'Rokirovka va Markaz nazorati' : 'Prevent Castling & Center Control'}
                </p>
              </div>
              <div className="w-16 h-16 rounded-2xl overflow-hidden border border-[#bae6fd]/45 shadow-lg shrink-0 bg-[#101a32] flex items-center justify-center">
                <img
                  src="/src/assets/images/winter_logo_learn_1797668472408.jpg"
                  alt={isUz ? "O'rganish logosi" : 'Learn chess emblem'}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>

            <div className="relative z-10 pt-3">
              <button
                type="button"
                onClick={() => onNavigateSection('learn')}
                className="px-4 py-2 min-h-[40px] rounded-xl bg-[#81b64c] hover:bg-[#95c75f] text-white text-xs font-bold shadow-sm transition-colors cursor-pointer whitespace-nowrap"
              >
                {isUz ? 'Keyingi dars' : 'Next Lesson'}
              </button>
            </div>
          </div>

          {/* Card 2: Daily Puzzle */}
          <div className="relative overflow-hidden shrink-0 w-[92%] snap-center md:w-auto md:shrink rounded-2xl bg-gradient-to-br from-[#142a2e] via-[#173233] to-[#0e1f22] text-white p-4 pt-5 flex flex-col justify-between min-h-[160px] ice-frame-edge">
            <FrozenFrameEdges variant="card" alwaysDarkSurface />
            <div className="relative z-10 flex items-start justify-between gap-3">
              <div className="space-y-1 min-w-0">
                <span className="font-display text-lg font-bold block tracking-tight">
                  {isUz ? 'Kunlik Masala' : 'Daily Puzzle'}
                </span>
                <p className="text-xs text-[#cdeee8]/85 font-medium font-mono-tabular leading-snug">
                  {isUz ? '14,280 o‘yinchi yechdi' : 'Solved by 14,280 players'}
                </p>
              </div>
              <div className="w-16 h-16 rounded-2xl overflow-hidden border border-[#bae6fd]/45 shadow-lg shrink-0 bg-[#102426] flex items-center justify-center">
                <img
                  src="/src/assets/images/winter_logo_puzzle_1797668472629.jpg"
                  alt={isUz ? 'Kunlik masala logosi' : 'Daily puzzle emblem'}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>

            <div className="relative z-10 pt-3">
              <button
                type="button"
                onClick={() => onNavigateSection('puzzles')}
                className="px-4 py-2 min-h-[40px] rounded-xl bg-[#81b64c] hover:bg-[#95c75f] text-white text-xs font-bold shadow-sm transition-colors cursor-pointer whitespace-nowrap"
              >
                {isUz ? 'Masalani yechish' : 'Solve Puzzle'}
              </button>
            </div>
          </div>

          {/* Card 3: Watch Live Video */}
          <div className="relative overflow-hidden shrink-0 w-[92%] snap-center md:w-auto md:shrink rounded-2xl bg-gradient-to-br from-[#2b1a24] via-[#241b25] to-[#131722] text-white p-4 pt-5 flex flex-col justify-between min-h-[160px] ice-frame-edge">
            <FrozenFrameEdges variant="card" alwaysDarkSurface />
            <div className="relative z-10 flex items-start justify-between gap-3">
              <div className="space-y-1 min-w-0">
                <span className="font-display text-lg font-bold block tracking-tight">
                  {isUz ? 'Jonli Efir' : 'Watch Live'}
                </span>
                <p className="text-xs text-[#f2d6df]/85 font-medium leading-snug">
                  {isUz ? 'FIDE & Onlayn turnir videolari' : 'FIDE & live master streams'}
                </p>
              </div>
              <div className="w-16 h-16 rounded-2xl overflow-hidden border border-[#fecdd3]/35 shadow-lg shrink-0 bg-[#1c131a] flex items-center justify-center">
                <img
                  src="/src/assets/images/winter_logo_watch_1797668473908.jpg"
                  alt={isUz ? 'Jonli efir logosi' : 'Watch live broadcast emblem'}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>

            <div className="relative z-10 pt-3">
              <button
                type="button"
                onClick={() => onNavigateSection('watch')}
                className="px-4 py-2 min-h-[40px] rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 text-white text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
              >
                {isUz ? 'Videoni ochish' : 'Watch Stream'}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Carousel Pagination Dots */}
        <div className="flex md:hidden items-center justify-center gap-1.5 pt-0.5" aria-label="Featured categories">
          {[
            isUz ? "O'rganish" : 'Learn',
            isUz ? 'Kunlik Masala' : 'Daily Puzzle',
            isUz ? 'Jonli Efir' : 'Watch Live',
          ].map((label, idx) => (
            <button
              key={label}
              type="button"
              onClick={() => scrollToFeatured(idx)}
              aria-label={label}
              className={`h-1.5 rounded-full transition-all cursor-pointer ${
                featuredIndex === idx
                  ? 'w-5 bg-[#81b64c]'
                  : 'w-1.5 bg-[#6c706a]/45 dark:bg-[#bae6fd]/35'
              }`}
            />
          ))}
        </div>
      </div>

      {/* Arena Tournaments & Match Archive Quick Row */}
      {(onOpenTournaments || onOpenHistory) && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {onOpenTournaments && (
            <button
              type="button"
              onClick={onOpenTournaments}
              className="rounded-2xl ios-glass p-3.5 flex items-center justify-between gap-3 text-left hover:border-[#eab308]/60 transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-[#eab308]/20 text-[#b45309] dark:text-[#facc15] flex items-center justify-center shrink-0">
                  <Trophy className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-bold truncate">
                    {isUz ? 'Arena Turnirlar' : 'Arena Tournaments'}
                  </div>
                  <div className="text-[11px] text-[#5e625d] dark:text-[#9ea49e] truncate">
                    {isUz
                      ? 'Blits, Bullet va Rapid musobaqalar'
                      : 'Join live Blitz, Bullet & Rapid arenas'}
                  </div>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-[#5e625d] dark:text-[#9ea49e] shrink-0" />
            </button>
          )}

          {onOpenHistory && (
            <button
              type="button"
              onClick={onOpenHistory}
              className="rounded-2xl ios-glass p-3.5 flex items-center justify-between gap-3 text-left hover:border-[#81b64c]/60 transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-[#81b64c]/20 text-[#4e7a24] dark:text-[#81b64c] flex items-center justify-center shrink-0">
                  <History className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-bold truncate">
                    {isUz ? 'O‘yinlar Arxivi & Tahlil' : 'Match Archive & Review'}
                  </div>
                  <div className="text-[11px] text-[#5e625d] dark:text-[#9ea49e] truncate">
                    {isUz
                      ? 'Aniqlik foizi va xatolar tahlili'
                      : 'Replay saved games with accuracy report'}
                  </div>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-[#5e625d] dark:text-[#9ea49e] shrink-0" />
            </button>
          )}
        </div>
      )}

      {/* New Winter Features Quick Strip: Puzzle Rush, Daily Missions, Clubs, Tabletop Clock */}
      {(onOpenPuzzleRush || onOpenMissions || onOpenClubs || onOpenChessClock) && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
          {onOpenPuzzleRush && (
            <button
              type="button"
              onClick={onOpenPuzzleRush}
              className="rounded-2xl ios-glass p-3.5 text-left hover:border-[#f59e0b]/60 transition-colors cursor-pointer space-y-1.5"
            >
              <div className="w-9 h-9 rounded-xl bg-[#f59e0b]/20 text-[#b45309] dark:text-[#fbbf24] flex items-center justify-center">
                <Zap className="w-4 h-4" />
              </div>
              <div className="text-xs font-bold truncate">
                {isUz ? 'Puzzle Rush' : 'Puzzle Rush'}
              </div>
              <div className="text-[11px] text-[#5e625d] dark:text-[#9cb1c7] truncate">
                {isUz ? '3 daqiqa tezkor poyga' : '3 min speed tactics'}
              </div>
            </button>
          )}

          {onOpenMissions && (
            <button
              type="button"
              onClick={onOpenMissions}
              className="rounded-2xl ios-glass p-3.5 text-left hover:border-[#38bdf8]/60 transition-colors cursor-pointer space-y-1.5"
            >
              <div className="w-9 h-9 rounded-xl bg-[#38bdf8]/20 text-[#0284c7] dark:text-[#7dd3fc] flex items-center justify-center">
                <Gift className="w-4 h-4" />
              </div>
              <div className="text-xs font-bold truncate">
                {isUz ? 'Kunlik Missiyalar' : 'Daily Missions'}
              </div>
              <div className="text-[11px] text-[#0284c7] dark:text-[#7dd3fc] font-mono-tabular truncate">
                {frostCoins} {isUz ? 'muz tanga' : 'frost coins'}
              </div>
            </button>
          )}

          {onOpenClubs && (
            <button
              type="button"
              onClick={onOpenClubs}
              className="rounded-2xl ios-glass p-3.5 text-left hover:border-[#81b64c]/60 transition-colors cursor-pointer space-y-1.5"
            >
              <div className="w-9 h-9 rounded-xl bg-[#81b64c]/20 text-[#4e7a24] dark:text-[#81b64c] flex items-center justify-center">
                <Shield className="w-4 h-4" />
              </div>
              <div className="text-xs font-bold truncate">
                {isUz ? 'Klublar' : 'Chess Clubs'}
              </div>
              <div className="text-[11px] text-[#5e625d] dark:text-[#9cb1c7] truncate">
                {isUz ? 'Jamoa va klub chati' : 'Teams & club lounge'}
              </div>
            </button>
          )}

          {onOpenChessClock && (
            <button
              type="button"
              onClick={onOpenChessClock}
              className="rounded-2xl ios-glass p-3.5 text-left hover:border-[#38bdf8]/60 transition-colors cursor-pointer space-y-1.5"
            >
              <div className="w-9 h-9 rounded-xl bg-[#38bdf8]/18 text-[#0369a1] dark:text-[#7dd3fc] flex items-center justify-center">
                <Timer className="w-4 h-4" />
              </div>
              <div className="text-xs font-bold truncate">
                {isUz ? 'Stol Soati' : 'Tabletop Clock'}
              </div>
              <div className="text-[11px] text-[#5e625d] dark:text-[#9cb1c7] truncate">
                {isUz ? 'Jonli taxta uchun soat' : '2-player physical timer'}
              </div>
            </button>
          )}
        </div>
      )}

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

          <div className="relative rounded-2xl ios-glass p-3.5 flex items-center justify-between gap-4">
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
                  src={recommendedOpponent.avatarUrl}
                  alt={recommendedOpponent.name}
                  referrerPolicy="no-referrer"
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
            className="rounded-2xl ios-glass p-4 flex flex-col items-center justify-center gap-1.5 hover:border-[#81b64c]/70 transition-colors cursor-pointer"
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
            className="rounded-2xl ios-glass p-4 flex flex-col items-center justify-center gap-1.5 hover:border-[#81b64c]/70 transition-colors cursor-pointer"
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
            className="rounded-2xl ios-glass p-4 flex flex-col items-center justify-center gap-1.5 hover:border-[#81b64c]/70 transition-colors cursor-pointer"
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
            className="rounded-2xl ios-glass p-4 flex flex-col items-center justify-center gap-1.5 hover:border-[#81b64c]/70 transition-colors cursor-pointer"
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
          <div className="rounded-2xl ios-glass p-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3">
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
                  const raw = joinCode.trim();
                  if (!raw) return;
                  const match = raw.match(/[?&]room=([a-zA-Z0-9_-]+)/i);
                  const clean = (match?.[1] ?? raw).replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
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
                  onChange={(e) => setJoinCode(e.target.value)}
                  placeholder={isUz ? 'Kod yoki link' : 'Code or link'}
                  maxLength={240}
                  className="w-28 sm:w-36 px-2.5 py-2 rounded-xl bg-black/[0.05] dark:bg-white/[0.08] border border-black/10 dark:border-white/10 text-xs font-mono-tabular uppercase outline-none focus:border-[#81b64c]"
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
              className="rounded-2xl ios-glass p-3.5 flex items-center justify-between gap-2.5"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <img
                  src={friend.avatarUrl}
                  alt={friend.name}
                  referrerPolicy="no-referrer"
                  className="w-9 h-9 rounded-xl object-cover ring-1 ring-[#bae6fd]/45 shrink-0"
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-bold truncate">{friend.name}</span>
                    <CountryFlag code={friend.country} label={friend.countryName} />
                  </div>
                  <div className="text-[11px] text-[#5e625d] dark:text-[#9cb1c7] font-mono-tabular truncate">
                    {friend.rating} · {friend.preferredTime.replace('_', ' ')}
                  </div>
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
    </div>
  );
}

import { useState } from 'react';
import {
  Award,
  Check,
  CheckCircle2,
  Clock,
  Flame,
  Gem,
  History,
  LogOut,
  MessageSquare,
  Moon,
  Save,
  Star,
  Sun,
  Trophy,
  UserCheck,
  Zap,
} from 'lucide-react';
import { saveOnboardingProfile } from '../firebase';
import {
  ACHIEVEMENT_DEFS,
  type BoardThemeId,
  type Language,
  type PieceStyleId,
  type PlayerProfile,
} from '../types/chess';
import { BoardThemePicker } from './BoardThemePicker';
import { CountryFlag } from './CountryFlag';
import { PieceStylePicker } from './PieceStylePicker';

interface ProfileViewProps {
  player: PlayerProfile;
  language: Language;
  isDark: boolean;
  isOffline: boolean;
  puzzleStreak: number;
  boardTheme: BoardThemeId;
  pieceStyle: PieceStyleId;
  onUpdateProfile: (updated: PlayerProfile) => void;
  onSelectBoardTheme: (theme: BoardThemeId) => void;
  onSelectPieceStyle: (style: PieceStyleId) => void;
  onToggleTheme: () => void;
  onChangeLanguage: (lang: Language) => void;
  onOpenLeaderboard: () => void;
  onOpenMessages: () => void;
  onOpenPremium: () => void;
  onOpenHistory?: () => void;
  unlockedAchievements?: string[];
  onLogout: () => void;
}

export function ProfileView({
  player,
  language,
  isDark,
  isOffline,
  puzzleStreak,
  boardTheme,
  pieceStyle,
  onUpdateProfile,
  onSelectBoardTheme,
  onSelectPieceStyle,
  onToggleTheme,
  onChangeLanguage,
  onOpenLeaderboard,
  onOpenMessages,
  onOpenPremium,
  onOpenHistory,
  unlockedAchievements = [],
  onLogout,
}: ProfileViewProps) {
  const isUz = language === 'uz';
  const [nickname, setNickname] = useState(player.nickname || player.name);
  const [age, setAge] = useState(player.age ? String(player.age) : '');
  const [savedToast, setSavedToast] = useState(false);

  const rapidRating = player.rating || 1500;
  const blitzRating = Math.max(400, rapidRating - 120);
  const bulletRating = Math.max(400, rapidRating - 210);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanNick = nickname.trim().slice(0, 40) || player.name;
    const parsedAge = parseInt(age, 10);
    const validAge =
      !Number.isNaN(parsedAge) && parsedAge >= 5 && parsedAge <= 120
        ? parsedAge
        : player.age;

    try {
      if (validAge) {
        await saveOnboardingProfile({
          nickname: cleanNick,
          age: validAge,
          referralSource: player.referralSource || '',
        });
      }
    } catch {
      // ignore if offline or unverified
    }

    onUpdateProfile({
      ...player,
      name: cleanNick,
      nickname: cleanNick,
      age: validAge,
    });
    setSavedToast(true);
    window.setTimeout(() => setSavedToast(false), 2200);
  };

  return (
    <div className="max-w-[920px] mx-auto space-y-5 pb-20">
      {/* Header Identity Card */}
      <div className="ios-glass rounded-3xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <img
            src={player.avatarUrl}
            alt={player.nickname || player.name}
            className="w-16 h-16 rounded-2xl object-cover ring-2 ring-[#81b64c]"
          />
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="font-display text-2xl font-bold tracking-tight">
                {player.nickname || player.name}
              </h1>
              {player.isPremium && (
                <Gem
                  className="w-5 h-5 text-[#38bdf8]"
                  aria-label="CrownBoard Diamond"
                />
              )}
              <CountryFlag code={player.country} label={player.countryName} />
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#5e625d] dark:text-[#a8a7a3]">
              {player.age && (
                <>
                  <span className="font-mono-tabular">
                    {isUz ? `${player.age} yosh` : `Age ${player.age}`}
                  </span>
                  <span aria-hidden="true">·</span>
                </>
              )}
              <span>{player.countryName}</span>
              {player.referralSource && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>
                    {isUz
                      ? `Manba: ${player.referralSource}`
                      : `Joined via ${player.referralSource}`}
                  </span>
                </>
              )}
              <span aria-hidden="true">·</span>
              <span>
                {isOffline
                  ? isUz
                    ? 'Oflayn'
                    : 'Offline'
                  : player.provider
                  ? player.provider.toUpperCase()
                  : 'CrownBoard'}
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-center">
          <button
            type="button"
            onClick={onOpenLeaderboard}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl ios-glass-subtle hover:bg-[#eab308]/15 text-xs font-bold cursor-pointer"
          >
            <Trophy className="w-3.5 h-3.5 text-[#eab308]" />
            <span>{isUz ? 'Reyting' : 'Leaderboard'}</span>
          </button>
          <button
            type="button"
            onClick={onOpenMessages}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl ios-glass-subtle hover:bg-[#81b64c]/15 text-xs font-bold cursor-pointer"
          >
            <MessageSquare className="w-3.5 h-3.5 text-[#81b64c]" />
            <span>{isUz ? 'Xabarlar' : 'Messages'}</span>
          </button>
          {onOpenHistory && (
            <button
              type="button"
              onClick={onOpenHistory}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl ios-glass-subtle hover:bg-[#81b64c]/15 text-xs font-bold cursor-pointer"
            >
              <History className="w-3.5 h-3.5 text-[#81b64c]" />
              <span>{isUz ? 'Arxiv' : 'Archive'}</span>
            </button>
          )}
          {!player.isPremium && (
            <button
              type="button"
              onClick={onOpenPremium}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#38bdf8]/18 border border-[#38bdf8]/40 text-[#0284c7] dark:text-[#38bdf8] text-xs font-bold cursor-pointer"
            >
              <Gem className="w-3.5 h-3.5" />
              <span>Diamond</span>
            </button>
          )}
          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl bg-[#dc2626]/14 hover:bg-[#dc2626]/22 border border-[#dc2626]/30 text-[#b91c1c] dark:text-[#fca5a5] text-xs font-bold cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>{isUz ? 'Chiqish' : 'Log Out'}</span>
          </button>
        </div>
      </div>

      {/* Ratings Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="ios-glass rounded-2xl p-4 flex items-center gap-3">
          <Zap className="w-6 h-6 text-[#facc15] fill-[#facc15] shrink-0" />
          <div>
            <div className="text-[11px] text-[#5e625d] dark:text-[#9ea49e]">Blitz</div>
            <div className="font-display text-xl font-bold font-mono-tabular">
              {blitzRating}
            </div>
          </div>
        </div>
        <div className="ios-glass rounded-2xl p-4 flex items-center gap-3">
          <Clock className="w-6 h-6 text-[#81b64c] shrink-0" />
          <div>
            <div className="text-[11px] text-[#5e625d] dark:text-[#9ea49e]">Rapid</div>
            <div className="font-display text-xl font-bold font-mono-tabular">
              {rapidRating}
            </div>
          </div>
        </div>
        <div className="ios-glass rounded-2xl p-4 flex items-center gap-3">
          <Flame className="w-6 h-6 text-[#eab308] shrink-0" />
          <div>
            <div className="text-[11px] text-[#5e625d] dark:text-[#9ea49e]">Bullet</div>
            <div className="font-display text-xl font-bold font-mono-tabular">
              {bulletRating}
            </div>
          </div>
        </div>
        <div className="ios-glass rounded-2xl p-4 flex items-center gap-3">
          <Star className="w-6 h-6 text-[#f59e0b] fill-[#f59e0b] shrink-0" />
          <div>
            <div className="text-[11px] text-[#5e625d] dark:text-[#9ea49e]">
              {isUz ? 'Masalalar seriyasi' : 'Puzzle Streak'}
            </div>
            <div className="font-display text-xl font-bold font-mono-tabular">
              {puzzleStreak}
            </div>
          </div>
        </div>
      </div>

      {/* Edit Profile & Preferences */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <form onSubmit={handleSave} className="ios-glass rounded-3xl p-5 space-y-4">
          <div className="flex items-center gap-2">
            <UserCheck className="w-4 h-4 text-[#81b64c]" />
            <h2 className="font-display text-base font-bold">
              {isUz ? "Profil ma'lumotlari" : 'Edit Profile'}
            </h2>
          </div>

          <div className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-[#5e625d] dark:text-[#a4aba3] mb-1">
                {isUz ? 'Nikneym' : 'Nickname'}
              </label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={40}
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl ios-glass-subtle text-sm outline-none focus:border-[#81b64c]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#5e625d] dark:text-[#a4aba3] mb-1">
                {isUz ? 'Yosh' : 'Age'}
              </label>
              <input
                type="number"
                min={5}
                max={120}
                value={age}
                onChange={(e) => setAge(e.target.value)}
                placeholder="18"
                className="w-full px-3.5 py-2.5 rounded-xl ios-glass-subtle text-sm font-mono-tabular outline-none focus:border-[#81b64c]"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-[#81b64c] hover:bg-[#95c75f] text-[#141a0d] text-xs font-bold cursor-pointer"
          >
            {savedToast ? (
              <>
                <Check className="w-4 h-4" />
                <span>{isUz ? 'Saqlandi!' : 'Saved!'}</span>
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                <span>{isUz ? "O'zgarishlarni saqlash" : 'Save Profile'}</span>
              </>
            )}
          </button>
        </form>

        <div className="ios-glass rounded-3xl p-5 space-y-4">
          <h2 className="font-display text-base font-bold">
            {isUz ? 'Platforma sozlamalari' : 'Appearance & Language'}
          </h2>

          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-semibold">
                {isUz ? 'Donalar naqshi' : 'Piece Style'}
              </span>
              <PieceStylePicker
                currentStyle={pieceStyle}
                language={language}
                onSelectStyle={onSelectPieceStyle}
              />
            </div>

            <div className="flex items-center justify-between gap-3 pt-2 border-t border-black/[0.06] dark:border-white/[0.08]">
              <span className="text-xs font-semibold">
                {isUz ? 'Doska dizayni' : 'Board Theme'}
              </span>
              <BoardThemePicker
                currentTheme={boardTheme}
                language={language}
                onSelectTheme={onSelectBoardTheme}
              />
            </div>

            <div className="flex items-center justify-between gap-3 pt-2 border-t border-black/[0.06] dark:border-white/[0.08]">
              <span className="text-xs font-semibold">
                {isUz ? 'Tungi / Yorug‘ rejim' : 'Color Theme'}
              </span>
              <button
                type="button"
                onClick={onToggleTheme}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl ios-glass-subtle text-xs font-semibold cursor-pointer"
              >
                {isDark ? (
                  <>
                    <Sun className="w-4 h-4 text-[#eab308]" />
                    <span>{isUz ? 'Yorug‘ rejim' : 'Light Mode'}</span>
                  </>
                ) : (
                  <>
                    <Moon className="w-4 h-4" />
                    <span>{isUz ? 'Qorong‘i rejim' : 'Dark Mode'}</span>
                  </>
                )}
              </button>
            </div>

            <div className="flex items-center justify-between gap-3 pt-2 border-t border-black/[0.06] dark:border-white/[0.08]">
              <span className="text-xs font-semibold">
                {isUz ? 'Til (Language)' : 'Language'}
              </span>
              <div className="grid grid-cols-2 p-1 rounded-xl ios-glass-subtle">
                <button
                  type="button"
                  onClick={() => onChangeLanguage('uz')}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                    language === 'uz' ? 'bg-[#81b64c] text-[#141a0d]' : ''
                  }`}
                >
                  O‘zbek
                </button>
                <button
                  type="button"
                  onClick={() => onChangeLanguage('en')}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                    language === 'en' ? 'bg-[#81b64c] text-[#141a0d]' : ''
                  }`}
                >
                  English
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Achievements */}
      <div className="ios-glass rounded-3xl p-5 space-y-3.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Award className="w-4 h-4 text-[#eab308]" />
            <h2 className="font-display text-base font-bold">
              {isUz ? 'Yutuqlar (Achievements)' : 'Achievements'}
            </h2>
          </div>
          <span className="text-xs font-mono-tabular font-semibold text-[#5e625d] dark:text-[#9ea49e]">
            {unlockedAchievements.length} / {ACHIEVEMENT_DEFS.length}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {ACHIEVEMENT_DEFS.map((ach) => {
            const unlocked = unlockedAchievements.includes(ach.id);
            return (
              <div
                key={ach.id}
                className={`p-3 rounded-2xl border transition-colors ${
                  unlocked
                    ? 'bg-[#81b64c]/16 border-[#81b64c]/50'
                    : 'ios-glass-subtle opacity-65'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold truncate">
                    {isUz ? ach.titleUz : ach.title}
                  </span>
                  {unlocked && (
                    <CheckCircle2 className="w-4 h-4 text-[#4e7a24] dark:text-[#81b64c] shrink-0" />
                  )}
                </div>
                <p className="text-[11px] text-[#5e625d] dark:text-[#9ea49e] mt-1 leading-snug">
                  {isUz ? ach.descUz : ach.desc}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

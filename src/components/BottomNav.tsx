import {
  Binoculars,
  Gem,
  GraduationCap,
  Menu,
  MessageSquare,
  Moon,
  Puzzle,
  Settings,
  Snowflake,
  Sun,
  User,
  Users,
} from 'lucide-react';
import type { Language, NavSection, PlayerProfile } from '../types/chess';

interface TopAndBottomNavProps {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  isDark: boolean;
  onToggleTheme: () => void;
  language: Language;
  currentUser: PlayerProfile | null;
  puzzleStreak: number;
  snowEnabled?: boolean;
  onToggleSnow?: () => void;
  onOpenSettings: () => void;
  onOpenPremium: () => void;
  onOpenMessages: () => void;
}

function ChessPawnLogo({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
      <path
        d="M18 5c-2.6 0-4.7 2-4.7 4.5 0 1.5.7 2.8 1.9 3.6-2.5 1.3-3.8 3.9-3.2 6.7.3 1.4 1 2.5 2.1 3.3-3.1 1.4-5.3 4.3-5.9 7.5h19.6c-.6-3.2-2.8-6.1-5.9-7.5 1.1-.8 1.8-1.9 2.1-3.3.6-2.8-.7-5.4-3.2-6.7 1.2-.8 1.9-2.1 1.9-3.6C22.7 7 20.6 5 18 5z"
        fill="#81b64c"
      />
    </svg>
  );
}

export function TopHeaderBar({
  onSelectSection,
  isDark,
  onToggleTheme,
  language,
  currentUser,
  puzzleStreak,
  snowEnabled = true,
  onToggleSnow,
  onOpenSettings,
  onOpenPremium,
  onOpenMessages,
}: Omit<TopAndBottomNavProps, 'activeSection'>) {
  const isUz = language === 'uz';

  return (
    <header className="sticky top-0 z-30 pt-safe winter-frost-bar border-b border-[#94c5e9]/42 dark:border-[#bae6fd]/18 backdrop-blur-xl">
      <div className="winter-snow-crest absolute top-0 left-0 right-0 pointer-events-none" aria-hidden="true" />
      <div className="max-w-[1140px] mx-auto h-[52px] px-2.5 sm:px-6 flex items-center justify-between gap-1.5 sm:gap-4">
        {/* Left: Profile Avatar + Streak */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={() => onSelectSection('profile')}
            className="flex items-center gap-1.5 rounded-xl min-h-[40px] p-1 pr-2 hover:bg-black/[0.05] dark:hover:bg-white/[0.08] transition-colors cursor-pointer"
            title={isUz ? 'Profil' : 'Profile'}
            aria-label="Open Profile"
          >
            {currentUser?.avatarUrl ? (
              <img
                src={currentUser.avatarUrl}
                alt={currentUser.nickname || currentUser.name}
                referrerPolicy="no-referrer"
                className={`w-7 h-7 rounded-lg object-cover ring-1 ${
                  currentUser.isPremium ? 'ring-[#38bdf8]' : 'ring-[#81b64c]/60'
                }`}
              />
            ) : (
              <div className="w-7 h-7 rounded-lg bg-[#81b64c]/20 flex items-center justify-center text-[#81b64c]">
                <User className="w-4 h-4" />
              </div>
            )}
            <span className="text-xs font-mono-tabular font-bold text-[#4b5049] dark:text-[#d5d8d2]">
              {puzzleStreak}
            </span>
          </button>
        </div>

        {/* Center: Chess Pawn Brand */}
        <button
          type="button"
          onClick={() => onSelectSection('play')}
          className="flex items-center gap-1 sm:gap-1.5 cursor-pointer whitespace-nowrap shrink-0 min-h-[40px] px-1"
        >
          <ChessPawnLogo className="w-6 h-6 shrink-0" />
          <span className="font-display text-[15px] sm:text-lg font-bold tracking-tight text-[#161816] dark:text-white">
            CrownBoard
          </span>
        </button>

        {/* Right: Compact Mobile Action Cluster (no overflow at 360px) */}
        <div className="flex items-center gap-0.5 sm:gap-1 shrink-0">
          <button
            type="button"
            onClick={onOpenPremium}
            className={`inline-flex items-center justify-center gap-1 min-w-[36px] min-h-[36px] sm:px-2 sm:py-1.5 rounded-xl transition-all cursor-pointer ${
              currentUser?.isPremium
                ? 'bg-[#38bdf8]/20 text-[#0284c7] dark:text-[#38bdf8] ring-1 ring-[#38bdf8]/45'
                : 'text-[#0284c7] dark:text-[#38bdf8] hover:bg-[#38bdf8]/15'
            }`}
            title={isUz ? 'CrownBoard Diamond · Premium' : 'CrownBoard Diamond · Premium'}
            aria-label="Premium Diamond"
          >
            <Gem className="w-[18px] h-[18px]" />
            <span className="hidden md:inline text-[11px] font-bold whitespace-nowrap">
              {currentUser?.isPremium
                ? 'Diamond'
                : isUz
                ? 'Premium'
                : 'Diamond'}
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenMessages}
            className="inline-flex items-center justify-center min-w-[36px] min-h-[36px] sm:p-2 rounded-xl text-[#4b5049] dark:text-[#c7ccc6] hover:bg-black/[0.05] dark:hover:bg-white/[0.08] transition-colors cursor-pointer"
            title={isUz ? 'Xabarlar' : 'Messages'}
            aria-label="Messages"
          >
            <MessageSquare className="w-[18px] h-[18px]" />
          </button>

          <button
            type="button"
            onClick={() => onSelectSection('social')}
            className="hidden sm:inline-flex items-center justify-center p-2 rounded-xl text-[#4b5049] dark:text-[#c7ccc6] hover:bg-black/[0.05] dark:hover:bg-white/[0.08] transition-colors cursor-pointer"
            title={isUz ? "Do'stlar" : 'Friends'}
            aria-label="Friends"
          >
            <Users className="w-[18px] h-[18px]" />
          </button>

          {onToggleSnow && (
            <button
              type="button"
              onClick={onToggleSnow}
              className={`inline-flex items-center justify-center min-w-[36px] min-h-[36px] sm:p-2 rounded-xl transition-colors cursor-pointer ${
                snowEnabled
                  ? 'text-[#0284c7] dark:text-[#7dd3fc] bg-[#bae6fd]/35 dark:bg-[#38bdf8]/15'
                  : 'text-[#6c706a] dark:text-[#989793] hover:bg-black/[0.05] dark:hover:bg-white/[0.08]'
              }`}
              title={isUz ? 'Qor yog‘ishini yoqish/o‘chirish' : 'Toggle snowfall'}
              aria-label="Toggle snowfall"
            >
              <Snowflake className="w-[18px] h-[18px]" />
            </button>
          )}

          <button
            type="button"
            onClick={onToggleTheme}
            className="hidden min-[410px]:inline-flex items-center justify-center min-w-[36px] min-h-[36px] sm:p-2 rounded-xl text-[#4b5049] dark:text-[#c7ccc6] hover:bg-black/[0.05] dark:hover:bg-white/[0.08] transition-colors cursor-pointer"
            title={isDark ? 'Light mode' : 'Dark mode'}
            aria-label="Toggle theme"
          >
            {isDark ? (
              <Sun className="w-[18px] h-[18px] text-[#eab308]" />
            ) : (
              <Moon className="w-[18px] h-[18px]" />
            )}
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            className="inline-flex items-center justify-center min-w-[36px] min-h-[36px] sm:p-2 rounded-xl text-[#4b5049] dark:text-[#c7ccc6] hover:bg-black/[0.05] dark:hover:bg-white/[0.08] transition-colors cursor-pointer"
            title={isUz ? 'Sozlamalar' : 'Settings'}
            aria-label="Settings"
          >
            <Settings className="w-[18px] h-[18px]" />
          </button>
        </div>
      </div>
    </header>
  );
}

export function BottomNav({
  activeSection,
  onSelectSection,
  language,
}: {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  language: Language;
}) {
  const isUz = language === 'uz';

  const tabs: Array<{
    id: NavSection;
    en: string;
    uz: string;
    renderIcon: (active: boolean) => React.ReactNode;
  }> = [
    {
      id: 'play',
      en: 'Home',
      uz: 'Asosiy',
      renderIcon: (active) => (
        <svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden="true">
          <path
            d="M12 3.5c-1.8 0-3.2 1.4-3.2 3.1 0 1 .5 1.9 1.3 2.5-1.7.9-2.6 2.7-2.2 4.6.2 1 .7 1.7 1.4 2.3-2.1 1-3.6 3-4 5.2h13.4c-.4-2.2-1.9-4.2-4-5.2.7-.6 1.2-1.3 1.4-2.3.4-1.9-.5-3.7-2.2-4.6.8-.6 1.3-1.5 1.3-2.5 0-1.7-1.4-3.1-3.2-3.1z"
            fill={active ? '#81b64c' : 'currentColor'}
          />
        </svg>
      ),
    },
    {
      id: 'puzzles',
      en: 'Puzzles',
      uz: 'Masalalar',
      renderIcon: () => <Puzzle className="w-5 h-5" />,
    },
    {
      id: 'learn',
      en: 'Learn',
      uz: "O'rganish",
      renderIcon: () => <GraduationCap className="w-5 h-5" />,
    },
    {
      id: 'watch',
      en: 'Watch',
      uz: 'Tomosha',
      renderIcon: () => <Binoculars className="w-5 h-5" />,
    },
    {
      id: 'profile',
      en: 'Profile',
      uz: 'Profil',
      renderIcon: () => <User className="w-5 h-5" />,
    },
    {
      id: 'more',
      en: 'More',
      uz: 'Yana',
      renderIcon: () => <Menu className="w-5 h-5" />,
    },
  ];

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-40 pb-safe winter-frost-bar backdrop-blur-xl border-t border-[#bae6fd]/45 dark:border-[#bae6fd]/16"
      aria-label="Bottom navigation"
    >
      <div className="winter-snow-crest absolute top-0 left-0 right-0 pointer-events-none" aria-hidden="true" />
      <div className="max-w-[760px] mx-auto h-[58px] grid grid-cols-6 items-center px-0.5 sm:px-2">
        {tabs.map((tab) => {
          const isActive =
            activeSection === tab.id ||
            (tab.id === 'more' &&
              (activeSection === 'news' || activeSection === 'social'));

          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectSection(tab.id)}
              className={`relative h-full min-h-[44px] flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer whitespace-nowrap active:scale-95 ${
                isActive
                  ? 'text-[#3c6918] dark:text-white font-semibold'
                  : 'text-[#6c706a] dark:text-[#989793] hover:text-[#161816] dark:hover:text-[#e5e7e2]'
              }`}
            >
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 w-7 h-[2.5px] rounded-b-full bg-[#81b64c]"
                />
              )}
              <span
                className={
                  isActive ? 'text-[#5b8e2c] dark:text-[#81b64c]' : undefined
                }
              >
                {tab.renderIcon(isActive)}
              </span>
              <span className="text-[10px] leading-tight tracking-tight truncate max-w-full px-0.5">
                {isUz ? tab.uz : tab.en}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}

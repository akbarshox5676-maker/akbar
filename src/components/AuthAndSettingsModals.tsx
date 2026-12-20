import { useState } from 'react';
import { Gem, History, MessageSquare, Swords, Trophy, Volume2, X } from 'lucide-react';
import {
  APP_THEMES,
  BOARD_THEMES,
  PIECE_STYLES,
  SOUND_PACKS,
  type AppSettings,
  type CountryCode,
  type PlayerProfile,
} from '../types/chess';
import { chessSound } from '../utils/sound';
import { ChessPiece } from './ChessPiece';

interface AuthModalProps {
  mode: 'login' | 'signup' | null;
  onClose: () => void;
  onAuthenticate: (profile: PlayerProfile) => void;
}

const COUNTRIES: Array<{ code: CountryCode; name: string }> = [
  { code: 'UZ', name: 'Uzbekistan' },
  { code: 'US', name: 'United States' },
  { code: 'NO', name: 'Norway' },
  { code: 'IN', name: 'India' },
  { code: 'GB', name: 'United Kingdom' },
  { code: 'DE', name: 'Germany' },
  { code: 'FR', name: 'France' },
  { code: 'CZ', name: 'Czechia' },
];

export function AuthModal({ mode, onClose, onAuthenticate }: AuthModalProps) {
  const [username, setUsername] = useState('');
  const [country, setCountry] = useState<CountryCode>('UZ');
  const [rating, setRating] = useState('1650');

  if (!mode) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = username.trim() || 'Akbarjon';
    const numericRating = Math.max(400, Math.min(2900, parseInt(rating, 10) || 1600));
    const countryObj = COUNTRIES.find((c) => c.code === country) ?? COUNTRIES[0];

    onAuthenticate({
      name: cleanName,
      rating: numericRating,
      country: countryObj.code,
      countryName: countryObj.name,
      avatarUrl: '/src/assets/images/avatar_challenger_1796818611891.jpg',
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm ios-glass rounded-3xl overflow-hidden text-[#161816] dark:text-[#f2f4f0]"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        <div className="px-5 py-4 border-b border-black/[0.07] dark:border-white/[0.08] flex items-center justify-between">
          <h2 className="text-lg font-semibold">
            {mode === 'signup' ? 'Create Account' : 'Log In to CrownBoard'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-[#5e625d] dark:text-[#949a93] hover:bg-black/[0.06] dark:hover:bg-white/[0.08] cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#5e625d] dark:text-[#9ea49e] mb-1.5">
              Player Name
            </label>
            <input
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="e.g. Akbarjon"
              className="w-full px-3.5 py-2.5 rounded-xl ios-glass-subtle text-sm outline-none focus:border-[#81b64c]"
            />
          </div>

          {mode === 'signup' && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#5e625d] dark:text-[#9ea49e] mb-1.5">
                  Country
                </label>
                <select
                  value={country}
                  onChange={(e) => setCountry(e.target.value as CountryCode)}
                  className="w-full px-3 py-2.5 rounded-xl ios-glass-subtle text-sm outline-none focus:border-[#81b64c]"
                >
                  {COUNTRIES.map((c) => (
                    <option key={c.code} value={c.code} className="bg-white dark:bg-[#1e211f]">
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#5e625d] dark:text-[#9ea49e] mb-1.5">
                  Starting Rating
                </label>
                <input
                  type="number"
                  min={400}
                  max={2900}
                  value={rating}
                  onChange={(e) => setRating(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl ios-glass-subtle text-sm font-mono-tabular outline-none focus:border-[#81b64c]"
                />
              </div>
            </div>
          )}

          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-[#81b64c] hover:bg-[#95c75f] text-[#141a0d] text-xs font-bold transition-colors cursor-pointer"
          >
            {mode === 'signup' ? 'Create Profile' : 'Log In'}
          </button>
        </form>
      </div>
    </div>
  );
}

interface SettingsModalProps {
  isOpen: boolean;
  settings: AppSettings;
  isDark: boolean;
  isMuted: boolean;
  onClose: () => void;
  onUpdateSettings: (next: AppSettings) => void;
  onToggleTheme: () => void;
  onToggleMute: () => void;
  onOpenLeaderboard: () => void;
  onOpenMessages: () => void;
  onOpenPremium: () => void;
  onOpenHistory?: () => void;
  onOpenTournaments?: () => void;
}

export function SettingsModal({
  isOpen,
  settings,
  isDark,
  isMuted,
  onClose,
  onUpdateSettings,
  onToggleTheme,
  onToggleMute,
  onOpenLeaderboard,
  onOpenMessages,
  onOpenPremium,
  onOpenHistory,
  onOpenTournaments,
}: SettingsModalProps) {
  if (!isOpen) return null;
  const isUz = settings.language === 'uz';

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg ios-glass rounded-3xl overflow-hidden text-[#161816] dark:text-[#f2f4f0] max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        <div className="px-5 py-4 border-b border-black/[0.07] dark:border-white/[0.08] flex items-center justify-between shrink-0">
          <h2 className="text-lg font-semibold">
            {isUz ? 'Sozlamalar va Klub' : 'Settings & Club'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-[#5e625d] dark:text-[#949a93] hover:bg-black/[0.06] dark:hover:bg-white/[0.08] cursor-pointer"
            aria-label="Close settings"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-5 text-sm overflow-y-auto chess-scroll">
          {/* Quick Club Actions: Leaderboard, Messages, Premium */}
          <div>
            <div className="text-xs font-semibold text-[#5e625d] dark:text-[#9ea49e] mb-2">
              {isUz ? 'Reyting, Xabarlar va Premium' : 'Rankings, Messages & Premium'}
            </div>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenLeaderboard();
                }}
                className="p-3 rounded-2xl ios-glass-subtle hover:bg-[#eab308]/18 border border-[#eab308]/35 flex flex-col items-center gap-1.5 text-center transition-colors cursor-pointer"
              >
                <Trophy className="w-5 h-5 text-[#eab308]" />
                <span className="text-xs font-bold">
                  {isUz ? 'Reyting' : 'Leaderboard'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenMessages();
                }}
                className="p-3 rounded-2xl ios-glass-subtle hover:bg-[#81b64c]/18 border border-[#81b64c]/35 flex flex-col items-center gap-1.5 text-center transition-colors cursor-pointer"
              >
                <MessageSquare className="w-5 h-5 text-[#81b64c]" />
                <span className="text-xs font-bold">
                  {isUz ? 'Xabarlar' : 'Messages'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenPremium();
                }}
                className="p-3 rounded-2xl ios-glass-subtle hover:bg-[#38bdf8]/18 border border-[#38bdf8]/40 flex flex-col items-center gap-1.5 text-center transition-colors cursor-pointer"
              >
                <Gem className="w-5 h-5 text-[#38bdf8]" />
                <span className="text-xs font-bold">Diamond</span>
              </button>
            </div>

            {(onOpenHistory || onOpenTournaments) && (
              <div className="grid grid-cols-2 gap-2 mt-2">
                {onOpenHistory && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenHistory();
                    }}
                    className="px-3 py-2.5 rounded-2xl ios-glass-subtle hover:bg-white/60 dark:hover:bg-white/[0.1] flex items-center justify-center gap-2 text-xs font-bold cursor-pointer"
                  >
                    <History className="w-4 h-4 text-[#81b64c]" />
                    <span>{isUz ? 'O‘yinlar arxivi' : 'Match Archive'}</span>
                  </button>
                )}
                {onOpenTournaments && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenTournaments();
                    }}
                    className="px-3 py-2.5 rounded-2xl ios-glass-subtle hover:bg-white/60 dark:hover:bg-white/[0.1] flex items-center justify-center gap-2 text-xs font-bold cursor-pointer"
                  >
                    <Swords className="w-4 h-4 text-[#eab308]" />
                    <span>{isUz ? 'Arena turnirlar' : 'Tournaments'}</span>
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Chess Piece Styles (Roman & Ornate Carved Sets) */}
          <div className="pt-3 border-t border-black/[0.06] dark:border-white/[0.08]">
            <div className="font-medium mb-2">
              {isUz ? 'Shaxmat Donalari (Naqshlar)' : 'Chess Piece Set'}
            </div>
            <div className="grid grid-cols-2 gap-2">
              {PIECE_STYLES.map((item) => {
                const active = settings.pieceStyle === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onUpdateSettings({ ...settings, pieceStyle: item.id })}
                    className={`p-2.5 rounded-xl border flex items-center gap-2.5 text-left transition-all cursor-pointer ${
                      active
                        ? 'bg-[#81b64c]/20 border-[#81b64c]'
                        : 'ios-glass-subtle hover:bg-white/60 dark:hover:bg-white/[0.1]'
                    }`}
                  >
                    <div className="w-9 h-9 rounded-lg bg-black/[0.12] dark:bg-white/[0.09] p-1 shrink-0 flex items-center justify-center">
                      <ChessPiece type="k" color="w" pieceStyle={item.id} />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold truncate">
                        {isUz ? item.nameUz : item.name}
                      </div>
                      <div className="text-[10px] text-[#5e625d] dark:text-[#9ea49e] truncate">
                        {isUz ? item.subtitleUz : item.subtitle}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* App Theme Selector */}
          <div className="pt-3 border-t border-black/[0.06] dark:border-white/[0.08]">
            <div className="font-medium mb-2">
              {isUz ? 'Ilova Mavzusi (Theme)' : 'App Theme'}
            </div>
            <div className="grid grid-cols-2 gap-2">
              {APP_THEMES.map((theme) => {
                const active = settings.appTheme === theme.id;
                return (
                  <button
                    key={theme.id}
                    type="button"
                    onClick={() => onUpdateSettings({ ...settings, appTheme: theme.id })}
                    className={`p-2.5 rounded-xl border flex items-center gap-2.5 text-left transition-all cursor-pointer ${
                      active
                        ? 'bg-[#81b64c]/20 border-[#81b64c]'
                        : 'ios-glass-subtle hover:bg-white/60 dark:hover:bg-white/[0.1]'
                    }`}
                  >
                    <span
                      className="w-7 h-7 rounded-lg shrink-0 border border-white/25"
                      style={{
                        background: `linear-gradient(135deg, ${theme.bgPreview}, ${theme.accentPreview})`,
                      }}
                    />
                    <span className="text-xs font-bold truncate">
                      {isUz ? theme.nameUz : theme.name}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Board Theme Swatches */}
          <div className="pt-3 border-t border-black/[0.06] dark:border-white/[0.08]">
            <div className="font-medium mb-2">
              {isUz ? 'Taxta Dizayni' : 'Chessboard Theme'}
            </div>
            <div className="grid grid-cols-3 gap-2">
              {BOARD_THEMES.map((theme) => {
                const active = settings.boardTheme === theme.id;
                return (
                  <button
                    key={theme.id}
                    type="button"
                    onClick={() => onUpdateSettings({ ...settings, boardTheme: theme.id })}
                    className={`p-2 rounded-xl border text-left transition-all cursor-pointer ${
                      active
                        ? 'bg-[#81b64c]/20 border-[#81b64c]'
                        : 'ios-glass-subtle hover:bg-white/60 dark:hover:bg-white/[0.1]'
                    }`}
                  >
                    <div className="grid grid-cols-2 w-full h-7 rounded-md overflow-hidden border border-black/15 dark:border-white/15 mb-1.5">
                      <span style={{ backgroundColor: theme.lightSquare }} />
                      <span style={{ backgroundColor: theme.darkSquare }} />
                      <span style={{ backgroundColor: theme.darkSquare }} />
                      <span style={{ backgroundColor: theme.lightSquare }} />
                    </div>
                    <div className="text-[11px] font-semibold truncate">
                      {isUz ? theme.nameUz : theme.name}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Language */}
          <div className="flex items-center justify-between gap-4 pt-3 border-t border-black/[0.06] dark:border-white/[0.08]">
            <div>
              <div className="font-medium">{isUz ? 'Interfeys tili' : 'Interface Language'}</div>
              <div className="text-xs text-[#5e625d] dark:text-[#949a93]">
                English / O&apos;zbekcha
              </div>
            </div>
            <div className="flex items-center p-0.5 rounded-xl ios-glass-subtle">
              <button
                type="button"
                onClick={() => onUpdateSettings({ ...settings, language: 'en' })}
                className={`px-2.5 py-1 text-xs font-semibold rounded-lg cursor-pointer ${
                  settings.language === 'en'
                    ? 'bg-white dark:bg-white/15 text-[#161816] dark:text-white shadow-xs'
                    : 'text-[#5e625d] dark:text-[#949a93]'
                }`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => onUpdateSettings({ ...settings, language: 'uz' })}
                className={`px-2.5 py-1 text-xs font-semibold rounded-lg cursor-pointer ${
                  settings.language === 'uz'
                    ? 'bg-white dark:bg-white/15 text-[#161816] dark:text-white shadow-xs'
                    : 'text-[#5e625d] dark:text-[#949a93]'
                }`}
              >
                O&apos;zbek
              </button>
            </div>
          </div>

          {/* Sound Packs */}
          <div className="pt-3 border-t border-black/[0.06] dark:border-white/[0.08] space-y-2">
            <div className="font-medium flex items-center gap-1.5">
              <Volume2 className="w-4 h-4 text-[#81b64c]" />
              <span>{isUz ? 'Ovoz paketi' : 'Sound Pack'}</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {SOUND_PACKS.map((pack) => {
                const active = (settings.soundPack ?? 'wood') === pack.id;
                return (
                  <button
                    key={pack.id}
                    type="button"
                    onClick={() => {
                      chessSound.setSoundPack(pack.id);
                      chessSound.playMove();
                      onUpdateSettings({ ...settings, soundPack: pack.id });
                    }}
                    className={`px-2.5 py-2 rounded-xl border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap truncate ${
                      active
                        ? 'bg-[#81b64c]/20 border-[#81b64c]'
                        : 'ios-glass-subtle hover:bg-white/60 dark:hover:bg-white/[0.1]'
                    }`}
                  >
                    {isUz ? pack.nameUz : pack.name}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Toggle Rows */}
          {[
            {
              label: isUz ? 'Qorong‘i rejim' : 'Dark Theme',
              desc: isUz ? 'iOS 26 shaffof qishki tungi oyna' : 'Frosted arctic glass dark mode',
              checked: isDark,
              onToggle: onToggleTheme,
            },
            {
              label: isUz ? 'Qor yog‘ishi effekti' : 'Winter Snowfall',
              desc: isUz ? 'Ekranda sekin tushuvchi qor parchalari' : 'Gentle falling snow across the app',
              checked: settings.snowEnabled !== false,
              onToggle: () =>
                onUpdateSettings({
                  ...settings,
                  snowEnabled: settings.snowEnabled === false,
                }),
            },
            {
              label: isUz ? 'Tovush effektlari' : 'Sound Effects',
              desc: isUz ? 'Yurish va urish ovozlari' : 'Audio cues for moves and captures',
              checked: !isMuted,
              onToggle: onToggleMute,
            },
            {
              label: isUz ? 'Oldindan yurish (Premove)' : 'Enable Premoves',
              desc: isUz
                ? 'Raqib navbatida yurishni rejalashtirish'
                : 'Queue your next move while waiting',
              checked: Boolean(settings.enablePremoves),
              onToggle: () =>
                onUpdateSettings({
                  ...settings,
                  enablePremoves: !settings.enablePremoves,
                }),
            },
            {
              label: isUz ? 'Katak koordinatalari' : 'Board Coordinates',
              desc: isUz ? 'a-h va 1-8 belgilari' : 'Show algebraic file and rank labels',
              checked: settings.showCoordinates,
              onToggle: () =>
                onUpdateSettings({
                  ...settings,
                  showCoordinates: !settings.showCoordinates,
                }),
            },
            {
              label: isUz ? 'Mumkin yurishlar' : 'Legal Move Dots',
              desc: isUz ? 'Ruxsat etilgan kataklarni ko‘rsatish' : 'Highlight legal target squares',
              checked: settings.showLegalHints,
              onToggle: () =>
                onUpdateSettings({
                  ...settings,
                  showLegalHints: !settings.showLegalHints,
                }),
            },
            {
              label: isUz ? 'Ustunlik shkalasi' : 'Evaluation Bar',
              desc: isUz ? 'Taxta yonidagi jonli baho' : 'Show live centipawn balance',
              checked: settings.showEvalBar,
              onToggle: () =>
                onUpdateSettings({
                  ...settings,
                  showEvalBar: !settings.showEvalBar,
                }),
            },
          ].map((item) => (
            <div
              key={item.label}
              className="flex items-center justify-between gap-4 pt-2.5 border-t border-black/[0.06] dark:border-white/[0.06]"
            >
              <div>
                <div className="font-medium">{item.label}</div>
                <div className="text-xs text-[#5e625d] dark:text-[#949a93]">{item.desc}</div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={item.checked}
                onClick={item.onToggle}
                className={`w-11 h-6 rounded-full transition-colors p-0.5 cursor-pointer shrink-0 ${
                  item.checked ? 'bg-[#81b64c]' : 'bg-black/15 dark:bg-white/20'
                }`}
              >
                <span
                  className={`block w-5 h-5 rounded-full bg-white shadow transition-transform ${
                    item.checked ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          ))}
        </div>

        <div className="px-5 py-3.5 bg-white/35 dark:bg-black/25 border-t border-black/[0.07] dark:border-white/[0.08] flex justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-[#81b64c] hover:bg-[#95c75f] text-[#141a0d] text-xs font-bold cursor-pointer"
          >
            {isUz ? 'Tayyor' : 'Done'}
          </button>
        </div>
      </div>
    </div>
  );
}

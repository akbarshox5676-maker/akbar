import { useState } from 'react';
import { Check, Palette } from 'lucide-react';
import { BOARD_THEMES, type BoardThemeId, type Language } from '../types/chess';

interface BoardThemePickerProps {
  currentTheme: BoardThemeId;
  language: Language;
  onSelectTheme: (themeId: BoardThemeId) => void;
}

export function BoardThemePicker({
  currentTheme,
  language,
  onSelectTheme,
}: BoardThemePickerProps) {
  const [open, setOpen] = useState(false);
  const active = BOARD_THEMES.find((t) => t.id === currentTheme) ?? BOARD_THEMES[0];
  const isUz = language === 'uz';

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl ios-glass-subtle hover:bg-white/60 dark:hover:bg-white/[0.12] text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
        aria-expanded={open}
        aria-label="Change board theme"
      >
        <span className="grid grid-cols-2 w-3.5 h-3.5 rounded-[3px] overflow-hidden border border-black/15 dark:border-white/20 shrink-0">
          <span style={{ backgroundColor: active.lightSquare }} />
          <span style={{ backgroundColor: active.darkSquare }} />
          <span style={{ backgroundColor: active.darkSquare }} />
          <span style={{ backgroundColor: active.lightSquare }} />
        </span>
        <Palette className="w-3.5 h-3.5 text-[#548329] dark:text-[#81b64c] hidden sm:block" />
        <span>{isUz ? active.nameUz : active.name}</span>
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-30" onClick={() => setOpen(false)} />
          <div className="absolute right-0 mt-2 w-60 z-40 rounded-2xl ios-glass p-2 space-y-1">
            <div className="px-2.5 py-1 text-[11px] font-semibold text-[#66635b] dark:text-[#9b9891]">
              {isUz ? 'Taxta ko‘rinishi' : 'Board Theme'}
            </div>
            {BOARD_THEMES.map((theme) => {
              const selected = theme.id === currentTheme;
              return (
                <button
                  key={theme.id}
                  type="button"
                  onClick={() => {
                    onSelectTheme(theme.id);
                    setOpen(false);
                  }}
                  className={`w-full flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                    selected
                      ? 'bg-[#81b64c]/22 text-[#3a5c1a] dark:text-[#a8dc73] font-semibold'
                      : 'hover:bg-black/[0.05] dark:hover:bg-white/[0.08]'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <span className="grid grid-cols-2 w-5 h-5 rounded-[4px] overflow-hidden border border-black/15 dark:border-white/20 shrink-0">
                      <span style={{ backgroundColor: theme.lightSquare }} />
                      <span style={{ backgroundColor: theme.darkSquare }} />
                      <span style={{ backgroundColor: theme.darkSquare }} />
                      <span style={{ backgroundColor: theme.lightSquare }} />
                    </span>
                    <span className="truncate">{isUz ? theme.nameUz : theme.name}</span>
                  </span>
                  {selected && <Check className="w-3.5 h-3.5 shrink-0" />}
                </button>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}

import { useState } from 'react';
import { Check, Crown } from 'lucide-react';
import { PIECE_STYLES, type Language, type PieceStyleId } from '../types/chess';
import { ChessPiece } from './ChessPiece';

interface PieceStylePickerProps {
  currentStyle: PieceStyleId;
  language: Language;
  onSelectStyle: (styleId: PieceStyleId) => void;
}

export function PieceStylePicker({
  currentStyle,
  language,
  onSelectStyle,
}: PieceStylePickerProps) {
  const [open, setOpen] = useState(false);
  const active = PIECE_STYLES.find((s) => s.id === currentStyle) ?? PIECE_STYLES[0];
  const isUz = language === 'uz';

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl ios-glass-subtle hover:bg-white/60 dark:hover:bg-white/[0.12] text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
        aria-expanded={open}
        aria-label="Change chess piece style"
      >
        <span className="w-4 h-4 shrink-0 inline-block">
          <ChessPiece type="n" color="w" pieceStyle={currentStyle} />
        </span>
        <Crown className="w-3.5 h-3.5 text-[#c89b3b] hidden sm:block" />
        <span>{isUz ? active.nameUz : active.name}</span>
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-30" onClick={() => setOpen(false)} />
          <div className="absolute right-0 mt-2 w-64 z-40 rounded-2xl ios-glass p-2 space-y-1">
            <div className="px-2.5 py-1 text-[11px] font-semibold text-[#66635b] dark:text-[#9b9891]">
              {isUz ? 'Shaxmat donalari (Naqshlar)' : 'Piece Style & Ornaments'}
            </div>
            {PIECE_STYLES.map((item) => {
              const selected = item.id === currentStyle;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onSelectStyle(item.id);
                    setOpen(false);
                  }}
                  className={`w-full flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                    selected
                      ? 'bg-[#81b64c]/22 text-[#3a5c1a] dark:text-[#a8dc73] font-semibold'
                      : 'hover:bg-black/[0.05] dark:hover:bg-white/[0.08]'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <span className="w-6 h-6 rounded-lg bg-black/[0.08] dark:bg-white/[0.08] p-0.5 shrink-0 flex items-center justify-center">
                      <ChessPiece type="k" color="w" pieceStyle={item.id} />
                    </span>
                    <span className="min-w-0 text-left">
                      <span className="block truncate font-semibold">
                        {isUz ? item.nameUz : item.name}
                      </span>
                      <span className="block truncate text-[10px] text-[#5e625d] dark:text-[#9ea49e]">
                        {isUz ? item.subtitleUz : item.subtitle}
                      </span>
                    </span>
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

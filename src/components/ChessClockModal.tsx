import { useEffect, useRef, useState } from 'react';
import { Clock, Pause, Play, RotateCcw, X } from 'lucide-react';
import type { Language } from '../types/chess';
import { chessSound } from '../utils/sound';

interface ChessClockModalProps {
  isOpen: boolean;
  language: Language;
  onClose: () => void;
}

const CLOCK_PRESETS = [
  { id: '1_0', label: '1 | 0', seconds: 60, inc: 0 },
  { id: '3_2', label: '3 | 2', seconds: 180, inc: 2 },
  { id: '5_0', label: '5 | 0', seconds: 300, inc: 0 },
  { id: '10_0', label: '10 | 0', seconds: 600, inc: 0 },
  { id: '15_10', label: '15 | 10', seconds: 900, inc: 10 },
];

function fmtClock(tenths: number): string {
  const safe = Math.max(0, tenths);
  const totalSec = Math.floor(safe / 10);
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  if (safe < 100) {
    const t = safe % 10;
    return `${m}:${String(s).padStart(2, '0')}.${t}`;
  }
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function ChessClockModal({ isOpen, language, onClose }: ChessClockModalProps) {
  const isUz = language === 'uz';
  const [presetId, setPresetId] = useState('5_0');
  const preset = CLOCK_PRESETS.find((p) => p.id === presetId) ?? CLOCK_PRESETS[2];

  const [whiteTenths, setWhiteTenths] = useState(preset.seconds * 10);
  const [blackTenths, setBlackTenths] = useState(preset.seconds * 10);
  const [activeSide, setActiveSide] = useState<'w' | 'b' | null>(null);
  const [paused, setPaused] = useState(false);
  const [whiteMoves, setWhiteMoves] = useState(0);
  const [blackMoves, setBlackMoves] = useState(0);
  const [flagged, setFlagged] = useState<'w' | 'b' | null>(null);
  const lastSecRef = useRef<number>(-1);

  const resetWithPreset = (id: string) => {
    const p = CLOCK_PRESETS.find((item) => item.id === id) ?? CLOCK_PRESETS[2];
    setPresetId(id);
    setWhiteTenths(p.seconds * 10);
    setBlackTenths(p.seconds * 10);
    setActiveSide(null);
    setPaused(false);
    setWhiteMoves(0);
    setBlackMoves(0);
    setFlagged(null);
    lastSecRef.current = -1;
  };

  useEffect(() => {
    if (!isOpen || !activeSide || paused || flagged) return;
    const interval = window.setInterval(() => {
      if (activeSide === 'w') {
        setWhiteTenths((prev) => {
          const next = Math.max(0, prev - 1);
          const sec = Math.floor(next / 10);
          if (next > 0 && next < 100 && sec !== lastSecRef.current) {
            lastSecRef.current = sec;
            chessSound.playLowTime();
          }
          if (next === 0) {
            setFlagged('w');
            chessSound.playGameEnd(false);
          }
          return next;
        });
      } else {
        setBlackTenths((prev) => {
          const next = Math.max(0, prev - 1);
          const sec = Math.floor(next / 10);
          if (next > 0 && next < 100 && sec !== lastSecRef.current) {
            lastSecRef.current = sec;
            chessSound.playLowTime();
          }
          if (next === 0) {
            setFlagged('b');
            chessSound.playGameEnd(false);
          }
          return next;
        });
      }
    }, 100);
    return () => window.clearInterval(interval);
  }, [activeSide, flagged, isOpen, paused]);

  if (!isOpen) return null;

  const handleTap = (side: 'w' | 'b') => {
    if (flagged || paused) return;
    if (activeSide === null) {
      setActiveSide(side === 'w' ? 'b' : 'w');
      chessSound.playMove();
      return;
    }
    if (activeSide !== side) return;
    if (side === 'w') {
      setWhiteTenths((t) => t + preset.inc * 10);
      setWhiteMoves((m) => m + 1);
      setActiveSide('b');
    } else {
      setBlackTenths((t) => t + preset.inc * 10);
      setBlackMoves((m) => m + 1);
      setActiveSide('w');
    }
    lastSecRef.current = -1;
    chessSound.playMove();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-[#0b1320] text-white"
      role="dialog"
      aria-modal="true"
      aria-label="Physical Chess Clock"
    >
      {/* Top Player Pad (rotated 180deg for opposite tabletop player) */}
      <button
        type="button"
        onClick={() => handleTap('b')}
        className={`flex-1 flex flex-col items-center justify-center gap-2 p-6 rotate-180 transition-colors cursor-pointer select-none ${
          flagged === 'b'
            ? 'bg-[#991b1b] text-white'
            : activeSide === 'b' && !paused
            ? 'bg-[#81b64c] text-[#0f1709]'
            : 'bg-[#162334] text-[#dbeafe]'
        }`}
      >
        <div className="text-xs font-semibold opacity-75 font-mono-tabular">
          {isUz ? 'Qora' : 'Black'} · {blackMoves} {isUz ? 'yurish' : 'moves'}
        </div>
        <div className="font-mono-tabular font-extrabold text-6xl sm:text-8xl tracking-tight">
          {fmtClock(blackTenths)}
        </div>
        {flagged === 'b' && (
          <div className="text-sm font-bold">{isUz ? 'Vaqt tugadi!' : 'Flagged!'}</div>
        )}
      </button>

      {/* Center Control Strip */}
      <div className="px-3 py-3 bg-[#09101a] border-y border-white/10 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 overflow-x-auto">
          <Clock className="w-4 h-4 text-[#7dd3fc] shrink-0 mr-1" />
          {CLOCK_PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => resetWithPreset(p.id)}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-mono-tabular font-bold transition-colors cursor-pointer whitespace-nowrap ${
                presetId === p.id
                  ? 'bg-[#38bdf8] text-[#06121f]'
                  : 'bg-white/10 hover:bg-white/20 text-white'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={!activeSide || Boolean(flagged)}
            onClick={() => setPaused((p) => !p)}
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 disabled:opacity-35 cursor-pointer"
            aria-label={paused ? 'Resume clock' : 'Pause clock'}
          >
            {paused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={() => resetWithPreset(presetId)}
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 cursor-pointer"
            aria-label="Reset clock"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-white/10 hover:bg-[#dc2626] cursor-pointer"
            aria-label="Close clock"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Bottom Player Pad */}
      <button
        type="button"
        onClick={() => handleTap('w')}
        className={`flex-1 flex flex-col items-center justify-center gap-2 p-6 transition-colors cursor-pointer select-none ${
          flagged === 'w'
            ? 'bg-[#991b1b] text-white'
            : activeSide === 'w' && !paused
            ? 'bg-[#81b64c] text-[#0f1709]'
            : 'bg-[#162334] text-[#dbeafe]'
        }`}
      >
        <div className="font-mono-tabular font-extrabold text-6xl sm:text-8xl tracking-tight">
          {fmtClock(whiteTenths)}
        </div>
        <div className="text-xs font-semibold opacity-75 font-mono-tabular">
          {isUz ? 'Oq' : 'White'} · {whiteMoves} {isUz ? 'yurish' : 'moves'}
        </div>
        {flagged === 'w' && (
          <div className="text-sm font-bold">{isUz ? 'Vaqt tugadi!' : 'Flagged!'}</div>
        )}
      </button>
    </div>
  );
}

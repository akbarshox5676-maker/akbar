import { useMemo, useState } from 'react';
import { Chess, type Square } from 'chess.js';
import {
  Activity,
  AlertTriangle,
  ChevronFirst,
  ChevronLast,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  X,
} from 'lucide-react';
import type { BoardThemeId, Language, MoveClassification } from '../types/chess';
import { analyzeGameFromPgnOrSans, extractSansFromPgn } from '../utils/chessEngine';
import { Chessboard } from './Chessboard';

interface GameReviewModalProps {
  isOpen: boolean;
  title: string;
  pgnOrSans: string | string[];
  opening?: string;
  resultLabel?: string;
  eloDelta?: number;
  boardTheme: BoardThemeId;
  language: Language;
  onClose: () => void;
}

const CLASS_STYLE: Record<
  MoveClassification,
  { symbol: string; labelEn: string; labelUz: string; textClass: string; dotClass: string }
> = {
  best: {
    symbol: '★',
    labelEn: 'Best',
    labelUz: 'Eng yaxshi',
    textClass: 'text-[#4e7a24] dark:text-[#92d156]',
    dotClass: 'bg-[#81b64c]',
  },
  excellent: {
    symbol: '!',
    labelEn: 'Excellent',
    labelUz: 'A’lo',
    textClass: 'text-[#15803d] dark:text-[#4ade80]',
    dotClass: 'bg-[#22c55e]',
  },
  good: {
    symbol: '·',
    labelEn: 'Good',
    labelUz: 'Yaxshi',
    textClass: 'text-[#4a5568] dark:text-[#cbd5e1]',
    dotClass: 'bg-[#94a3b8]',
  },
  inaccuracy: {
    symbol: '?!',
    labelEn: 'Inaccuracy',
    labelUz: 'Noaniq',
    textClass: 'text-[#b45309] dark:text-[#fbbf24]',
    dotClass: 'bg-[#f59e0b]',
  },
  mistake: {
    symbol: '?',
    labelEn: 'Mistake',
    labelUz: 'Xato',
    textClass: 'text-[#c2410c] dark:text-[#fb923c]',
    dotClass: 'bg-[#f97316]',
  },
  blunder: {
    symbol: '??',
    labelEn: 'Blunder',
    labelUz: 'Qo‘pol xato',
    textClass: 'text-[#b91c1c] dark:text-[#f87171]',
    dotClass: 'bg-[#ef4444]',
  },
};

function formatEvalText(cp: number): string {
  const pawns = cp / 100;
  return `${pawns >= 0 ? '+' : ''}${pawns.toFixed(1)}`;
}

export function GameReviewModal({
  isOpen,
  title,
  pgnOrSans,
  opening,
  resultLabel,
  eloDelta,
  boardTheme,
  language,
  onClose,
}: GameReviewModalProps) {
  const isUz = language === 'uz';
  const [selectedPly, setSelectedPly] = useState(0);

  const sans = useMemo(() => {
    if (Array.isArray(pgnOrSans)) return pgnOrSans;
    return extractSansFromPgn(pgnOrSans);
  }, [pgnOrSans]);

  const report = useMemo(() => analyzeGameFromPgnOrSans(sans), [sans]);

  const safePly = Math.min(selectedPly, report.moves.length);
  const currentMove = safePly > 0 ? report.moves[safePly - 1] : null;
  const displayedFen = currentMove ? currentMove.fenAfter : new Chess().fen();

  const lastMove = useMemo<{ from: Square; to: Square } | null>(() => {
    if (safePly === 0) return null;
    const c = new Chess();
    let lm: { from: Square; to: Square } | null = null;
    for (let i = 0; i < safePly; i++) {
      try {
        const m = c.move(sans[i]);
        if (m) lm = { from: m.from, to: m.to };
      } catch {
        break;
      }
    }
    return lm;
  }, [sans, safePly]);

  if (!isOpen) return null;

  const evalPoints = report.evalSeries;
  const svgW = 360;
  const svgH = 74;
  const maxIdx = Math.max(1, evalPoints.length - 1);
  const polyCoords = evalPoints
    .map((val, idx) => {
      const x = (idx / maxIdx) * svgW;
      const clamped = Math.max(-800, Math.min(800, val));
      const y = svgH / 2 - (clamped / 800) * (svgH / 2 - 4);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
  const areaCoords = `0,${svgH} ${polyCoords} ${svgW},${svgH}`;
  const markerX = (safePly / maxIdx) * svgW;

  const classKeys: MoveClassification[] = ['best', 'good', 'inaccuracy', 'mistake', 'blunder'];

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[92vh] ios-glass rounded-3xl overflow-hidden flex flex-col text-[#161816] dark:text-[#f2f4f0]"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="review-modal-title"
      >
        <div className="px-5 py-3.5 border-b border-black/[0.08] dark:border-white/[0.08] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-[#81b64c]/20 text-[#4e7a24] dark:text-[#81b64c] flex items-center justify-center shrink-0">
              <Activity className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 id="review-modal-title" className="text-base font-bold truncate">
                {title}
              </h2>
              <div className="text-xs text-[#5e625d] dark:text-[#9ea49e] truncate">
                {[opening, resultLabel].filter(Boolean).join(' · ') ||
                  (isUz ? 'O‘yin aniqligi tahlili' : 'Full Move Accuracy Review')}
                {typeof eloDelta === 'number' && eloDelta !== 0 && (
                  <span
                    className={`ml-2 font-mono-tabular font-bold ${
                      eloDelta > 0
                        ? 'text-[#4e7a24] dark:text-[#92d156]'
                        : 'text-[#b91c1c] dark:text-[#f87171]'
                    }`}
                  >
                    {eloDelta > 0 ? `+${eloDelta}` : eloDelta} Elo
                  </span>
                )}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl hover:bg-black/[0.07] dark:hover:bg-white/[0.1] cursor-pointer"
            aria-label="Close review"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 sm:p-5 overflow-y-auto chess-scroll grid grid-cols-1 lg:grid-cols-[minmax(0,360px)_1fr] gap-5 items-start">
          {/* Board + Replay Controls */}
          <div className="space-y-3 max-w-[380px] w-full mx-auto">
            <Chessboard
              fen={displayedFen}
              flipped={false}
              canInteract={false}
              lastMove={lastMove}
              hintMove={null}
              boardTheme={boardTheme}
              onMove={() => false}
            />

            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setSelectedPly(0)}
                  disabled={safePly === 0}
                  className="p-2 rounded-xl ios-glass-subtle disabled:opacity-35 cursor-pointer"
                  aria-label="Start position"
                >
                  <ChevronFirst className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedPly((p) => Math.max(0, p - 1))}
                  disabled={safePly === 0}
                  className="p-2 rounded-xl ios-glass-subtle disabled:opacity-35 cursor-pointer"
                  aria-label="Previous move"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedPly((p) => Math.min(report.moves.length, p + 1))}
                  disabled={safePly >= report.moves.length}
                  className="p-2 rounded-xl ios-glass-subtle disabled:opacity-35 cursor-pointer"
                  aria-label="Next move"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedPly(report.moves.length)}
                  disabled={safePly >= report.moves.length}
                  className="p-2 rounded-xl ios-glass-subtle disabled:opacity-35 cursor-pointer"
                  aria-label="Final move"
                >
                  <ChevronLast className="w-4 h-4" />
                </button>
              </div>

              <div className="text-xs font-mono-tabular font-bold px-3 py-1.5 rounded-xl ios-glass-subtle">
                {formatEvalText(evalPoints[safePly] ?? 0)}
              </div>
            </div>

            {currentMove && (
              <div className="p-3 rounded-2xl ios-glass-subtle space-y-1">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-bold font-mono-tabular">
                    {currentMove.moveNumber}.
                    {currentMove.color === 'b' ? '..' : ''} {currentMove.san}
                  </span>
                  <span className={`font-bold ${CLASS_STYLE[currentMove.classification].textClass}`}>
                    {CLASS_STYLE[currentMove.classification].symbol}{' '}
                    {isUz
                      ? CLASS_STYLE[currentMove.classification].labelUz
                      : CLASS_STYLE[currentMove.classification].labelEn}
                  </span>
                </div>
                {currentMove.bestSan && currentMove.cpLoss > 60 && (
                  <div className="text-[11px] text-[#5e625d] dark:text-[#a8a7a3] flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-[#81b64c] shrink-0" />
                    <span>
                      {isUz ? 'Kuchliroq yurish:' : 'Better move:'}{' '}
                      <strong className="font-mono-tabular text-[#161816] dark:text-white">
                        {currentMove.bestSan}
                      </strong>
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Accuracy, Curve & Move Table */}
          <div className="space-y-4 min-w-0">
            {report.moves.length === 0 ? (
              <div className="p-6 rounded-2xl ios-glass-subtle text-center text-sm text-[#5e625d] dark:text-[#9ea49e] flex flex-col items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-[#f59e0b]" />
                <span>
                  {isUz
                    ? 'Tahlil qilish uchun kamida 1 ta yurish kerak.'
                    : 'Play at least one move to generate a game review.'}
                </span>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3.5 rounded-2xl ios-glass-subtle">
                    <div className="text-[11px] text-[#5e625d] dark:text-[#9ea49e]">
                      {isUz ? 'Oqlar aniqligi' : 'White Accuracy'}
                    </div>
                    <div className="font-display text-2xl font-bold font-mono-tabular mt-0.5">
                      {report.whiteAccuracy.toFixed(1)}%
                    </div>
                  </div>
                  <div className="p-3.5 rounded-2xl ios-glass-subtle">
                    <div className="text-[11px] text-[#5e625d] dark:text-[#9ea49e]">
                      {isUz ? 'Qoralar aniqligi' : 'Black Accuracy'}
                    </div>
                    <div className="font-display text-2xl font-bold font-mono-tabular mt-0.5">
                      {report.blackAccuracy.toFixed(1)}%
                    </div>
                  </div>
                </div>

                {/* Clickable Evaluation Curve */}
                <div className="p-3 rounded-2xl ios-glass-subtle space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] text-[#5e625d] dark:text-[#9ea49e]">
                    <span>{isUz ? 'Ustunlik grafigi' : 'Evaluation Curve'}</span>
                    <span className="font-mono-tabular">
                      {safePly}/{report.moves.length}
                    </span>
                  </div>
                  <svg
                    viewBox={`0 0 ${svgW} ${svgH}`}
                    className="w-full h-[74px] rounded-xl bg-black/15 dark:bg-black/35 cursor-pointer"
                    onClick={(e) => {
                      const rect = e.currentTarget.getBoundingClientRect();
                      const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
                      setSelectedPly(Math.round(ratio * report.moves.length));
                    }}
                  >
                    <line
                      x1={0}
                      y1={svgH / 2}
                      x2={svgW}
                      y2={svgH / 2}
                      stroke="rgba(148,163,184,0.4)"
                      strokeDasharray="3 3"
                    />
                    <polygon points={areaCoords} fill="rgba(129,182,76,0.22)" />
                    <polyline
                      points={polyCoords}
                      fill="none"
                      stroke="#81b64c"
                      strokeWidth={2}
                      strokeLinejoin="round"
                    />
                    <line
                      x1={markerX}
                      y1={0}
                      x2={markerX}
                      y2={svgH}
                      stroke="#f8fafc"
                      strokeWidth={1.5}
                      opacity={0.85}
                    />
                  </svg>
                </div>

                {/* Classification Summary */}
                <div className="grid grid-cols-5 gap-1.5 text-center text-[11px]">
                  {classKeys.map((k) => {
                    const meta = CLASS_STYLE[k];
                    const wCount = report.counts.w[k] + (k === 'best' ? report.counts.w.excellent : 0);
                    const bCount = report.counts.b[k] + (k === 'best' ? report.counts.b.excellent : 0);
                    return (
                      <div key={k} className="p-2 rounded-xl ios-glass-subtle">
                        <div className={`font-bold ${meta.textClass}`}>
                          {meta.symbol} {isUz ? meta.labelUz : meta.labelEn}
                        </div>
                        <div className="font-mono-tabular text-[#5e625d] dark:text-[#b8beb7] mt-0.5">
                          {wCount} / {bCount}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Scrollable Move Breakdown */}
                <div className="max-h-56 overflow-y-auto chess-scroll divide-y divide-black/[0.06] dark:divide-white/[0.07] rounded-2xl ios-glass-subtle">
                  {report.moves.map((m) => {
                    const meta = CLASS_STYLE[m.classification];
                    const isActive = safePly === m.ply;
                    return (
                      <button
                        key={m.ply}
                        type="button"
                        onClick={() => setSelectedPly(m.ply)}
                        className={`w-full px-3 py-2 flex items-center justify-between gap-2 text-xs text-left transition-colors cursor-pointer ${
                          isActive
                            ? 'bg-[#81b64c]/22 font-bold'
                            : 'hover:bg-black/[0.04] dark:hover:bg-white/[0.06]'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="font-mono-tabular text-[#5e625d] dark:text-[#9ea49e] w-9 shrink-0">
                            {m.moveNumber}.{m.color === 'b' ? '..' : ''}
                          </span>
                          <span className="font-mono-tabular font-semibold">{m.san}</span>
                          <span className={`w-2 h-2 rounded-full shrink-0 ${meta.dotClass}`} />
                          <span className={`text-[11px] truncate ${meta.textClass}`}>
                            {meta.symbol} {isUz ? meta.labelUz : meta.labelEn}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 shrink-0 font-mono-tabular">
                          {m.bestSan && m.cpLoss > 95 && (
                            <span className="text-[10px] text-[#5e625d] dark:text-[#9ea49e]">
                              {isUz ? 'Tav:' : 'Best:'} {m.bestSan}
                            </span>
                          )}
                          <span className="text-[11px]">{formatEvalText(m.evalAfter)}</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

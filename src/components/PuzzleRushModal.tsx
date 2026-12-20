import { useEffect, useMemo, useRef, useState } from 'react';
import { Chess, type PieceSymbol, type Square } from 'chess.js';
import { Flame, RotateCcw, Timer, Trophy, X, XCircle, Zap } from 'lucide-react';
import { PUZZLES, type ChessPuzzle } from '../data/chessContent';
import type { BoardThemeId, Language } from '../types/chess';
import { chessSound } from '../utils/sound';
import { Chessboard } from './Chessboard';

interface PuzzleRushModalProps {
  isOpen: boolean;
  boardTheme: BoardThemeId;
  language: Language;
  onClose: () => void;
  onPuzzleSolved?: () => void;
  onRushCompleted?: (score: number) => void;
}

const RUSH_DURATION_SEC = 180;
const MAX_STRIKES = 3;

function shufflePuzzles(list: ChessPuzzle[]): ChessPuzzle[] {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function formatSec(sec: number): string {
  const s = Math.max(0, sec);
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${String(rem).padStart(2, '0')}`;
}

export function PuzzleRushModal({
  isOpen,
  boardTheme,
  language,
  onClose,
  onPuzzleSolved,
  onRushCompleted,
}: PuzzleRushModalProps) {
  const isUz = language === 'uz';
  const [phase, setPhase] = useState<'ready' | 'playing' | 'over'>('ready');
  const [queue, setQueue] = useState<ChessPuzzle[]>(() => shufflePuzzles(PUZZLES));
  const [qIdx, setQIdx] = useState(0);
  const [stepIdx, setStepIdx] = useState(0);
  const [fen, setFen] = useState(PUZZLES[0].fen);
  const [lastMove, setLastMove] = useState<{ from: Square; to: Square } | null>(null);
  const [timeLeft, setTimeLeft] = useState(RUSH_DURATION_SEC);
  const [score, setScore] = useState(0);
  const [strikes, setStrikes] = useState(0);
  const [feedback, setFeedback] = useState<'correct' | 'wrong' | null>(null);
  const [bestScore, setBestScore] = useState<number>(() => {
    try {
      return parseInt(localStorage.getItem('crownboard_rush_best') || '0', 10) || 0;
    } catch {
      return 0;
    }
  });
  const reportedRef = useRef(false);

  const activePuzzle = useMemo(() => queue[qIdx % queue.length], [qIdx, queue]);

  const startRush = () => {
    const nextQueue = shufflePuzzles(PUZZLES);
    setQueue(nextQueue);
    setQIdx(0);
    setStepIdx(0);
    setFen(nextQueue[0].fen);
    setLastMove(null);
    setTimeLeft(RUSH_DURATION_SEC);
    setScore(0);
    setStrikes(0);
    setFeedback(null);
    reportedRef.current = false;
    setPhase('playing');
    chessSound.playGameStart();
  };

  useEffect(() => {
    if (!isOpen) {
      setPhase('ready');
      setFeedback(null);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || phase !== 'playing') return;
    const id = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          setPhase('over');
          return 0;
        }
        if (prev <= 11) {
          chessSound.playLowTime();
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [isOpen, phase]);

  useEffect(() => {
    if (phase === 'over' && !reportedRef.current) {
      reportedRef.current = true;
      chessSound.playGameEnd(score > 0);
      if (score > bestScore) {
        setBestScore(score);
        try {
          localStorage.setItem('crownboard_rush_best', String(score));
        } catch {
          // ignore
        }
      }
      onRushCompleted?.(score);
    }
  }, [bestScore, onRushCompleted, phase, score]);

  if (!isOpen) return null;

  const advancePuzzle = (nextIndex: number) => {
    const next = queue[nextIndex % queue.length];
    setQIdx(nextIndex);
    setStepIdx(0);
    setFen(next.fen);
    setLastMove(null);
  };

  const handleMove = (from: Square, to: Square, promotion?: PieceSymbol): boolean => {
    if (phase !== 'playing') return false;
    const game = new Chess(fen);
    let move;
    try {
      move = game.move({ from, to, promotion: promotion ?? 'q' });
    } catch {
      return false;
    }
    if (!move) return false;

    const expected = activePuzzle.solutionSans[stepIdx];
    if (move.san === expected) {
      setLastMove({ from: move.from, to: move.to });
      const nextStep = stepIdx + 1;
      if (nextStep >= activePuzzle.solutionSans.length) {
        chessSound.playCapture();
        setFen(game.fen());
        setScore((s) => s + 1);
        setFeedback('correct');
        onPuzzleSolved?.();
        window.setTimeout(() => {
          setFeedback(null);
          advancePuzzle(qIdx + 1);
        }, 320);
      } else {
        chessSound.playMove();
        const reply = game.move(activePuzzle.solutionSans[nextStep]);
        setFen(game.fen());
        if (reply) setLastMove({ from: reply.from, to: reply.to });
        setStepIdx(nextStep + 1);
      }
      return true;
    }

    chessSound.playLowTime();
    setFeedback('wrong');
    const nextStrikes = strikes + 1;
    setStrikes(nextStrikes);
    if (nextStrikes >= MAX_STRIKES) {
      window.setTimeout(() => setPhase('over'), 260);
    } else {
      window.setTimeout(() => {
        setFeedback(null);
        advancePuzzle(qIdx + 1);
      }, 420);
    }
    return false;
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/55 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label="Puzzle Rush"
    >
      <div className="w-full max-w-[820px] max-h-[92vh] overflow-y-auto chess-scroll rounded-3xl ios-glass p-4 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-[#f59e0b]/20 text-[#b45309] dark:text-[#fbbf24] flex items-center justify-center">
              <Zap className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold">
                {isUz ? 'Tezkor Masala Poygasi' : 'Puzzle Rush'}
              </h2>
              <p className="text-xs text-[#5e625d] dark:text-[#9cb1c7]">
                {isUz
                  ? '3 daqiqa · 3 ta xato imkoniyati'
                  : '3 minutes · 3 strikes limit'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl ios-glass-subtle hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
            aria-label="Close Puzzle Rush"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {phase === 'ready' && (
          <div className="rounded-2xl ios-glass-subtle p-6 text-center space-y-4">
            <div className="flex items-center justify-center gap-6 text-sm">
              <div>
                <div className="text-2xl font-display font-bold font-mono-tabular text-[#0284c7] dark:text-[#7dd3fc]">
                  3:00
                </div>
                <div className="text-xs text-[#5e625d] dark:text-[#9cb1c7]">
                  {isUz ? 'Vaqt' : 'Timer'}
                </div>
              </div>
              <div>
                <div className="text-2xl font-display font-bold font-mono-tabular text-[#b45309] dark:text-[#fbbf24]">
                  {bestScore}
                </div>
                <div className="text-xs text-[#5e625d] dark:text-[#9cb1c7]">
                  {isUz ? 'Eng yaxshi rekord' : 'Personal Best'}
                </div>
              </div>
              <div>
                <div className="text-2xl font-display font-bold font-mono-tabular text-[#b91c1c] dark:text-[#fca5a5]">
                  {MAX_STRIKES}
                </div>
                <div className="text-xs text-[#5e625d] dark:text-[#9cb1c7]">
                  {isUz ? 'Xato limiti' : 'Strikes'}
                </div>
              </div>
            </div>

            <p className="text-xs text-[#4a4e49] dark:text-[#cbd5e1] max-w-md mx-auto">
              {isUz
                ? 'Qisqa vaqt ichida iloji boricha ko‘proq taktik masalalarni xatosiz yeching. Har bir to‘g‘ri masala sizga ball va Kunlik Missiya progressini beradi.'
                : 'Solve as many tactical puzzles as possible before time runs out or you hit 3 strikes. Every solved puzzle counts toward Daily Missions.'}
            </p>

            <button
              type="button"
              onClick={startRush}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-[#81b64c] hover:bg-[#95c75f] text-[#141a0d] text-sm font-bold cursor-pointer shadow-sm"
            >
              <Flame className="w-4 h-4" />
              <span>{isUz ? 'Poygani Boshlash' : 'Start Rush'}</span>
            </button>
          </div>
        )}

        {phase === 'playing' && (
          <div className="grid grid-cols-1 md:grid-cols-[minmax(0,440px)_1fr] gap-4 items-start">
            <div className="w-full max-w-[440px] mx-auto relative">
              <Chessboard
                fen={fen}
                flipped={false}
                canInteract={feedback === null}
                lastMove={lastMove}
                hintMove={null}
                boardTheme={boardTheme}
                onMove={handleMove}
              />
              {feedback && (
                <div
                  className={`absolute inset-x-4 bottom-4 px-4 py-2 rounded-xl text-center text-xs font-bold shadow-lg ${
                    feedback === 'correct'
                      ? 'bg-[#81b64c] text-[#141a0d]'
                      : 'bg-[#dc2626] text-white'
                  }`}
                >
                  {feedback === 'correct'
                    ? isUz
                      ? 'To‘g‘ri! +1'
                      : 'Correct! +1'
                    : isUz
                    ? 'Xato yurish!'
                    : 'Strike!'}
                </div>
              )}
            </div>

            <div className="space-y-3">
              <div className="rounded-2xl ios-glass-subtle p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs text-[#5e625d] dark:text-[#9cb1c7]">
                    <Timer className="w-4 h-4" />
                    <span>{isUz ? 'Qolgan vaqt' : 'Time Left'}</span>
                  </span>
                  <span
                    className={`font-mono-tabular text-2xl font-bold ${
                      timeLeft <= 20
                        ? 'text-[#dc2626] dark:text-[#f87171]'
                        : 'text-[#161816] dark:text-white'
                    }`}
                  >
                    {formatSec(timeLeft)}
                  </span>
                </div>

                <div className="flex items-center justify-between border-t border-black/[0.06] dark:border-white/[0.08] pt-3">
                  <span className="text-xs text-[#5e625d] dark:text-[#9cb1c7]">
                    {isUz ? 'Yechilgan' : 'Score'}
                  </span>
                  <span className="font-mono-tabular text-xl font-bold text-[#4e7a24] dark:text-[#81b64c]">
                    {score}
                  </span>
                </div>

                <div className="flex items-center justify-between border-t border-black/[0.06] dark:border-white/[0.08] pt-3">
                  <span className="text-xs text-[#5e625d] dark:text-[#9cb1c7]">
                    {isUz ? 'Xatolar' : 'Strikes'}
                  </span>
                  <div className="flex items-center gap-1">
                    {Array.from({ length: MAX_STRIKES }).map((_, idx) => (
                      <XCircle
                        key={idx}
                        className={`w-5 h-5 ${
                          idx < strikes
                            ? 'text-[#dc2626] dark:text-[#f87171]'
                            : 'text-black/15 dark:text-white/15'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              </div>

              <div className="rounded-2xl ios-glass-subtle p-4 space-y-1.5">
                <div className="text-xs text-[#5e625d] dark:text-[#9cb1c7]">
                  {activePuzzle.theme} · <span className="font-mono-tabular">{activePuzzle.rating}</span>
                </div>
                <div className="text-sm font-bold">{activePuzzle.title}</div>
                <p className="text-xs text-[#4a4e49] dark:text-[#cbd5e1]">
                  {isUz
                    ? 'Oq donalar bilan eng kuchli yurishni toping.'
                    : 'Find the best move for White.'}
                </p>
              </div>

              <button
                type="button"
                onClick={startRush}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl ios-glass-subtle hover:bg-black/5 dark:hover:bg-white/10 text-xs font-semibold cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{isUz ? 'Qaytadan boshlash' : 'Restart Rush'}</span>
              </button>
            </div>
          </div>
        )}

        {phase === 'over' && (
          <div className="rounded-2xl ios-glass-subtle p-6 text-center space-y-4">
            <Trophy className="w-10 h-10 text-[#eab308] mx-auto" />
            <div className="space-y-1">
              <h3 className="font-display text-xl font-bold">
                {isUz ? 'Poyga yakunlandi!' : 'Rush Finished!'}
              </h3>
              <p className="text-sm text-[#4a4e49] dark:text-[#cbd5e1] font-mono-tabular">
                {isUz
                  ? `Natija: ${score} ta masala · Rekord: ${bestScore}`
                  : `Final Score: ${score} · Personal Best: ${bestScore}`}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={startRush}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#81b64c] hover:bg-[#95c75f] text-[#141a0d] text-xs font-bold cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{isUz ? 'Yana o‘ynash' : 'Play Again'}</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2.5 rounded-xl ios-glass-subtle text-xs font-semibold cursor-pointer"
              >
                {isUz ? 'Yopish' : 'Close'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

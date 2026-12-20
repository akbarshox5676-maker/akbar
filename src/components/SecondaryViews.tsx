import { useEffect, useMemo, useState } from 'react';
import { Chess, type PieceSymbol, type Square } from 'chess.js';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronFirst,
  ChevronLast,
  ChevronLeft,
  ChevronRight,
  Copy,
  ExternalLink,
  Lightbulb,
  Link2,
  Pause,
  Play,
  Radio,
  RefreshCw,
  RotateCcw,
  Swords,
  Tv,
  UserPlus,
  WifiOff,
  XCircle,
} from 'lucide-react';
import {
  LEARN_LESSONS,
  NEWS_ARTICLES,
  PUZZLES,
  SOCIAL_FRIENDS,
  WATCH_GAMES,
  type SocialFriend,
} from '../data/chessContent';
import type {
  BoardThemeId,
  Language,
  LiveRoomSummary,
} from '../types/chess';
import { chessSound } from '../utils/sound';
import { Chessboard } from './Chessboard';
import { CountryFlag } from './CountryFlag';

export function PuzzlesView({
  boardTheme,
  onPuzzleSolved,
  onOpenPuzzleRush,
}: {
  boardTheme: BoardThemeId;
  onPuzzleSolved?: () => void;
  onOpenPuzzleRush?: () => void;
}) {
  const [puzzleIdx, setPuzzleIdx] = useState(0);
  const puzzle = PUZZLES[puzzleIdx];

  const [fen, setFen] = useState(puzzle.fen);
  const [stepIdx, setStepIdx] = useState(0);
  const [status, setStatus] = useState<'solving' | 'wrong' | 'solved'>('solving');
  const [showHint, setShowHint] = useState(false);
  const [streak, setStreak] = useState<number>(() => {
    try {
      return parseInt(localStorage.getItem('crownboard_puzzle_streak') || '0', 10) || 0;
    } catch {
      return 0;
    }
  });
  const [lastMove, setLastMove] = useState<{ from: Square; to: Square } | null>(null);

  const loadPuzzle = (idx: number) => {
    const next = PUZZLES[idx];
    setPuzzleIdx(idx);
    setFen(next.fen);
    setStepIdx(0);
    setStatus('solving');
    setShowHint(false);
    setLastMove(null);
  };

  const handlePuzzleMove = (from: Square, to: Square, promotion?: PieceSymbol) => {
    if (status === 'solved') return false;

    const chess = new Chess(fen);
    let move;
    try {
      move = chess.move({ from, to, promotion: promotion ?? 'q' });
    } catch {
      return false;
    }
    if (!move) return false;

    const expectedSan = puzzle.solutionSans[stepIdx];
    if (move.san === expectedSan) {
      chessSound.playCapture();
      setLastMove({ from: move.from, to: move.to });

      const nextStep = stepIdx + 1;
      if (nextStep >= puzzle.solutionSans.length) {
        setFen(chess.fen());
        setStatus('solved');
        chessSound.playGameEnd(true);
        onPuzzleSolved?.();
        setStreak((s) => {
          const updated = s + 1;
          try {
            localStorage.setItem('crownboard_puzzle_streak', String(updated));
          } catch {
            // ignore
          }
          return updated;
        });
      } else {
        const replySan = puzzle.solutionSans[nextStep];
        const reply = chess.move(replySan);
        setFen(chess.fen());
        if (reply) setLastMove({ from: reply.from, to: reply.to });
        setStepIdx(nextStep + 1);
        setStatus('solving');
      }
      return true;
    } else {
      chessSound.playMove();
      setStatus('wrong');
      setStreak(0);
      return false;
    }
  };

  return (
    <div className="max-w-[1120px] mx-auto grid grid-cols-1 lg:grid-cols-[minmax(0,560px)_1fr] gap-6 items-start">
      <div className="w-full max-w-[560px] mx-auto">
        <Chessboard
          fen={fen}
          flipped={false}
          canInteract={status !== 'solved'}
          lastMove={lastMove}
          hintMove={null}
          boardTheme={boardTheme}
          onMove={handlePuzzleMove}
        />
      </div>

      <div className="ios-glass rounded-2xl p-5 space-y-5">
        <div>
          <div className="flex items-center gap-2 text-xs text-[#5e625d] dark:text-[#9ea49e]">
            <span>{puzzle.theme}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular">Rated {puzzle.rating}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular">Streak {streak}</span>
          </div>
          <h1 className="text-xl font-bold mt-1">{puzzle.title}</h1>
          <p className="text-sm text-[#4a4e49] dark:text-[#b8beb7] mt-1">
            Find the winning move for White. Drag and drop or click a piece to play.
          </p>
        </div>

        {status === 'solved' && (
          <div className="p-3.5 rounded-xl bg-[#81b64c]/18 border border-[#81b64c]/40 flex items-center gap-2.5 text-sm font-semibold text-[#3a5c1a] dark:text-[#a8dc73]">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>Puzzle solved cleanly.</span>
          </div>
        )}

        {status === 'wrong' && (
          <div className="p-3.5 rounded-xl bg-[#dc2626]/12 border border-[#dc2626]/35 flex items-center gap-2.5 text-sm font-medium text-[#b91c1c] dark:text-[#fca5a5]">
            <XCircle className="w-4 h-4 shrink-0" />
            <span>Not the strongest continuation. Try another candidate move.</span>
          </div>
        )}

        {showHint && (
          <div className="p-3.5 rounded-xl ios-glass-subtle text-xs text-[#3c403b] dark:text-[#d4d8d3]">
            {puzzle.hint}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2.5 pt-1">
          <button
            type="button"
            onClick={() => setShowHint((h) => !h)}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl ios-glass-subtle hover:bg-white/70 dark:hover:bg-white/[0.12] text-xs font-semibold cursor-pointer"
          >
            <Lightbulb className="w-3.5 h-3.5 text-[#81b64c]" />
            <span>{showHint ? 'Hide Hint' : 'Show Hint'}</span>
          </button>

          <button
            type="button"
            onClick={() => loadPuzzle(puzzleIdx)}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl ios-glass-subtle hover:bg-white/70 dark:hover:bg-white/[0.12] text-xs font-semibold cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Retry</span>
          </button>

          {onOpenPuzzleRush && (
            <button
              type="button"
              onClick={onOpenPuzzleRush}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#f59e0b]/20 hover:bg-[#f59e0b]/30 text-[#92400e] dark:text-[#fbbf24] text-xs font-bold cursor-pointer"
            >
              <span>Puzzle Rush (3m)</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => loadPuzzle((puzzleIdx + 1) % PUZZLES.length)}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#81b64c] hover:bg-[#95c75f] text-[#141a0d] text-xs font-bold cursor-pointer ml-auto"
          >
            <span>Next Puzzle</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="pt-3 border-t border-black/[0.07] dark:border-white/[0.08] space-y-2">
          <div className="text-xs font-semibold text-[#5e625d] dark:text-[#9ea49e]">
            Puzzle Queue
          </div>
          <div className="grid grid-cols-2 gap-2">
            {PUZZLES.map((p, i) => (
              <button
                key={p.id}
                type="button"
                onClick={() => loadPuzzle(i)}
                className={`p-2.5 rounded-xl text-left border text-xs transition-colors cursor-pointer ${
                  i === puzzleIdx
                    ? 'bg-[#81b64c]/18 border-[#81b64c] font-semibold'
                    : 'ios-glass-subtle'
                }`}
              >
                <div className="truncate">{p.title}</div>
                <div className="text-[11px] font-mono-tabular text-[#5e625d] dark:text-[#949a93]">
                  {p.theme} · {p.rating}
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function LearnView({ boardTheme }: { boardTheme: BoardThemeId }) {
  const [lessonIdx, setLessonIdx] = useState(0);
  const [ply, setPly] = useState(1);
  const lesson = LEARN_LESSONS[lessonIdx];

  const { fen, lastMove } = useMemo(() => {
    const c = new Chess();
    let lm: { from: Square; to: Square } | null = null;
    for (let i = 0; i < Math.min(ply, lesson.moves.length); i++) {
      const m = c.move(lesson.moves[i]);
      if (m) lm = { from: m.from, to: m.to };
    }
    return { fen: c.fen(), lastMove: lm };
  }, [lesson.moves, ply]);

  const currentNote =
    ply === 0
      ? lesson.description
      : lesson.notes[ply - 1] ?? lesson.description;

  return (
    <div className="max-w-[1120px] mx-auto grid grid-cols-1 lg:grid-cols-[minmax(0,560px)_1fr] gap-6 items-start">
      <div className="w-full max-w-[560px] mx-auto">
        <Chessboard
          fen={fen}
          flipped={false}
          canInteract={false}
          lastMove={lastMove}
          hintMove={null}
          boardTheme={boardTheme}
          onMove={() => false}
        />
      </div>

      <div className="ios-glass rounded-2xl p-5 space-y-5">
        <div>
          <div className="text-xs text-[#5e625d] dark:text-[#9ea49e]">
            {lesson.category} · {lesson.duration}
          </div>
          <h1 className="text-xl font-bold mt-1">{lesson.title}</h1>
        </div>

        <div className="p-3.5 rounded-xl ios-glass-subtle text-sm leading-relaxed">
          {currentNote}
        </div>

        <div className="flex flex-wrap gap-1.5">
          {lesson.moves.map((san, idx) => (
            <button
              key={`${san}-${idx}`}
              type="button"
              onClick={() => setPly(idx + 1)}
              className={`px-2.5 py-1 rounded-lg text-xs font-mono-tabular transition-colors cursor-pointer ${
                ply === idx + 1
                  ? 'bg-[#81b64c] text-[#141a0d] font-bold'
                  : 'ios-glass-subtle hover:bg-white/70 dark:hover:bg-white/[0.12]'
              }`}
            >
              {idx % 2 === 0 ? `${Math.floor(idx / 2) + 1}. ` : ''}
              {san}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setPly((p) => Math.max(0, p - 1))}
            disabled={ply === 0}
            className="px-3.5 py-2 rounded-xl ios-glass-subtle text-xs font-semibold disabled:opacity-40 cursor-pointer"
          >
            Previous
          </button>
          <button
            type="button"
            onClick={() => setPly((p) => Math.min(lesson.moves.length, p + 1))}
            disabled={ply >= lesson.moves.length}
            className="px-4 py-2 rounded-xl bg-[#81b64c] hover:bg-[#95c75f] text-[#141a0d] text-xs font-bold disabled:opacity-40 cursor-pointer"
          >
            Next Step
          </button>
        </div>

        <div className="pt-3 border-t border-black/[0.07] dark:border-white/[0.08] space-y-2">
          <div className="text-xs font-semibold text-[#5e625d] dark:text-[#9ea49e]">
            Curriculum
          </div>
          {LEARN_LESSONS.map((l, idx) => (
            <button
              key={l.id}
              type="button"
              onClick={() => {
                setLessonIdx(idx);
                setPly(1);
              }}
              className={`w-full p-3 rounded-xl text-left border transition-colors cursor-pointer ${
                idx === lessonIdx
                  ? 'bg-[#81b64c]/18 border-[#81b64c]'
                  : 'ios-glass-subtle'
              }`}
            >
              <div className="text-sm font-semibold">{l.title}</div>
              <div className="text-xs text-[#5e625d] dark:text-[#949a93] mt-0.5">
                {l.category} · {l.duration}
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

interface LiveTvChannelEntry {
  channel: string;
  user: { name: string; title?: string };
  rating: number;
  gameId: string;
  color?: 'white' | 'black';
}

interface BroadcastVideoItem {
  id: string;
  title: string;
  channel: string;
}

interface LiveStreamPlayer {
  color: 'white' | 'black';
  name: string;
  title?: string;
  rating: number;
  seconds?: number;
}

const FALLBACK_VIDEOS: BroadcastVideoItem[] = [
  {
    id: 'IoOAvFw0JMY',
    title: 'Sindarov vs Gukesh · FIDE World Championship',
    channel: 'Chess.com',
  },
  {
    id: 'AVcos_iCUjg',
    title: 'Speed Chess Championship: Wesley So vs Praggnanandhaa',
    channel: 'Chess.com',
  },
  {
    id: 'h-e6plrKyeQ',
    title: 'FIDE World Championship Game 12 Highlights',
    channel: 'Chess.com',
  },
  {
    id: '_nmV_lN4Ohw',
    title: 'FIDE World Championship Game 11 Broadcast',
    channel: 'Chess.com',
  },
];

function formatClockSeconds(sec?: number): string {
  if (typeof sec !== 'number' || Number.isNaN(sec)) return '--:--';
  const clamped = Math.max(0, Math.floor(sec));
  const m = Math.floor(clamped / 60);
  const s = clamped % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function WatchView({
  boardTheme,
  isOffline = false,
  language = 'en',
  onSpectateRoom,
}: {
  boardTheme: BoardThemeId;
  isOffline?: boolean;
  language?: Language;
  onSpectateRoom?: (code: string) => void;
}) {
  const isUz = language === 'uz';
  const [liveRooms, setLiveRooms] = useState<LiveRoomSummary[]>([]);

  useEffect(() => {
    if (isOffline) return;
    let active = true;
    const loadRooms = () => {
      fetch('/api/live-games')
        .then((r) => (r.ok ? r.json() : null))
        .then((data: { games?: LiveRoomSummary[] } | null) => {
          if (active && data?.games) setLiveRooms(data.games);
        })
        .catch(() => {});
    };
    loadRooms();
    const id = window.setInterval(loadRooms, 6000);
    return () => {
      active = false;
      window.clearInterval(id);
    };
  }, [isOffline]);

  const [videos, setVideos] = useState<BroadcastVideoItem[]>(FALLBACK_VIDEOS);
  const [selectedVideoId, setSelectedVideoId] = useState<string>(FALLBACK_VIDEOS[0].id);

  // Real-time SSE live Lichess TV stream state
  const [liveStreamMode, setLiveStreamMode] = useState(true);
  const [streamConnected, setStreamConnected] = useState(false);
  const [streamFen, setStreamFen] = useState<string>(new Chess().fen());
  const [streamLastMove, setStreamLastMove] = useState<{ from: Square; to: Square } | null>(null);
  const [streamOrientation, setStreamOrientation] = useState<'white' | 'black'>('white');
  const [streamGameId, setStreamGameId] = useState<string | null>(null);
  const [streamPlayers, setStreamPlayers] = useState<{
    white: LiveStreamPlayer;
    black: LiveStreamPlayer;
  } | null>(null);

  // Ongoing Lichess TV featured channels
  const [tvChannels, setTvChannels] = useState<LiveTvChannelEntry[]>([]);
  const [tvLoading, setTvLoading] = useState(false);
  const [liveGameMeta, setLiveGameMeta] = useState<{
    title: string;
    subtitle: string;
    moves: string[];
  } | null>(null);

  const [boardTab, setBoardTab] = useState<'live' | 'replays'>('live');
  const [gameIdx, setGameIdx] = useState(0);
  const [ply, setPly] = useState(6);
  const [autoPlay, setAutoPlay] = useState(false);

  // Load real verified YouTube broadcast videos from server RSS cache
  useEffect(() => {
    if (isOffline) return;
    let active = true;
    fetch('/api/tv/videos')
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { videos?: BroadcastVideoItem[] } | null) => {
        if (!active || !data?.videos?.length) return;
        setVideos(data.videos);
        setSelectedVideoId(data.videos[0].id);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [isOffline]);

  // Real-time SSE GM Chess TV stream
  useEffect(() => {
    if (isOffline || boardTab !== 'live' || !liveStreamMode) {
      setStreamConnected(false);
      return;
    }

    const es = new EventSource('/api/tv/stream');
    es.onopen = () => setStreamConnected(true);
    es.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data) as {
          t?: string;
          d?: {
            id?: string;
            orientation?: 'white' | 'black';
            fen?: string;
            lm?: string;
            wc?: number;
            bc?: number;
            players?: Array<{
              color: 'white' | 'black';
              user?: { name?: string; title?: string };
              rating?: number;
              seconds?: number;
            }>;
          };
        };

        if (msg.t === 'featured' && msg.d) {
          setStreamConnected(true);
          if (msg.d.id) setStreamGameId(msg.d.id);
          if (msg.d.orientation) setStreamOrientation(msg.d.orientation);
          if (msg.d.fen) setStreamFen(msg.d.fen);
          setStreamLastMove(null);

          const w = msg.d.players?.find((p) => p.color === 'white');
          const b = msg.d.players?.find((p) => p.color === 'black');
          if (w && b) {
            setStreamPlayers({
              white: {
                color: 'white',
                name: w.user?.name ?? 'White GM',
                title: w.user?.title,
                rating: w.rating ?? 2700,
                seconds: w.seconds,
              },
              black: {
                color: 'black',
                name: b.user?.name ?? 'Black GM',
                title: b.user?.title,
                rating: b.rating ?? 2700,
                seconds: b.seconds,
              },
            });
          }
        } else if (msg.t === 'fen' && msg.d) {
          setStreamConnected(true);
          if (msg.d.fen) setStreamFen(msg.d.fen);
          if (msg.d.lm && msg.d.lm.length >= 4) {
            setStreamLastMove({
              from: msg.d.lm.slice(0, 2) as Square,
              to: msg.d.lm.slice(2, 4) as Square,
            });
          }
          setStreamPlayers((prev) =>
            prev
              ? {
                  white: { ...prev.white, seconds: msg.d?.wc ?? prev.white.seconds },
                  black: { ...prev.black, seconds: msg.d?.bc ?? prev.black.seconds },
                }
              : prev
          );
        }
      } catch {
        // ignore malformed SSE chunk
      }
    };
    es.onerror = () => setStreamConnected(false);

    return () => {
      es.close();
      setStreamConnected(false);
    };
  }, [boardTab, isOffline, liveStreamMode]);

  const fetchLiveTv = async () => {
    if (isOffline) return;
    setTvLoading(true);
    try {
      const resp = await fetch('/api/tv');
      if (!resp.ok) return;
      const data = (await resp.json()) as Record<
        string,
        {
          user?: { name?: string; title?: string };
          rating?: number;
          gameId?: string;
          color?: 'white' | 'black';
        }
      >;
      const preferred = ['best', 'bullet', 'blitz', 'rapid', 'classical'];
      const entries: LiveTvChannelEntry[] = [];
      for (const key of preferred) {
        const item = data[key];
        if (item?.gameId && item?.user?.name) {
          entries.push({
            channel: key === 'best' ? 'Top Rated' : key.charAt(0).toUpperCase() + key.slice(1),
            user: { name: item.user.name, title: item.user.title },
            rating: item.rating ?? 2500,
            gameId: item.gameId,
            color: item.color,
          });
        }
      }
      setTvChannels(entries);
    } catch {
      // ignore transient TV feed error
    } finally {
      setTvLoading(false);
    }
  };

  useEffect(() => {
    fetchLiveTv();
    const timer = window.setInterval(fetchLiveTv, 20000);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOffline]);

  const loadLiveTvGame = async (entry: LiveTvChannelEntry) => {
    if (isOffline) return;
    setAutoPlay(false);
    try {
      const resp = await fetch(`/api/tv/game/${entry.gameId}`);
      if (!resp.ok) return;
      const data = (await resp.json()) as {
        moves?: string;
        players?: {
          white?: { user?: { name?: string; title?: string }; rating?: number };
          black?: { user?: { name?: string; title?: string }; rating?: number };
        };
        opening?: { name?: string };
      };
      const sans = (data.moves ?? '').trim().split(/\s+/).filter(Boolean);
      const wName = data.players?.white?.user?.name ?? entry.user.name;
      const bName = data.players?.black?.user?.name ?? 'Live Opponent';
      const wRating = data.players?.white?.rating ?? entry.rating;
      const bRating = data.players?.black?.rating ?? entry.rating;
      setLiveGameMeta({
        title: `${wName} (${wRating}) vs ${bName} (${bRating})`,
        subtitle: `Lichess TV ${entry.channel}${
          data.opening?.name ? ` · ${data.opening.name}` : ''
        }`,
        moves: sans,
      });
      setLiveStreamMode(false);
      setBoardTab('live');
      setPly(sans.length);
    } catch {
      // ignore fetch error
    }
  };

  const activeVideo = videos.find((v) => v.id === selectedVideoId) ?? videos[0];
  const classicGame = WATCH_GAMES[gameIdx];
  const isShowingSseStream = boardTab === 'live' && liveStreamMode && !isOffline;
  const activeMoves =
    boardTab === 'live' && liveGameMeta ? liveGameMeta.moves : classicGame.moves;

  useEffect(() => {
    if (!autoPlay || isShowingSseStream) return;
    const id = window.setInterval(() => {
      setPly((p) => {
        if (p >= activeMoves.length) {
          setAutoPlay(false);
          return p;
        }
        chessSound.playMove();
        return p + 1;
      });
    }, 900);
    return () => window.clearInterval(id);
  }, [autoPlay, activeMoves.length, isShowingSseStream]);

  const { fen: replayFen, lastMove: replayLastMove } = useMemo(() => {
    const c = new Chess();
    let lm: { from: Square; to: Square } | null = null;
    for (let i = 0; i < Math.min(ply, activeMoves.length); i++) {
      try {
        const m = c.move(activeMoves[i]);
        if (m) lm = { from: m.from, to: m.to };
      } catch {
        break;
      }
    }
    return { fen: c.fen(), lastMove: lm };
  }, [activeMoves, ply]);

  const displayedFen = isShowingSseStream ? streamFen : replayFen;
  const displayedLastMove = isShowingSseStream ? streamLastMove : replayLastMove;

  const topStreamPlayer =
    streamOrientation === 'black' ? streamPlayers?.white : streamPlayers?.black;
  const bottomStreamPlayer =
    streamOrientation === 'black' ? streamPlayers?.black : streamPlayers?.white;

  return (
    <div className="max-w-[1160px] mx-auto space-y-6 pb-20">
      {/* Real Online Live Video Broadcast Stage */}
      <section className="ios-glass rounded-3xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#dc2626]/16 flex items-center justify-center text-[#dc2626] dark:text-[#f87171]">
              <Radio className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h1 className="font-display text-lg font-bold truncate">
                {isUz ? 'Turnir Video Efirlari' : 'Chess Tournament Broadcasts'}
              </h1>
              <p className="text-xs text-[#5e625d] dark:text-[#9ea49e] truncate">
                {activeVideo.channel} · {activeVideo.title}
              </p>
            </div>
          </div>

          <a
            href={`https://www.youtube.com/watch?v=${activeVideo.id}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl ios-glass-subtle hover:bg-white/70 dark:hover:bg-white/[0.12] text-xs font-semibold shrink-0 self-start sm:self-auto"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>{isUz ? 'YouTube’da ochish' : 'Open on YouTube'}</span>
          </a>
        </div>

        {/* Selectable tournament video chips */}
        <div className="flex items-center gap-2 overflow-x-auto chess-scroll pb-1">
          {videos.slice(0, 6).map((vid) => (
            <button
              key={vid.id}
              type="button"
              onClick={() => setSelectedVideoId(vid.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer shrink-0 ${
                vid.id === activeVideo.id
                  ? 'bg-[#81b64c] text-[#141a0d] font-bold'
                  : 'ios-glass-subtle hover:bg-white/70 dark:hover:bg-white/[0.12]'
              }`}
            >
              {vid.channel}: {vid.title.slice(0, 34)}
              {vid.title.length > 34 ? '…' : ''}
            </button>
          ))}
        </div>

        {isOffline ? (
          <div className="aspect-video w-full rounded-2xl ios-glass-subtle flex flex-col items-center justify-center gap-2 text-center p-6">
            <WifiOff className="w-8 h-8 text-[#f59e0b]" />
            <div className="text-sm font-bold">
              {isUz
                ? 'Onlayn video uchun internet aloqasi kerak'
                : 'Internet connection required for live video'}
            </div>
            <p className="text-xs text-[#5e625d] dark:text-[#9ea49e] max-w-md">
              {isUz
                ? 'Hozir oflayn rejimdasiz. Quyidagi klassik o‘yinlar tahlilini ko‘rishingiz yoki Bot bilan o‘ynashingiz mumkin.'
                : 'You can still study classic tournament replays below or switch to Play vs Bot.'}
            </p>
          </div>
        ) : (
          <div className="aspect-video w-full rounded-2xl overflow-hidden bg-black border border-white/15 shadow-lg">
            <iframe
              key={activeVideo.id}
              src={`https://www.youtube.com/embed/${activeVideo.id}?rel=0&playsinline=1`}
              title={activeVideo.title}
              className="w-full h-full border-0"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              referrerPolicy="strict-origin-when-cross-origin"
              allowFullScreen
            />
          </div>
        )}
      </section>

      {/* Real-Time Live Lichess TV Board + Classic Replays */}
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,560px)_1fr] gap-6 items-start">
        <div className="w-full max-w-[560px] mx-auto space-y-2">
          {isShowingSseStream && topStreamPlayer && (
            <div className="px-3.5 py-2 rounded-xl ios-glass flex items-center justify-between text-xs">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-2.5 h-2.5 rounded-full bg-[#3a3a36] border border-white/30 shrink-0" />
                {topStreamPlayer.title && (
                  <span className="font-bold text-[#c43e3e]">{topStreamPlayer.title}</span>
                )}
                <span className="font-bold truncate">{topStreamPlayer.name}</span>
                <span className="text-[#5e625d] dark:text-[#9ea49e] font-mono-tabular">
                  ({topStreamPlayer.rating})
                </span>
              </div>
              <span className="font-mono-tabular font-bold text-sm">
                {formatClockSeconds(topStreamPlayer.seconds)}
              </span>
            </div>
          )}

          <Chessboard
            fen={displayedFen}
            flipped={isShowingSseStream && streamOrientation === 'black'}
            canInteract={false}
            lastMove={displayedLastMove}
            hintMove={null}
            boardTheme={boardTheme}
            onMove={() => false}
          />

          {isShowingSseStream && bottomStreamPlayer && (
            <div className="px-3.5 py-2 rounded-xl ios-glass flex items-center justify-between text-xs">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-2.5 h-2.5 rounded-full bg-[#f0f2ee] border border-black/20 shrink-0" />
                {bottomStreamPlayer.title && (
                  <span className="font-bold text-[#c43e3e]">{bottomStreamPlayer.title}</span>
                )}
                <span className="font-bold truncate">{bottomStreamPlayer.name}</span>
                <span className="text-[#5e625d] dark:text-[#9ea49e] font-mono-tabular">
                  ({bottomStreamPlayer.rating})
                </span>
              </div>
              <span className="font-mono-tabular font-bold text-sm">
                {formatClockSeconds(bottomStreamPlayer.seconds)}
              </span>
            </div>
          )}
        </div>

        <div className="ios-glass rounded-2xl p-5 space-y-4">
          <div className="grid grid-cols-2 p-1 rounded-xl ios-glass-subtle">
            <button
              type="button"
              onClick={() => {
                setAutoPlay(false);
                setBoardTab('live');
                setLiveStreamMode(true);
              }}
              className={`py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer flex items-center justify-center gap-1.5 ${
                boardTab === 'live'
                  ? 'bg-[#81b64c] text-[#141a0d]'
                  : 'text-[#444843] dark:text-[#b4bab3]'
              }`}
            >
              <Tv className="w-3.5 h-3.5" />
              <span>{isUz ? 'Jonli Efir (Real vaqt)' : 'Live TV Stream'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setAutoPlay(false);
                setLiveStreamMode(false);
                setBoardTab('replays');
                setPly(6);
              }}
              className={`py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                boardTab === 'replays'
                  ? 'bg-[#81b64c] text-[#141a0d]'
                  : 'text-[#444843] dark:text-[#b4bab3]'
              }`}
            >
              {isUz ? 'Klassik Partiyalar' : 'Classic Replays'}
            </button>
          </div>

          {!isOffline && (
            <div className="rounded-xl ios-glass-subtle p-3 space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold">
                <span>{isUz ? 'Jonli foydalanuvchi o‘yinlari' : 'Live Player Rooms'}</span>
                <span className="font-mono-tabular text-[#5e625d] dark:text-[#9cb1c7]">
                  {liveRooms.length}
                </span>
              </div>
              {liveRooms.length === 0 ? (
                <p className="text-[11px] text-[#5e625d] dark:text-[#9cb1c7]">
                  {isUz
                    ? 'Hozircha faol xona yo‘q. Onlayn o‘yin boshlansa shu yerda ko‘rinadi.'
                    : 'No active player rooms right now. Start an online match to appear here.'}
                </p>
              ) : (
                <div className="space-y-1.5">
                  {liveRooms.map((rm) => (
                    <div
                      key={rm.code}
                      className="flex items-center justify-between gap-2 text-xs px-2.5 py-2 rounded-lg bg-white/50 dark:bg-white/[0.06]"
                    >
                      <div className="min-w-0 truncate">
                        <span className="font-semibold">{rm.whiteName}</span>
                        <span className="opacity-60 mx-1">vs</span>
                        <span className="font-semibold">{rm.blackName}</span>
                        <span className="text-[11px] font-mono-tabular opacity-65 ml-1.5">
                          · {rm.moveCount} {isUz ? 'yurish' : 'plies'}
                        </span>
                      </div>
                      {onSpectateRoom && (
                        <button
                          type="button"
                          onClick={() => onSpectateRoom(rm.code)}
                          className="px-2.5 py-1 rounded-lg bg-[#38bdf8] text-[#06121f] text-[11px] font-bold cursor-pointer shrink-0"
                        >
                          {isUz ? 'Kuzatish' : 'Watch'}
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {isShowingSseStream ? (
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 font-bold text-[#4e7a24] dark:text-[#92d156]">
                  <span
                    className={`w-2 h-2 rounded-full ${
                      streamConnected ? 'bg-[#81b64c] animate-pulse' : 'bg-[#f59e0b]'
                    }`}
                  />
                  {streamConnected
                    ? isUz
                      ? 'Jonli Lichess TV · Hozir o‘ynalmoqda'
                      : 'Live Lichess TV · Real-Time Feed'
                    : isUz
                    ? 'Jonli oqimga ulanilmoqda...'
                    : 'Connecting to live TV feed...'}
                </span>
                {streamGameId && (
                  <span className="font-mono-tabular text-[#5e625d] dark:text-[#9ea49e]">
                    #{streamGameId}
                  </span>
                )}
              </div>
              <h2 className="text-lg font-bold">
                {streamPlayers
                  ? `${streamPlayers.white.name} (${streamPlayers.white.rating}) vs ${streamPlayers.black.name} (${streamPlayers.black.rating})`
                  : isUz
                  ? 'Grossmeysterlar partiyasi yuklanmoqda...'
                  : 'Loading live Grandmaster match...'}
              </h2>
              <p className="text-xs text-[#5e625d] dark:text-[#9ea49e]">
                {isUz
                  ? 'Har bir yurish va vaqt real vaqtda avtomatik yangilanadi.'
                  : 'Moves and clocks update automatically in real time.'}
              </p>
            </div>
          ) : (
            <>
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="text-xs text-[#5e625d] dark:text-[#9ea49e]">
                    {boardTab === 'live' && liveGameMeta
                      ? liveGameMeta.subtitle
                      : `${classicGame.event} · ${classicGame.year} · ${classicGame.result}`}
                  </div>
                  {boardTab === 'live' && !isOffline && (
                    <button
                      type="button"
                      onClick={() => setLiveStreamMode(true)}
                      className="text-xs font-bold text-[#4e7a24] dark:text-[#81b64c] hover:underline cursor-pointer"
                    >
                      {isUz ? '← Jonli efirga qaytish' : '← Back to Live Stream'}
                    </button>
                  )}
                </div>
                <h2 className="text-lg font-bold mt-1">
                  {boardTab === 'live' && liveGameMeta
                    ? liveGameMeta.title
                    : `${classicGame.white} vs ${classicGame.black}`}
                </h2>
                {(boardTab === 'replays' || !liveGameMeta) && (
                  <p className="text-xs text-[#4a4e49] dark:text-[#b8beb7] mt-1">
                    {classicGame.summary}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setAutoPlay(false);
                    setPly(0);
                  }}
                  className="p-2 rounded-xl ios-glass-subtle cursor-pointer"
                  aria-label="Start"
                >
                  <ChevronFirst className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAutoPlay(false);
                    setPly((p) => Math.max(0, p - 1));
                  }}
                  className="p-2 rounded-xl ios-glass-subtle cursor-pointer"
                  aria-label="Previous"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setAutoPlay((a) => !a)}
                  className="px-4 py-2 rounded-xl bg-[#81b64c] hover:bg-[#95c75f] text-[#141a0d] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  {autoPlay ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  <span>{autoPlay ? 'Pause' : 'Replay'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAutoPlay(false);
                    setPly((p) => Math.min(activeMoves.length, p + 1));
                  }}
                  className="p-2 rounded-xl ios-glass-subtle cursor-pointer"
                  aria-label="Next"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAutoPlay(false);
                    setPly(activeMoves.length);
                  }}
                  className="p-2 rounded-xl ios-glass-subtle cursor-pointer"
                  aria-label="End"
                >
                  <ChevronLast className="w-4 h-4" />
                </button>
              </div>

              <div className="max-h-36 overflow-y-auto chess-scroll flex flex-wrap gap-1.5 pt-1">
                {activeMoves.map((san, idx) => (
                  <button
                    key={`${san}-${idx}`}
                    type="button"
                    onClick={() => {
                      setAutoPlay(false);
                      setPly(idx + 1);
                    }}
                    className={`px-2 py-1 rounded-lg text-xs font-mono-tabular cursor-pointer ${
                      ply === idx + 1 ? 'bg-[#81b64c]/25 font-bold' : 'ios-glass-subtle'
                    }`}
                  >
                    {idx % 2 === 0 ? `${Math.floor(idx / 2) + 1}. ` : ''}
                    {san}
                  </button>
                ))}
              </div>
            </>
          )}

          {boardTab === 'live' ? (
            <div className="pt-3 border-t border-black/[0.07] dark:border-white/[0.08] space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#5e625d] dark:text-[#9ea49e]">
                  {isUz ? 'Boshqa jonli partiyalar (Lichess TV)' : 'Switch Live Channel'}
                </span>
                <button
                  type="button"
                  onClick={fetchLiveTv}
                  disabled={tvLoading || isOffline}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#4e7a24] dark:text-[#81b64c] cursor-pointer disabled:opacity-40"
                >
                  <RefreshCw className={`w-3 h-3 ${tvLoading ? 'animate-spin' : ''}`} />
                  <span>{isUz ? 'Yangilash' : 'Refresh'}</span>
                </button>
              </div>

              {tvChannels.length === 0 ? (
                <div className="p-3 rounded-xl ios-glass-subtle text-xs text-[#5e625d] dark:text-[#9ea49e]">
                  {isOffline
                    ? isUz
                      ? 'Oflayn rejimda jonli partiyalar yuklanmaydi.'
                      : 'Live TV matches unavailable offline.'
                    : isUz
                    ? 'Jonli o‘yinlar yuklanmoqda...'
                    : 'Loading live matches...'}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {tvChannels.map((entry) => (
                    <button
                      key={`${entry.channel}-${entry.gameId}`}
                      type="button"
                      onClick={() => loadLiveTvGame(entry)}
                      className="p-3 rounded-xl text-left ios-glass-subtle hover:bg-[#81b64c]/15 border border-transparent hover:border-[#81b64c]/50 transition-colors cursor-pointer"
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-[#4e7a24] dark:text-[#81b64c]">
                        <span>{entry.channel}</span>
                        <span className="font-mono-tabular">{entry.rating}</span>
                      </div>
                      <div className="text-xs font-bold truncate mt-0.5">
                        {entry.user.title ? `${entry.user.title} ` : ''}
                        {entry.user.name}
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="pt-3 border-t border-black/[0.07] dark:border-white/[0.08] space-y-2">
              {WATCH_GAMES.map((g, idx) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => {
                    setAutoPlay(false);
                    setGameIdx(idx);
                    setPly(4);
                  }}
                  className={`w-full p-3 rounded-xl text-left border transition-colors cursor-pointer ${
                    idx === gameIdx
                      ? 'bg-[#81b64c]/18 border-[#81b64c]'
                      : 'ios-glass-subtle'
                  }`}
                >
                  <div className="text-sm font-semibold">
                    {g.white} vs {g.black}
                  </div>
                  <div className="text-xs text-[#5e625d] dark:text-[#949a93]">
                    {g.event} · {g.year}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function NewsView() {
  const [selectedId, setSelectedId] = useState(NEWS_ARTICLES[0].id);
  const article = NEWS_ARTICLES.find((a) => a.id === selectedId) ?? NEWS_ARTICLES[0];

  return (
    <div className="max-w-[960px] mx-auto space-y-6">
      <div className="border-b border-black/10 dark:border-white/[0.08] pb-4">
        <h1 className="text-2xl font-bold">Chess News &amp; Dispatches</h1>
        <p className="text-sm text-[#5e625d] dark:text-[#9ea49e] mt-1">
          Opening theory trends, tournament breakdowns, and endgame studies.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[320px_1fr] gap-6">
        <div className="space-y-2.5">
          {NEWS_ARTICLES.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setSelectedId(item.id)}
              className={`w-full p-4 rounded-2xl text-left border transition-colors cursor-pointer ${
                item.id === article.id
                  ? 'ios-glass border-[#81b64c]'
                  : 'ios-glass-subtle hover:bg-white/65 dark:hover:bg-white/[0.09]'
              }`}
            >
              <div className="text-xs text-[#5e625d] dark:text-[#949a93]">
                {item.category} · {item.readTime}
              </div>
              <div className="text-sm font-semibold mt-1">{item.title}</div>
            </button>
          ))}
        </div>

        <article className="ios-glass rounded-2xl p-6 space-y-4">
          <div className="text-xs text-[#5e625d] dark:text-[#9ea49e]">
            {article.category} · {article.date} · {article.readTime}
          </div>
          <h2 className="text-2xl font-bold leading-snug">{article.title}</h2>
          <p className="text-base text-[#3c403b] dark:text-[#dce0db] font-medium">
            {article.excerpt}
          </p>
          <p className="text-sm text-[#4a4e49] dark:text-[#b8beb7] leading-relaxed">
            {article.body}
          </p>
        </article>
      </div>
    </div>
  );
}

export function SocialView({
  onChallengeFriend,
  activeRoomCode = null,
  isOffline = false,
  language = 'en',
  onCreateInviteRoom,
  onJoinInviteCode,
}: {
  onChallengeFriend: (friend: SocialFriend) => void;
  activeRoomCode?: string | null;
  isOffline?: boolean;
  language?: Language;
  onCreateInviteRoom?: () => void;
  onJoinInviteCode?: (code: string) => void;
}) {
  const isUz = language === 'uz';
  const [joinCode, setJoinCode] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);

  const handleCopyLink = () => {
    if (!activeRoomCode) return;
    const url = new URL(window.location.href);
    url.searchParams.set('room', activeRoomCode);
    navigator.clipboard?.writeText(url.toString()).catch(() => {});
    setCopiedLink(true);
    window.setTimeout(() => setCopiedLink(false), 1800);
  };

  return (
    <div className="max-w-[880px] mx-auto space-y-5 pb-20">
      <div className="border-b border-black/10 dark:border-white/[0.08] pb-4">
        <h1 className="text-2xl font-bold">
          {isUz ? 'Do‘stlar va 1v1 Taklif' : 'Friends & 1v1 Invite'}
        </h1>
        <p className="text-sm text-[#5e625d] dark:text-[#9ea49e] mt-1">
          {isUz
            ? 'O‘rtog‘ingizni link orqali 1v1 o‘yinga chaqiring yoki klub o‘yinchilari bilan bellashing.'
            : 'Invite a real friend with a 1v1 room link or challenge a club player below.'}
        </p>
      </div>

      {/* Invite a Real Friend 1v1 Card */}
      <section className="ios-glass rounded-2xl p-4 sm:p-5 space-y-3 border border-[#81b64c]/35">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#81b64c]/20 text-[#548329] dark:text-[#81b64c] flex items-center justify-center shrink-0">
              <UserPlus className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold">
                {isUz ? 'O‘rtoqni 1v1 o‘yinga taklif qilish' : 'Invite a Real Friend (1v1)'}
              </h2>
              <p className="text-xs text-[#5e625d] dark:text-[#9ea49e]">
                {isUz
                  ? 'Shaxsiy xona yarating va havolani Telegram yoki WhatsApp orqali yuboring'
                  : 'Create a private room and share the invite link or 6-character code'}
              </p>
            </div>
          </div>

          {activeRoomCode ? (
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-3 py-1.5 rounded-xl ios-glass-subtle text-xs font-mono-tabular font-bold">
                {activeRoomCode}
              </span>
              <button
                type="button"
                onClick={handleCopyLink}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#81b64c] hover:bg-[#95c75f] text-[#141a0d] text-xs font-bold cursor-pointer"
              >
                {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Link2 className="w-3.5 h-3.5" />}
                <span>
                  {copiedLink
                    ? isUz
                      ? 'Nusxalandi'
                      : 'Link Copied'
                    : isUz
                    ? 'Havolani nusxalash'
                    : 'Copy Invite Link'}
                </span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              disabled={isOffline || !onCreateInviteRoom}
              onClick={() => onCreateInviteRoom?.()}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#81b64c] hover:bg-[#95c75f] disabled:opacity-50 text-[#141a0d] text-xs font-bold cursor-pointer shrink-0"
            >
              <Link2 className="w-3.5 h-3.5" />
              <span>{isUz ? 'Taklif havolasi yaratish' : 'Create Invite Link'}</span>
            </button>
          )}
        </div>

        {onJoinInviteCode && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const raw = joinCode.trim();
              if (!raw) return;
              const match = raw.match(/[?&]room=([a-zA-Z0-9_-]+)/i);
              const clean = (match?.[1] ?? raw).replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
              if (clean) {
                onJoinInviteCode(clean);
                setJoinCode('');
              }
            }}
            className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-black/[0.06] dark:border-white/[0.08]"
          >
            <input
              type="text"
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value)}
              placeholder={isUz ? 'Xona kodi yoki taklif havolasi' : 'Enter room code or invite link'}
              maxLength={240}
              className="flex-1 px-3.5 py-2 rounded-xl ios-glass-subtle text-xs font-mono-tabular uppercase tracking-wider outline-none focus:border-[#81b64c]"
            />
            <button
              type="submit"
              disabled={isOffline || !joinCode.trim()}
              className="px-4 py-2 rounded-xl bg-black/80 dark:bg-white/15 hover:bg-black dark:hover:bg-white/25 disabled:opacity-45 text-white text-xs font-bold cursor-pointer"
            >
              {isUz ? 'Xonaga kirish' : 'Join Friend'}
            </button>
          </form>
        )}
      </section>

      <div className="ios-glass rounded-2xl divide-y divide-black/[0.06] dark:divide-white/[0.07]">
        {SOCIAL_FRIENDS.map((friend) => (
          <div
            key={friend.id}
            className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div className="space-y-0.5">
              <div className="flex items-center gap-2">
                {friend.title && (
                  <span className="text-xs font-bold text-[#c43e3e]">{friend.title}</span>
                )}
                <span className="text-sm font-semibold">{friend.name}</span>
                <CountryFlag code={friend.country} label={friend.countryName} />
                <span className="text-xs font-mono-tabular text-[#5e625d] dark:text-[#9ea49e]">
                  · {friend.rating}
                </span>
              </div>
              <div className="text-xs text-[#5e625d] dark:text-[#949a93]">{friend.status}</div>
            </div>

            <button
              type="button"
              onClick={() => onChallengeFriend(friend)}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#81b64c] hover:bg-[#95c75f] text-[#141a0d] text-xs font-bold transition-colors whitespace-nowrap cursor-pointer"
            >
              <Swords className="w-3.5 h-3.5" />
              <span>{isUz ? 'Chaqirish' : 'Challenge'}</span>
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

export function MoreView({
  currentFen,
  currentPgn,
  onLoadFenToPlay,
  onNavigateSection,
  onOpenSettings,
  onOpenLeaderboard,
  onOpenMessages,
  onOpenPremium,
  onOpenHistory,
  onOpenTournaments,
  onOpenPuzzleRush,
  onOpenMissions,
  onOpenClubs,
  onOpenChessClock,
  language = 'en',
}: {
  currentFen: string;
  currentPgn: string;
  onLoadFenToPlay: (fen: string) => void;
  onNavigateSection?: (section: 'news' | 'social' | 'profile') => void;
  onOpenSettings?: () => void;
  onOpenLeaderboard?: () => void;
  onOpenMessages?: () => void;
  onOpenPremium?: () => void;
  onOpenHistory?: () => void;
  onOpenTournaments?: () => void;
  onOpenPuzzleRush?: () => void;
  onOpenMissions?: () => void;
  onOpenClubs?: () => void;
  onOpenChessClock?: () => void;
  language?: Language;
}) {
  const isUz = language === 'uz';
  const [fenInput, setFenInput] = useState(currentFen);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const handleLoadFen = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const check = new Chess(fenInput.trim());
      setError(null);
      onLoadFenToPlay(check.fen());
    } catch {
      setError('Invalid FEN string. Check piece placement and turn syntax.');
    }
  };

  const copyPgn = () => {
    navigator.clipboard?.writeText(currentPgn || '*').catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="max-w-[820px] mx-auto space-y-5 pb-20">
      <div className="border-b border-black/10 dark:border-white/[0.08] pb-4">
        <h1 className="text-2xl font-bold">
          {isUz ? "Qo'shimcha bo'limlar va Vositalar" : 'More & Board Tools'}
        </h1>
        <p className="text-sm text-[#5e625d] dark:text-[#9ea49e] mt-1">
          {isUz
            ? "Reyting jadvali, xabarlar, turnirlar, arxiv hamda PGN / FEN vositalari."
            : 'Access Leaderboard, Messages, Tournaments, Match Archive, Friends, PGN export, and custom FEN loader.'}
        </p>
      </div>

      {onNavigateSection && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {onOpenLeaderboard && (
            <button
              type="button"
              onClick={onOpenLeaderboard}
              className="ios-glass rounded-2xl p-4 text-left hover:border-[#eab308] transition-colors cursor-pointer"
            >
              <div className="text-sm font-bold text-[#b45309] dark:text-[#facc15]">
                {isUz ? 'Reyting Jadvali' : 'Leaderboard'}
              </div>
              <div className="text-xs text-[#5e625d] dark:text-[#9ea49e] mt-1">
                {isUz ? 'Rapid, Blitz va Bullet o‘rinlar' : 'Top Rapid, Blitz & Bullet players'}
              </div>
            </button>
          )}

          {onOpenTournaments && (
            <button
              type="button"
              onClick={onOpenTournaments}
              className="ios-glass rounded-2xl p-4 text-left hover:border-[#eab308] transition-colors cursor-pointer"
            >
              <div className="text-sm font-bold text-[#b45309] dark:text-[#facc15]">
                {isUz ? 'Arena Turnirlar' : 'Arena Tournaments'}
              </div>
              <div className="text-xs text-[#5e625d] dark:text-[#9ea49e] mt-1">
                {isUz ? 'Jonli Blitz & Bullet arenalari' : 'Join live Blitz & Bullet arenas'}
              </div>
            </button>
          )}

          {onOpenHistory && (
            <button
              type="button"
              onClick={onOpenHistory}
              className="ios-glass rounded-2xl p-4 text-left hover:border-[#81b64c] transition-colors cursor-pointer"
            >
              <div className="text-sm font-bold text-[#4e7a24] dark:text-[#81b64c]">
                {isUz ? 'O‘yinlar Arxivi' : 'Match Archive'}
              </div>
              <div className="text-xs text-[#5e625d] dark:text-[#9ea49e] mt-1">
                {isUz ? 'Saqlangan partiyalar va tahlil' : 'Saved games & accuracy review'}
              </div>
            </button>
          )}

          {onOpenMessages && (
            <button
              type="button"
              onClick={onOpenMessages}
              className="ios-glass rounded-2xl p-4 text-left hover:border-[#81b64c] transition-colors cursor-pointer"
            >
              <div className="text-sm font-bold text-[#4e7a24] dark:text-[#81b64c]">
                {isUz ? 'Xabarlar' : 'Messages'}
              </div>
              <div className="text-xs text-[#5e625d] dark:text-[#9ea49e] mt-1">
                {isUz ? 'Klub chati va do‘stlar bilan aloqa' : 'Club lounge & player chat'}
              </div>
            </button>
          )}

          {onOpenPremium && (
            <button
              type="button"
              onClick={onOpenPremium}
              className="ios-glass rounded-2xl p-4 text-left hover:border-[#38bdf8] transition-colors cursor-pointer"
            >
              <div className="text-sm font-bold text-[#0284c7] dark:text-[#38bdf8]">
                CrownBoard Diamond
              </div>
              <div className="text-xs text-[#5e625d] dark:text-[#9ea49e] mt-1">
                {isUz ? 'Google Pay orqali Premium' : 'Unlock Premium with Google Pay'}
              </div>
            </button>
          )}

          <button
            type="button"
            onClick={() => onNavigateSection('news')}
            className="ios-glass rounded-2xl p-4 text-left hover:border-[#81b64c] transition-colors cursor-pointer"
          >
            <div className="text-sm font-bold">{isUz ? 'Yangiliklar' : 'Chess News'}</div>
            <div className="text-xs text-[#5e625d] dark:text-[#9ea49e] mt-1">
              {isUz ? 'Turnir xabarlari va tahlillar' : 'Tournament dispatches & theory'}
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigateSection('social')}
            className="ios-glass rounded-2xl p-4 text-left hover:border-[#81b64c] transition-colors cursor-pointer"
          >
            <div className="text-sm font-bold">{isUz ? "Do'stlar" : 'Friends'}</div>
            <div className="text-xs text-[#5e625d] dark:text-[#9ea49e] mt-1">
              {isUz ? "Klub o'yinchilarini chaqirish" : 'Challenge club opponents'}
            </div>
          </button>

          <button
            type="button"
            onClick={() => onOpenSettings?.()}
            className="ios-glass rounded-2xl p-4 text-left hover:border-[#81b64c] transition-colors cursor-pointer"
          >
            <div className="text-sm font-bold">{isUz ? 'Sozlamalar' : 'Settings'}</div>
            <div className="text-xs text-[#5e625d] dark:text-[#9ea49e] mt-1">
              {isUz ? 'Donalar naqshi, mavzu va til' : 'Piece ornaments, themes & audio'}
            </div>
          </button>

          {onOpenPuzzleRush && (
            <button
              type="button"
              onClick={onOpenPuzzleRush}
              className="ios-glass rounded-2xl p-4 text-left hover:border-[#f59e0b] transition-colors cursor-pointer"
            >
              <div className="text-sm font-bold text-[#b45309] dark:text-[#fbbf24]">
                {isUz ? 'Puzzle Rush (3 daqiqa)' : 'Puzzle Rush (3 min)'}
              </div>
              <div className="text-xs text-[#5e625d] dark:text-[#9ea49e] mt-1">
                {isUz ? 'Tezkor taktik rekordlar poygasi' : 'Speed tactics & high-score mode'}
              </div>
            </button>
          )}

          {onOpenMissions && (
            <button
              type="button"
              onClick={onOpenMissions}
              className="ios-glass rounded-2xl p-4 text-left hover:border-[#38bdf8] transition-colors cursor-pointer"
            >
              <div className="text-sm font-bold text-[#0284c7] dark:text-[#7dd3fc]">
                {isUz ? 'Kunlik Missiyalar' : 'Daily Missions'}
              </div>
              <div className="text-xs text-[#5e625d] dark:text-[#9ea49e] mt-1">
                {isUz ? 'Vazifalar va muz tanga sovg‘alari' : 'Complete quests for Frost Coins'}
              </div>
            </button>
          )}

          {onOpenClubs && (
            <button
              type="button"
              onClick={onOpenClubs}
              className="ios-glass rounded-2xl p-4 text-left hover:border-[#38bdf8] transition-colors cursor-pointer"
            >
              <div className="text-sm font-bold text-[#0284c7] dark:text-[#7dd3fc]">
                {isUz ? 'Shaxmat Klublari' : 'Chess Clubs'}
              </div>
              <div className="text-xs text-[#5e625d] dark:text-[#9ea49e] mt-1">
                {isUz ? 'Jamoaga qo‘shilish va chat' : 'Teams, lounges & community'}
              </div>
            </button>
          )}

          {onOpenChessClock && (
            <button
              type="button"
              onClick={onOpenChessClock}
              className="ios-glass rounded-2xl p-4 text-left hover:border-[#81b64c] transition-colors cursor-pointer"
            >
              <div className="text-sm font-bold">
                {isUz ? 'Haqiqiy Stol Soati' : 'Tabletop Chess Clock'}
              </div>
              <div className="text-xs text-[#5e625d] dark:text-[#9ea49e] mt-1">
                {isUz ? 'Ikki kishilik jonli soat rejimi' : 'Full-screen split physical clock'}
              </div>
            </button>
          )}
        </div>
      )}

      <div className="ios-glass rounded-2xl p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold">Current Match PGN</h2>
          <button
            type="button"
            onClick={copyPgn}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl ios-glass-subtle text-xs font-semibold cursor-pointer"
          >
            <Copy className="w-3.5 h-3.5" />
            <span>{copied ? 'Copied' : 'Copy PGN'}</span>
          </button>
        </div>
        <pre className="p-3 rounded-xl ios-glass-subtle text-xs font-mono-tabular whitespace-pre-wrap break-words">
          {currentPgn || 'No moves played yet.'}
        </pre>
      </div>

      <form
        onSubmit={handleLoadFen}
        className="ios-glass rounded-2xl p-5 space-y-3"
      >
        <h2 className="text-sm font-semibold">Load Custom FEN Position</h2>
        <input
          type="text"
          value={fenInput}
          onChange={(e) => setFenInput(e.target.value)}
          className="w-full px-3.5 py-2.5 rounded-xl ios-glass-subtle text-xs font-mono-tabular outline-none focus:border-[#81b64c]"
        />
        {error && <p className="text-xs text-[#dc2626]">{error}</p>}
        <button
          type="submit"
          className="px-4 py-2 rounded-xl bg-[#81b64c] hover:bg-[#95c75f] text-[#141a0d] text-xs font-bold cursor-pointer"
        >
          Load Position in Play Arena
        </button>
      </form>
    </div>
  );
}

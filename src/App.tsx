import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Chess, type Color, type PieceSymbol, type Square } from 'chess.js';
import { onAuthStateChanged } from 'firebase/auth';
import { ArrowLeft, Check, Copy, Globe, LogOut as LeaveIcon, WifiOff } from 'lucide-react';
import {
  auth,
  signOut,
  syncFirebaseUserProfile,
  syncLeaderboardProfile,
} from './firebase';
import { AuthModal, SettingsModal } from './components/AuthAndSettingsModals';
import { BoardThemePicker } from './components/BoardThemePicker';
import { BottomNav, TopHeaderBar } from './components/BottomNav';
import { PieceStyleProvider } from './components/ChessPiece';
import { Chessboard } from './components/Chessboard';
import { EvalBar } from './components/EvalBar';
import { GameOverModal } from './components/GameOverModal';
import { LeaderboardModal } from './components/LeaderboardModal';
import { LoginGate } from './components/LoginGate';
import { MatchSidebar } from './components/MatchSidebar';
import { MatchVsIntro } from './components/MatchVsIntro';
import { MessagesModal } from './components/MessagesModal';
import { NewGameModal } from './components/NewGameModal';
import { OnboardingWizard } from './components/OnboardingWizard';
import { PieceStylePicker } from './components/PieceStylePicker';
import { PlayMenuHub } from './components/PlayMenuHub';
import { PlayerBar } from './components/PlayerBar';
import { PremiumModal } from './components/PremiumModal';
import { ProfileView } from './components/ProfileView';
import { SplashIntro } from './components/SplashIntro';
import {
  LearnView,
  MoreView,
  NewsView,
  PuzzlesView,
  SocialView,
  WatchView,
} from './components/SecondaryViews';
import type { SocialFriend } from './data/chessContent';
import {
  TIME_CONTROLS,
  type AppSettings,
  type BoardThemeId,
  type BotDifficulty,
  type ChatMessage,
  type GameMode,
  type GameResult,
  type GameStatus,
  type MoveRecord,
  type NavSection,
  type OnlineRoomSnapshot,
  type PieceStyleId,
  type PlayerProfile,
  type PublicLobbyItem,
  type TimeControlId,
} from './types/chess';
import {
  detectOpening,
  evaluateBoard,
  findBestMove,
  getCapturedPieces,
} from './utils/chessEngine';
import { chessSound } from './utils/sound';

const INITIAL_MIDGAME_MOVES = [
  'e4',
  'e5',
  'Nf3',
  'Nc6',
  'Bc4',
  'Bc5',
  'c3',
  'Nf6',
  'd4',
  'exd4',
  'cxd4',
  'Bb4+',
  'Bd2',
  'Bxd2+',
  'Nbxd2',
  'd5',
];

const WHITE_PLAYER_DEFAULT: PlayerProfile = {
  name: 'Daniel Chen',
  rating: 1642,
  country: 'US',
  countryName: 'United States',
  avatarUrl: '/src/assets/images/avatar_challenger_1796818611891.jpg',
};

const BLACK_BOT_PROFILES: Record<BotDifficulty, PlayerProfile> = {
  casual: {
    name: 'Lukas Lind',
    rating: 850,
    country: 'NO',
    countryName: 'Norway',
    avatarUrl: '/src/assets/images/avatar_grandmaster_1796818611564.jpg',
    isBot: true,
  },
  club: {
    name: 'Viktor Novak',
    title: 'FM',
    rating: 1450,
    country: 'CZ',
    countryName: 'Czechia',
    avatarUrl: '/src/assets/images/avatar_grandmaster_1796818611564.jpg',
    isBot: true,
  },
  master: {
    name: 'Viktor Novak',
    title: 'GM',
    rating: 2140,
    country: 'CZ',
    countryName: 'Czechia',
    avatarUrl: '/src/assets/images/avatar_grandmaster_1796818611564.jpg',
    isBot: true,
  },
};

const LOCAL_BLACK_PLAYER: PlayerProfile = {
  name: 'Player Two',
  rating: 1610,
  country: 'GB',
  countryName: 'United Kingdom',
  avatarUrl: '/src/assets/images/avatar_grandmaster_1796818611564.jpg',
};

function getOrCreateClientId(): string {
  try {
    const existing = localStorage.getItem('crownboard_client_id');
    if (existing) return existing;
    const created = `u_${Math.random().toString(36).slice(2, 11)}`;
    localStorage.setItem('crownboard_client_id', created);
    return created;
  } catch {
    return `u_${Math.random().toString(36).slice(2, 11)}`;
  }
}

function buildInitialMidgame(): {
  fen: string;
  history: MoveRecord[];
} {
  const chess = new Chess();
  const history: MoveRecord[] = [];

  for (let i = 0; i < INITIAL_MIDGAME_MOVES.length; i++) {
    const move = chess.move(INITIAL_MIDGAME_MOVES[i]);
    if (!move) continue;
    history.push({
      ply: i + 1,
      moveNumber: Math.floor(i / 2) + 1,
      color: move.color,
      san: move.san,
      from: move.from,
      to: move.to,
      piece: move.piece,
      captured: move.captured,
      promotion: move.promotion,
      fenAfter: chess.fen(),
      isCheck: chess.isCheck(),
      isCheckmate: chess.isCheckmate(),
      isCapture: Boolean(move.captured) || move.isEnPassant(),
      isCastle: move.isKingsideCastle() || move.isQueensideCastle(),
    });
  }

  return { fen: chess.fen(), history };
}

function nowTimeStr(): string {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export default function App() {
  const initialData = useMemo(() => buildInitialMidgame(), []);
  const clientId = useMemo(() => getOrCreateClientId(), []);

  // Navigation & Theme & Settings
  const [activeSection, setActiveSection] = useState<NavSection>('play');

  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('crownboard_theme');
      return saved ? saved === 'dark' : true;
    } catch {
      return true;
    }
  });

  const [settings, setSettings] = useState<AppSettings>(() => {
    const defaults: AppSettings = {
      showCoordinates: true,
      showLegalHints: true,
      showEvalBar: true,
      language: 'en',
      boardTheme: 'green',
      pieceStyle: 'roman',
      appTheme: 'emerald',
    };
    try {
      const saved = localStorage.getItem('crownboard_settings');
      if (saved) return { ...defaults, ...(JSON.parse(saved) as Partial<AppSettings>) };
    } catch {
      // ignore
    }
    return defaults;
  });

  const [currentUser, setCurrentUser] = useState<PlayerProfile | null>(null);
  const [hasEnteredPlatform, setHasEnteredPlatform] = useState<boolean>(false);
  const [needsOnboarding, setNeedsOnboarding] = useState<boolean>(false);
  const [splashDone, setSplashDone] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      return Boolean(new URLSearchParams(window.location.search).get('room'));
    }
    return false;
  });
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [, setBearerToken] = useState<string | null>(null);
  const [isOffline, setIsOffline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );
  const [inMatch, setInMatch] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      return Boolean(new URLSearchParams(window.location.search).get('room'));
    }
    return false;
  });

  const [authModalMode, setAuthModalMode] = useState<'login' | 'signup' | null>(null);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showLeaderboardModal, setShowLeaderboardModal] = useState(false);
  const [showMessagesModal, setShowMessagesModal] = useState(false);
  const [showPremiumModal, setShowPremiumModal] = useState(false);

  // Network online/offline detection -> automatic offline fallback to Bot
  useEffect(() => {
    const goOnline = () => setIsOffline(false);
    const goOffline = () => setIsOffline(true);
    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    return () => {
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
    };
  }, []);

  // Listen to real Firebase Authentication state
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      if (fbUser) {
        try {
          const profile = await syncFirebaseUserProfile(fbUser.uid, {
            displayName: fbUser.displayName || fbUser.email?.split('@')[0] || 'Player',
            email: fbUser.email,
            avatarUrl: fbUser.photoURL,
            provider: 'google',
            emailVerified: fbUser.emailVerified,
          });
          setCurrentUser(profile);
          setNeedsOnboarding(!profile.onboardingCompleted);
          setHasEnteredPlatform(true);
          setSplashDone(true);
          syncLeaderboardProfile(profile).catch(() => {});
        } catch {
          setCurrentUser({
            uid: fbUser.uid,
            name: fbUser.displayName || 'Player',
            rating: 1500,
            country: 'UZ',
            countryName: 'Uzbekistan',
            avatarUrl:
              fbUser.photoURL || '/src/assets/images/avatar_challenger_1796818611891.jpg',
          });
          setHasEnteredPlatform(true);
          setSplashDone(true);
        }
      }
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    try {
      localStorage.setItem('crownboard_theme', isDark ? 'dark' : 'light');
    } catch {
      // ignore
    }
  }, [isDark]);

  useEffect(() => {
    document.documentElement.setAttribute(
      'data-app-theme',
      settings.appTheme || 'emerald'
    );
    try {
      localStorage.setItem('crownboard_settings', JSON.stringify(settings));
    } catch {
      // ignore
    }
  }, [settings]);

  // Game State
  const [fen, setFen] = useState<string>(initialData.fen);
  const [moves, setMoves] = useState<MoveRecord[]>(initialData.history);
  const [viewPly, setViewPly] = useState<number>(initialData.history.length);

  const [timeControlId, setTimeControlId] = useState<TimeControlId>('rapid_10');
  const [gameMode, setGameMode] = useState<GameMode>('bot');
  const [difficulty, setDifficulty] = useState<BotDifficulty>('master');
  const [customOpponent, setCustomOpponent] = useState<PlayerProfile | null>(null);
  const [humanColor, setHumanColor] = useState<Color>('w');
  const [flipped, setFlipped] = useState<boolean>(false);

  const [whiteTenths, setWhiteTenths] = useState<number>(5540);
  const [blackTenths, setBlackTenths] = useState<number>(5320);

  const [gameStatus, setGameStatus] = useState<GameStatus>('PLAYING');
  const [gameResult, setGameResult] = useState<GameResult | null>(null);
  const [showGameOverModal, setShowGameOverModal] = useState<boolean>(false);
  const [showNewGameModal, setShowNewGameModal] = useState<boolean>(false);
  const [isBotThinking, setIsBotThinking] = useState<boolean>(false);
  const [hintMove, setHintMove] = useState<{ from: Square; to: Square } | null>(null);
  const [isMuted, setIsMuted] = useState<boolean>(() => chessSound.isMuted());

  const [chatMessages, setChatMessages] = useState<ChatMessage[]>(() => [
    {
      id: 'sys-init',
      sender: 'system',
      authorName: 'System',
      text: '10 min Rapid match in progress · Italian Game: Giuoco Piano.',
      timestamp: nowTimeStr(),
    },
    {
      id: 'bot-init',
      sender: 'black',
      authorName: 'GM Viktor Novak',
      text: 'Good luck! Challenging the center early with d5.',
      timestamp: nowTimeStr(),
    },
  ]);

  // Online WebSocket Multiplayer State
  const wsRef = useRef<WebSocket | null>(null);
  const [wsConnected, setWsConnected] = useState(false);
  const [isSearchingMatch, setIsSearchingMatch] = useState(false);
  const [publicLobbies, setPublicLobbies] = useState<PublicLobbyItem[]>([]);
  const [onlineRoom, setOnlineRoom] = useState<OnlineRoomSnapshot | null>(null);
  const [onlineError, setOnlineError] = useState<string | null>(null);
  const [copiedInvite, setCopiedInvite] = useState(false);
  const [vsIntroData, setVsIntroData] = useState<{
    me: PlayerProfile;
    opponent: PlayerProfile;
    timeControlLabel: string;
  } | null>(null);

  const prevOnlineMoveCountRef = useRef<number>(0);
  const prevOnlineStatusRef = useRef<string>('');
  const pendingRoomJoinRef = useRef<string | null>(null);
  const botTimerRef = useRef<number | null>(null);
  const lastLowTickWhiteRef = useRef<number>(-1);
  const lastLowTickBlackRef = useRef<number>(-1);

  const humanProfile = currentUser ?? WHITE_PLAYER_DEFAULT;
  const onlineSelfProfile = useMemo<PlayerProfile>(
    () => ({
      ...humanProfile,
      name: humanProfile.nickname || humanProfile.name,
    }),
    [humanProfile]
  );
  const humanProfileRef = useRef(onlineSelfProfile);
  humanProfileRef.current = onlineSelfProfile;

  // Check ?room=CODE in URL on initial mount
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const code = params.get('room');
    if (code) {
      pendingRoomJoinRef.current = code.trim().toUpperCase();
    }
  }, []);

  const sendWs = useCallback((payload: unknown) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(payload));
    }
  }, []);

  // Connect WebSocket with exponential backoff
  useEffect(() => {
    let active = true;
    let reconnectTimer: number | null = null;
    let attempt = 0;

    const connect = () => {
      if (!active) return;
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${protocol}//${window.location.host}/ws`;
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        if (!active) return;
        attempt = 0;
        setWsConnected(true);
        setOnlineError(null);
        ws.send(JSON.stringify({ type: 'hello', clientId }));

        // Auto-join room from URL or reconnect to active room
        const roomToJoin = pendingRoomJoinRef.current;
        if (roomToJoin) {
          pendingRoomJoinRef.current = null;
          ws.send(
            JSON.stringify({
              type: 'join_room',
              code: roomToJoin,
              profile: humanProfileRef.current,
            })
          );
        }
      };

      ws.onmessage = (event) => {
        if (!active) return;
        let msg: Record<string, unknown>;
        try {
          msg = JSON.parse(String(event.data)) as Record<string, unknown>;
        } catch {
          return;
        }

        const type = String(msg.type ?? '');
        if (type === 'lobby_list') {
          setPublicLobbies((msg.rooms as PublicLobbyItem[]) ?? []);
          return;
        }
        if (type === 'match_queued') {
          setIsSearchingMatch(true);
          return;
        }
        if (type === 'match_cancelled') {
          setIsSearchingMatch(false);
          return;
        }
        if (type === 'error') {
          setOnlineError(String(msg.message ?? 'Connection error'));
          window.setTimeout(() => setOnlineError(null), 4000);
          return;
        }
        if (type === 'room_state') {
          const snap = msg as unknown as OnlineRoomSnapshot;
          setIsSearchingMatch(false);
          setShowNewGameModal(false);
          setHasEnteredPlatform(true);
          setActiveSection('play');
          setInMatch(true);
          setGameMode('online');
          setOnlineRoom(snap);
          pendingRoomJoinRef.current = snap.code;

          // Update URL cleanly without reload
          const url = new URL(window.location.href);
          url.searchParams.set('room', snap.code);
          window.history.replaceState({}, '', url.toString());

          setTimeControlId(snap.timeControlId);
          setFen(snap.fen);
          setMoves(snap.moves);
          setViewPly(snap.moves.length);
          setWhiteTenths(snap.whiteTenths);
          setBlackTenths(snap.blackTenths);
          setGameStatus(snap.status);
          setGameResult(snap.result);
          setChatMessages(snap.chat);

          if (snap.yourColor === 'b') {
            setFlipped(true);
          } else if (snap.yourColor === 'w') {
            setFlipped(false);
          }

          // Audio cues on incoming moves or status transitions
          if (snap.moves.length > prevOnlineMoveCountRef.current) {
            const last = snap.moves[snap.moves.length - 1];
            if (last) {
              if (last.isCheck) chessSound.playCheck();
              else if (last.promotion) chessSound.playPromote();
              else if (last.isCastle) chessSound.playCastle();
              else if (last.isCapture) chessSound.playCapture();
              else chessSound.playMove();
            }
          }
          prevOnlineMoveCountRef.current = snap.moves.length;

          if (
            snap.status === 'PLAYING' &&
            prevOnlineStatusRef.current !== 'PLAYING' &&
            prevOnlineStatusRef.current !== 'GAME_OVER'
          ) {
            chessSound.playGameStart();
            if (snap.white && snap.black && snap.yourColor !== 'spectator') {
              const tcLabel =
                TIME_CONTROLS.find((t) => t.id === snap.timeControlId)?.label ??
                '10 min Rapid';
              const meSeat = snap.yourColor === 'w' ? snap.white : snap.black;
              const oppSeat = snap.yourColor === 'w' ? snap.black : snap.white;
              setVsIntroData({
                me: meSeat,
                opponent: oppSeat,
                timeControlLabel: tcLabel,
              });
            }
          }
          if (snap.status === 'GAME_OVER' && prevOnlineStatusRef.current !== 'GAME_OVER') {
            setShowGameOverModal(true);
            const isWin = snap.result?.winner === snap.yourColor;
            chessSound.playGameEnd(isWin);
          }
          if (snap.status === 'PLAYING' && prevOnlineStatusRef.current === 'GAME_OVER') {
            setShowGameOverModal(false);
          }
          prevOnlineStatusRef.current = snap.status;
        }
      };

      ws.onclose = () => {
        if (!active) return;
        setWsConnected(false);
        setIsSearchingMatch(false);
        const delay = Math.min(8000, 800 * Math.pow(1.6, attempt));
        attempt += 1;
        reconnectTimer = window.setTimeout(connect, delay);
      };
    };

    connect();

    return () => {
      active = false;
      if (reconnectTimer) window.clearTimeout(reconnectTimer);
      wsRef.current?.close();
    };
  }, [clientId]);

  const timeControl = useMemo(
    () => TIME_CONTROLS.find((t) => t.id === timeControlId) ?? TIME_CONTROLS[0],
    [timeControlId]
  );

  const displayedFen = useMemo(() => {
    if (viewPly === moves.length) return fen;
    if (viewPly === 0) return new Chess().fen();
    return moves[viewPly - 1]?.fenAfter ?? fen;
  }, [fen, moves, viewPly]);

  const displayedChess = useMemo(() => new Chess(displayedFen), [displayedFen]);
  const liveChess = useMemo(() => new Chess(fen), [fen]);
  const activeTurn = liveChess.turn();

  const lastMoveForDisplay = useMemo(() => {
    if (viewPly === 0) return null;
    const rec = moves[viewPly - 1];
    return rec ? { from: rec.from, to: rec.to } : null;
  }, [moves, viewPly]);

  const capturedSummary = useMemo(
    () => getCapturedPieces(displayedChess),
    [displayedChess]
  );
  const evalCentipawns = useMemo(() => evaluateBoard(displayedChess), [displayedChess]);
  const openingName = useMemo(
    () => detectOpening(moves.map((m) => m.san)),
    [moves]
  );

  const currentPgn = useMemo(() => {
    const pairs: string[] = [];
    for (let i = 0; i < moves.length; i += 2) {
      const num = Math.floor(i / 2) + 1;
      const w = moves[i]?.san ?? '';
      const b = moves[i + 1]?.san ? ` ${moves[i + 1].san}` : '';
      pairs.push(`${num}. ${w}${b}`);
    }
    return pairs.join(' ');
  }, [moves]);

  const appendChat = useCallback((msg: Omit<ChatMessage, 'id' | 'timestamp'>) => {
    setChatMessages((prev) => [
      ...prev,
      {
        ...msg,
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        timestamp: nowTimeStr(),
      },
    ]);
  }, []);

  const finishLocalGame = useCallback(
    (result: GameResult) => {
      setGameStatus('GAME_OVER');
      setGameResult(result);
      setShowGameOverModal(true);
      setIsBotThinking(false);
      const isHumanWin = gameMode === 'bot' ? result.winner === humanColor : result.winner !== 'draw';
      chessSound.playGameEnd(isHumanWin);
      appendChat({
        sender: 'system',
        authorName: 'System',
        text: `Game over · ${result.summary}`,
      });
    },
    [appendChat, gameMode, humanColor]
  );

  const startLocalOrBotMatch = useCallback(
    (config: {
      timeControlId: TimeControlId;
      mode: 'bot' | 'local';
      difficulty: BotDifficulty;
      playerColor: Color;
      startingFen?: string;
      opponentOverride?: PlayerProfile | null;
      skipVsIntro?: boolean;
    }) => {
      if (onlineRoom) {
        sendWs({ type: 'leave_room', code: onlineRoom.code });
        setOnlineRoom(null);
        prevOnlineMoveCountRef.current = 0;
        prevOnlineStatusRef.current = '';
        const url = new URL(window.location.href);
        url.searchParams.delete('room');
        window.history.replaceState({}, '', url.toString());
      }

      if (botTimerRef.current) {
        window.clearTimeout(botTimerRef.current);
        botTimerRef.current = null;
      }

      const tc = TIME_CONTROLS.find((t) => t.id === config.timeControlId) ?? TIME_CONTROLS[0];
      const freshFen = config.startingFen ?? new Chess().fen();

      setFen(freshFen);
      setMoves([]);
      setViewPly(0);
      setTimeControlId(config.timeControlId);
      setGameMode(config.mode);
      setDifficulty(config.difficulty);
      setCustomOpponent(config.opponentOverride ?? null);
      setHumanColor(config.playerColor);
      setFlipped(config.mode === 'bot' && config.playerColor === 'b');
      setWhiteTenths(tc.initialSeconds * 10);
      setBlackTenths(tc.initialSeconds * 10);
      setGameStatus('PLAYING');
      setGameResult(null);
      setShowGameOverModal(false);
      setShowNewGameModal(false);
      setIsBotThinking(false);
      setHintMove(null);
      setActiveSection('play');
      setInMatch(true);
      lastLowTickWhiteRef.current = -1;
      lastLowTickBlackRef.current = -1;

      chessSound.playGameStart();

      const resolvedOpponent =
        config.opponentOverride ??
        (config.mode === 'bot' ? BLACK_BOT_PROFILES[config.difficulty] : LOCAL_BLACK_PLAYER);

      if (!config.skipVsIntro) {
        setVsIntroData({
          me: onlineSelfProfile,
          opponent: resolvedOpponent,
          timeControlLabel: tc.label,
        });
      }

      const oppName = resolvedOpponent.name;
      setChatMessages([
        {
          id: `sys-${Date.now()}`,
          sender: 'system',
          authorName: 'System',
          text: `${tc.label} match started · ${
            config.mode === 'bot'
              ? `Playing as ${config.playerColor === 'w' ? 'White' : 'Black'} vs ${oppName}`
              : 'Pass & Play'
          }.`,
          timestamp: nowTimeStr(),
        },
      ]);
    },
    [onlineRoom, onlineSelfProfile, sendWs]
  );

  const executeMove = useCallback(
    (from: Square, to: Square, promotion?: PieceSymbol): boolean => {
      if (gameStatus !== 'PLAYING') return false;

      if (gameMode === 'online') {
        if (!onlineRoom || onlineRoom.yourColor === 'spectator') return false;
        if (activeTurn !== onlineRoom.yourColor) return false;
        const test = new Chess(fen);
        try {
          const valid = test.move({ from, to, promotion: promotion ?? 'q' });
          if (!valid) return false;
        } catch {
          return false;
        }
        sendWs({
          type: 'make_move',
          code: onlineRoom.code,
          from,
          to,
          promotion: promotion ?? 'q',
        });
        return true;
      }

      const game = new Chess(fen);
      let moveResult;
      try {
        moveResult = game.move({
          from,
          to,
          promotion: promotion ?? 'q',
        });
      } catch {
        return false;
      }

      if (!moveResult) return false;

      const nextFen = game.fen();
      const isCheck = game.isCheck();
      const isCheckmate = game.isCheckmate();
      const isCapture = Boolean(moveResult.captured) || moveResult.isEnPassant();
      const isCastle = moveResult.isKingsideCastle() || moveResult.isQueensideCastle();

      const newRecord: MoveRecord = {
        ply: moves.length + 1,
        moveNumber: Math.floor(moves.length / 2) + 1,
        color: moveResult.color,
        san: moveResult.san,
        from: moveResult.from,
        to: moveResult.to,
        piece: moveResult.piece,
        captured: moveResult.captured,
        promotion: moveResult.promotion,
        fenAfter: nextFen,
        isCheck,
        isCheckmate,
        isCapture,
        isCastle,
      };

      if (isCheck) {
        chessSound.playCheck();
      } else if (moveResult.promotion) {
        chessSound.playPromote();
      } else if (isCastle) {
        chessSound.playCastle();
      } else if (isCapture) {
        chessSound.playCapture();
      } else {
        chessSound.playMove();
      }

      setFen(nextFen);
      setMoves((prev) => {
        const updated = [...prev, newRecord];
        setViewPly(updated.length);
        return updated;
      });
      setHintMove(null);

      if (isCheckmate) {
        finishLocalGame({
          winner: moveResult.color,
          reason: 'checkmate',
          summary: `${moveResult.color === 'w' ? 'White' : 'Black'} wins by checkmate`,
        });
        return true;
      }
      if (game.isStalemate()) {
        finishLocalGame({
          winner: 'draw',
          reason: 'stalemate',
          summary: 'Draw by stalemate',
        });
        return true;
      }
      if (game.isThreefoldRepetition()) {
        finishLocalGame({
          winner: 'draw',
          reason: 'repetition',
          summary: 'Draw by threefold repetition',
        });
        return true;
      }
      if (game.isInsufficientMaterial()) {
        finishLocalGame({
          winner: 'draw',
          reason: 'insufficient',
          summary: 'Draw by insufficient material',
        });
        return true;
      }
      if (game.isDrawByFiftyMoves()) {
        finishLocalGame({
          winner: 'draw',
          reason: 'fifty_moves',
          summary: 'Draw by 50-move rule',
        });
        return true;
      }

      return true;
    },
    [activeTurn, fen, finishLocalGame, gameMode, gameStatus, moves.length, onlineRoom, sendWs]
  );

  // Bot move trigger
  useEffect(() => {
    if (gameStatus !== 'PLAYING' || gameMode !== 'bot') return;
    if (activeTurn === humanColor) return;

    setIsBotThinking(true);
    const delay = 480 + Math.floor(Math.random() * 280);

    botTimerRef.current = window.setTimeout(() => {
      const best = findBestMove(fen, difficulty);
      setIsBotThinking(false);
      if (best) {
        executeMove(best.from, best.to, best.promotion);
      }
    }, delay);

    return () => {
      if (botTimerRef.current) {
        window.clearTimeout(botTimerRef.current);
        botTimerRef.current = null;
      }
    };
  }, [activeTurn, difficulty, executeMove, fen, gameMode, gameStatus, humanColor]);

  // Countdown Clocks (smooth 100ms UI tick; authoritative timeout handled by server in online mode)
  useEffect(() => {
    if (gameStatus !== 'PLAYING' || vsIntroData) return;
    if (gameMode !== 'online' && (activeSection !== 'play' || !inMatch)) return;
    if (gameMode === 'online' && moves.length === 0) return;

    const interval = window.setInterval(() => {
      if (activeTurn === 'w') {
        setWhiteTenths((prev) => {
          const next = Math.max(0, prev - 1);
          const sec = Math.floor(next / 10);
          if (next > 0 && next < 100 && sec !== lastLowTickWhiteRef.current) {
            lastLowTickWhiteRef.current = sec;
            chessSound.playLowTime();
          }
          if (next === 0 && gameMode !== 'online') {
            finishLocalGame({
              winner: 'b',
              reason: 'timeout',
              summary: 'Black wins on time',
            });
          }
          return next;
        });
      } else {
        setBlackTenths((prev) => {
          const next = Math.max(0, prev - 1);
          const sec = Math.floor(next / 10);
          if (next > 0 && next < 100 && sec !== lastLowTickBlackRef.current) {
            lastLowTickBlackRef.current = sec;
            chessSound.playLowTime();
          }
          if (next === 0 && gameMode !== 'online') {
            finishLocalGame({
              winner: 'w',
              reason: 'timeout',
              summary: 'White wins on time',
            });
          }
          return next;
        });
      }
    }, 100);

    return () => window.clearInterval(interval);
  }, [activeSection, activeTurn, finishLocalGame, gameMode, gameStatus, inMatch, moves.length, vsIntroData]);

  // Automatically fall back to Bot mode when network drops while in online mode
  useEffect(() => {
    if (isOffline && gameMode === 'online') {
      setOnlineRoom(null);
      setIsSearchingMatch(false);
      setGameMode('bot');
      setGameStatus('PLAYING');
      appendChat({
        sender: 'system',
        authorName: 'System',
        text:
          settings.language === 'uz'
            ? 'Internet uzildi · Oflayn rejimda Bot bilan o‘yin davom etmoqda.'
            : 'Connection offline · Switched automatically to Play vs Bot.',
      });
    }
  }, [appendChat, gameMode, isOffline, settings.language]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (activeSection === 'play') {
        if (e.key === 'ArrowLeft') {
          setViewPly((p) => Math.max(0, p - 1));
        } else if (e.key === 'ArrowRight') {
          setViewPly((p) => Math.min(moves.length, p + 1));
        } else if (e.key === 'f' || e.key === 'F') {
          setFlipped((f) => !f);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeSection, moves.length]);

  const handleHint = () => {
    if (gameMode === 'online' || gameStatus !== 'PLAYING' || viewPly !== moves.length) return;
    const suggestion = findBestMove(fen, 'master');
    if (suggestion) {
      setHintMove({ from: suggestion.from, to: suggestion.to });
    }
  };

  const handleTakeback = () => {
    if (gameMode === 'online' || gameStatus === 'GAME_OVER' || moves.length === 0) return;
    if (botTimerRef.current) {
      window.clearTimeout(botTimerRef.current);
      botTimerRef.current = null;
      setIsBotThinking(false);
    }

    const stepsBack =
      gameMode === 'bot' && activeTurn === humanColor && moves.length >= 2 ? 2 : 1;
    const remaining = moves.slice(0, Math.max(0, moves.length - stepsBack));
    const targetFen =
      remaining.length === 0 ? new Chess().fen() : remaining[remaining.length - 1].fenAfter;

    setMoves(remaining);
    setFen(targetFen);
    setViewPly(remaining.length);
    setHintMove(null);
    appendChat({
      sender: 'system',
      authorName: 'System',
      text: 'Move taken back.',
    });
  };

  const handleResign = () => {
    if (gameStatus !== 'PLAYING') return;
    if (gameMode === 'online' && onlineRoom) {
      sendWs({ type: 'resign', code: onlineRoom.code });
      return;
    }
    const loser = gameMode === 'bot' ? humanColor : activeTurn;
    const winner = loser === 'w' ? 'b' : 'w';
    finishLocalGame({
      winner,
      reason: 'resignation',
      summary: `${winner === 'w' ? 'White' : 'Black'} wins by resignation`,
    });
  };

  const activeBotProfile = customOpponent ?? BLACK_BOT_PROFILES[difficulty];

  const handleOfferDraw = () => {
    if (gameStatus !== 'PLAYING') return;
    if (gameMode === 'online' && onlineRoom) {
      sendWs({ type: 'offer_draw', code: onlineRoom.code });
      return;
    }
    if (gameMode === 'bot') {
      const score = evalCentipawns;
      const botColor: Color = humanColor === 'w' ? 'b' : 'w';
      const botIsLosingOrEqual =
        (botColor === 'b' && score > -40) || (botColor === 'w' && score < 40);

      if (botIsLosingOrEqual && moves.length >= 10) {
        finishLocalGame({
          winner: 'draw',
          reason: 'agreement',
          summary: 'Draw by mutual agreement',
        });
      } else {
        appendChat({
          sender: botColor === 'w' ? 'white' : 'black',
          authorName: activeBotProfile.name,
          text: 'Let us play on a bit longer.',
        });
      }
    } else {
      finishLocalGame({
        winner: 'draw',
        reason: 'agreement',
        summary: 'Draw by mutual agreement',
      });
    }
  };

  const handleToggleMute = () => {
    const next = !isMuted;
    chessSound.setMuted(next);
    setIsMuted(next);
  };

  const handleAuthenticate = (profile: PlayerProfile) => {
    setCurrentUser(profile);
    setHasEnteredPlatform(true);
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
    } catch {
      // ignore if signed in via server fallback or offline
    }
    if (onlineRoom) {
      sendWs({ type: 'leave_room', code: onlineRoom.code });
      setOnlineRoom(null);
    }
    setBearerToken(null);
    setCurrentUser(null);
    setInMatch(false);
    setHasEnteredPlatform(false);
  };

  const handleChallengeFriend = (friend: SocialFriend) => {
    startLocalOrBotMatch({
      timeControlId: friend.preferredTime,
      mode: 'bot',
      difficulty: friend.difficulty,
      playerColor: 'w',
      opponentOverride: {
        name: friend.name,
        title: friend.title,
        rating: friend.rating,
        country: friend.country,
        countryName: friend.countryName,
        avatarUrl: '/src/assets/images/avatar_grandmaster_1796818611564.jpg',
        isBot: true,
      },
    });
  };

  const handleSendChat = (text: string) => {
    if (gameMode === 'online' && onlineRoom) {
      sendWs({ type: 'chat', code: onlineRoom.code, text });
      return;
    }

    const senderSide: Color = gameMode === 'bot' ? humanColor : activeTurn;
    const author =
      senderSide === 'w'
        ? humanColor === 'w'
          ? humanProfile.name
          : activeBotProfile.name
        : gameMode === 'bot'
        ? humanColor === 'b'
          ? humanProfile.name
          : activeBotProfile.name
        : LOCAL_BLACK_PLAYER.name;

    appendChat({
      sender: senderSide === 'w' ? 'white' : 'black',
      authorName: author,
      text,
    });

    if (gameMode === 'bot') {
      const lower = text.toLowerCase();
      let reply = 'Interesting position. Keep an eye on the center.';
      if (lower.includes('gg') || lower.includes('good game')) {
        reply = 'Good game! Sharp tactics out there.';
      } else if (lower.includes('hi') || lower.includes('hello') || lower.includes('gl')) {
        reply = 'Hello! Wishing you a sharp match.';
      } else if (lower.includes('nice') || lower.includes('good move')) {
        reply = 'Thank you — plenty of play left in this position.';
      }
      window.setTimeout(() => {
        appendChat({
          sender: humanColor === 'w' ? 'black' : 'white',
          authorName: activeBotProfile.name,
          text: reply,
        });
      }, 650);
    }
  };

  const handleCopyInviteLink = () => {
    if (!onlineRoom) return;
    const url = new URL(window.location.href);
    url.searchParams.set('room', onlineRoom.code);
    navigator.clipboard?.writeText(url.toString()).catch(() => {});
    setCopiedInvite(true);
    window.setTimeout(() => setCopiedInvite(false), 2000);
  };

  const handleCreateFriendInviteRoom = () => {
    if (isOffline) return;
    sendWs({
      type: 'create_room',
      timeControlId,
      preferredColor: 'random',
      isPublic: false,
      profile: onlineSelfProfile,
    });
  };

  const handleJoinFriendRoomCode = (code: string) => {
    if (isOffline) return;
    sendWs({
      type: 'join_room',
      code: code.trim().toUpperCase(),
      profile: onlineSelfProfile,
    });
  };

  const handleLeaveOnlineRoom = () => {
    if (!onlineRoom) return;
    sendWs({ type: 'leave_room', code: onlineRoom.code });
    setOnlineRoom(null);
    prevOnlineMoveCountRef.current = 0;
    prevOnlineStatusRef.current = '';
    const url = new URL(window.location.href);
    url.searchParams.delete('room');
    window.history.replaceState({}, '', url.toString());
    startLocalOrBotMatch({
      timeControlId,
      mode: 'bot',
      difficulty,
      playerColor: 'w',
      skipVsIntro: true,
    });
  };

  const whiteProfile: PlayerProfile | null =
    gameMode === 'online'
      ? onlineRoom?.white ?? null
      : gameMode === 'bot' && humanColor === 'b'
      ? activeBotProfile
      : humanProfile;

  const blackProfile: PlayerProfile | null =
    gameMode === 'online'
      ? onlineRoom?.black ?? null
      : gameMode === 'bot'
      ? humanColor === 'w'
        ? activeBotProfile
        : humanProfile
      : LOCAL_BLACK_PLAYER;

  const topColor: Color = flipped ? 'w' : 'b';
  const bottomColor: Color = flipped ? 'b' : 'w';

  const getPlayerProps = (color: Color) => {
    const isWhite = color === 'w';
    const profile = isWhite ? whiteProfile : blackProfile;
    const timeTenths = isWhite ? whiteTenths : blackTenths;
    const isActiveTurn = activeTurn === color;
    const capturedPieces = isWhite
      ? capturedSummary.capturedByWhite
      : capturedSummary.capturedByBlack;
    const materialAdvantage = isWhite
      ? Math.max(0, capturedSummary.whiteAdvantage)
      : Math.max(0, -capturedSummary.whiteAdvantage);
    const isThinking = gameMode === 'bot' && Boolean(profile?.isBot) && isBotThinking && isActiveTurn;

    return {
      player: profile,
      color,
      timeTenths,
      isActiveTurn,
      isGameRunning: gameStatus === 'PLAYING',
      isThinking,
      waitingLabel:
        gameMode === 'online' && onlineRoom
          ? `Share room ${onlineRoom.code} to invite opponent`
          : undefined,
      capturedPieces,
      materialAdvantage,
    };
  };

  const canInteractBoard =
    gameStatus === 'PLAYING' &&
    viewPly === moves.length &&
    (gameMode === 'local' ||
      (gameMode === 'bot' && activeTurn === humanColor) ||
      (gameMode === 'online' &&
        onlineRoom?.yourColor !== 'spectator' &&
        activeTurn === onlineRoom?.yourColor));

  const puzzleStreak = useMemo(() => {
    try {
      return parseInt(localStorage.getItem('crownboard_puzzle_streak') || '0', 10) || 4;
    } catch {
      return 4;
    }
  }, [activeSection]);

  if (!authReady && !isOffline) {
    return (
      <div className="min-h-screen ios-backdrop flex items-center justify-center p-6 text-[#161816] dark:text-[#f2f4f0]">
        <div className="ios-glass rounded-2xl px-6 py-4 text-sm font-semibold">
          {settings.language === 'uz' ? 'Yuklanmoqda...' : 'Loading CrownBoard...'}
        </div>
      </div>
    );
  }

  if (!hasEnteredPlatform && !splashDone) {
    return (
      <SplashIntro
        language={settings.language}
        durationMs={4000}
        onComplete={() => setSplashDone(true)}
      />
    );
  }

  if (!hasEnteredPlatform) {
    return (
      <LoginGate
        language={settings.language}
        onChangeLanguage={(lang) =>
          setSettings((prev) => ({ ...prev, language: lang }))
        }
        isDark={isDark}
        onToggleTheme={() => setIsDark((d) => !d)}
        isOnline={!isOffline}
        onSuccess={({ profile, bearerToken, offlineBotOnly, needsOnboarding: needOnboard }) => {
          setCurrentUser(profile);
          setBearerToken(bearerToken ?? null);
          setNeedsOnboarding(Boolean(needOnboard) && !offlineBotOnly);
          setHasEnteredPlatform(true);
          setActiveSection('play');
          setInMatch(false);
          if (offlineBotOnly) {
            setGameMode('bot');
          }
        }}
      />
    );
  }

  if (needsOnboarding && currentUser) {
    return (
      <OnboardingWizard
        language={settings.language}
        initialProfile={currentUser}
        onComplete={(updatedProfile) => {
          setCurrentUser(updatedProfile);
          setNeedsOnboarding(false);
          setActiveSection('play');
          setInMatch(false);
        }}
      />
    );
  }

  return (
    <PieceStyleProvider styleId={settings.pieceStyle || 'roman'}>
      <div className="min-h-screen app-shell-canvas text-[#161816] dark:text-[#f2f4f0] transition-colors flex flex-col">
        <TopHeaderBar
          onSelectSection={(sec) => {
            setActiveSection(sec);
            if (sec === 'play') setInMatch(false);
          }}
          isDark={isDark}
          onToggleTheme={() => setIsDark((d) => !d)}
          language={settings.language}
          currentUser={humanProfile}
          puzzleStreak={puzzleStreak}
          onOpenSettings={() => setShowSettingsModal(true)}
          onOpenPremium={() => setShowPremiumModal(true)}
          onOpenMessages={() => setShowMessagesModal(true)}
        />

        <main className="flex-1 w-full max-w-[1160px] mx-auto px-3 sm:px-6 pt-4 pb-20">
            {onlineError && (
              <div className="mb-3 px-4 py-2.5 rounded-2xl ios-glass border-[#dc2626]/40 text-xs font-medium text-[#b91c1c] dark:text-[#fca5a5]">
                {onlineError}
              </div>
            )}

            {activeSection === 'play' && !inMatch && (
              <PlayMenuHub
                language={settings.language}
                player={humanProfile}
                isOffline={isOffline}
                wsConnected={wsConnected}
                boardTheme={settings.boardTheme}
                pieceStyle={settings.pieceStyle || 'roman'}
                defaultDifficulty={difficulty}
                defaultTimeControl={timeControlId}
                activeRoomCode={onlineRoom?.code ?? null}
                onSelectBoardTheme={(boardTheme: BoardThemeId) =>
                  setSettings((prev) => ({ ...prev, boardTheme }))
                }
                onSelectPieceStyle={(pieceStyle: PieceStyleId) =>
                  setSettings((prev) => ({ ...prev, pieceStyle }))
                }
                onStartBotMatch={(cfg) =>
                  startLocalOrBotMatch({
                    timeControlId: cfg.timeControlId,
                    mode: 'bot',
                    difficulty: cfg.difficulty,
                    playerColor: cfg.playerColor,
                  })
                }
                onStartLocalMatch={(tc) =>
                  startLocalOrBotMatch({
                    timeControlId: tc,
                    mode: 'local',
                    difficulty,
                    playerColor: 'w',
                  })
                }
                onChallengeFriend={handleChallengeFriend}
                onCreateInviteRoom={handleCreateFriendInviteRoom}
                onJoinOnlineRoom={handleJoinFriendRoomCode}
                onOpenOnlineModal={() => setShowNewGameModal(true)}
                onNavigateSection={(sec) => setActiveSection(sec)}
              />
            )}

          {activeSection === 'play' && inMatch && (
            <div className="flex flex-col lg:grid lg:grid-cols-[minmax(0,1fr)_355px] xl:grid-cols-[minmax(0,1fr)_385px] gap-4 lg:gap-5 items-center lg:items-stretch justify-center">
              {/* Centerpiece Chessboard + Top Utility Strip + Player Bars */}
              <section
                className="w-full max-w-[620px] lg:max-w-[640px] mx-auto flex flex-col justify-center gap-2"
                aria-label="Chessboard arena"
              >
                {isOffline && (
                  <div className="px-3.5 py-2 rounded-2xl bg-[#f59e0b]/18 border border-[#f59e0b]/40 flex items-center gap-2 text-xs font-semibold text-[#92400e] dark:text-[#fcd34d]">
                    <WifiOff className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      {settings.language === 'uz'
                        ? 'Oflayn rejim faol · Bot bilan o‘ynalmoqda'
                        : 'Offline mode · Playing locally vs Bot'}
                    </span>
                  </div>
                )}

                {/* iOS 26 Glass Arena Utility Strip: Menu Back + Online Status / Invite + Board Theme Switcher */}
                <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <button
                      type="button"
                      onClick={() => setInMatch(false)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl ios-glass-subtle hover:bg-white/70 dark:hover:bg-white/[0.12] text-xs font-semibold cursor-pointer"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      <span>{settings.language === 'uz' ? 'Menyu' : 'Menu'}</span>
                    </button>

                    {gameMode === 'online' && onlineRoom ? (
                      <>
                        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl ios-glass-subtle text-xs font-semibold">
                          <span
                            className={`w-2 h-2 rounded-full ${
                              wsConnected ? 'bg-[#81b64c]' : 'bg-[#f59e0b]'
                            }`}
                          />
                          <span className="font-mono-tabular">Room {onlineRoom.code}</span>
                          {onlineRoom.yourColor !== 'spectator' && (
                            <span className="text-[#5e625d] dark:text-[#9ea49e]">
                              · {onlineRoom.yourColor === 'w' ? 'White' : 'Black'}
                            </span>
                          )}
                        </span>
                        <button
                          type="button"
                          onClick={handleCopyInviteLink}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#81b64c] hover:bg-[#95c75f] text-[#141a0d] text-xs font-bold cursor-pointer"
                        >
                          {copiedInvite ? (
                            <Check className="w-3.5 h-3.5" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                          <span>{copiedInvite ? 'Link Copied' : 'Copy Invite Link'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={handleLeaveOnlineRoom}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl ios-glass-subtle hover:bg-[#fee2e2]/70 dark:hover:bg-[#7f1d1d]/40 text-xs font-medium cursor-pointer"
                          title="Leave online room"
                        >
                          <LeaveIcon className="w-3.5 h-3.5" />
                          <span>Leave</span>
                        </button>
                      </>
                    ) : !isOffline ? (
                      <button
                        type="button"
                        onClick={() => setShowNewGameModal(true)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl ios-glass-subtle hover:bg-white/65 dark:hover:bg-white/[0.12] text-xs font-semibold transition-colors cursor-pointer"
                      >
                        <Globe className="w-3.5 h-3.5 text-[#548329] dark:text-[#81b64c]" />
                        <span>
                          {settings.language === 'uz'
                            ? 'Onlayn O‘ynash (2 kishi)'
                            : 'Play Online vs User'}
                        </span>
                      </button>
                    ) : null}
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    <PieceStylePicker
                      currentStyle={settings.pieceStyle || 'roman'}
                      language={settings.language}
                      onSelectStyle={(pieceStyle: PieceStyleId) =>
                        setSettings((prev) => ({ ...prev, pieceStyle }))
                      }
                    />
                    <BoardThemePicker
                      currentTheme={settings.boardTheme}
                      language={settings.language}
                      onSelectTheme={(boardTheme: BoardThemeId) =>
                        setSettings((prev) => ({ ...prev, boardTheme }))
                      }
                    />
                  </div>
                </div>

                <PlayerBar {...getPlayerProps(topColor)} />

                <div className="flex items-stretch gap-2.5">
                  {settings.showEvalBar && (
                    <EvalBar centipawns={evalCentipawns} flipped={flipped} />
                  )}
                  <div className="flex-1">
                    <Chessboard
                      fen={displayedFen}
                      flipped={flipped}
                      canInteract={canInteractBoard}
                      lastMove={lastMoveForDisplay}
                      hintMove={hintMove}
                      boardTheme={settings.boardTheme}
                      showCoordinates={settings.showCoordinates}
                      showLegalHints={settings.showLegalHints}
                      onMove={executeMove}
                    />
                  </div>
                </div>

                <PlayerBar {...getPlayerProps(bottomColor)} />

                {gameStatus === 'PAUSED' && (
                  <div className="px-3.5 py-2 rounded-2xl ios-glass flex items-center justify-between text-xs">
                    <span>Clocks paused · Board locked</span>
                    <button
                      type="button"
                      onClick={() => setGameStatus('PLAYING')}
                      className="text-[#4e7a24] dark:text-[#81b64c] hover:underline font-semibold cursor-pointer"
                    >
                      Resume Match
                    </button>
                  </div>
                )}
              </section>

              {/* Right-Hand Liquid Glass Panel */}
              <div className="w-full max-w-[620px] lg:max-w-none mx-auto">
                <MatchSidebar
                  moves={moves}
                  viewPly={viewPly}
                  openingName={openingName}
                  timeControl={timeControl}
                  gameMode={gameMode}
                  gameStatus={gameStatus}
                  isMuted={isMuted}
                  canTakeback={moves.length > 0 && !isBotThinking}
                  chatMessages={chatMessages}
                  drawOfferBy={onlineRoom?.drawOfferBy}
                  yourOnlineColor={onlineRoom?.yourColor}
                  onSelectPly={(ply) => setViewPly(ply)}
                  onFlipBoard={() => setFlipped((f) => !f)}
                  onHint={handleHint}
                  onTakeback={handleTakeback}
                  onResign={handleResign}
                  onOfferDraw={handleOfferDraw}
                  onRespondDraw={(accept) =>
                    onlineRoom &&
                    sendWs({ type: 'respond_draw', code: onlineRoom.code, accept })
                  }
                  onNewGame={() => setShowNewGameModal(true)}
                  onTogglePause={() =>
                    setGameStatus((s) =>
                      s === 'PLAYING' ? 'PAUSED' : s === 'PAUSED' ? 'PLAYING' : s
                    )
                  }
                  onToggleMute={handleToggleMute}
                  onSendChat={handleSendChat}
                />
              </div>
            </div>
          )}

          {activeSection === 'puzzles' && <PuzzlesView boardTheme={settings.boardTheme} />}
          {activeSection === 'learn' && <LearnView boardTheme={settings.boardTheme} />}
          {activeSection === 'watch' && (
            <WatchView
              boardTheme={settings.boardTheme}
              isOffline={isOffline}
              language={settings.language}
            />
          )}
          {activeSection === 'profile' && (
            <ProfileView
              player={humanProfile}
              language={settings.language}
              isDark={isDark}
              isOffline={isOffline}
              puzzleStreak={puzzleStreak}
              boardTheme={settings.boardTheme}
              pieceStyle={settings.pieceStyle || 'roman'}
              onUpdateProfile={(updated) => {
                setCurrentUser(updated);
                syncLeaderboardProfile(updated).catch(() => {});
              }}
              onSelectBoardTheme={(boardTheme: BoardThemeId) =>
                setSettings((prev) => ({ ...prev, boardTheme }))
              }
              onSelectPieceStyle={(pieceStyle: PieceStyleId) =>
                setSettings((prev) => ({ ...prev, pieceStyle }))
              }
              onToggleTheme={() => setIsDark((d) => !d)}
              onChangeLanguage={(language) =>
                setSettings((prev) => ({ ...prev, language }))
              }
              onOpenLeaderboard={() => setShowLeaderboardModal(true)}
              onOpenMessages={() => setShowMessagesModal(true)}
              onOpenPremium={() => setShowPremiumModal(true)}
              onLogout={handleLogout}
            />
          )}
          {activeSection === 'news' && <NewsView />}
          {activeSection === 'social' && (
            <SocialView
              onChallengeFriend={handleChallengeFriend}
              activeRoomCode={onlineRoom?.code ?? null}
              isOffline={isOffline}
              language={settings.language}
              onCreateInviteRoom={handleCreateFriendInviteRoom}
              onJoinInviteCode={handleJoinFriendRoomCode}
            />
          )}
          {activeSection === 'more' && (
            <MoreView
              currentFen={fen}
              currentPgn={currentPgn}
              language={settings.language}
              onNavigateSection={(sec) => setActiveSection(sec)}
              onOpenSettings={() => setShowSettingsModal(true)}
              onOpenLeaderboard={() => setShowLeaderboardModal(true)}
              onOpenMessages={() => setShowMessagesModal(true)}
              onOpenPremium={() => setShowPremiumModal(true)}
              onLoadFenToPlay={(customFen) =>
                startLocalOrBotMatch({
                  timeControlId,
                  mode: 'bot',
                  difficulty,
                  playerColor: 'w',
                  startingFen: customFen,
                })
              }
            />
          )}
        </main>

      <BottomNav
        activeSection={activeSection}
        onSelectSection={(sec) => {
          setActiveSection(sec);
          if (sec === 'play') setInMatch(false);
        }}
        language={settings.language}
      />

      <NewGameModal
        isOpen={showNewGameModal}
        currentTimeControl={timeControlId}
        currentMode={gameMode}
        currentDifficulty={difficulty}
        wsConnected={wsConnected}
        isSearchingMatch={isSearchingMatch}
        publicLobbies={publicLobbies}
        onClose={() => setShowNewGameModal(false)}
        onStartLocalOrBot={(cfg) => startLocalOrBotMatch(cfg)}
        onCreateOnlineRoom={(cfg) =>
          sendWs({
            type: 'create_room',
            timeControlId: cfg.timeControlId,
            preferredColor: cfg.preferredColor,
            isPublic: cfg.isPublic,
            profile: onlineSelfProfile,
          })
        }
        onJoinOnlineRoom={(code) =>
          sendWs({
            type: 'join_room',
            code,
            profile: onlineSelfProfile,
          })
        }
        onFindOnlineMatch={(tc) =>
          sendWs({
            type: 'find_match',
            timeControlId: tc,
            profile: onlineSelfProfile,
          })
        }
        onCancelMatchmaking={() => sendWs({ type: 'cancel_match' })}
      />

      <GameOverModal
        result={showGameOverModal ? gameResult : null}
        openingName={openingName}
        totalMoves={moves.length}
        gameMode={gameMode}
        rematchCount={onlineRoom?.rematchCount ?? 0}
        onPlayAgain={() => setShowNewGameModal(true)}
        onRematch={() =>
          onlineRoom && sendWs({ type: 'rematch', code: onlineRoom.code })
        }
        onReviewBoard={() => setShowGameOverModal(false)}
      />

      <AuthModal
        mode={authModalMode}
        onClose={() => setAuthModalMode(null)}
        onAuthenticate={handleAuthenticate}
      />

      <SettingsModal
        isOpen={showSettingsModal}
        settings={settings}
        isDark={isDark}
        isMuted={isMuted}
        onClose={() => setShowSettingsModal(false)}
        onUpdateSettings={setSettings}
        onToggleTheme={() => setIsDark((d) => !d)}
        onToggleMute={handleToggleMute}
        onOpenLeaderboard={() => setShowLeaderboardModal(true)}
        onOpenMessages={() => setShowMessagesModal(true)}
        onOpenPremium={() => setShowPremiumModal(true)}
      />

      <LeaderboardModal
        isOpen={showLeaderboardModal}
        language={settings.language}
        currentUser={humanProfile}
        clientId={clientId}
        onClose={() => setShowLeaderboardModal(false)}
      />

      <MessagesModal
        isOpen={showMessagesModal}
        language={settings.language}
        currentUser={humanProfile}
        clientId={clientId}
        isOffline={isOffline}
        onClose={() => setShowMessagesModal(false)}
      />

      <PremiumModal
        isOpen={showPremiumModal}
        language={settings.language}
        currentUser={humanProfile}
        clientId={clientId}
        onClose={() => setShowPremiumModal(false)}
        onActivatePremium={(plan) => {
          setCurrentUser((prev) => {
            const base = prev ?? WHITE_PLAYER_DEFAULT;
            const next: PlayerProfile = {
              ...base,
              isPremium: true,
              premiumPlan: plan,
            };
            syncLeaderboardProfile(next).catch(() => {});
            return next;
          });
        }}
      />

      {vsIntroData && (
        <MatchVsIntro
          me={vsIntroData.me}
          opponent={vsIntroData.opponent}
          timeControlLabel={vsIntroData.timeControlLabel}
          language={settings.language}
          onComplete={() => setVsIntroData(null)}
        />
      )}
      </div>
    </PieceStyleProvider>
  );
}

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Chess, type Color, type PieceSymbol, type Square } from 'chess.js';
import { onAuthStateChanged } from 'firebase/auth';
import { ArrowLeft, Check, Copy, Globe, LogOut as LeaveIcon, WifiOff } from 'lucide-react';
import {
  auth,
  deleteSavedGame,
  fetchSavedGames,
  registerPlayerOnServer,
  savePlayerRating,
  saveSavedGame,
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
import { GameReviewModal } from './components/GameReviewModal';
import { LeaderboardModal } from './components/LeaderboardModal';
import { LoginGate } from './components/LoginGate';
import { MatchHistoryModal } from './components/MatchHistoryModal';
import { MatchSidebar } from './components/MatchSidebar';
import { MatchVsIntro } from './components/MatchVsIntro';
import { MessagesModal } from './components/MessagesModal';
import { NewGameModal } from './components/NewGameModal';
import { OnboardingWizard } from './components/OnboardingWizard';
import { PieceStylePicker } from './components/PieceStylePicker';
import { PlayMenuHub } from './components/PlayMenuHub';
import { PlayerBar } from './components/PlayerBar';
import { PremiumModal } from './components/PremiumModal';
import { ChessClockModal } from './components/ChessClockModal';
import { ClubsModal } from './components/ClubsModal';
import { DailyMissionsModal } from './components/DailyMissionsModal';
import { ProfileView } from './components/ProfileView';
import { PuzzleRushModal } from './components/PuzzleRushModal';
import { SnowfallOverlay } from './components/SnowfallOverlay';
import { FrozenFrameEdges } from './components/FrozenFrameEdges';
import { SplashIntro } from './components/SplashIntro';
import { TournamentsModal } from './components/TournamentsModal';
import { IncomingChallengeToast } from './components/IncomingChallengeToast';
import {
  LearnView,
  MoreView,
  NewsView,
  PuzzlesView,
  SocialView,
  WatchView,
} from './components/SecondaryViews';
import { pickRandomOpponent, type SocialFriend } from './data/chessContent';
import {
  TIME_CONTROLS,
  type AppSettings,
  type BoardThemeId,
  type BotDifficulty,
  type ChatMessage,
  type DailyMissionState,
  type GameMode,
  type GameResult,
  type GameStatus,
  type IncomingChallenge,
  type MoveRecord,
  type NavSection,
  type OnlineRoomSnapshot,
  type PieceStyleId,
  type PlayerProfile,
  type PublicLobbyItem,
  type SavedGameRecord,
  type TimeControlId,
} from './types/chess';
import {
  calculateEloDelta,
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
      snowEnabled: true,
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
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [showTournamentsModal, setShowTournamentsModal] = useState(false);
  const [showPuzzleRushModal, setShowPuzzleRushModal] = useState(false);
  const [showMissionsModal, setShowMissionsModal] = useState(false);
  const [showClubsModal, setShowClubsModal] = useState(false);
  const [showChessClockModal, setShowChessClockModal] = useState(false);
  const [floatingReaction, setFloatingReaction] = useState<string | null>(null);
  const [dailyMissions, setDailyMissions] = useState<DailyMissionState>(() => {
    const today = new Date().toISOString().slice(0, 10);
    const fresh: DailyMissionState = {
      dateKey: today,
      puzzlesSolved: 0,
      matchesPlayed: 0,
      matchesWon: 0,
      rushPlayed: 0,
      claimedIds: [],
      frostCoins: 0,
    };
    try {
      const raw = localStorage.getItem('crownboard_daily_missions');
      if (raw) {
        const parsed = JSON.parse(raw) as DailyMissionState;
        if (parsed.dateKey === today) return parsed;
        return { ...fresh, frostCoins: parsed.frostCoins || 0 };
      }
    } catch {
      // ignore
    }
    return fresh;
  });

  const updateMissions = useCallback(
    (updater: (prev: DailyMissionState) => DailyMissionState) => {
      setDailyMissions((prev) => {
        const next = updater(prev);
        try {
          localStorage.setItem('crownboard_daily_missions', JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });
    },
    []
  );
  const [reviewTarget, setReviewTarget] = useState<{
    title: string;
    pgnOrSans: string | string[];
    opening?: string;
    resultLabel?: string;
    eloDelta?: number;
  } | null>(null);
  const [lastEloDelta, setLastEloDelta] = useState<number | null>(null);
  const [premove, setPremove] = useState<{ from: Square; to: Square } | null>(null);
  const [savedGames, setSavedGames] = useState<SavedGameRecord[]>(() => {
    try {
      const raw = localStorage.getItem('crownboard_saved_games');
      if (raw) return JSON.parse(raw) as SavedGameRecord[];
    } catch {
      // ignore
    }
    return [];
  });
  const [unlockedAchievements, setUnlockedAchievements] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('crownboard_achievements');
      if (raw) return JSON.parse(raw) as string[];
    } catch {
      // ignore
    }
    return [];
  });

  const unlockAchievement = useCallback((id: string) => {
    setUnlockedAchievements((prev) => {
      if (prev.includes(id)) return prev;
      const next = [...prev, id];
      try {
        localStorage.setItem('crownboard_achievements', JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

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
          const providerId = fbUser.providerData[0]?.providerId || '';
          const detectedProvider: 'google' | 'email' | 'cloud' | 'facebook' =
            providerId.includes('apple')
              ? 'cloud'
              : providerId.includes('facebook')
              ? 'facebook'
              : providerId.includes('password')
              ? 'email'
              : 'google';
          const profile = await syncFirebaseUserProfile(fbUser.uid, {
            displayName: fbUser.displayName || fbUser.email?.split('@')[0] || 'Player',
            email: fbUser.email,
            avatarUrl: fbUser.photoURL,
            provider: detectedProvider,
            emailVerified: fbUser.emailVerified,
          });
          setCurrentUser(profile);
          setNeedsOnboarding(!profile.onboardingCompleted);
          setHasEnteredPlatform(true);
          setSplashDone(true);
          syncLeaderboardProfile(profile).catch(() => {});
          registerPlayerOnServer(profile).catch(() => {});
          if (fbUser.emailVerified) {
            fetchSavedGames()
              .then((cloudGames) => {
                if (cloudGames.length > 0) {
                  setSavedGames((prev) => {
                    const map = new Map<string, SavedGameRecord>();
                    for (const g of prev) map.set(g.id, g);
                    for (const g of cloudGames) map.set(g.id, g);
                    const merged = Array.from(map.values())
                      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
                      .slice(0, 40);
                    try {
                      localStorage.setItem('crownboard_saved_games', JSON.stringify(merged));
                    } catch {
                      // ignore
                    }
                    return merged;
                  });
                }
              })
              .catch(() => {});
          }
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
    if (settings.soundPack) {
      chessSound.setSoundPack(settings.soundPack);
    }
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
  const [customOpponent, setCustomOpponent] = useState<PlayerProfile | null>(() =>
    pickRandomOpponent('master')
  );
  const lastBotNameRef = useRef<string>('');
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
  const [incomingChallenge, setIncomingChallenge] = useState<IncomingChallenge | null>(null);
  const [challengeNotice, setChallengeNotice] = useState<string | null>(null);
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
  const gameArchivedRef = useRef<boolean>(false);
  const archiveOnlineRef = useRef<((snap: OnlineRoomSnapshot) => void) | null>(null);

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
        ws.send(
          JSON.stringify({
            type: 'hello',
            clientId,
            uid: humanProfileRef.current.uid,
            profile: humanProfileRef.current,
          })
        );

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
        if (type === 'incoming_challenge') {
          const ch = msg as unknown as IncomingChallenge;
          setIncomingChallenge(ch);
          chessSound.playCheck();
          return;
        }
        if (type === 'challenge_cancelled') {
          const chId = String(msg.challengeId ?? '');
          setIncomingChallenge((prev) => (prev && prev.challengeId === chId ? null : prev));
          return;
        }
        if (type === 'challenge_sent') {
          const targetName = String(msg.targetName ?? "O'yinchi");
          setChallengeNotice(`${targetName} ga taklif yuborildi. Javob kutilmoqda...`);
          window.setTimeout(() => setChallengeNotice(null), 4500);
          return;
        }
        if (type === 'challenge_declined') {
          const targetName = String(msg.targetName ?? "O'yinchi");
          setChallengeNotice(`${targetName} taklifni rad etdi.`);
          window.setTimeout(() => setChallengeNotice(null), 4000);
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
            archiveOnlineRef.current?.(snap);
          }
          if (snap.status === 'PLAYING' && prevOnlineStatusRef.current === 'GAME_OVER') {
            setShowGameOverModal(false);
            setLastEloDelta(null);
            setPremove(null);
            gameArchivedRef.current = false;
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

  // Keep server directory & WebSocket presence synced with authenticated user profile
  useEffect(() => {
    if (!currentUser?.uid) return;
    registerPlayerOnServer(onlineSelfProfile).catch(() => {});
    if (wsConnected) {
      sendWs({
        type: 'identify',
        clientId,
        uid: currentUser.uid,
        profile: onlineSelfProfile,
      });
    }
  }, [clientId, currentUser?.uid, onlineSelfProfile, sendWs, wsConnected]);

  const handleQuickConnect = useCallback(
    (tc: TimeControlId) => {
      if (isOffline || !wsConnected) return;
      setShowNewGameModal(false);
      sendWs({
        type: 'quick_connect',
        timeControlId: tc,
        profile: onlineSelfProfile,
      });
    },
    [isOffline, onlineSelfProfile, sendWs, wsConnected]
  );

  const handleRespondChallenge = useCallback(
    (challenge: IncomingChallenge, accept: boolean) => {
      setIncomingChallenge(null);
      sendWs({
        type: 'respond_challenge',
        challengeId: challenge.challengeId,
        accept,
        profile: onlineSelfProfile,
      });
    },
    [onlineSelfProfile, sendWs]
  );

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

  const persistArchivedMatch = useCallback(
    (params: {
      opponentName: string;
      opponentRating: number;
      playerColor: Color;
      outcome: 'win' | 'loss' | 'draw';
      reason: string;
      opening: string;
      tcId: TimeControlId;
      mode: GameMode;
      moveCount: number;
      pgn: string;
      applyElo: boolean;
    }) => {
      if (gameArchivedRef.current) return;
      gameArchivedRef.current = true;

      const baseRating = humanProfileRef.current.rating || 1500;
      const delta = params.applyElo
        ? calculateEloDelta(baseRating, params.opponentRating, params.outcome)
        : 0;
      setLastEloDelta(delta);

      if (params.applyElo && delta !== 0) {
        const nextRating = Math.min(3500, Math.max(100, baseRating + delta));
        setCurrentUser((prev) => {
          const base = prev ?? WHITE_PLAYER_DEFAULT;
          const updated = { ...base, rating: nextRating };
          syncLeaderboardProfile(updated).catch(() => {});
          return updated;
        });
        savePlayerRating(nextRating).catch(() => {});
      }

      const id = `g_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const localRecord: SavedGameRecord = {
        id,
        userId: humanProfileRef.current.uid || clientId,
        opponentName: params.opponentName,
        opponentRating: params.opponentRating,
        playerColor: params.playerColor,
        result: params.outcome,
        reason: params.reason,
        opening: params.opening,
        timeControlId: params.tcId,
        mode: params.mode,
        moveCount: params.moveCount,
        eloDelta: delta,
        pgn: params.pgn,
        createdAt: new Date().toISOString(),
      };

      setSavedGames((prev) => {
        const next = [localRecord, ...prev].slice(0, 40);
        try {
          localStorage.setItem('crownboard_saved_games', JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });

      saveSavedGame({
        id,
        opponentName: params.opponentName,
        opponentRating: params.opponentRating,
        playerColor: params.playerColor,
        result: params.outcome,
        reason: params.reason,
        opening: params.opening,
        timeControlId: params.tcId,
        mode: params.mode,
        moveCount: params.moveCount,
        eloDelta: delta,
        pgn: params.pgn,
      }).catch(() => {});

      // Daily missions progress
      updateMissions((prev) => ({
        ...prev,
        matchesPlayed: prev.matchesPlayed + 1,
        matchesWon: params.outcome === 'win' ? prev.matchesWon + 1 : prev.matchesWon,
      }));

      // Achievements checks
      if (params.outcome === 'win') {
        unlockAchievement('first_win');
        if (params.reason === 'checkmate') unlockAchievement('checkmate_artist');
      }
      if (params.tcId === 'blitz_3' || params.tcId === 'blitz_5' || params.tcId === 'bullet_1') {
        unlockAchievement('blitz_warrior');
      }
      if (settings.pieceStyle && settings.pieceStyle !== 'classic') {
        unlockAchievement('ornate_collector');
      }
    },
    [clientId, settings.pieceStyle, unlockAchievement, updateMissions]
  );

  archiveOnlineRef.current = (snap: OnlineRoomSnapshot) => {
    if (!snap.result || snap.yourColor === 'spectator') return;
    const pColor = snap.yourColor;
    const opp = pColor === 'w' ? snap.black : snap.white;
    const outcome: 'win' | 'loss' | 'draw' =
      snap.result.winner === 'draw' ? 'draw' : snap.result.winner === pColor ? 'win' : 'loss';
    const pairs: string[] = [];
    for (let i = 0; i < snap.moves.length; i += 2) {
      const num = Math.floor(i / 2) + 1;
      const w = snap.moves[i]?.san ?? '';
      const b = snap.moves[i + 1]?.san ? ` ${snap.moves[i + 1].san}` : '';
      pairs.push(`${num}. ${w}${b}`);
    }
    persistArchivedMatch({
      opponentName: opp?.name ?? 'Online Opponent',
      opponentRating: opp?.rating ?? 1500,
      playerColor: pColor,
      outcome,
      reason: snap.result.reason,
      opening: detectOpening(snap.moves.map((m) => m.san)),
      tcId: snap.timeControlId,
      mode: 'online',
      moveCount: snap.moves.length,
      pgn: pairs.join(' '),
      applyElo: true,
    });
  };

  const finishLocalGame = useCallback(
    (result: GameResult, movesOverride?: MoveRecord[]) => {
      setGameStatus('GAME_OVER');
      setGameResult(result);
      setShowGameOverModal(true);
      setIsBotThinking(false);
      setPremove(null);
      const isHumanWin = gameMode === 'bot' ? result.winner === humanColor : result.winner !== 'draw';
      chessSound.playGameEnd(isHumanWin);
      appendChat({
        sender: 'system',
        authorName: 'System',
        text: `Game over · ${result.summary}`,
      });

      const outcome: 'win' | 'loss' | 'draw' =
        result.winner === 'draw'
          ? 'draw'
          : gameMode === 'bot'
          ? result.winner === humanColor
            ? 'win'
            : 'loss'
          : result.winner === 'w'
          ? 'win'
          : 'loss';

      const opp =
        gameMode === 'bot'
          ? customOpponent ?? BLACK_BOT_PROFILES[difficulty]
          : LOCAL_BLACK_PLAYER;

      const finalMoves = movesOverride ?? moves;
      const pairs: string[] = [];
      for (let i = 0; i < finalMoves.length; i += 2) {
        const num = Math.floor(i / 2) + 1;
        const w = finalMoves[i]?.san ?? '';
        const b = finalMoves[i + 1]?.san ? ` ${finalMoves[i + 1].san}` : '';
        pairs.push(`${num}. ${w}${b}`);
      }
      const finalPgn = movesOverride ? pairs.join(' ') : currentPgn;
      const finalOpening = movesOverride
        ? detectOpening(finalMoves.map((m) => m.san))
        : openingName;

      persistArchivedMatch({
        opponentName: opp.name,
        opponentRating: opp.rating,
        playerColor: humanColor,
        outcome,
        reason: result.reason,
        opening: finalOpening,
        tcId: timeControlId,
        mode: gameMode,
        moveCount: finalMoves.length,
        pgn: finalPgn,
        applyElo: gameMode === 'bot',
      });
    },
    [
      appendChat,
      currentPgn,
      customOpponent,
      difficulty,
      gameMode,
      humanColor,
      moves,
      openingName,
      persistArchivedMatch,
      timeControlId,
    ]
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
      const resolvedOpponent =
        config.opponentOverride ??
        (config.mode === 'bot'
          ? pickRandomOpponent(config.difficulty, lastBotNameRef.current)
          : LOCAL_BLACK_PLAYER);

      if (config.mode === 'bot') {
        lastBotNameRef.current = resolvedOpponent.name;
        setCustomOpponent(resolvedOpponent);
      } else {
        setCustomOpponent(null);
      }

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
      setPremove(null);
      setLastEloDelta(null);
      gameArchivedRef.current = false;
      setActiveSection('play');
      setInMatch(true);
      lastLowTickWhiteRef.current = -1;
      lastLowTickBlackRef.current = -1;

      chessSound.playGameStart();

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
    (
      from: Square,
      to: Square,
      promotion?: PieceSymbol,
      isBotMove = false
    ): boolean => {
      if (gameStatus !== 'PLAYING') return false;

      if (gameMode === 'online') {
        if (isBotMove) return false;
        if (!onlineRoom || onlineRoom.yourColor === 'spectator') return false;
        if (activeTurn !== onlineRoom.yourColor) return false;
        const test = new Chess(fen);
        const movingPiece = test.get(from);
        if (!movingPiece || movingPiece.color !== onlineRoom.yourColor) return false;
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

      if (gameMode === 'bot') {
        if (!isBotMove && activeTurn !== humanColor) return false;
        if (isBotMove && activeTurn === humanColor) return false;
      }

      const game = new Chess(fen);
      const movingPiece = game.get(from);
      if (!movingPiece || movingPiece.color !== game.turn()) return false;
      if (gameMode === 'bot' && !isBotMove && movingPiece.color !== humanColor) return false;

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

      const updatedMoves = [...moves, newRecord];
      setFen(nextFen);
      setMoves(updatedMoves);
      setViewPly(updatedMoves.length);
      setHintMove(null);

      if (isCheckmate) {
        finishLocalGame(
          {
            winner: moveResult.color,
            reason: 'checkmate',
            summary: `${moveResult.color === 'w' ? 'White' : 'Black'} wins by checkmate`,
          },
          updatedMoves
        );
        return true;
      }
      if (game.isStalemate()) {
        finishLocalGame(
          {
            winner: 'draw',
            reason: 'stalemate',
            summary: 'Draw by stalemate',
          },
          updatedMoves
        );
        return true;
      }
      if (game.isThreefoldRepetition()) {
        finishLocalGame(
          {
            winner: 'draw',
            reason: 'repetition',
            summary: 'Draw by threefold repetition',
          },
          updatedMoves
        );
        return true;
      }
      if (game.isInsufficientMaterial()) {
        finishLocalGame(
          {
            winner: 'draw',
            reason: 'insufficient',
            summary: 'Draw by insufficient material',
          },
          updatedMoves
        );
        return true;
      }
      if (game.isDrawByFiftyMoves()) {
        finishLocalGame(
          {
            winner: 'draw',
            reason: 'fifty_moves',
            summary: 'Draw by 50-move rule',
          },
          updatedMoves
        );
        return true;
      }

      return true;
    },
    [activeTurn, fen, finishLocalGame, gameMode, gameStatus, humanColor, moves, onlineRoom, sendWs]
  );

  const handlePlayerMove = useCallback(
    (from: Square, to: Square, promotion?: PieceSymbol): boolean =>
      executeMove(from, to, promotion, false),
    [executeMove]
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
        executeMove(best.from, best.to, best.promotion, true);
      }
    }, delay);

    return () => {
      if (botTimerRef.current) {
        window.clearTimeout(botTimerRef.current);
        botTimerRef.current = null;
      }
    };
  }, [activeTurn, difficulty, executeMove, fen, gameMode, gameStatus, humanColor]);

  // Auto-fire queued premove when turn returns to the player
  useEffect(() => {
    if (!premove || gameStatus !== 'PLAYING' || viewPly !== moves.length) return;
    const myColor =
      gameMode === 'online'
        ? onlineRoom?.yourColor === 'spectator'
          ? null
          : onlineRoom?.yourColor
        : gameMode === 'bot'
        ? humanColor
        : null;
    if (!myColor || activeTurn !== myColor) return;

    const timer = window.setTimeout(() => {
      const ok = executeMove(premove.from, premove.to, 'q');
      if (!ok) {
        chessSound.playPremove();
      }
      setPremove(null);
    }, 60);

    return () => window.clearTimeout(timer);
  }, [activeTurn, executeMove, gameMode, gameStatus, humanColor, moves.length, onlineRoom?.yourColor, premove, viewPly]);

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
    sendWs({ type: 'logout' });
    setIncomingChallenge(null);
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
        avatarUrl: friend.avatarUrl,
        isBot: true,
      },
    });
  };

  const handleSendChat = (text: string) => {
    const stickerSet = new Set(['❄️', '👏', '🔥', '👑', '🤔', '⚡', '🤝', 'GG!']);
    if (stickerSet.has(text)) {
      setFloatingReaction(text);
      window.setTimeout(() => setFloatingReaction((cur) => (cur === text ? null : cur)), 1400);
    }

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
    if (isOffline) {
      setOnlineError(
        settings.language === 'uz'
          ? 'Oflayn rejimdasiz. Xona yaratish uchun internet kerak.'
          : 'You are offline. Network is required to create a room.'
      );
      window.setTimeout(() => setOnlineError(null), 4000);
      return;
    }
    if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) {
      setOnlineError(
        settings.language === 'uz'
          ? 'Serverga ulanilmoqda, 1-2 soniyadan keyin qayta bosing.'
          : 'Connecting to server, please try again in a second.'
      );
      window.setTimeout(() => setOnlineError(null), 4000);
      return;
    }
    sendWs({
      type: 'create_room',
      clientId,
      timeControlId,
      preferredColor: 'random',
      isPublic: false,
      profile: onlineSelfProfile,
    });
  };

  const handleJoinFriendRoomCode = (rawInput: string) => {
    const raw = rawInput.trim();
    const match = raw.match(/[?&]room=([a-zA-Z0-9_-]+)/i);
    const code = (match?.[1] ?? raw).replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
    if (!code) {
      setOnlineError(
        settings.language === 'uz' ? 'Xona kodini kiriting.' : 'Enter a valid room code.'
      );
      window.setTimeout(() => setOnlineError(null), 4000);
      return;
    }
    if (isOffline) {
      setOnlineError(
        settings.language === 'uz'
          ? 'Oflayn rejimdasiz. Xonaga kirish uchun internet kerak.'
          : 'You are offline. Network is required to join a room.'
      );
      window.setTimeout(() => setOnlineError(null), 4000);
      return;
    }
    if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) {
      pendingRoomJoinRef.current = code;
      setOnlineError(
        settings.language === 'uz'
          ? `Serverga ulanilmoqda... "${code}" xonasiga avtomatik kiriladi.`
          : `Connecting to server... joining room "${code}" automatically.`
      );
      window.setTimeout(() => setOnlineError(null), 4000);
      return;
    }
    sendWs({
      type: 'join_room',
      clientId,
      code,
      profile: onlineSelfProfile,
    });
  };

  const handleLeaveOnlineRoom = () => {
    if (!onlineRoom) return;
    pendingRoomJoinRef.current = null;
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

  useEffect(() => {
    if (puzzleStreak >= 3) {
      unlockAchievement('puzzle_solver');
    }
  }, [puzzleStreak, unlockAchievement]);

  const activePlayerColor: Color | undefined =
    gameMode === 'online'
      ? onlineRoom && onlineRoom.yourColor !== 'spectator'
        ? onlineRoom.yourColor
        : undefined
      : gameMode === 'bot'
      ? humanColor
      : undefined;
  const isMyTurnNow =
    gameMode === 'local'
      ? true
      : Boolean(activePlayerColor && activeTurn === activePlayerColor);

  const isSnowOn = settings.snowEnabled !== false;

  if (!authReady && !isOffline) {
    return (
      <>
        <SnowfallOverlay enabled={isSnowOn} isDark={isDark} />
        {isSnowOn && <FrozenFrameEdges variant="viewport" isDark={isDark} />}
        <div className="min-h-screen ios-backdrop flex items-center justify-center p-6">
          <div className="relative flex flex-col items-center animate-[logoBreath_1.8s_ease-in-out_infinite]">
            <div
              className="absolute -inset-5 rounded-[36px] bg-[#7dd3fc]/28 blur-2xl"
              aria-hidden="true"
            />
            <div className="relative p-3 rounded-[28px] ios-glass ice-rim">
              <FrozenFrameEdges variant="card" isDark={isDark} />
              <svg
                viewBox="0 0 96 96"
                className="w-20 h-20 sm:w-24 sm:h-24 drop-shadow-[0_10px_24px_rgba(129,182,76,0.38)]"
                aria-label="CrownBoard Logo"
              >
                <rect width="96" height="96" rx="22" fill="#81b64c" />
                <path
                  d="M48 18c-6.4 0-11.5 4.8-11.5 11 0 3.7 1.8 7 4.6 9-6.1 3.1-9.2 9.5-7.8 16.1.6 3.3 2.5 6.1 5 8.1-7.6 3.3-12.8 10.3-14.2 17.8h47.8c-1.4-7.5-6.6-14.5-14.2-17.8 2.5-2 4.4-4.8 5-8.1 1.4-6.6-1.7-13-7.8-16.1 2.8-2 4.6-5.3 4.6-9 0-6.2-5.1-11-11.5-11z"
                  fill="#192110"
                />
              </svg>
            </div>
          </div>
        </div>
      </>
    );
  }

  if (!hasEnteredPlatform && !splashDone) {
    return (
      <>
        <SnowfallOverlay enabled={isSnowOn} isDark={isDark} />
        {isSnowOn && <FrozenFrameEdges variant="viewport" isDark={isDark} />}
        <SplashIntro
          language={settings.language}
          durationMs={4000}
          onComplete={() => setSplashDone(true)}
        />
      </>
    );
  }

  if (!hasEnteredPlatform) {
    return (
      <>
        <SnowfallOverlay enabled={isSnowOn} isDark={isDark} />
        {isSnowOn && <FrozenFrameEdges variant="viewport" isDark={isDark} />}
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
            if (!pendingRoomJoinRef.current && !onlineRoom) {
              setInMatch(false);
            }
            if (offlineBotOnly) {
              setGameMode('bot');
            }
          }}
        />
      </>
    );
  }

  if (needsOnboarding && currentUser) {
    return (
      <>
        <SnowfallOverlay enabled={isSnowOn} isDark={isDark} />
        {isSnowOn && <FrozenFrameEdges variant="viewport" isDark={isDark} />}
        <OnboardingWizard
          language={settings.language}
          initialProfile={currentUser}
          onComplete={(updatedProfile) => {
            setCurrentUser(updatedProfile);
            setNeedsOnboarding(false);
            setActiveSection('play');
            setInMatch(false);
            syncLeaderboardProfile(updatedProfile).catch(() => {});
            registerPlayerOnServer(updatedProfile).catch(() => {});
          }}
        />
      </>
    );
  }

  return (
    <PieceStyleProvider styleId={settings.pieceStyle || 'roman'}>
      <SnowfallOverlay enabled={isSnowOn} isDark={isDark} />
      {isSnowOn && <FrozenFrameEdges variant="viewport" isDark={isDark} />}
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
          snowEnabled={isSnowOn}
          onToggleSnow={() =>
            setSettings((prev) => ({
              ...prev,
              snowEnabled: prev.snowEnabled === false,
            }))
          }
          onOpenSettings={() => setShowSettingsModal(true)}
          onOpenPremium={() => setShowPremiumModal(true)}
          onOpenMessages={() => setShowMessagesModal(true)}
        />

        <main className="flex-1 w-full max-w-[1160px] mx-auto px-2.5 sm:px-6 pt-3 sm:pt-4 pb-24">
            {onlineError && (
              <div className="mb-3 px-4 py-2.5 rounded-2xl ios-glass border-[#dc2626]/40 text-xs font-medium text-[#b91c1c] dark:text-[#fca5a5]">
                {onlineError}
              </div>
            )}
            {challengeNotice && (
              <div className="mb-3 px-4 py-2.5 rounded-2xl ios-glass border-[#81b64c]/45 text-xs font-semibold text-[#3f6b18] dark:text-[#9ee05c]">
                {challengeNotice}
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
                onSelectPieceStyle={(pieceStyle: PieceStyleId) => {
                  setSettings((prev) => ({ ...prev, pieceStyle }));
                  if (pieceStyle !== 'classic') unlockAchievement('ornate_collector');
                }}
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
                onOpenTournaments={() => setShowTournamentsModal(true)}
                onOpenHistory={() => setShowHistoryModal(true)}
                onOpenPuzzleRush={() => setShowPuzzleRushModal(true)}
                onOpenMissions={() => setShowMissionsModal(true)}
                onOpenClubs={() => setShowClubsModal(true)}
                onOpenChessClock={() => setShowChessClockModal(true)}
                frostCoins={dailyMissions.frostCoins}
                onQuickConnect={handleQuickConnect}
              />
            )}

          {activeSection === 'play' && inMatch && (
            <div className="flex flex-col lg:grid lg:grid-cols-[minmax(0,1fr)_355px] xl:grid-cols-[minmax(0,1fr)_385px] gap-3 sm:gap-4 lg:gap-5 items-center lg:items-stretch justify-center">
              {/* Centerpiece Chessboard + Top Utility Strip + Player Bars */}
              <section
                className="w-full max-w-[620px] lg:max-w-[640px] mx-auto flex flex-col justify-center gap-1.5 sm:gap-2"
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

                <div className="flex items-stretch gap-1.5 sm:gap-2.5">
                  {settings.showEvalBar && (
                    <EvalBar centipawns={evalCentipawns} flipped={flipped} />
                  )}
                  <div className="flex-1 relative">
                    <Chessboard
                      fen={displayedFen}
                      flipped={flipped}
                      canInteract={canInteractBoard}
                      lastMove={lastMoveForDisplay}
                      hintMove={hintMove}
                      boardTheme={settings.boardTheme}
                      showCoordinates={settings.showCoordinates}
                      showLegalHints={settings.showLegalHints}
                      enablePremoves={Boolean(settings.enablePremoves) && gameMode !== 'local'}
                      playerColor={activePlayerColor}
                      isPlayerTurn={isMyTurnNow}
                      premove={premove}
                      onSetPremove={(pm) => {
                        setPremove(pm);
                        if (pm) chessSound.playPremove();
                      }}
                      onMove={handlePlayerMove}
                    />
                    {floatingReaction && (
                      <div className="pointer-events-none absolute inset-0 flex items-center justify-center z-20">
                        <div className="px-5 py-3 rounded-2xl ios-glass text-4xl font-display font-extrabold shadow-xl animate-bounce">
                          {floatingReaction}
                        </div>
                      </div>
                    )}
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

          {activeSection === 'puzzles' && (
            <PuzzlesView
              boardTheme={settings.boardTheme}
              onPuzzleSolved={() =>
                updateMissions((prev) => ({
                  ...prev,
                  puzzlesSolved: prev.puzzlesSolved + 1,
                }))
              }
              onOpenPuzzleRush={() => setShowPuzzleRushModal(true)}
            />
          )}
          {activeSection === 'learn' && <LearnView boardTheme={settings.boardTheme} />}
          {activeSection === 'watch' && (
            <WatchView
              boardTheme={settings.boardTheme}
              isOffline={isOffline}
              language={settings.language}
              onSpectateRoom={handleJoinFriendRoomCode}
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
              onOpenHistory={() => setShowHistoryModal(true)}
              unlockedAchievements={unlockedAchievements}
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
              onOpenHistory={() => setShowHistoryModal(true)}
              onOpenTournaments={() => setShowTournamentsModal(true)}
              onOpenPuzzleRush={() => setShowPuzzleRushModal(true)}
              onOpenMissions={() => setShowMissionsModal(true)}
              onOpenClubs={() => setShowClubsModal(true)}
              onOpenChessClock={() => setShowChessClockModal(true)}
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
        language={settings.language}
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
            clientId,
            timeControlId: cfg.timeControlId,
            preferredColor: cfg.preferredColor,
            isPublic: cfg.isPublic,
            profile: onlineSelfProfile,
          })
        }
        onJoinOnlineRoom={handleJoinFriendRoomCode}
        onFindOnlineMatch={(tc) =>
          sendWs({
            type: 'find_match',
            clientId,
            timeControlId: tc,
            profile: onlineSelfProfile,
          })
        }
        onCancelMatchmaking={() => sendWs({ type: 'cancel_match' })}
        onQuickConnect={handleQuickConnect}
        onlineError={onlineError}
      />

      <IncomingChallengeToast
        challenge={incomingChallenge}
        language={settings.language}
        onRespond={handleRespondChallenge}
      />

      <GameOverModal
        result={showGameOverModal ? gameResult : null}
        openingName={openingName}
        totalMoves={moves.length}
        gameMode={gameMode}
        rematchCount={onlineRoom?.rematchCount ?? 0}
        eloDelta={lastEloDelta ?? undefined}
        newRating={humanProfile.rating}
        language={settings.language}
        onPlayAgain={() => setShowNewGameModal(true)}
        onRematch={() =>
          onlineRoom && sendWs({ type: 'rematch', code: onlineRoom.code })
        }
        onReviewBoard={() => setShowGameOverModal(false)}
        onAnalyzeGame={() => {
          unlockAchievement('game_reviewer');
          setReviewTarget({
            title:
              settings.language === 'uz'
                ? 'O‘yin Tahlili (Game Review)'
                : 'Game Review',
            pgnOrSans: moves.map((m) => m.san),
            opening: openingName,
            resultLabel: gameResult?.summary,
            eloDelta: lastEloDelta ?? undefined,
          });
        }}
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
        onOpenHistory={() => setShowHistoryModal(true)}
        onOpenTournaments={() => setShowTournamentsModal(true)}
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
          unlockAchievement('diamond_royal');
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

      <MatchHistoryModal
        isOpen={showHistoryModal}
        games={savedGames}
        language={settings.language}
        onClose={() => setShowHistoryModal(false)}
        onReviewGame={(g) => {
          setShowHistoryModal(false);
          unlockAchievement('game_reviewer');
          setReviewTarget({
            title: `vs ${g.opponentName} (${g.opponentRating})`,
            pgnOrSans: g.pgn,
            opening: g.opening,
            resultLabel: g.reason,
            eloDelta: g.eloDelta,
          });
        }}
        onDeleteGame={(gameId) => {
          setSavedGames((prev) => {
            const next = prev.filter((g) => g.id !== gameId);
            try {
              localStorage.setItem('crownboard_saved_games', JSON.stringify(next));
            } catch {
              // ignore
            }
            return next;
          });
          deleteSavedGame(gameId).catch(() => {});
        }}
      />

      <TournamentsModal
        isOpen={showTournamentsModal}
        player={humanProfile}
        language={settings.language}
        isOffline={isOffline}
        onClose={() => setShowTournamentsModal(false)}
        onJoinedTournament={() => unlockAchievement('tournament_player')}
        onPlayTournamentMatch={(tcId) => {
          startLocalOrBotMatch({
            timeControlId: tcId,
            mode: 'bot',
            difficulty,
            playerColor: 'w',
          });
        }}
      />

      <PuzzleRushModal
        isOpen={showPuzzleRushModal}
        boardTheme={settings.boardTheme}
        language={settings.language}
        onClose={() => setShowPuzzleRushModal(false)}
        onPuzzleSolved={() =>
          updateMissions((prev) => ({
            ...prev,
            puzzlesSolved: prev.puzzlesSolved + 1,
          }))
        }
        onRushCompleted={() =>
          updateMissions((prev) => ({
            ...prev,
            rushPlayed: prev.rushPlayed + 1,
          }))
        }
      />

      <DailyMissionsModal
        isOpen={showMissionsModal}
        missions={dailyMissions}
        language={settings.language}
        onClose={() => setShowMissionsModal(false)}
        onClaimReward={(missionId, coins) => {
          updateMissions((prev) => {
            if (prev.claimedIds.includes(missionId)) return prev;
            return {
              ...prev,
              claimedIds: [...prev.claimedIds, missionId],
              frostCoins: prev.frostCoins + coins,
            };
          });
          chessSound.playGameEnd(true);
        }}
      />

      <ClubsModal
        isOpen={showClubsModal}
        player={humanProfile}
        clientId={clientId}
        language={settings.language}
        isOffline={isOffline}
        onClose={() => setShowClubsModal(false)}
      />

      <ChessClockModal
        isOpen={showChessClockModal}
        language={settings.language}
        onClose={() => setShowChessClockModal(false)}
      />

      {reviewTarget && (
        <GameReviewModal
          isOpen={true}
          title={reviewTarget.title}
          pgnOrSans={reviewTarget.pgnOrSans}
          opening={reviewTarget.opening}
          resultLabel={reviewTarget.resultLabel}
          eloDelta={reviewTarget.eloDelta}
          boardTheme={settings.boardTheme}
          language={settings.language}
          onClose={() => setReviewTarget(null)}
        />
      )}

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

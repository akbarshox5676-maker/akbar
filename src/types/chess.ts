import type { Color, PieceSymbol, Square } from 'chess.js';

export type TimeControlId = 'rapid_10' | 'blitz_3' | 'blitz_5' | 'bullet_1';

export interface TimeControl {
  id: TimeControlId;
  label: string;
  shortLabel: string;
  category: 'Rapid' | 'Blitz' | 'Bullet';
  initialSeconds: number;
  incrementSeconds: number;
}

export type NavSection =
  | 'play'
  | 'puzzles'
  | 'learn'
  | 'watch'
  | 'profile'
  | 'news'
  | 'social'
  | 'more';
export type Language = 'en' | 'uz';

export type BoardThemeId = 'green' | 'wood' | 'ocean' | 'obsidian' | 'marble' | 'burgundy' | 'ice_palace';

export type PieceStyleId = 'classic' | 'roman' | 'timurid' | 'baroque' | 'crystal_ice';

export type AppThemeId = 'emerald' | 'midnight' | 'royal_gold' | 'crimson';

export type SoundPackId = 'wood' | 'marble' | 'minimal';

export interface SoundPackMeta {
  id: SoundPackId;
  name: string;
  nameUz: string;
}

export const SOUND_PACKS: SoundPackMeta[] = [
  { id: 'wood', name: 'Classic Wood', nameUz: 'Klassik Yog‘och' },
  { id: 'marble', name: 'Marble Click', nameUz: 'Marmar Tosh' },
  { id: 'minimal', name: 'Soft Minimal', nameUz: 'Yumshoq Minimal' },
];

export interface PieceStyleMeta {
  id: PieceStyleId;
  name: string;
  nameUz: string;
  subtitle: string;
  subtitleUz: string;
}

export const PIECE_STYLES: PieceStyleMeta[] = [
  {
    id: 'roman',
    name: 'Roman Imperial',
    nameUz: 'Rim Naqshli',
    subtitle: 'Laurel & fluted column crests',
    subtitleUz: 'Rim ustunlari va dafna naqshli',
  },
  {
    id: 'timurid',
    name: 'Samarkand Girih',
    nameUz: 'Samarqand Naqshli',
    subtitle: 'Geometric turquoise & gold inlay',
    subtitleUz: 'Sharqona naqsh va oltin bezakli',
  },
  {
    id: 'baroque',
    name: 'Royal Baroque',
    nameUz: 'Qirollik Naqshli',
    subtitle: 'Carved scroll filigree & marble',
    subtitleUz: 'O‘ymakor shohona naqshli',
  },
  {
    id: 'crystal_ice',
    name: 'Crystal Ice',
    nameUz: 'Muz Kristall',
    subtitle: 'Winter frosted glacier carvings',
    subtitleUz: 'Shaffof qishki muz va kristall',
  },
  {
    id: 'classic',
    name: 'Classic Staunton',
    nameUz: 'Klassik Staunton',
    subtitle: 'Clean tournament standard',
    subtitleUz: 'An’anaviy turnir donalari',
  },
];

export interface AppThemeMeta {
  id: AppThemeId;
  name: string;
  nameUz: string;
  bgPreview: string;
  accentPreview: string;
}

export const APP_THEMES: AppThemeMeta[] = [
  {
    id: 'emerald',
    name: 'Emerald Glass',
    nameUz: 'Zumrad Oyna',
    bgPreview: '#121814',
    accentPreview: '#81b64c',
  },
  {
    id: 'midnight',
    name: 'Midnight Sapphire',
    nameUz: 'Tungi Safir',
    bgPreview: '#0e1525',
    accentPreview: '#38bdf8',
  },
  {
    id: 'royal_gold',
    name: 'Imperial Gold',
    nameUz: 'Imperator Oltin',
    bgPreview: '#191510',
    accentPreview: '#d4a84f',
  },
  {
    id: 'crimson',
    name: 'Grandmaster Arena',
    nameUz: 'Grossmeyster Qizil',
    bgPreview: '#1a1114',
    accentPreview: '#e14d58',
  },
];

export interface BoardTheme {
  id: BoardThemeId;
  name: string;
  nameUz: string;
  lightSquare: string;
  darkSquare: string;
  selectedLight: string;
  selectedDark: string;
  lastMoveLight: string;
  lastMoveDark: string;
  frameColor: string;
}

export const BOARD_THEMES: BoardTheme[] = [
  {
    id: 'green',
    name: 'Tournament Green',
    nameUz: 'Yashil Turnir',
    lightSquare: '#eeeed2',
    darkSquare: '#769656',
    selectedLight: '#f6f683',
    selectedDark: '#baca2b',
    lastMoveLight: '#f5f682',
    lastMoveDark: '#b9ca43',
    frameColor: 'rgba(118, 150, 86, 0.25)',
  },
  {
    id: 'wood',
    name: 'Walnut Wood',
    nameUz: "Yong'oq Yog'och",
    lightSquare: '#f0d9b5',
    darkSquare: '#b58863',
    selectedLight: '#f7ec74',
    selectedDark: '#dbc34a',
    lastMoveLight: '#f4e888',
    lastMoveDark: '#cfa652',
    frameColor: 'rgba(181, 136, 99, 0.28)',
  },
  {
    id: 'ocean',
    name: 'Ocean Frost',
    nameUz: 'Moviy Okean',
    lightSquare: '#dee3e6',
    darkSquare: '#5d84a3',
    selectedLight: '#a9dff7',
    selectedDark: '#4f9ec4',
    lastMoveLight: '#bfe4f5',
    lastMoveDark: '#5b9cc2',
    frameColor: 'rgba(93, 132, 163, 0.28)',
  },
  {
    id: 'obsidian',
    name: 'Midnight Slate',
    nameUz: 'Tungi Grafit',
    lightSquare: '#b9c0c9',
    darkSquare: '#454c57',
    selectedLight: '#c7e38c',
    selectedDark: '#739947',
    lastMoveLight: '#d2e29d',
    lastMoveDark: '#69854a',
    frameColor: 'rgba(69, 76, 87, 0.35)',
  },
  {
    id: 'marble',
    name: 'Emerald Marble',
    nameUz: 'Zumrad Marmar',
    lightSquare: '#edf2ec',
    darkSquare: '#477a5e',
    selectedLight: '#dcf58f',
    selectedDark: '#7eb34f',
    lastMoveLight: '#dff29e',
    lastMoveDark: '#6b9d54',
    frameColor: 'rgba(71, 122, 94, 0.28)',
  },
  {
    id: 'ice_palace',
    name: 'Ice Palace',
    nameUz: 'Muz Saroyi',
    lightSquare: '#eaf5fc',
    darkSquare: '#5e96ba',
    selectedLight: '#c8f0ff',
    selectedDark: '#3c89bd',
    lastMoveLight: '#d3eefa',
    lastMoveDark: '#5192bd',
    frameColor: 'rgba(125, 211, 252, 0.38)',
  },
  {
    id: 'burgundy',
    name: 'Royal Mahogany',
    nameUz: 'Qirollik Qizil',
    lightSquare: '#f2e6df',
    darkSquare: '#8e4848',
    selectedLight: '#f7df81',
    selectedDark: '#c98842',
    lastMoveLight: '#f5dc8e',
    lastMoveDark: '#b87644',
    frameColor: 'rgba(142, 72, 72, 0.28)',
  },
];

export interface AppSettings {
  showCoordinates: boolean;
  showLegalHints: boolean;
  showEvalBar: boolean;
  language: Language;
  boardTheme: BoardThemeId;
  pieceStyle: PieceStyleId;
  appTheme: AppThemeId;
  soundPack?: SoundPackId;
  enablePremoves?: boolean;
  snowEnabled?: boolean;
}

export type GameMode = 'bot' | 'local' | 'online';
export type BotDifficulty = 'casual' | 'club' | 'master';
export type GameStatus = 'WAITING' | 'PLAYING' | 'PAUSED' | 'GAME_OVER';

export type CountryCode = 'NO' | 'US' | 'CZ' | 'IN' | 'FR' | 'GB' | 'UZ' | 'DE';

export interface PlayerProfile {
  uid?: string;
  name: string;
  nickname?: string;
  age?: number;
  referralSource?: string;
  onboardingCompleted?: boolean;
  provider?: string;
  title?: 'GM' | 'IM' | 'FM' | 'NM';
  rating: number;
  country: CountryCode;
  countryName: string;
  avatarUrl: string;
  isBot?: boolean;
  connected?: boolean;
  isPremium?: boolean;
  premiumPlan?: 'monthly' | 'yearly';
}

export interface LeaderboardEntry {
  uid: string;
  name: string;
  title?: 'GM' | 'IM' | 'FM' | 'NM';
  rating: number;
  blitzRating: number;
  bulletRating: number;
  wins: number;
  country: CountryCode;
  countryName: string;
  avatarUrl: string;
  isPremium?: boolean;
}

export interface DirectMessageItem {
  id: string;
  senderId: string;
  senderName: string;
  senderAvatar?: string;
  recipientId: string;
  recipientName: string;
  text: string;
  createdAt: string;
}

export interface SavedGameRecord {
  id: string;
  userId: string;
  opponentName: string;
  opponentRating: number;
  playerColor: Color;
  result: 'win' | 'loss' | 'draw';
  reason: string;
  opening: string;
  timeControlId: TimeControlId;
  mode: GameMode;
  moveCount: number;
  eloDelta: number;
  pgn: string;
  createdAt: string;
}

export type MoveClassification = 'best' | 'excellent' | 'good' | 'inaccuracy' | 'mistake' | 'blunder';

export interface AnalyzedMoveItem {
  ply: number;
  moveNumber: number;
  color: Color;
  san: string;
  fenAfter: string;
  evalBefore: number;
  evalAfter: number;
  cpLoss: number;
  classification: MoveClassification;
  bestSan?: string;
}

export interface GameReviewReport {
  whiteAccuracy: number;
  blackAccuracy: number;
  evalSeries: number[];
  moves: AnalyzedMoveItem[];
  counts: {
    w: Record<MoveClassification, number>;
    b: Record<MoveClassification, number>;
  };
}

export interface TournamentItem {
  id: string;
  title: string;
  titleUz: string;
  timeControlId: TimeControlId;
  formatLabel: string;
  durationMinutes: number;
  playersCount: number;
  startsInLabel: string;
  startsInLabelUz: string;
  prizeLabel: string;
  joined: boolean;
  standings: Array<{ name: string; score: number; rating: number; country: CountryCode }>;
}

export interface AchievementDef {
  id: string;
  title: string;
  titleUz: string;
  desc: string;
  descUz: string;
}

export const ACHIEVEMENT_DEFS: AchievementDef[] = [
  {
    id: 'first_win',
    title: 'First Victory',
    titleUz: 'Birinchi G‘alaba',
    desc: 'Win your first match',
    descUz: 'Ilk partiyada g‘alaba qozoning',
  },
  {
    id: 'checkmate_artist',
    title: 'Checkmate Artist',
    titleUz: 'Mat Ustasi',
    desc: 'Deliver checkmate on the board',
    descUz: 'Raqibni mot qilib yuting',
  },
  {
    id: 'game_reviewer',
    title: 'Self Analyst',
    titleUz: 'Tahlilchi',
    desc: 'Run a full Game Review report',
    descUz: 'O‘yin tahlilini (Review) oching',
  },
  {
    id: 'ornate_collector',
    title: 'Imperial Taste',
    titleUz: 'Naqsh Ishqibozi',
    desc: 'Play with Roman or ornate pieces',
    descUz: 'Rim yoki naqshli donalarda o‘ynang',
  },
  {
    id: 'blitz_warrior',
    title: 'Speed Demon',
    titleUz: 'Blits Jangchisi',
    desc: 'Finish a Blitz or Bullet game',
    descUz: 'Blitz yoki Bullet partiya o‘ynang',
  },
  {
    id: 'tournament_player',
    title: 'Arena Contender',
    titleUz: 'Turnir Ishtirokchisi',
    desc: 'Join an Arena tournament',
    descUz: 'Arena turniriga qo‘shiling',
  },
  {
    id: 'puzzle_solver',
    title: 'Tactical Eye',
    titleUz: 'Taktik Nigoh',
    desc: 'Build a puzzle streak of 3+',
    descUz: 'Ketma-ket 3+ masala yeching',
  },
  {
    id: 'diamond_royal',
    title: 'Diamond Crown',
    titleUz: 'Olmos Toj',
    desc: 'Unlock CrownBoard Diamond',
    descUz: 'Diamond Premium obunani yoqing',
  },
];

export interface MoveRecord {
  ply: number;
  moveNumber: number;
  color: Color;
  san: string;
  from: Square;
  to: Square;
  piece: PieceSymbol;
  captured?: PieceSymbol;
  promotion?: PieceSymbol;
  fenAfter: string;
  isCheck: boolean;
  isCheckmate: boolean;
  isCapture: boolean;
  isCastle: boolean;
}

export interface ChatMessage {
  id: string;
  sender: 'system' | 'white' | 'black';
  authorName: string;
  text: string;
  timestamp: string;
}

export interface GameResult {
  winner: 'w' | 'b' | 'draw';
  reason:
    | 'checkmate'
    | 'timeout'
    | 'resignation'
    | 'stalemate'
    | 'repetition'
    | 'insufficient'
    | 'fifty_moves'
    | 'agreement';
  summary: string;
}

export interface PublicLobbyItem {
  code: string;
  hostName: string;
  hostRating: number;
  hostCountry: string;
  timeControlId: TimeControlId;
}

export interface OnlineRoomSnapshot {
  code: string;
  timeControlId: TimeControlId;
  fen: string;
  moves: MoveRecord[];
  white: PlayerProfile | null;
  black: PlayerProfile | null;
  whiteTenths: number;
  blackTenths: number;
  status: 'WAITING' | 'PLAYING' | 'GAME_OVER';
  result: GameResult | null;
  drawOfferBy: Color | null;
  rematchCount: number;
  chat: ChatMessage[];
  isPublic: boolean;
  yourColor: 'w' | 'b' | 'spectator';
}

export const TIME_CONTROLS: TimeControl[] = [
  {
    id: 'rapid_10',
    label: '10 min Rapid',
    shortLabel: '10 | 0',
    category: 'Rapid',
    initialSeconds: 600,
    incrementSeconds: 0,
  },
  {
    id: 'blitz_3',
    label: '3 min Blitz',
    shortLabel: '3 | 0',
    category: 'Blitz',
    initialSeconds: 180,
    incrementSeconds: 0,
  },
  {
    id: 'blitz_5',
    label: '5 min Blitz',
    shortLabel: '5 | 0',
    category: 'Blitz',
    initialSeconds: 300,
    incrementSeconds: 0,
  },
  {
    id: 'bullet_1',
    label: '1 min Bullet',
    shortLabel: '1 | 0',
    category: 'Bullet',
    initialSeconds: 60,
    incrementSeconds: 0,
  },
];

export interface ClubMessage {
  id: string;
  authorName: string;
  text: string;
  timestamp: string;
}

export interface ClubItem {
  id: string;
  name: string;
  tag: string;
  description: string;
  descriptionUz: string;
  country: CountryCode;
  membersCount: number;
  avgRating: number;
  joined: boolean;
  messages: ClubMessage[];
}

export interface LiveRoomSummary {
  code: string;
  timeControlId: TimeControlId;
  whiteName: string;
  whiteRating: number;
  blackName: string;
  blackRating: number;
  moveCount: number;
  status: 'WAITING' | 'PLAYING' | 'GAME_OVER';
}

export interface DailyMissionState {
  dateKey: string;
  puzzlesSolved: number;
  matchesPlayed: number;
  matchesWon: number;
  rushPlayed: number;
  claimedIds: string[];
  frostCoins: number;
}

export type PlayerPresenceStatus = 'online' | 'waiting' | 'playing' | 'offline';

export interface RegisteredPlayerItem {
  uid: string;
  name: string;
  title?: 'GM' | 'IM' | 'FM' | 'NM';
  rating: number;
  country: CountryCode;
  countryName: string;
  avatarUrl: string;
  isPremium?: boolean;
  provider?: string;
  status: PlayerPresenceStatus;
  roomCode?: string;
  timeControlId?: TimeControlId;
  opponentName?: string;
  lastSeenAt: number;
  isRegistered: boolean;
}

export interface IncomingChallenge {
  challengeId: string;
  roomCode: string;
  from: PlayerProfile;
  timeControlId: TimeControlId;
  createdAt: number;
}


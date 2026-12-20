import type { BotDifficulty, CountryCode, PlayerProfile, TimeControlId } from '../types/chess';

export interface ChessPuzzle {
  id: string;
  title: string;
  theme: string;
  rating: number;
  fen: string;
  solutionSans: string[];
  hint: string;
}

export const PUZZLES: ChessPuzzle[] = [
  {
    id: 'puz-1',
    title: 'Back-Rank Precision',
    theme: 'Mate in 1',
    rating: 1120,
    fen: '6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1',
    solutionSans: ['Rd8#'],
    hint: 'Look at the unguarded 8th rank behind the Black pawns.',
  },
  {
    id: 'puz-2',
    title: 'Royal Fork Strike',
    theme: 'Knight Fork',
    rating: 1340,
    fen: 'r2qkb1r/ppp2ppp/2n5/3np1N1/2B5/8/PPPP1PPP/RNBQK2R w KQkq - 0 6',
    solutionSans: ['Nxf7', 'Kxf7', 'Qf3+'],
    hint: 'The f7 square is targeted by both the knight and the bishop.',
  },
  {
    id: 'puz-3',
    title: 'Smothered Net',
    theme: 'Mate in 2',
    rating: 1580,
    fen: '6rk/6pp/7N/8/8/8/5Q2/6K1 w - - 0 1',
    solutionSans: ['Nf7#'],
    hint: 'The Black king has no flight squares around g8 and h7.',
  },
  {
    id: 'puz-4',
    title: 'Diagonal Skewer',
    theme: 'Tactical Skewer',
    rating: 1410,
    fen: '3r2k1/5ppp/8/8/3B4/8/5PPP/3Q2K1 w - - 0 1',
    solutionSans: ['Qg4'],
    hint: 'Threaten checkmate on g7 while attacking along the open lines.',
  },
  {
    id: 'puz-5',
    title: 'Back-Rank Capture',
    theme: 'Mate in 1',
    rating: 880,
    fen: 'r5k1/5ppp/8/8/8/5Q2/5PPP/6K1 w - - 0 1',
    solutionSans: ['Qxa8#'],
    hint: 'Capture the undefended rook on a8 with checkmate.',
  },
  {
    id: 'puz-6',
    title: 'Winter Corridor',
    theme: 'Mate in 1',
    rating: 920,
    fen: '4r1k1/5ppp/8/8/8/8/5PPP/4R1K1 w - - 0 1',
    solutionSans: ['Rxe8#'],
    hint: 'The Black rook on e8 is undefended.',
  },
  {
    id: 'puz-7',
    title: 'Queen Corridor',
    theme: 'Mate in 1',
    rating: 860,
    fen: '6k1/5ppp/8/8/8/6Q1/5PPP/6K1 w - - 0 1',
    solutionSans: ['Qb8#'],
    hint: 'Slide the queen to the back rank with checkmate.',
  },
  {
    id: 'puz-8',
    title: 'Frost Battery',
    theme: 'Tactical Threat',
    rating: 1050,
    fen: '6k1/5ppp/4b3/8/8/8/5QPP/4R1K1 w - - 0 1',
    solutionSans: ['Qa7'],
    hint: 'Threaten the back rank and put pressure on the bishop.',
  },
  {
    id: 'puz-9',
    title: 'Deflection Trap',
    theme: 'Tactical Deflection',
    rating: 1180,
    fen: '5rk1/5ppp/8/8/8/5Q2/5PPP/4R1K1 w - - 0 1',
    solutionSans: ['Re8'],
    hint: 'Deflect the defender along the 8th rank.',
  },
  {
    id: 'puz-10',
    title: 'Twin Rooks Net',
    theme: 'Mate in 1',
    rating: 940,
    fen: '6k1/5ppp/8/8/8/8/R4PPP/4R1K1 w - - 0 1',
    solutionSans: ['Ra8#'],
    hint: 'Deliver a back-rank checkmate with the rook.',
  },
  {
    id: 'puz-11',
    title: 'Glacier Battery',
    theme: 'Tactical Threat',
    rating: 990,
    fen: '6k1/5pp1/6p1/8/8/2B5/5QPP/6K1 w - - 0 1',
    solutionSans: ['Qd4'],
    hint: 'Build a lethal battery targeting g7.',
  },
  {
    id: 'puz-12',
    title: 'Royal File Mate',
    theme: 'Mate in 1',
    rating: 910,
    fen: '6k1/5ppp/8/8/8/1Q6/5PPP/5RK1 w - - 0 1',
    solutionSans: ['Qb8#'],
    hint: 'Deliver checkmate on the back rank with your queen.',
  },
];

export interface LearnLesson {
  id: string;
  title: string;
  category: string;
  duration: string;
  description: string;
  moves: string[];
  notes: string[];
}

export const LEARN_LESSONS: LearnLesson[] = [
  {
    id: 'les-italian',
    title: 'Italian Game Fundamentals',
    category: 'Openings',
    duration: '5 min',
    description: 'Control the center rapidly and target the sensitive f7 pawn with active minor pieces.',
    moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5', 'c3', 'Nf6', 'd4', 'exd4', 'cxd4', 'Bb4+'],
    notes: [
      'Claim central space with 1. e4.',
      'Black mirrors central presence.',
      'Develop the kingside knight and attack e5.',
      'Black defends e5 naturally.',
      'Place the bishop on the active a2-g8 diagonal.',
      'Black contests the dark squares.',
      'Prepare a strong pawn center with d4.',
      'Counter-attack White’s e4 pawn.',
      'Strike the center while gaining tempo.',
      'Black captures to avoid losing space.',
      'Recapture and build a classic two-pawn center.',
      'Black checks to disrupt castling and equalize.',
    ],
  },
  {
    id: 'les-queens-gambit',
    title: "Queen's Gambit Structure",
    category: 'Openings',
    duration: '6 min',
    description: 'Use the c-pawn flank advance to challenge Black’s hold on the d5 square.',
    moves: ['d4', 'd5', 'c4', 'e6', 'Nc3', 'Nf6', 'Bg5', 'Be7', 'e3', 'O-O'],
    notes: [
      'Establish central control on d4.',
      'Black anchors the d5 square.',
      'Offer the c4 pawn to deflect Black’s d5 pawn.',
      'Solidly reinforce d5 (Queen’s Gambit Declined).',
      'Add pressure to d5 and control e4.',
      'Develop and guard d5.',
      'Pin the f6 knight to increase pressure on d5.',
      'Break the pin and prepare kingside castling.',
      'Solidify d4 and open the f1 bishop diagonal.',
      'Bring the Black king to safety.',
    ],
  },
  {
    id: 'les-lucena',
    title: 'Key Pawn Center & Development',
    category: 'Strategy',
    duration: '4 min',
    description: 'Coordinate knights, bishops, and early castling before launching flank attacks.',
    moves: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'a6'],
    notes: [
      'Open with the king’s pawn.',
      'Black enters the asymmetrical Sicilian Defense.',
      'Prepare d4 expansion.',
      'Control e5 and open the c8 bishop.',
      'Open the center immediately.',
      'Trade a flank pawn for a center pawn.',
      'Centralize the knight.',
      'Attack e4 immediately.',
      'Defend e4 and fight for d5.',
      'The Najdorf move: stop Bb5+ and prepare b5.',
    ],
  },
];

export interface ClassicGame {
  id: string;
  event: string;
  year: number;
  white: string;
  black: string;
  result: string;
  summary: string;
  moves: string[];
}

export const WATCH_GAMES: ClassicGame[] = [
  {
    id: 'gm-morphy',
    event: 'Paris Opera House',
    year: 1858,
    white: 'Paul Morphy',
    black: 'Duke Karl / Count Isouard',
    result: '1-0',
    summary: 'The timeless masterpiece demonstrating rapid development, open files, and a queen sacrifice mate.',
    moves: [
      'e4', 'e5', 'Nf3', 'd6', 'd4', 'Bg4', 'dxe5', 'Bxf3',
      'Qxf3', 'dxe5', 'Bc4', 'Nf6', 'Qb3', 'Qe7', 'Nc3', 'c6',
      'Bg5', 'b5', 'Nxb5', 'cxb5', 'Bxb5+', 'Nbd7', 'O-O-O', 'Rd8',
      'Rxd7', 'Rxd7', 'Rd1', 'Qe6', 'Bxd7+', 'Nxd7', 'Qb8+', 'Nxb8', 'Rd8#',
    ],
  },
  {
    id: 'gm-legal',
    event: 'Paris Café de la Régence',
    year: 1750,
    white: 'Sire de Légal',
    black: 'Saint Brie',
    result: '1-0',
    summary: 'A sharp tactical miniature featuring an unexpected queen sacrifice on the f7 diagonal.',
    moves: [
      'e4', 'e5', 'Bc4', 'd6', 'Nf3', 'Bg4', 'Nc3', 'g6',
      'Nxe5', 'Bxd1', 'Bxf7+', 'Ke7', 'Nd5#',
    ],
  },
];

export interface NewsArticle {
  id: string;
  category: string;
  date: string;
  readTime: string;
  title: string;
  excerpt: string;
  body: string;
}

export const NEWS_ARTICLES: NewsArticle[] = [
  {
    id: 'news-1',
    category: 'Tournaments',
    date: 'December 2026',
    readTime: '3 min read',
    title: 'Rapid & Blitz Circuit Highlights Sharp Theoretical Novelties in the Italian Game',
    excerpt: 'Top grandmasters are reviving early c3-d4 central breaks to seize initiative before move 10.',
    body: 'Across recent 10-minute Rapid and 3-minute Blitz events, aggressive central pawn breaks in the Giuoco Piano have produced decisive tactical battles. Players who prioritize rapid piece activity and king safety over early material grabs consistently converted endgame edges under clock pressure.',
  },
  {
    id: 'news-2',
    category: 'Training',
    date: 'December 2026',
    readTime: '4 min read',
    title: 'How 15 Minutes of Daily Tactical Pattern Recognition Boosts Blitz Ratings',
    excerpt: 'Focusing on back-rank motifs, knight forks, and pin geometry cuts calculation time in half.',
    body: 'In 3-minute Blitz formats, recognizing tactical patterns instinctively matters more than deep brute-force calculation. Reviewing 5 to 10 curated tactical positions before starting a rapid session sharpens board vision and lowers blunder frequency in time trouble.',
  },
  {
    id: 'news-3',
    category: 'Analysis',
    date: 'November 2026',
    readTime: '5 min read',
    title: 'Mastering Endgame Opposition and Passed Pawn Races Under 30 Seconds',
    excerpt: 'Practical endgame principles every club player should keep automatic when clocks drop below 20 seconds.',
    body: 'When both clocks enter tenths-of-a-second territory, active rooks behind passed pawns and centralized kings decide more games than subtle opening theory. Always activate your king as soon as queens leave the board.',
  },
];

export interface SocialFriend {
  id: string;
  name: string;
  title?: 'GM' | 'IM' | 'FM';
  rating: number;
  country: CountryCode;
  countryName: string;
  status: string;
  difficulty: BotDifficulty;
  preferredTime: TimeControlId;
  avatarUrl: string;
}

const AVATAR_NORDIC = '/src/assets/images/avatar_opponent_nordic_1797668473922.jpg';
const AVATAR_UZBEK = '/src/assets/images/avatar_opponent_uzbek_1797668475964.jpg';
const AVATAR_VETERAN = '/src/assets/images/avatar_opponent_veteran_1797668474849.jpg';
const AVATAR_GM = '/src/assets/images/avatar_grandmaster_1796818611564.jpg';
const AVATAR_CHALLENGER = '/src/assets/images/avatar_challenger_1796818611891.jpg';

export const OPPONENT_ROSTER: Record<BotDifficulty, PlayerProfile[]> = {
  casual: [
    {
      name: 'Lukas Lind',
      rating: 850,
      country: 'NO',
      countryName: 'Norway',
      avatarUrl: AVATAR_NORDIC,
      isBot: true,
    },
    {
      name: 'Dilnoza Karimova',
      rating: 920,
      country: 'UZ',
      countryName: 'Uzbekistan',
      avatarUrl: AVATAR_UZBEK,
      isBot: true,
    },
    {
      name: 'Oliver Grant',
      rating: 980,
      country: 'GB',
      countryName: 'United Kingdom',
      avatarUrl: AVATAR_CHALLENGER,
      isBot: true,
    },
    {
      name: 'Sardor Alimov',
      rating: 1050,
      country: 'UZ',
      countryName: 'Uzbekistan',
      avatarUrl: AVATAR_GM,
      isBot: true,
    },
  ],
  club: [
    {
      name: 'Madina Rustamova',
      title: 'FM',
      rating: 1480,
      country: 'UZ',
      countryName: 'Uzbekistan',
      avatarUrl: AVATAR_UZBEK,
      isBot: true,
    },
    {
      name: 'Henrik Solberg',
      title: 'NM',
      rating: 1520,
      country: 'NO',
      countryName: 'Norway',
      avatarUrl: AVATAR_NORDIC,
      isBot: true,
    },
    {
      name: 'Thomas Weber',
      title: 'FM',
      rating: 1610,
      country: 'DE',
      countryName: 'Germany',
      avatarUrl: AVATAR_VETERAN,
      isBot: true,
    },
    {
      name: 'Arjun Mehta',
      title: 'FM',
      rating: 1690,
      country: 'IN',
      countryName: 'India',
      avatarUrl: AVATAR_CHALLENGER,
      isBot: true,
    },
  ],
  master: [
    {
      name: 'Viktor Novak',
      title: 'GM',
      rating: 2140,
      country: 'CZ',
      countryName: 'Czechia',
      avatarUrl: AVATAR_VETERAN,
      isBot: true,
    },
    {
      name: 'Nodira Yusupova',
      title: 'IM',
      rating: 2080,
      country: 'UZ',
      countryName: 'Uzbekistan',
      avatarUrl: AVATAR_UZBEK,
      isBot: true,
    },
    {
      name: 'Mikkel Dahl',
      title: 'GM',
      rating: 2210,
      country: 'NO',
      countryName: 'Norway',
      avatarUrl: AVATAR_NORDIC,
      isBot: true,
    },
    {
      name: 'Julian Moreau',
      title: 'IM',
      rating: 2165,
      country: 'FR',
      countryName: 'France',
      avatarUrl: AVATAR_GM,
      isBot: true,
    },
  ],
};

export function pickRandomOpponent(
  difficulty: BotDifficulty,
  excludeName?: string
): PlayerProfile {
  const pool = OPPONENT_ROSTER[difficulty] ?? OPPONENT_ROSTER.club;
  const filtered = excludeName ? pool.filter((p) => p.name !== excludeName) : pool;
  const candidates = filtered.length > 0 ? filtered : pool;
  return candidates[Math.floor(Math.random() * candidates.length)];
}

export const SOCIAL_FRIENDS: SocialFriend[] = [
  {
    id: 'fr-1',
    name: 'Madina Rustamova',
    title: 'FM',
    rating: 1845,
    country: 'UZ',
    countryName: 'Uzbekistan',
    status: 'Available for 10 min Rapid',
    difficulty: 'club',
    preferredTime: 'rapid_10',
    avatarUrl: AVATAR_UZBEK,
  },
  {
    id: 'fr-2',
    name: 'Viktor Novak',
    title: 'GM',
    rating: 2140,
    country: 'CZ',
    countryName: 'Czechia',
    status: 'Available for 3 min Blitz',
    difficulty: 'master',
    preferredTime: 'blitz_3',
    avatarUrl: AVATAR_VETERAN,
  },
  {
    id: 'fr-3',
    name: 'Lukas Lind',
    rating: 1280,
    country: 'NO',
    countryName: 'Norway',
    status: 'Available for Casual Rapid',
    difficulty: 'casual',
    preferredTime: 'rapid_10',
    avatarUrl: AVATAR_NORDIC,
  },
  {
    id: 'fr-4',
    name: 'Arjun Mehta',
    title: 'FM',
    rating: 1790,
    country: 'IN',
    countryName: 'India',
    status: 'Available for 5 min Blitz',
    difficulty: 'club',
    preferredTime: 'blitz_5',
    avatarUrl: AVATAR_CHALLENGER,
  },
];

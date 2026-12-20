import { Chess, type Color, type Move, type PieceSymbol, type Square } from 'chess.js';
import type {
  AnalyzedMoveItem,
  BotDifficulty,
  GameReviewReport,
  MoveClassification,
} from '../types/chess';

const PIECE_VALUES: Record<PieceSymbol, number> = {
  p: 100,
  n: 320,
  b: 330,
  r: 500,
  q: 900,
  k: 20000,
};

// Piece-Square Tables (White's perspective, rank 8 at index 0 -> rank 1 at index 7)
const PAWN_PST = [
  [0, 0, 0, 0, 0, 0, 0, 0],
  [50, 50, 50, 50, 50, 50, 50, 50],
  [10, 10, 20, 30, 30, 20, 10, 10],
  [5, 5, 10, 27, 27, 10, 5, 5],
  [0, 0, 0, 24, 24, 0, 0, 0],
  [5, -5, -10, 0, 0, -10, -5, 5],
  [5, 10, 10, -22, -22, 10, 10, 5],
  [0, 0, 0, 0, 0, 0, 0, 0],
];

const KNIGHT_PST = [
  [-50, -40, -30, -30, -30, -30, -40, -50],
  [-40, -20, 0, 0, 0, 0, -20, -40],
  [-30, 0, 10, 15, 15, 10, 0, -30],
  [-30, 5, 15, 20, 20, 15, 5, -30],
  [-30, 0, 15, 20, 20, 15, 0, -30],
  [-30, 5, 12, 15, 15, 12, 5, -30],
  [-40, -20, 0, 5, 5, 0, -20, -40],
  [-50, -40, -30, -30, -30, -30, -40, -50],
];

const BISHOP_PST = [
  [-20, -10, -10, -10, -10, -10, -10, -20],
  [-10, 0, 0, 0, 0, 0, 0, -10],
  [-10, 0, 8, 12, 12, 8, 0, -10],
  [-10, 6, 6, 12, 12, 6, 6, -10],
  [-10, 0, 12, 12, 12, 12, 0, -10],
  [-10, 10, 10, 10, 10, 10, 10, -10],
  [-10, 8, 0, 0, 0, 0, 8, -10],
  [-20, -10, -10, -10, -10, -10, -10, -20],
];

const ROOK_PST = [
  [0, 0, 0, 0, 0, 0, 0, 0],
  [6, 12, 12, 12, 12, 12, 12, 6],
  [-5, 0, 0, 0, 0, 0, 0, -5],
  [-5, 0, 0, 0, 0, 0, 0, -5],
  [-5, 0, 0, 0, 0, 0, 0, -5],
  [-5, 0, 0, 0, 0, 0, 0, -5],
  [-5, 0, 0, 0, 0, 0, 0, -5],
  [0, 0, 0, 6, 6, 0, 0, 0],
];

const QUEEN_PST = [
  [-20, -10, -10, -5, -5, -10, -10, -20],
  [-10, 0, 0, 0, 0, 0, 0, -10],
  [-10, 0, 5, 5, 5, 5, 0, -10],
  [-5, 0, 5, 5, 5, 5, 0, -5],
  [0, 0, 5, 5, 5, 5, 0, -5],
  [-10, 5, 5, 5, 5, 5, 0, -10],
  [-10, 0, 5, 0, 0, 0, 0, -10],
  [-20, -10, -10, -5, -5, -10, -10, -20],
];

const KING_MID_PST = [
  [-30, -40, -40, -50, -50, -40, -40, -30],
  [-30, -40, -40, -50, -50, -40, -40, -30],
  [-30, -40, -40, -50, -50, -40, -40, -30],
  [-30, -40, -40, -50, -50, -40, -40, -30],
  [-20, -30, -30, -40, -40, -30, -30, -20],
  [-10, -20, -20, -20, -20, -20, -20, -10],
  [20, 20, 0, 0, 0, 0, 20, 20],
  [20, 32, 12, 0, 0, 12, 32, 20],
];

const PST_MAP: Record<PieceSymbol, number[][]> = {
  p: PAWN_PST,
  n: KNIGHT_PST,
  b: BISHOP_PST,
  r: ROOK_PST,
  q: QUEEN_PST,
  k: KING_MID_PST,
};

/**
 * Evaluates the current position in centipawns from White's perspective.
 * Positive = White advantage, Negative = Black advantage.
 */
export function evaluateBoard(chess: Chess): number {
  if (chess.isCheckmate()) {
    return chess.turn() === 'w' ? -99999 : 99999;
  }
  if (chess.isDraw()) {
    return 0;
  }

  const board = chess.board();
  let score = 0;

  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const piece = board[row][col];
      if (!piece) continue;

      const base = PIECE_VALUES[piece.type];
      const pstRow = piece.color === 'w' ? row : 7 - row;
      const positional = PST_MAP[piece.type][pstRow][col];
      const value = base + positional;

      score += piece.color === 'w' ? value : -value;
    }
  }

  return score;
}

function scoreMoveOrder(move: Move): number {
  let score = 0;
  if (move.captured) {
    score += 10 * PIECE_VALUES[move.captured] - PIECE_VALUES[move.piece];
  }
  if (move.promotion) {
    score += PIECE_VALUES[move.promotion];
  }
  if (move.san.includes('+')) {
    score += 45;
  }
  return score;
}

function orderMoves(moves: Move[]): Move[] {
  return moves.sort((a, b) => scoreMoveOrder(b) - scoreMoveOrder(a));
}

function minimax(
  chess: Chess,
  depth: number,
  alpha: number,
  beta: number,
  maximizingWhite: boolean
): number {
  if (depth === 0 || chess.isGameOver()) {
    return evaluateBoard(chess);
  }

  const moves = orderMoves(chess.moves({ verbose: true }));

  if (maximizingWhite) {
    let maxEval = -Infinity;
    for (const move of moves) {
      chess.move(move);
      const evaluation = minimax(chess, depth - 1, alpha, beta, false);
      chess.undo();
      if (evaluation > maxEval) maxEval = evaluation;
      if (evaluation > alpha) alpha = evaluation;
      if (beta <= alpha) break;
    }
    return maxEval;
  } else {
    let minEval = Infinity;
    for (const move of moves) {
      chess.move(move);
      const evaluation = minimax(chess, depth - 1, alpha, beta, true);
      chess.undo();
      if (evaluation < minEval) minEval = evaluation;
      if (evaluation < beta) beta = evaluation;
      if (beta <= alpha) break;
    }
    return minEval;
  }
}

export function findBestMove(
  fen: string,
  difficulty: BotDifficulty = 'club'
): { from: Square; to: Square; promotion?: PieceSymbol } | null {
  const chess = new Chess(fen);
  const moves = orderMoves(chess.moves({ verbose: true }));
  if (moves.length === 0) return null;

  const isWhite = chess.turn() === 'w';
  const depth = difficulty === 'casual' ? 1 : difficulty === 'club' ? 2 : 3;

  // Casual mode mixes in small jitter so beginners can win tactical lines
  const jitter = difficulty === 'casual' ? 45 : difficulty === 'club' ? 10 : 0;

  let bestMove = moves[0];
  let bestScore = isWhite ? -Infinity : Infinity;

  for (const move of moves) {
    chess.move(move);
    const rawEval = minimax(chess, depth - 1, -Infinity, Infinity, !isWhite);
    chess.undo();

    const noise = jitter > 0 ? (Math.random() - 0.5) * jitter : 0;
    const evaluation = rawEval + noise;

    if (isWhite) {
      if (evaluation > bestScore) {
        bestScore = evaluation;
        bestMove = move;
      }
    } else {
      if (evaluation < bestScore) {
        bestScore = evaluation;
        bestMove = move;
      }
    }
  }

  return {
    from: bestMove.from,
    to: bestMove.to,
    promotion: bestMove.promotion,
  };
}

export interface CapturedSummary {
  capturedByWhite: PieceSymbol[];
  capturedByBlack: PieceSymbol[];
  whiteAdvantage: number;
}

const STARTING_COUNTS: Record<Exclude<PieceSymbol, 'k'>, number> = {
  q: 1,
  r: 2,
  b: 2,
  n: 2,
  p: 8,
};

const DISPLAY_ORDER: Exclude<PieceSymbol, 'k'>[] = ['q', 'r', 'b', 'n', 'p'];
const MATERIAL_POINTS: Record<Exclude<PieceSymbol, 'k'>, number> = {
  q: 9,
  r: 5,
  b: 3,
  n: 3,
  p: 1,
};

export function getCapturedPieces(chess: Chess): CapturedSummary {
  const whiteOnBoard: Record<Exclude<PieceSymbol, 'k'>, number> = { q: 0, r: 0, b: 0, n: 0, p: 0 };
  const blackOnBoard: Record<Exclude<PieceSymbol, 'k'>, number> = { q: 0, r: 0, b: 0, n: 0, p: 0 };

  const board = chess.board();
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const sq = board[r][c];
      if (!sq || sq.type === 'k') continue;
      if (sq.color === 'w') whiteOnBoard[sq.type]++;
      else blackOnBoard[sq.type]++;
    }
  }

  const capturedByWhite: PieceSymbol[] = [];
  const capturedByBlack: PieceSymbol[] = [];
  let whiteMaterial = 0;
  let blackMaterial = 0;

  for (const type of DISPLAY_ORDER) {
    whiteMaterial += whiteOnBoard[type] * MATERIAL_POINTS[type];
    blackMaterial += blackOnBoard[type] * MATERIAL_POINTS[type];

    const missingBlack = Math.max(0, STARTING_COUNTS[type] - blackOnBoard[type]);
    for (let i = 0; i < missingBlack; i++) capturedByWhite.push(type);

    const missingWhite = Math.max(0, STARTING_COUNTS[type] - whiteOnBoard[type]);
    for (let i = 0; i < missingWhite; i++) capturedByBlack.push(type);
  }

  return {
    capturedByWhite,
    capturedByBlack,
    whiteAdvantage: whiteMaterial - blackMaterial,
  };
}

const OPENINGS: Array<{ moves: string[]; name: string }> = [
  { moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5', 'c3', 'Nf6', 'd4'], name: 'Italian Game: Giuoco Piano' },
  { moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Nf6', 'Ng5'], name: 'Italian Game: Knight Attack' },
  { moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5'], name: 'Italian Game: Giuoco Piano' },
  { moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4'], name: 'Italian Game' },
  { moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'a6'], name: 'Ruy Lopez: Morphy Defense' },
  { moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5'], name: 'Ruy Lopez' },
  { moves: ['e4', 'e5', 'Nf3', 'Nc6', 'd4'], name: 'Scotch Game' },
  { moves: ['e4', 'e5', 'Nc3'], name: 'Vienna Game' },
  { moves: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'a6'], name: 'Sicilian Defense: Najdorf' },
  { moves: ['e4', 'c5', 'Nf3', 'Nc6'], name: 'Sicilian Defense: Open' },
  { moves: ['e4', 'c5'], name: 'Sicilian Defense' },
  { moves: ['e4', 'e6', 'd4', 'd5'], name: 'French Defense' },
  { moves: ['e4', 'c6', 'd4', 'd5'], name: 'Caro-Kann Defense' },
  { moves: ['d4', 'd5', 'c4', 'e6'], name: "Queen's Gambit Declined" },
  { moves: ['d4', 'd5', 'c4', 'c6'], name: 'Slav Defense' },
  { moves: ['d4', 'd5', 'c4'], name: "Queen's Gambit" },
  { moves: ['d4', 'Nf6', 'c4', 'g6'], name: "King's Indian Defense" },
  { moves: ['d4', 'd5', 'Bf4'], name: 'London System' },
  { moves: ['c4'], name: 'English Opening' },
  { moves: ['e4', 'e5'], name: "King's Pawn Opening" },
  { moves: ['d4', 'd5'], name: "Queen's Pawn Opening" },
  { moves: ['e4'], name: "King's Pawn Game" },
  { moves: ['d4'], name: "Queen's Pawn Game" },
];

export function detectOpening(sans: string[]): string {
  if (sans.length === 0) return 'Starting Position';
  for (const opening of OPENINGS) {
    if (sans.length >= opening.moves.length) {
      let match = true;
      for (let i = 0; i < opening.moves.length; i++) {
        if (sans[i] !== opening.moves[i]) {
          match = false;
          break;
        }
      }
      if (match) return opening.name;
    }
  }
  return 'Standard Chess';
}

export function getTurnLabel(turn: Color): string {
  return turn === 'w' ? 'White to move' : 'Black to move';
}

export function calculateEloDelta(
  playerRating: number,
  opponentRating: number,
  outcome: 'win' | 'loss' | 'draw',
  kFactor = 24
): number {
  const actualScore = outcome === 'win' ? 1 : outcome === 'draw' ? 0.5 : 0;
  const expectedScore = 1 / (1 + Math.pow(10, (opponentRating - playerRating) / 400));
  const raw = Math.round(kFactor * (actualScore - expectedScore));
  if (outcome === 'win') return Math.max(4, raw);
  if (outcome === 'loss') return Math.min(-4, raw);
  return raw;
}

function clampEval(cp: number): number {
  return Math.max(-1200, Math.min(1200, cp));
}

function classifyLoss(cpLoss: number): MoveClassification {
  if (cpLoss <= 18) return 'best';
  if (cpLoss <= 45) return 'excellent';
  if (cpLoss <= 95) return 'good';
  if (cpLoss <= 190) return 'inaccuracy';
  if (cpLoss <= 340) return 'mistake';
  return 'blunder';
}

function accuracyFromLoss(cpLoss: number): number {
  const clamped = Math.max(0, cpLoss);
  const acc = 103.16 * Math.exp(-0.0042 * clamped) - 3.16;
  return Math.max(0, Math.min(100, acc));
}

export function analyzeGameFromPgnOrSans(sans: string[]): GameReviewReport {
  const replay = new Chess();
  const analyzed: AnalyzedMoveItem[] = [];
  const evalSeries: number[] = [clampEval(evaluateBoard(replay))];

  const counts: GameReviewReport['counts'] = {
    w: { best: 0, excellent: 0, good: 0, inaccuracy: 0, mistake: 0, blunder: 0 },
    b: { best: 0, excellent: 0, good: 0, inaccuracy: 0, mistake: 0, blunder: 0 },
  };

  let wAccSum = 0;
  let wCount = 0;
  let bAccSum = 0;
  let bCount = 0;

  for (let i = 0; i < Math.min(sans.length, 160); i++) {
    const san = sans[i];
    const color = replay.turn();
    const isWhite = color === 'w';
    const evalBeforeRaw = evaluateBoard(replay);

    const legal = orderMoves(replay.moves({ verbose: true }));
    let bestScore = isWhite ? -Infinity : Infinity;
    let bestSan: string | undefined;

    const sampleLimit = Math.min(legal.length, 14);
    for (let j = 0; j < sampleLimit; j++) {
      const m = legal[j];
      replay.move(m);
      const s = minimax(replay, 0, -Infinity, Infinity, !isWhite);
      replay.undo();
      if (isWhite ? s > bestScore : s < bestScore) {
        bestScore = s;
        bestSan = m.san;
      }
    }

    let played;
    try {
      played = replay.move(san);
    } catch {
      break;
    }
    if (!played) break;

    const evalAfterRaw = minimax(replay, 0, -Infinity, Infinity, !isWhite);
    const cpLoss = isWhite
      ? Math.max(0, bestScore - evalAfterRaw)
      : Math.max(0, evalAfterRaw - bestScore);

    const safeLoss = Number.isFinite(cpLoss) ? Math.min(1200, Math.round(cpLoss)) : 0;
    const classification =
      bestSan && played.san === bestSan ? 'best' : classifyLoss(safeLoss);

    counts[color][classification] += 1;

    const moveAcc = accuracyFromLoss(safeLoss);
    if (isWhite) {
      wAccSum += moveAcc;
      wCount += 1;
    } else {
      bAccSum += moveAcc;
      bCount += 1;
    }

    evalSeries.push(clampEval(evalAfterRaw));

    analyzed.push({
      ply: i + 1,
      moveNumber: Math.floor(i / 2) + 1,
      color,
      san: played.san,
      fenAfter: replay.fen(),
      evalBefore: clampEval(evalBeforeRaw),
      evalAfter: clampEval(evalAfterRaw),
      cpLoss: safeLoss,
      classification,
      bestSan: classification === 'best' ? undefined : bestSan,
    });
  }

  return {
    whiteAccuracy: wCount > 0 ? Math.round((wAccSum / wCount) * 10) / 10 : 100,
    blackAccuracy: bCount > 0 ? Math.round((bAccSum / bCount) * 10) / 10 : 100,
    evalSeries,
    moves: analyzed,
    counts,
  };
}

export function extractSansFromPgn(pgn: string): string[] {
  if (!pgn || !pgn.trim()) return [];
  const c = new Chess();
  try {
    c.loadPgn(pgn);
    return c.history();
  } catch {
    return pgn
      .replace(/\{[^}]*\}/g, '')
      .replace(/\d+\.(\.\.)?/g, '')
      .trim()
      .split(/\s+/)
      .filter((tok) => tok && !['1-0', '0-1', '1/2-1/2', '*'].includes(tok));
  }
}

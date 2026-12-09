import { useCallback, useEffect, useRef, useState } from 'react';
import { Chess, type Color, type PieceSymbol, type Square } from 'chess.js';
import { BOARD_THEMES, type BoardThemeId } from '../types/chess';
import { ChessPiece } from './ChessPiece';

interface ChessboardProps {
  fen: string;
  flipped: boolean;
  canInteract: boolean;
  lastMove: { from: Square; to: Square } | null;
  hintMove: { from: Square; to: Square } | null;
  boardTheme?: BoardThemeId;
  showCoordinates?: boolean;
  showLegalHints?: boolean;
  onMove: (from: Square, to: Square, promotion?: PieceSymbol) => boolean;
}

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'] as const;
const RANKS = ['8', '7', '6', '5', '4', '3', '2', '1'] as const;
const PROMOTION_PIECES: PieceSymbol[] = ['q', 'r', 'b', 'n'];

interface DragState {
  from: Square;
  piece: { type: PieceSymbol; color: Color };
  startX: number;
  startY: number;
  currentX: number;
  currentY: number;
  isDragging: boolean;
  squareSize: number;
}

interface PendingPromotion {
  from: Square;
  to: Square;
  color: Color;
}

export function Chessboard({
  fen,
  flipped,
  canInteract,
  lastMove,
  hintMove,
  boardTheme = 'green',
  showCoordinates = true,
  showLegalHints = true,
  onMove,
}: ChessboardProps) {
  const boardRef = useRef<HTMLDivElement | null>(null);
  const [selectedSquare, setSelectedSquare] = useState<Square | null>(null);
  const [dragState, setDragState] = useState<DragState | null>(null);
  const [hoverSquare, setHoverSquare] = useState<Square | null>(null);
  const [pendingPromotion, setPendingPromotion] = useState<PendingPromotion | null>(null);

  const theme = BOARD_THEMES.find((t) => t.id === boardTheme) ?? BOARD_THEMES[0];

  const chess = new Chess(fen);
  const board = chess.board();
  const activeTurn = chess.turn();
  const isCheck = chess.isCheck();

  useEffect(() => {
    setSelectedSquare(null);
    setPendingPromotion(null);
    setDragState(null);
    setHoverSquare(null);
  }, [fen]);

  const activeSourceSquare = dragState?.isDragging ? dragState.from : selectedSquare;
  const legalMovesForSource = activeSourceSquare
    ? chess.moves({ square: activeSourceSquare, verbose: true })
    : [];
  const legalTargets = new Map<Square, { isCapture: boolean; isPromotion: boolean }>();
  for (const m of legalMovesForSource) {
    legalTargets.set(m.to, {
      isCapture: Boolean(m.captured) || m.isEnPassant(),
      isPromotion: Boolean(m.promotion),
    });
  }

  const getSquareFromPoint = useCallback(
    (clientX: number, clientY: number): Square | null => {
      const el = boardRef.current;
      if (!el) return null;
      const rect = el.getBoundingClientRect();
      if (
        clientX < rect.left ||
        clientX > rect.right ||
        clientY < rect.top ||
        clientY > rect.bottom
      ) {
        return null;
      }
      const colIdx = Math.floor(((clientX - rect.left) / rect.width) * 8);
      const rowIdx = Math.floor(((clientY - rect.top) / rect.height) * 8);
      const safeCol = Math.max(0, Math.min(7, colIdx));
      const safeRow = Math.max(0, Math.min(7, rowIdx));

      const file = flipped ? FILES[7 - safeCol] : FILES[safeCol];
      const rank = flipped ? RANKS[7 - safeRow] : RANKS[safeRow];
      return `${file}${rank}` as Square;
    },
    [flipped]
  );

  const attemptMove = useCallback(
    (from: Square, to: Square) => {
      const localChess = new Chess(fen);
      const moves = localChess.moves({ square: from, verbose: true });
      const matching = moves.filter((m) => m.to === to);
      if (matching.length === 0) return false;

      if (matching.some((m) => Boolean(m.promotion))) {
        const piece = localChess.get(from);
        if (piece) {
          setPendingPromotion({ from, to, color: piece.color });
          setSelectedSquare(null);
          return true;
        }
      }

      const ok = onMove(from, to);
      if (ok) {
        setSelectedSquare(null);
      }
      return ok;
    },
    [fen, onMove]
  );

  useEffect(() => {
    if (!dragState) return;

    const handlePointerMove = (e: PointerEvent) => {
      const dx = e.clientX - dragState.startX;
      const dy = e.clientY - dragState.startY;
      const movedEnough = dragState.isDragging || Math.hypot(dx, dy) >= 5;

      const over = getSquareFromPoint(e.clientX, e.clientY);
      setHoverSquare(movedEnough ? over : null);

      setDragState((prev) =>
        prev
          ? {
              ...prev,
              currentX: e.clientX,
              currentY: e.clientY,
              isDragging: movedEnough,
            }
          : null
      );
    };

    const handlePointerUp = (e: PointerEvent) => {
      const dropSq = getSquareFromPoint(e.clientX, e.clientY);

      if (dragState.isDragging) {
        if (dropSq && dropSq !== dragState.from) {
          attemptMove(dragState.from, dropSq);
        }
      } else {
        if (selectedSquare === dragState.from) {
          setSelectedSquare(null);
        } else {
          setSelectedSquare(dragState.from);
        }
      }

      setDragState(null);
      setHoverSquare(null);
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    };
  }, [attemptMove, dragState, getSquareFromPoint, selectedSquare]);

  const handleSquarePointerDown = (
    e: React.PointerEvent<HTMLDivElement>,
    square: Square,
    piece: { type: PieceSymbol; color: Color } | null
  ) => {
    if (e.button !== 0 || !canInteract) return;
    if (pendingPromotion) {
      setPendingPromotion(null);
      return;
    }

    if (selectedSquare && legalTargets.has(square)) {
      e.preventDefault();
      attemptMove(selectedSquare, square);
      return;
    }

    if (piece && piece.color === activeTurn) {
      e.preventDefault();
      const boardEl = boardRef.current;
      const squareSize = boardEl ? boardEl.getBoundingClientRect().width / 8 : 64;
      setDragState({
        from: square,
        piece,
        startX: e.clientX,
        startY: e.clientY,
        currentX: e.clientX,
        currentY: e.clientY,
        isDragging: false,
        squareSize,
      });
      return;
    }

    setSelectedSquare(null);
  };

  const rows = flipped ? [...Array(8).keys()].reverse() : [...Array(8).keys()];
  const cols = flipped ? [...Array(8).keys()].reverse() : [...Array(8).keys()];

  return (
    <div className="relative w-full aspect-square select-none p-1.5 rounded-2xl ios-glass">
      <div
        ref={boardRef}
        className="grid grid-cols-8 grid-rows-8 w-full h-full rounded-[10px] overflow-hidden ring-1 ring-black/15 dark:ring-white/15 touch-none"
        role="grid"
        aria-label="Chessboard"
      >
        {rows.map((rowIdx, displayRow) =>
          cols.map((colIdx, displayCol) => {
            const file = FILES[colIdx];
            const rank = RANKS[rowIdx];
            const square = `${file}${rank}` as Square;
            const isLight = (rowIdx + colIdx) % 2 === 0;
            const piece = board[rowIdx][colIdx];

            const isSelected =
              selectedSquare === square || (dragState?.isDragging && dragState.from === square);
            const isLastMoveSquare =
              lastMove?.from === square || lastMove?.to === square;
            const isHintSquare =
              hintMove?.from === square || hintMove?.to === square;
            const targetInfo = legalTargets.get(square);
            const isKingInCheck =
              isCheck && piece?.type === 'k' && piece.color === activeTurn;
            const isDragTargetHover =
              dragState?.isDragging && hoverSquare === square && Boolean(targetInfo);

            const isBeingDraggedOrigin =
              dragState?.isDragging && dragState.from === square;

            let bgColor = isLight ? theme.lightSquare : theme.darkSquare;
            if (isSelected) {
              bgColor = isLight ? theme.selectedLight : theme.selectedDark;
            } else if (isLastMoveSquare) {
              bgColor = isLight ? theme.lastMoveLight : theme.lastMoveDark;
            }

            const coordColor = isLight ? theme.darkSquare : theme.lightSquare;

            return (
              <div
                key={square}
                onPointerDown={(e) => handleSquarePointerDown(e, square, piece)}
                data-square={square}
                role="gridcell"
                aria-label={`${square}${piece ? ` ${piece.color === 'w' ? 'White' : 'Black'} ${piece.type}` : ''}`}
                className={`relative flex items-center justify-center transition-colors duration-150 ${
                  canInteract && piece && piece.color === activeTurn
                    ? 'cursor-grab active:cursor-grabbing'
                    : targetInfo
                    ? 'cursor-pointer'
                    : 'cursor-default'
                }`}
                style={{ backgroundColor: bgColor }}
              >
                {isKingInCheck && (
                  <div
                    className="absolute inset-0 pointer-events-none"
                    style={{
                      background:
                        'radial-gradient(circle, rgba(220,38,38,0.88) 0%, rgba(220,38,38,0.45) 55%, rgba(220,38,38,0) 78%)',
                    }}
                  />
                )}

                {isHintSquare && (
                  <div className="absolute inset-0.5 border-[3px] border-[#0284c7] rounded-[3px] pointer-events-none z-10" />
                )}

                {isDragTargetHover && (
                  <div className="absolute inset-0 ring-4 ring-inset ring-black/25 pointer-events-none z-10" />
                )}

                {showCoordinates && displayCol === 0 && (
                  <span
                    className="absolute top-0.5 left-1 text-[10px] sm:text-[11px] font-bold leading-none pointer-events-none select-none"
                    style={{ color: coordColor }}
                  >
                    {rank}
                  </span>
                )}

                {showCoordinates && displayRow === 7 && (
                  <span
                    className="absolute bottom-0.5 right-1 text-[10px] sm:text-[11px] font-bold leading-none pointer-events-none select-none"
                    style={{ color: coordColor }}
                  >
                    {file}
                  </span>
                )}

                {piece && !isBeingDraggedOrigin && (
                  <div className="w-[84%] h-[84%] z-10 transition-transform duration-100 ease-out">
                    <ChessPiece type={piece.type} color={piece.color} />
                  </div>
                )}

                {showLegalHints && targetInfo && !targetInfo.isCapture && (
                  <div
                    className="w-[30%] h-[30%] rounded-full bg-black/20 pointer-events-none z-20"
                    aria-hidden="true"
                  />
                )}
                {showLegalHints && targetInfo && targetInfo.isCapture && (
                  <div
                    className="absolute inset-[6%] rounded-full border-[5px] border-black/22 pointer-events-none z-20"
                    aria-hidden="true"
                  />
                )}
              </div>
            );
          })
        )}
      </div>

      {dragState?.isDragging && (
        <div
          className="fixed top-0 left-0 pointer-events-none z-50"
          style={{
            width: `${dragState.squareSize * 1.06}px`,
            height: `${dragState.squareSize * 1.06}px`,
            transform: `translate3d(${dragState.currentX - (dragState.squareSize * 1.06) / 2}px, ${
              dragState.currentY - (dragState.squareSize * 1.06) / 2
            }px, 0)`,
          }}
        >
          <ChessPiece type={dragState.piece.type} color={dragState.piece.color} />
        </div>
      )}

      {pendingPromotion && (
        <div
          className="absolute inset-0 bg-black/45 backdrop-blur-sm flex items-center justify-center z-30 rounded-2xl"
          onClick={() => setPendingPromotion(null)}
        >
          <div
            className="ios-glass rounded-2xl p-3.5 flex flex-col items-center gap-2.5"
            onClick={(e) => e.stopPropagation()}
          >
            <p className="text-xs font-semibold text-[#1c1b19] dark:text-[#f1efe9]">
              Promote pawn
            </p>
            <div className="flex items-center gap-2">
              {PROMOTION_PIECES.map((promoType) => (
                <button
                  key={promoType}
                  type="button"
                  onClick={() => {
                    onMove(pendingPromotion.from, pendingPromotion.to, promoType);
                    setPendingPromotion(null);
                  }}
                  className="w-14 h-14 p-2 rounded-xl ios-glass-subtle hover:bg-[#81b64c]/30 transition-colors cursor-pointer"
                  aria-label={`Promote to ${promoType}`}
                >
                  <ChessPiece type={promoType} color={pendingPromotion.color} />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

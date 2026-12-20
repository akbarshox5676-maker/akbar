import { useCallback, useEffect, useRef, useState } from 'react';
import { Chess, type Color, type PieceSymbol, type Square } from 'chess.js';
import { BOARD_THEMES, type BoardThemeId } from '../types/chess';
import { ChessPiece } from './ChessPiece';
import { FrozenFrameEdges } from './FrozenFrameEdges';

interface ChessboardProps {
  fen: string;
  flipped: boolean;
  canInteract: boolean;
  lastMove: { from: Square; to: Square } | null;
  hintMove: { from: Square; to: Square } | null;
  boardTheme?: BoardThemeId;
  showCoordinates?: boolean;
  showLegalHints?: boolean;
  enablePremoves?: boolean;
  playerColor?: Color;
  isPlayerTurn?: boolean;
  premove?: { from: Square; to: Square } | null;
  onSetPremove?: (pm: { from: Square; to: Square } | null) => void;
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

interface DrawnArrow {
  from: Square;
  to: Square;
  color: string;
}

function getArrowColorFromEvent(e: React.PointerEvent | PointerEvent | MouseEvent): string {
  if (e.shiftKey) return '#22c55e';
  if (e.ctrlKey || e.metaKey) return '#ef4444';
  if (e.altKey) return '#3b82f6';
  return '#f59e0b';
}

function squareToCenter(sq: Square, flipped: boolean): { x: number; y: number } {
  const fileIdx = FILES.indexOf(sq[0] as (typeof FILES)[number]);
  const rankIdx = RANKS.indexOf(sq[1] as (typeof RANKS)[number]);
  const col = flipped ? 7 - fileIdx : fileIdx;
  const row = flipped ? 7 - rankIdx : rankIdx;
  return { x: col + 0.5, y: row + 0.5 };
}

function renderSvgArrow(
  from: Square,
  to: Square,
  color: string,
  flipped: boolean,
  key: string,
  opacity = 0.85
) {
  const p1 = squareToCenter(from, flipped);
  const p2 = squareToCenter(to, flipped);
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  const len = Math.hypot(dx, dy);
  if (len < 0.1) return null;

  const ux = dx / len;
  const uy = dy / len;
  const headLen = 0.34;
  const shaftEnd = { x: p2.x - ux * (headLen * 0.72), y: p2.y - uy * (headLen * 0.72) };
  const shaftStart = { x: p1.x + ux * 0.22, y: p1.y + uy * 0.22 };
  const perpX = -uy;
  const perpY = ux;
  const headBase = { x: p2.x - ux * headLen, y: p2.y - uy * headLen };
  const left = `${(headBase.x + perpX * 0.18).toFixed(3)},${(headBase.y + perpY * 0.18).toFixed(3)}`;
  const right = `${(headBase.x - perpX * 0.18).toFixed(3)},${(headBase.y - perpY * 0.18).toFixed(3)}`;
  const tip = `${p2.x.toFixed(3)},${p2.y.toFixed(3)}`;

  return (
    <g key={key} opacity={opacity}>
      <line
        x1={shaftStart.x}
        y1={shaftStart.y}
        x2={shaftEnd.x}
        y2={shaftEnd.y}
        stroke={color}
        strokeWidth={0.145}
        strokeLinecap="round"
      />
      <polygon points={`${tip} ${left} ${right}`} fill={color} />
    </g>
  );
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
  enablePremoves = false,
  playerColor,
  isPlayerTurn = true,
  premove = null,
  onSetPremove,
  onMove,
}: ChessboardProps) {
  const boardRef = useRef<HTMLDivElement | null>(null);
  const rightDragStartRef = useRef<{ sq: Square; color: string } | null>(null);
  const [selectedSquare, setSelectedSquare] = useState<Square | null>(null);
  const [premoveFrom, setPremoveFrom] = useState<Square | null>(null);
  const [dragState, setDragState] = useState<DragState | null>(null);
  const [hoverSquare, setHoverSquare] = useState<Square | null>(null);
  const [pendingPromotion, setPendingPromotion] = useState<PendingPromotion | null>(null);
  const [arrows, setArrows] = useState<DrawnArrow[]>([]);
  const [highlights, setHighlights] = useState<Map<Square, string>>(() => new Map());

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
    setArrows([]);
    setHighlights(new Map());
    if (isPlayerTurn) {
      setPremoveFrom(null);
    }
  }, [fen, isPlayerTurn, canInteract]);

  const canPremoveNow = Boolean(
    enablePremoves && onSetPremove && playerColor && !isPlayerTurn && !chess.isGameOver()
  );

  const canControlPiece = useCallback(
    (piece: { type: PieceSymbol; color: Color } | null | undefined): boolean => {
      if (!canInteract || !isPlayerTurn || !piece) return false;
      if (piece.color !== activeTurn) return false;
      if (playerColor && piece.color !== playerColor) return false;
      return true;
    },
    [activeTurn, canInteract, isPlayerTurn, playerColor]
  );

  const activeSourceSquare =
    canInteract && isPlayerTurn
      ? dragState?.isDragging
        ? dragState.from
        : selectedSquare
      : null;
  const activeSourcePiece = activeSourceSquare ? chess.get(activeSourceSquare) : null;
  const legalMovesForSource =
    activeSourceSquare && canControlPiece(activeSourcePiece)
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
      if (!canInteract || !isPlayerTurn) return false;
      const localChess = new Chess(fen);
      const movingPiece = localChess.get(from);
      if (!movingPiece || movingPiece.color !== localChess.turn()) return false;
      if (playerColor && movingPiece.color !== playerColor) return false;

      const moves = localChess.moves({ square: from, verbose: true });
      const matching = moves.filter((m) => m.to === to);
      if (matching.length === 0) return false;

      if (matching.some((m) => Boolean(m.promotion))) {
        setPendingPromotion({ from, to, color: movingPiece.color });
        setSelectedSquare(null);
        return true;
      }

      const ok = onMove(from, to);
      if (ok) {
        setSelectedSquare(null);
      }
      return ok;
    },
    [canInteract, fen, isPlayerTurn, onMove, playerColor]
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
        if (
          dropSq &&
          dropSq !== dragState.from &&
          canControlPiece(dragState.piece)
        ) {
          attemptMove(dragState.from, dropSq);
        }
      } else if (canControlPiece(dragState.piece)) {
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
  }, [attemptMove, canControlPiece, dragState, getSquareFromPoint, selectedSquare]);

  const handleSquarePointerDown = (
    e: React.PointerEvent<HTMLDivElement>,
    square: Square,
    piece: { type: PieceSymbol; color: Color } | null
  ) => {
    if (e.button === 2) {
      e.preventDefault();
      rightDragStartRef.current = { sq: square, color: getArrowColorFromEvent(e) };
      if (premove && onSetPremove) {
        onSetPremove(null);
      }
      setPremoveFrom(null);
      return;
    }

    if (e.button !== 0) return;

    if (arrows.length > 0 || highlights.size > 0) {
      setArrows([]);
      setHighlights(new Map());
    }

    if (canPremoveNow) {
      if (premoveFrom && premoveFrom !== square) {
        onSetPremove?.({ from: premoveFrom, to: square });
        setPremoveFrom(null);
        return;
      }
      if (piece && piece.color === playerColor) {
        setPremoveFrom((prev) => (prev === square ? null : square));
      } else {
        setPremoveFrom(null);
        onSetPremove?.(null);
      }
      return;
    }

    if (!canInteract || !isPlayerTurn) return;
    if (pendingPromotion) {
      setPendingPromotion(null);
      return;
    }

    if (selectedSquare && legalTargets.has(square)) {
      e.preventDefault();
      attemptMove(selectedSquare, square);
      return;
    }

    if (piece && canControlPiece(piece)) {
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

  const handleSquarePointerUp = (
    e: React.PointerEvent<HTMLDivElement>,
    square: Square
  ) => {
    if (e.button !== 2 || !rightDragStartRef.current) return;
    e.preventDefault();
    const { sq: fromSq, color } = rightDragStartRef.current;
    rightDragStartRef.current = null;

    if (fromSq === square) {
      setHighlights((prev) => {
        const next = new Map(prev);
        if (next.get(square) === color) {
          next.delete(square);
        } else {
          next.set(square, color);
        }
        return next;
      });
    } else {
      setArrows((prev) => {
        const existsIdx = prev.findIndex((a) => a.from === fromSq && a.to === square);
        if (existsIdx >= 0) {
          return prev.filter((_, i) => i !== existsIdx);
        }
        return [...prev, { from: fromSq, to: square, color }];
      });
    }
  };

  const rows = flipped ? [...Array(8).keys()].reverse() : [...Array(8).keys()];
  const cols = flipped ? [...Array(8).keys()].reverse() : [...Array(8).keys()];

  return (
    <div
      className="relative w-full aspect-square select-none p-1.5 rounded-2xl ios-glass"
      onContextMenu={(e) => e.preventDefault()}
    >
      <FrozenFrameEdges variant="card" />
      <div
        ref={boardRef}
        className="relative grid grid-cols-8 grid-rows-8 w-full h-full rounded-[10px] overflow-hidden ring-1 ring-black/15 dark:ring-white/15 touch-none"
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
            const isPremoveSquare =
              premove?.from === square || premove?.to === square || premoveFrom === square;
            const highlightColor = highlights.get(square);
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
                onPointerUp={(e) => handleSquarePointerUp(e, square)}
                data-square={square}
                role="gridcell"
                aria-label={`${square}${piece ? ` ${piece.color === 'w' ? 'White' : 'Black'} ${piece.type}` : ''}`}
                className={`relative flex items-center justify-center transition-colors duration-150 ${
                  canControlPiece(piece)
                    ? 'cursor-grab active:cursor-grabbing'
                    : targetInfo || (canPremoveNow && piece?.color === playerColor)
                    ? 'cursor-pointer'
                    : 'cursor-default'
                }`}
                style={{ backgroundColor: bgColor }}
              >
                {highlightColor && (
                  <div
                    className="absolute inset-0 pointer-events-none"
                    style={{ backgroundColor: highlightColor, opacity: 0.42 }}
                  />
                )}

                {isPremoveSquare && (
                  <div className="absolute inset-0 bg-rose-500/38 pointer-events-none" />
                )}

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

        {(arrows.length > 0 || hintMove || premove) && (
          <svg
            viewBox="0 0 8 8"
            className="absolute inset-0 w-full h-full pointer-events-none z-[25]"
            aria-hidden="true"
          >
            {hintMove &&
              renderSvgArrow(hintMove.from, hintMove.to, '#0284c7', flipped, 'hint-arrow', 0.8)}
            {premove &&
              renderSvgArrow(premove.from, premove.to, '#f43f5e', flipped, 'premove-arrow', 0.72)}
            {arrows.map((arrow, idx) =>
              renderSvgArrow(
                arrow.from,
                arrow.to,
                arrow.color,
                flipped,
                `arrow-${idx}-${arrow.from}-${arrow.to}`,
                0.82
              )
            )}
          </svg>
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
                    if (
                      canInteract &&
                      isPlayerTurn &&
                      (!playerColor || pendingPromotion.color === playerColor)
                    ) {
                      onMove(pendingPromotion.from, pendingPromotion.to, promoType);
                    }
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

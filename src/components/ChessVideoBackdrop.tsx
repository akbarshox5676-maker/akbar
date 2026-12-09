import { useEffect, useRef, useState } from 'react';
import { Chess } from 'chess.js';

const DEMO_SEQUENCE = [
  'e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5', 'c3', 'Nf6',
  'd4', 'exd4', 'cxd4', 'Bb4+', 'Bd2', 'Bxd2+', 'Nbxd2', 'd5',
  'exd5', 'Nxd5', 'Qb3', 'Nce7', 'O-O', 'O-O', 'Rfe1', 'c6',
  'a4', 'Qb6', 'Qa3', 'Be6', 'Ne4', 'Rad8', 'Nc5', 'Bc8',
];

const PIECE_UNICODE: Record<string, string> = {
  wp: '♙', wn: '♘', wb: '♗', wr: '♖', wq: '♕', wk: '♔',
  bp: '♟', bn: '♞', bb: '♝', br: '♜', bq: '♛', bk: '♚',
};

export function ChessVideoBackdrop() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [streamReady, setStreamReady] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    const video = videoRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const chess = new Chess();
    let moveIndex = 0;
    let lastMoveTime = performance.now();
    let fromHighlight: { r: number; c: number } | null = null;
    let toHighlight: { r: number; c: number } | null = null;

    const sqToCoord = (sq: string) => ({
      c: sq.charCodeAt(0) - 97,
      r: 8 - parseInt(sq[1], 10),
    });

    // Advance one demo chess move every 1.1s for continuous living chess motion
    let rafId = 0;

    // Attach canvas stream to a real HTML5 <video> element if supported
    let mediaStream: MediaStream | null = null;
    try {
      const capFn = (
        canvas as HTMLCanvasElement & { captureStream?: (fps?: number) => MediaStream }
      ).captureStream;
      if (video && typeof capFn === 'function') {
        mediaStream = capFn.call(canvas, 30);
        video.srcObject = mediaStream;
        video.play().catch(() => {});
        setStreamReady(true);
      }
    } catch {
      setStreamReady(false);
    }

    const renderFrame = (now: number) => {
      if (now - lastMoveTime > 1100) {
        lastMoveTime = now;
        if (moveIndex >= DEMO_SEQUENCE.length) {
          chess.reset();
          moveIndex = 0;
          fromHighlight = null;
          toHighlight = null;
        } else {
          const mv = chess.move(DEMO_SEQUENCE[moveIndex]);
          if (mv) {
            fromHighlight = sqToCoord(mv.from);
            toHighlight = sqToCoord(mv.to);
          }
          moveIndex += 1;
        }
      }

      const w = canvas.width;
      const h = canvas.height;
      const t = now * 0.001;

      // Deep cinematic tournament dark backdrop
      const bg = ctx.createLinearGradient(0, 0, w, h);
      bg.addColorStop(0, '#0f1410');
      bg.addColorStop(0.5, '#192119');
      bg.addColorStop(1, '#0b0e0c');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Slowly drifting warm overhead studio lights
      for (let i = 0; i < 3; i++) {
        const lx = w * (0.25 + 0.25 * i + Math.sin(t * 0.35 + i * 2) * 0.08);
        const ly = h * (0.35 + Math.cos(t * 0.28 + i * 1.4) * 0.14);
        const rad = Math.min(w, h) * (0.42 + 0.08 * Math.sin(t + i));
        const glow = ctx.createRadialGradient(lx, ly, 10, lx, ly, rad);
        glow.addColorStop(
          0,
          i === 1 ? 'rgba(129, 182, 76, 0.22)' : 'rgba(220, 198, 145, 0.12)'
        );
        glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, w, h);
      }

      // Gently rotating, breathing 3D-tilted chessboard centerpiece
      ctx.save();
      ctx.translate(w * 0.5, h * 0.52);
      ctx.rotate(Math.sin(t * 0.18) * 0.06 - 0.12);
      ctx.scale(1.08, 0.86);

      const boardSize = Math.min(w, h) * 0.78;
      const half = boardSize / 2;
      const sq = boardSize / 8;

      // Board wooden frame shadow
      ctx.shadowColor = 'rgba(0, 0, 0, 0.75)';
      ctx.shadowBlur = 45;
      ctx.fillStyle = '#242b21';
      ctx.fillRect(-half - 16, -half - 16, boardSize + 32, boardSize + 32);
      ctx.shadowBlur = 0;

      const board = chess.board();
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          const isLight = (r + c) % 2 === 0;
          const isHighlighted =
            (fromHighlight && fromHighlight.r === r && fromHighlight.c === c) ||
            (toHighlight && toHighlight.r === r && toHighlight.c === c);

          ctx.fillStyle = isHighlighted
            ? isLight
              ? '#d4e27a'
              : '#9ab946'
            : isLight
            ? '#dcdcc4'
            : '#627d49';

          const x = -half + c * sq;
          const y = -half + r * sq;
          ctx.fillRect(x, y, sq + 0.5, sq + 0.5);

          const piece = board[r][c];
          if (piece) {
            const key = `${piece.color}${piece.type}`;
            ctx.font = `${Math.round(sq * 0.72)}px serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillStyle =
              piece.color === 'w' ? 'rgba(255,255,250,0.92)' : 'rgba(22,25,22,0.92)';
            ctx.fillText(PIECE_UNICODE[key] || '', x + sq / 2, y + sq / 2 + 2);
          }
        }
      }

      ctx.restore();

      // Atmospheric film vignette
      const vig = ctx.createRadialGradient(
        w * 0.5,
        h * 0.5,
        Math.min(w, h) * 0.25,
        w * 0.5,
        h * 0.5,
        Math.max(w, h) * 0.75
      );
      vig.addColorStop(0, 'rgba(10, 12, 10, 0.15)');
      vig.addColorStop(1, 'rgba(8, 10, 9, 0.85)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, w, h);

      rafId = requestAnimationFrame(renderFrame);
    };

    rafId = requestAnimationFrame(renderFrame);

    return () => {
      cancelAnimationFrame(rafId);
      if (mediaStream) {
        mediaStream.getTracks().forEach((tr) => tr.stop());
      }
    };
  }, []);

  return (
    <div className="fixed inset-0 overflow-hidden pointer-events-none select-none">
      <canvas
        ref={canvasRef}
        width={1280}
        height={720}
        className={`w-full h-full object-cover blur-[1.5px] scale-[1.03] ${
          streamReady ? 'hidden' : 'block'
        }`}
        aria-hidden="true"
      />
      <video
        ref={videoRef}
        autoPlay
        muted
        loop
        playsInline
        poster="/src/assets/images/login_chess_players_1796824975795.jpg"
        className={`w-full h-full object-cover blur-[1.5px] scale-[1.03] ${
          streamReady ? 'block' : 'hidden'
        }`}
        aria-hidden="true"
      />
      <div
        className="absolute inset-0 bg-gradient-to-br from-black/62 via-[#0e1410]/52 to-black/75"
        aria-hidden="true"
      />
    </div>
  );
}

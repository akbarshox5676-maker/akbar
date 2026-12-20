import { useEffect, useRef } from 'react';

interface Snowflake {
  x: number;
  y: number;
  radius: number;
  speedY: number;
  speedX: number;
  driftPhase: number;
  driftSpeed: number;
  opacity: number;
  kind: 'dot' | 'crystal';
  rotation: number;
  rotSpeed: number;
}

interface SnowfallOverlayProps {
  enabled: boolean;
  isDark: boolean;
}

export function SnowfallOverlay({ enabled, isDark }: SnowfallOverlayProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!enabled) return;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    const count = Math.min(68, Math.max(32, Math.floor(width / 22)));
    const flakes: Snowflake[] = Array.from({ length: count }, (_, i) => {
      const isUpperBias = i < count * 0.45;
      const radius = 1.2 + Math.random() * 2.9;
      return {
        x: Math.random() * width,
        y: isUpperBias ? Math.random() * (height * 0.55) : Math.random() * height,
        radius,
        speedY: 0.28 + Math.random() * 0.58 + (radius / 5) * 0.25,
        speedX: (Math.random() - 0.5) * 0.22,
        driftPhase: Math.random() * Math.PI * 2,
        driftSpeed: 0.008 + Math.random() * 0.012,
        opacity: isDark ? 0.32 + Math.random() * 0.52 : 0.45 + Math.random() * 0.42,
        kind: radius > 3.1 && Math.random() > 0.55 ? 'crystal' : 'dot',
        rotation: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.012,
      };
    });

    const drawCrystal = (f: Snowflake, strokeColor: string) => {
      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.rotate(f.rotation);
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = 0.85;
      ctx.lineCap = 'round';
      const r = f.radius * 1.45;
      for (let i = 0; i < 6; i++) {
        ctx.rotate(Math.PI / 3);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -r);
        ctx.moveTo(0, -r * 0.62);
        ctx.lineTo(-r * 0.26, -r * 0.8);
        ctx.moveTo(0, -r * 0.62);
        ctx.lineTo(r * 0.26, -r * 0.8);
        ctx.stroke();
      }
      ctx.restore();
    };

    let rafId = 0;
    const render = () => {
      ctx.clearRect(0, 0, width, height);

      for (const f of flakes) {
        f.driftPhase += f.driftSpeed;
        f.y += f.speedY;
        f.x += f.speedX + Math.sin(f.driftPhase) * 0.32;
        f.rotation += f.rotSpeed;

        if (f.y > height + 14) {
          f.y = -12;
          f.x = Math.random() * width;
        }
        if (f.x > width + 14) f.x = -12;
        if (f.x < -14) f.x = width + 12;

        // Softly fade near the very bottom so board/footer remain crisp
        const bottomFade = f.y > height * 0.82 ? Math.max(0.25, 1 - (f.y - height * 0.82) / (height * 0.22)) : 1;
        const alpha = f.opacity * bottomFade;

        if (f.kind === 'crystal') {
          drawCrystal(
            f,
            isDark
              ? `rgba(224, 242, 254, ${alpha.toFixed(3)})`
              : `rgba(148, 197, 233, ${alpha.toFixed(3)})`
          );
        } else {
          const grad = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.radius * 1.35);
          if (isDark) {
            grad.addColorStop(0, `rgba(248, 252, 255, ${alpha.toFixed(3)})`);
            grad.addColorStop(0.55, `rgba(186, 230, 253, ${(alpha * 0.55).toFixed(3)})`);
            grad.addColorStop(1, 'rgba(186, 230, 253, 0)');
          } else {
            grad.addColorStop(0, `rgba(255, 255, 255, ${(alpha * 0.95).toFixed(3)})`);
            grad.addColorStop(0.6, `rgba(186, 224, 250, ${(alpha * 0.55).toFixed(3)})`);
            grad.addColorStop(1, 'rgba(186, 224, 250, 0)');
          }
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.radius * 1.35, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [enabled, isDark]);

  if (!enabled) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 w-full h-full pointer-events-none z-[35]"
    />
  );
}

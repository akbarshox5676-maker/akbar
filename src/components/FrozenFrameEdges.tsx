interface FrozenFrameEdgesProps {
  variant: 'viewport' | 'vs' | 'card';
  isDark?: boolean;
  /** Set true on cards that always have a dark background regardless of light/dark theme */
  alwaysDarkSurface?: boolean;
}

const FROST_CORNER_SRC = '/src/assets/images/real_frost_corner_1797754040743.jpg';
const ICE_BORDER_FRAME_SRC = '/src/assets/images/real_ice_border_frame_1797754040930.jpg';

function FrostSparkle({
  className,
  delay = '0s',
  duration = '2.8s',
}: {
  className: string;
  delay?: string;
  duration?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={`pointer-events-none frost-sparkle ${className}`}
      style={{ animationDelay: delay, animationDuration: duration }}
    >
      <path
        d="M12 0 L14 10 L24 12 L14 14 L12 24 L10 14 L0 12 L10 10 Z"
        fill="rgba(255,255,255,0.96)"
      />
    </svg>
  );
}

/**
 * Photorealistic macro-photography ice borders, hanging icicles, and hoarfrost fern corners.
 * Note: mix-blend-mode classes sit on the outermost positioned ice elements (never trapped
 * inside a mask/filter/transform stacking context) so pure #000000 becomes genuinely transparent.
 */
export function FrozenFrameEdges({
  variant,
  isDark = true,
  alwaysDarkSurface = false,
}: FrozenFrameEdgesProps) {
  const blendClass = alwaysDarkSurface ? 'real-ice-blend-dark' : 'real-ice-blend';

  if (variant === 'viewport') {
    return (
      <>
        {/* Subtle icy perimeter vignette glow */}
        <div
          aria-hidden="true"
          className="fixed inset-0 pointer-events-none z-[33]"
          style={{
            boxShadow: isDark
              ? 'inset 0 0 0 1.5px rgba(186, 230, 253, 0.34), inset 0 0 36px rgba(125, 211, 252, 0.2)'
              : 'inset 0 0 0 2px rgba(255, 255, 255, 0.85), inset 0 0 28px rgba(125, 211, 252, 0.26)',
          }}
        />

        {/* Top-left real crystalline frost fern */}
        <div
          aria-hidden="true"
          className={`fixed -top-2 -left-2 z-[34] pointer-events-none w-28 h-28 sm:w-52 sm:h-52 ${blendClass}`}
        >
          <img
            src={FROST_CORNER_SRC}
            alt=""
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover ice-rim-breathe"
            style={{
              maskImage: 'radial-gradient(circle at 0% 0%, black 38%, transparent 78%)',
              WebkitMaskImage: 'radial-gradient(circle at 0% 0%, black 38%, transparent 78%)',
            }}
          />
        </div>

        {/* Top-right real crystalline frost fern */}
        <div
          aria-hidden="true"
          className={`fixed -top-2 -right-2 z-[34] pointer-events-none w-28 h-28 sm:w-52 sm:h-52 ${blendClass}`}
        >
          <img
            src={FROST_CORNER_SRC}
            alt=""
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover -scale-x-100 ice-rim-breathe"
            style={{
              animationDelay: '1.1s',
              maskImage: 'radial-gradient(circle at 0% 0%, black 38%, transparent 78%)',
              WebkitMaskImage: 'radial-gradient(circle at 0% 0%, black 38%, transparent 78%)',
            }}
          />
        </div>

        {/* Bottom-left real crystalline frost fern */}
        <div
          aria-hidden="true"
          className={`fixed -bottom-2 -left-2 z-[34] pointer-events-none w-24 h-24 sm:w-44 sm:h-44 ${blendClass}`}
        >
          <img
            src={FROST_CORNER_SRC}
            alt=""
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover -scale-y-100 ice-rim-breathe"
            style={{
              animationDelay: '2s',
              maskImage: 'radial-gradient(circle at 0% 0%, black 34%, transparent 76%)',
              WebkitMaskImage: 'radial-gradient(circle at 0% 0%, black 34%, transparent 76%)',
            }}
          />
        </div>

        {/* Bottom-right real crystalline frost fern */}
        <div
          aria-hidden="true"
          className={`fixed -bottom-2 -right-2 z-[34] pointer-events-none w-24 h-24 sm:w-44 sm:h-44 ${blendClass}`}
        >
          <img
            src={FROST_CORNER_SRC}
            alt=""
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover scale-[-1] ice-rim-breathe"
            style={{
              animationDelay: '0.6s',
              maskImage: 'radial-gradient(circle at 0% 0%, black 34%, transparent 76%)',
              WebkitMaskImage: 'radial-gradient(circle at 0% 0%, black 34%, transparent 76%)',
            }}
          />
        </div>

        {/* Subtle corner frost diamond sparkles */}
        <div aria-hidden="true" className="fixed inset-0 pointer-events-none z-[35] overflow-hidden">
          <FrostSparkle className="absolute top-3 left-5 w-3 h-3 sm:w-4 sm:h-4" delay="0.3s" duration="2.9s" />
          <FrostSparkle className="absolute top-3 right-6 w-3 h-3 sm:w-4 sm:h-4" delay="1.2s" duration="3.2s" />
          <FrostSparkle className="absolute bottom-4 left-5 w-2.5 h-2.5 sm:w-3 sm:h-3" delay="1.8s" duration="3.5s" />
          <FrostSparkle className="absolute bottom-4 right-5 w-2.5 h-2.5 sm:w-3 sm:h-3" delay="0.7s" duration="3s" />
        </div>
      </>
    );
  }

  if (variant === 'vs') {
    return (
      <>
        {/* Photorealistic hollow fractured glacial ice border + hanging icicles */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-3 sm:-inset-4 z-30 real-ice-blend-dark"
        >
          <img
            src={ICE_BORDER_FRAME_SRC}
            alt=""
            referrerPolicy="no-referrer"
            className="w-full h-full object-fill rounded-[28px] real-ice-alive"
          />
        </div>

        {/* Glint sweep, dripping droplets & corner sparkles */}
        <div aria-hidden="true" className="pointer-events-none absolute -inset-3 sm:-inset-4 z-30">
          <div className="absolute top-3 left-6 right-6 h-5 overflow-hidden rounded-t-2xl">
            <div
              className="absolute inset-y-0 left-0 w-24 bg-gradient-to-r from-transparent via-white/80 to-transparent ice-shimmer"
              style={{ animationDuration: '3.2s' }}
            />
          </div>
          <span
            className="absolute top-[28%] left-[25%] w-1.5 h-2 rounded-full bg-gradient-to-b from-white via-[#e0f2fe] to-[#38bdf8] shadow-[0_0_7px_rgba(125,211,252,0.95)] ice-drop"
            style={{ animationDelay: '0.25s', animationDuration: '2.9s' }}
          />
          <span
            className="absolute top-[25%] left-[52%] w-1.5 h-2 rounded-full bg-gradient-to-b from-white via-[#e0f2fe] to-[#38bdf8] shadow-[0_0_7px_rgba(125,211,252,0.95)] ice-drop"
            style={{ animationDelay: '1.35s', animationDuration: '3.3s' }}
          />
          <span
            className="absolute top-[27%] right-[23%] w-1.5 h-2 rounded-full bg-gradient-to-b from-white via-[#e0f2fe] to-[#38bdf8] shadow-[0_0_7px_rgba(125,211,252,0.95)] ice-drop"
            style={{ animationDelay: '2.1s', animationDuration: '3.1s' }}
          />
          <FrostSparkle className="absolute top-2 left-3 w-4 h-4" delay="0s" duration="2.2s" />
          <FrostSparkle className="absolute top-2 right-3 w-4 h-4" delay="0.9s" duration="2.5s" />
          <FrostSparkle className="absolute bottom-2 left-3 w-3.5 h-3.5" delay="1.4s" duration="2.6s" />
          <FrostSparkle className="absolute bottom-2 right-3 w-3.5 h-3.5" delay="0.5s" duration="2.4s" />
        </div>
      </>
    );
  }

  // variant === 'card': Clean soft frost corners + subtle shimmer
  return (
    <>
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute top-0 left-0 w-14 h-14 z-20 rounded-tl-[inherit] overflow-hidden ${blendClass}`}
      >
        <img
          src={FROST_CORNER_SRC}
          alt=""
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover opacity-70"
          style={{
            maskImage: 'radial-gradient(circle at 0% 0%, black 30%, transparent 75%)',
            WebkitMaskImage: 'radial-gradient(circle at 0% 0%, black 30%, transparent 75%)',
          }}
        />
      </div>

      <div
        aria-hidden="true"
        className={`pointer-events-none absolute top-0 right-0 w-14 h-14 z-20 rounded-tr-[inherit] overflow-hidden ${blendClass}`}
      >
        <img
          src={FROST_CORNER_SRC}
          alt=""
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover -scale-x-100 opacity-70"
          style={{
            maskImage: 'radial-gradient(circle at 0% 0%, black 30%, transparent 75%)',
            WebkitMaskImage: 'radial-gradient(circle at 0% 0%, black 30%, transparent 75%)',
          }}
        />
      </div>

      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-20 rounded-[inherit] overflow-hidden">
        <div className="absolute top-0 left-0 right-0 h-4 overflow-hidden">
          <div
            className="absolute inset-y-0 left-0 w-16 bg-gradient-to-r from-transparent via-white/80 to-transparent ice-shimmer"
            style={{ animationDuration: '4.6s' }}
          />
        </div>
        <FrostSparkle className="absolute top-1 left-2 w-2.5 h-2.5" delay="0.4s" duration="3.2s" />
        <FrostSparkle className="absolute top-1 right-2 w-2.5 h-2.5" delay="1.7s" duration="2.9s" />
      </div>
    </>
  );
}

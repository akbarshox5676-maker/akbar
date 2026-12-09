interface EvalBarProps {
  centipawns: number;
  flipped: boolean;
}

export function EvalBar({ centipawns, flipped }: EvalBarProps) {
  // Clamp centipawns to [-1000, +1000] for smooth visual percentage
  const clamped = Math.max(-1000, Math.min(1000, centipawns));
  // Sigmoid-like mapping from [-1000, 1000] -> [5%, 95%]
  const whitePercent = Math.round(50 + (clamped / 1000) * 45);
  const absEval = Math.abs(centipawns);
  const isMate = absEval >= 90000;

  let displayScore = '0.0';
  if (isMate) {
    displayScore = centipawns > 0 ? 'M' : '-M';
  } else {
    const pawns = (centipawns / 100).toFixed(1);
    displayScore = centipawns > 0 ? `+${pawns}` : pawns;
  }

  const whiteLeads = centipawns >= 0;

  return (
    <div
      className="hidden sm:flex flex-col w-4 rounded-sm overflow-hidden bg-[#2b2926] border border-black/15 dark:border-white/10 shrink-0 select-none relative"
      title={`Position evaluation: ${displayScore}`}
      aria-label={`Position evaluation ${displayScore}`}
    >
      {/* Top section: Black when normal, White when flipped */}
      <div
        className="w-full transition-[height] duration-300 ease-out"
        style={{
          height: `${flipped ? whitePercent : 100 - whitePercent}%`,
          backgroundColor: flipped ? '#eeeed2' : '#2b2926',
        }}
      />
      <div
        className="w-full flex-1 transition-[height] duration-300 ease-out"
        style={{
          backgroundColor: flipped ? '#2b2926' : '#eeeed2',
        }}
      />
      <span
        className={`absolute left-1/2 -translate-x-1/2 text-[9px] font-mono-tabular font-bold leading-none pointer-events-none ${
          whiteLeads
            ? flipped
              ? 'top-1.5 text-[#1c1b19]'
              : 'bottom-1.5 text-[#1c1b19]'
            : flipped
            ? 'bottom-1.5 text-[#f1efe9]'
            : 'top-1.5 text-[#f1efe9]'
        }`}
      >
        {displayScore.replace('+', '')}
      </span>
    </div>
  );
}

import { useEffect, useState } from 'react';
import { Check, Swords, X } from 'lucide-react';
import { TIME_CONTROLS, type IncomingChallenge, type Language } from '../types/chess';
import { CountryFlag } from './CountryFlag';

interface IncomingChallengeToastProps {
  challenge: IncomingChallenge | null;
  language: Language;
  onRespond: (challenge: IncomingChallenge, accept: boolean) => void;
}

const CHALLENGE_TTL_MS = 30000;

export function IncomingChallengeToast({
  challenge,
  language,
  onRespond,
}: IncomingChallengeToastProps) {
  const isUz = language === 'uz';
  const [remainingPct, setRemainingPct] = useState(100);

  useEffect(() => {
    if (!challenge) return;
    setRemainingPct(100);
    const start = Date.now();
    const timer = window.setInterval(() => {
      const elapsed = Date.now() - start;
      const pct = Math.max(0, 100 - (elapsed / CHALLENGE_TTL_MS) * 100);
      setRemainingPct(pct);
      if (elapsed >= CHALLENGE_TTL_MS) {
        window.clearInterval(timer);
        onRespond(challenge, false);
      }
    }, 150);
    return () => window.clearInterval(timer);
  }, [challenge, onRespond]);

  if (!challenge) return null;

  const tcLabel =
    TIME_CONTROLS.find((t) => t.id === challenge.timeControlId)?.label ?? '10 min Rapid';

  return (
    <div className="fixed top-16 left-1/2 -translate-x-1/2 z-[90] w-[calc(100%-20px)] max-w-[420px] pointer-events-auto">
      <div className="relative overflow-hidden rounded-2xl ios-glass border border-[#81b64c]/60 shadow-2xl p-4 space-y-3 text-[#161816] dark:text-[#f2f4f0]">
        <div className="flex items-start gap-3">
          <div className="relative shrink-0">
            <img
              src={challenge.from.avatarUrl}
              alt={challenge.from.name}
              referrerPolicy="no-referrer"
              className="w-12 h-12 rounded-xl object-cover ring-2 ring-[#81b64c]"
            />
            <span className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-[#81b64c] text-[#141a0d] flex items-center justify-center shadow">
              <Swords className="w-3 h-3" />
            </span>
          </div>

          <div className="min-w-0 flex-1 space-y-0.5">
            <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#4e7a24] dark:text-[#9ee05c]">
              {isUz ? "1v1 O'yin taklifi!" : '1v1 Match Challenge!'}
            </div>
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="text-sm font-bold truncate">{challenge.from.name}</span>
              <CountryFlag
                code={challenge.from.country}
                label={challenge.from.countryName}
              />
            </div>
            <div className="text-xs text-[#5e625d] dark:text-[#9cb1c7] font-mono-tabular">
              {challenge.from.rating} · {tcLabel}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => onRespond(challenge, false)}
            className="min-h-[44px] flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl ios-glass-subtle hover:bg-[#dc2626]/20 text-[#991b1b] dark:text-[#fca5a5] text-xs font-bold transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
            <span>{isUz ? 'Rad etish' : 'Decline'}</span>
          </button>
          <button
            type="button"
            onClick={() => onRespond(challenge, true)}
            className="min-h-[44px] flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#81b64c] hover:bg-[#95c75f] text-[#141a0d] text-xs font-extrabold transition-colors cursor-pointer shadow-sm"
          >
            <Check className="w-4 h-4" />
            <span>{isUz ? 'Qabul qilish' : 'Accept'}</span>
          </button>
        </div>

        {/* Countdown bar */}
        <div className="h-1 w-full bg-black/10 dark:bg-white/10 rounded-full overflow-hidden">
          <div
            className="h-full bg-[#81b64c] transition-all duration-150 ease-linear"
            style={{ width: `${remainingPct}%` }}
          />
        </div>
      </div>
    </div>
  );
}

import { useState } from 'react';
import { ArrowRight, Check, Sparkles, User } from 'lucide-react';
import { saveOnboardingProfile } from '../firebase';
import type { Language, PlayerProfile } from '../types/chess';
import { ChessVideoBackdrop } from './ChessVideoBackdrop';

interface OnboardingWizardProps {
  language: Language;
  initialProfile: PlayerProfile;
  onComplete: (updatedProfile: PlayerProfile) => void;
}

const REFERRAL_OPTIONS = [
  { id: 'youtube', en: 'YouTube', uz: 'YouTube orqali' },
  { id: 'instagram', en: 'Instagram / TikTok', uz: 'Instagram / TikTok' },
  { id: 'telegram', en: 'Telegram', uz: 'Telegram kanallardan' },
  { id: 'friends', en: 'Friends or Family', uz: "Do'stlarim tavsiyasi" },
  { id: 'google', en: 'Google Search', uz: 'Google qidiruvidan' },
  { id: 'club', en: 'Chess Club / Tournament', uz: 'Shaxmat klubi / Turnirdan' },
  { id: 'other', en: 'Other', uz: 'Boshqa manbadan' },
];

export function OnboardingWizard({
  language,
  initialProfile,
  onComplete,
}: OnboardingWizardProps) {
  const isUz = language === 'uz';
  const [step, setStep] = useState<1 | 2>(1);
  const [referralSource, setReferralSource] = useState<string>('youtube');
  const [nickname, setNickname] = useState<string>(
    initialProfile.nickname || initialProfile.name || ''
  );
  const [age, setAge] = useState<string>(
    initialProfile.age ? String(initialProfile.age) : ''
  );
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleFinish = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const cleanNick = nickname.trim().slice(0, 40);
    const parsedAge = parseInt(age, 10);

    if (cleanNick.length < 2) {
      setErrorMsg(
        isUz
          ? 'Kamida 2 ta belgidan iborat nikneym kiriting.'
          : 'Please enter a nickname with at least 2 characters.'
      );
      return;
    }

    if (Number.isNaN(parsedAge) || parsedAge < 5 || parsedAge > 120) {
      setErrorMsg(
        isUz
          ? 'Yoshingizni to‘g‘ri kiriting (5–120).'
          : 'Please enter a valid age between 5 and 120.'
      );
      return;
    }

    setSaving(true);
    try {
      await saveOnboardingProfile({
        nickname: cleanNick,
        age: parsedAge,
        referralSource,
      });
    } catch {
      // Allow local/offline completion cleanly
    } finally {
      setSaving(false);
    }

    onComplete({
      ...initialProfile,
      name: cleanNick,
      nickname: cleanNick,
      age: parsedAge,
      referralSource,
      onboardingCompleted: true,
    });
  };

  return (
    <div className="relative min-h-screen w-full flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
      <ChessVideoBackdrop />

      <div className="relative z-10 w-full max-w-[460px] ios-glass rounded-3xl p-6 sm:p-7 space-y-6 shadow-2xl text-[#161816] dark:text-[#f2f4f0]">
        {/* Step Indicator */}
        <div className="flex items-center justify-between text-xs font-semibold text-[#5e625d] dark:text-[#a6ada5]">
          <span>
            {isUz ? `Qadam ${step} / 2` : `Step ${step} of 2`}
          </span>
          <div className="flex items-center gap-1.5 w-24">
            <div className="h-1.5 flex-1 rounded-full bg-[#81b64c]" />
            <div
              className={`h-1.5 flex-1 rounded-full transition-colors ${
                step === 2 ? 'bg-[#81b64c]' : 'bg-black/15 dark:bg-white/15'
              }`}
            />
          </div>
        </div>

        {step === 1 ? (
          <div className="space-y-5">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4e7a24] dark:text-[#81b64c]">
                <Sparkles className="w-4 h-4" />
                <span>{isUz ? 'Qisqa so‘rovnoma' : 'Quick Question'}</span>
              </div>
              <h1 className="font-display text-2xl font-bold tracking-tight">
                {isUz
                  ? 'Platforma haqida qayerdan eshitdingiz?'
                  : 'Where did you hear about CrownBoard?'}
              </h1>
              <p className="text-xs text-[#545953] dark:text-[#a6ada5]">
                {isUz
                  ? 'Shaxmat hamjamiyatimizni yaxshilash uchun bir variantni tanlang.'
                  : 'Select how you discovered our chess platform.'}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {REFERRAL_OPTIONS.map((opt) => {
                const active = referralSource === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setReferralSource(opt.id)}
                    className={`flex items-center justify-between gap-2 px-3.5 py-3 rounded-2xl border text-left text-xs font-semibold transition-all cursor-pointer ${
                      active
                        ? 'bg-[#81b64c]/22 border-[#81b64c] text-[#223610] dark:text-white'
                        : 'ios-glass-subtle hover:bg-white/65 dark:hover:bg-white/[0.12]'
                    }`}
                  >
                    <span className="truncate">{isUz ? opt.uz : opt.en}</span>
                    {active && <Check className="w-4 h-4 text-[#81b64c] shrink-0" />}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setStep(2)}
              className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-[#81b64c] hover:bg-[#95c75f] text-[#141a0d] text-sm font-bold transition-colors cursor-pointer"
            >
              <span>{isUz ? 'Keyingi sahifaga o‘tish' : 'Continue'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <form onSubmit={handleFinish} className="space-y-5">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4e7a24] dark:text-[#81b64c]">
                <User className="w-4 h-4" />
                <span>{isUz ? 'O‘yinchi profili' : 'Player Identity'}</span>
              </div>
              <h1 className="font-display text-2xl font-bold tracking-tight">
                {isUz
                  ? 'Nikneym va yoshingizni kiriting'
                  : 'Choose your nickname & age'}
              </h1>
              <p className="text-xs text-[#545953] dark:text-[#a6ada5]">
                {isUz
                  ? 'Raqiblar taxtada sizni shu nikneym bilan ko‘rishadi.'
                  : 'Other players will see your nickname across matches and lobbies.'}
              </p>
            </div>

            <div className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-[#4e534d] dark:text-[#a4aba3] mb-1.5">
                  {isUz ? 'Nikneym (Nickname)' : 'Nickname'}
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={40}
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value)}
                  placeholder={isUz ? 'Masalan: Sardor_GM' : 'e.g. Grandmaster_01'}
                  className="w-full px-3.5 py-2.5 rounded-xl ios-glass-subtle text-sm outline-none focus:border-[#81b64c]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#4e534d] dark:text-[#a4aba3] mb-1.5">
                  {isUz ? 'Yoshingiz' : 'Age'}
                </label>
                <input
                  type="number"
                  required
                  min={5}
                  max={120}
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                  placeholder={isUz ? 'Masalan: 19' : 'e.g. 21'}
                  className="w-full px-3.5 py-2.5 rounded-xl ios-glass-subtle text-sm font-mono-tabular outline-none focus:border-[#81b64c]"
                />
              </div>
            </div>

            {errorMsg && (
              <div className="p-3 rounded-xl bg-[#dc2626]/14 border border-[#dc2626]/35 text-xs text-[#991b1b] dark:text-[#fca5a5]">
                {errorMsg}
              </div>
            )}

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="px-4 py-3 rounded-xl ios-glass-subtle text-xs font-semibold cursor-pointer"
              >
                {isUz ? 'Orqaga' : 'Back'}
              </button>
              <button
                type="submit"
                disabled={saving}
                className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl bg-[#81b64c] hover:bg-[#95c75f] disabled:opacity-60 text-[#141a0d] text-sm font-bold transition-colors cursor-pointer"
              >
                <span>
                  {saving
                    ? isUz
                      ? 'Saqlanmoqda...'
                      : 'Saving...'
                    : isUz
                    ? 'Platformaga kirish'
                    : 'Enter Platform'}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

import { useEffect, useState } from 'react';
import { Check, Crown, Gem, ShieldCheck, Sparkles, X } from 'lucide-react';
import { savePremiumMembership } from '../firebase';
import type { Language, PlayerProfile } from '../types/chess';
import { chessSound } from '../utils/sound';

interface PremiumModalProps {
  isOpen: boolean;
  language: Language;
  currentUser: PlayerProfile;
  clientId: string;
  onClose: () => void;
  onActivatePremium: (plan: 'monthly' | 'yearly') => void;
}

declare global {
  interface Window {
    google?: {
      payments?: {
        api?: {
          PaymentsClient: new (opts: { environment: 'TEST' | 'PRODUCTION' }) => {
            isReadyToPay: (req: unknown) => Promise<{ result: boolean }>;
            loadPaymentData: (req: unknown) => Promise<{
              paymentMethodData?: {
                tokenizationData?: { token?: string };
              };
            }>;
          };
        };
      };
    };
  }
}

export function PremiumModal({
  isOpen,
  language,
  currentUser,
  clientId,
  onClose,
  onActivatePremium,
}: PremiumModalProps) {
  const isUz = language === 'uz';
  const [plan, setPlan] = useState<'monthly' | 'yearly'>('yearly');
  const [gpayReady, setGpayReady] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [sandboxSheetOpen, setSandboxSheetOpen] = useState(false);
  const [receiptId, setReceiptId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    if (window.google?.payments?.api?.PaymentsClient) {
      setGpayReady(true);
      return;
    }
    const existing = document.getElementById('gpay-js-sdk');
    if (existing) return;

    const script = document.createElement('script');
    script.id = 'gpay-js-sdk';
    script.src = 'https://pay.google.com/gp/p/js/pay.js';
    script.async = true;
    script.onload = () => {
      if (window.google?.payments?.api?.PaymentsClient) {
        setGpayReady(true);
      }
    };
    document.head.appendChild(script);
  }, [isOpen]);

  if (!isOpen) return null;

  const price = plan === 'yearly' ? '29.99' : '4.99';

  const finalizeServerAndFirestore = async (paymentToken: string) => {
    setProcessing(true);
    setErrorMsg(null);
    try {
      const resp = await fetch('/api/premium/google-pay', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          plan,
          paymentToken,
          userId: currentUser.uid || clientId,
        }),
      });
      const data = (await resp.json()) as {
        ok?: boolean;
        transactionId?: string;
        error?: string;
      };
      if (!resp.ok || !data.ok) {
        throw new Error(data.error || 'Google Pay verification failed.');
      }

      await savePremiumMembership(plan).catch(() => {});
      chessSound.playGameEnd(true);
      setReceiptId(data.transactionId || 'GPAY-DIAMOND');
      setSandboxSheetOpen(false);
      onActivatePremium(plan);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Payment error');
    } finally {
      setProcessing(false);
    }
  };

  const handleGooglePayClick = async () => {
    setErrorMsg(null);

    if (gpayReady && window.google?.payments?.api?.PaymentsClient) {
      try {
        setProcessing(true);
        const client = new window.google.payments.api.PaymentsClient({
          environment: 'TEST',
        });
        const baseCard = {
          type: 'CARD',
          parameters: {
            allowedAuthMethods: ['PAN_ONLY', 'CRYPTOGRAM_3DS'],
            allowedCardNetworks: ['MASTERCARD', 'VISA'],
          },
          tokenizationSpecification: {
            type: 'PAYMENT_GATEWAY',
            parameters: {
              gateway: 'example',
              gatewayMerchantId: 'exampleGatewayMerchantId',
            },
          },
        };
        const readyRes = await client.isReadyToPay({
          apiVersion: 2,
          apiVersionMinor: 0,
          allowedPaymentMethods: [baseCard],
        });

        if (readyRes.result) {
          const paymentData = await client.loadPaymentData({
            apiVersion: 2,
            apiVersionMinor: 0,
            allowedPaymentMethods: [baseCard],
            transactionInfo: {
              totalPriceStatus: 'FINAL',
              totalPrice: price,
              currencyCode: 'USD',
              countryCode: 'US',
            },
            merchantInfo: {
              merchantName: 'CrownBoard Diamond',
            },
          });
          const token =
            paymentData.paymentMethodData?.tokenizationData?.token ||
            `gpay_test_${Date.now()}`;
          await finalizeServerAndFirestore(token);
          return;
        }
      } catch (err) {
        const statusCode = (err as { statusCode?: string })?.statusCode;
        if (statusCode === 'CANCELED') {
          setProcessing(false);
          return;
        }
        // Fallback smoothly to in-app Google Pay TEST wallet sheet when iframe blocks popup
      } finally {
        setProcessing(false);
      }
    }

    setSandboxSheetOpen(true);
  };

  const benefits = isUz
    ? [
        'Barcha Rim va Sharqona naqshli shaxmat donalari',
        'Profil, Reyting jadvali va 1v1 VS ekranida Olmos nishoni',
        'Cheksiz taktik masalalar va o‘yin tahlili',
        'Imperator Oltin va Maxsus ilova mavzulari',
      ]
    : [
        'Full access to Roman & Ornate carved piece sets',
        'Diamond Crown badge on Profile, Leaderboard & 1v1 VS screen',
        'Unlimited tactical puzzles & deep opening analysis',
        'Imperial Gold & Grandmaster app themes',
      ];

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md ios-glass rounded-3xl overflow-hidden text-[#161816] dark:text-[#f2f4f0] max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        <div className="px-5 py-4 border-b border-black/[0.07] dark:border-white/[0.08] flex items-center justify-between bg-gradient-to-r from-[#0ea5e9]/15 via-[#38bdf8]/10 to-transparent">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-[#38bdf8]/20 text-[#0284c7] dark:text-[#38bdf8] flex items-center justify-center">
              <Gem className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold">
                CrownBoard Diamond
              </h2>
              <p className="text-xs text-[#5e625d] dark:text-[#9ea49e]">
                {isUz ? 'Premium obuna · Google Pay' : 'Premium Membership · Google Pay'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-[#5e625d] dark:text-[#949a93] hover:bg-black/[0.06] dark:hover:bg-white/[0.08] cursor-pointer"
            aria-label="Close Premium"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 overflow-y-auto chess-scroll">
          {currentUser.isPremium || receiptId ? (
            <div className="p-5 rounded-2xl bg-[#38bdf8]/15 border border-[#38bdf8]/40 text-center space-y-2.5">
              <Crown className="w-10 h-10 text-[#eab308] mx-auto" />
              <div className="font-display text-lg font-bold">
                {isUz ? 'Diamond Premium Faol!' : 'Diamond Premium Active!'}
              </div>
              <p className="text-xs text-[#5e625d] dark:text-[#b4bab3]">
                {isUz
                  ? 'Sizda barcha Premium imkoniyatlar va Olmos belgisi faollashtirilgan.'
                  : 'Your Diamond badge, ornate piece styles, and premium benefits are unlocked.'}
              </p>
              {receiptId && (
                <div className="text-[11px] font-mono-tabular text-[#0284c7] dark:text-[#38bdf8]">
                  Google Pay ID: {receiptId}
                </div>
              )}
            </div>
          ) : (
            <>
              {/* Plan Selector */}
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setPlan('monthly')}
                  className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
                    plan === 'monthly'
                      ? 'bg-[#38bdf8]/15 border-[#38bdf8]'
                      : 'ios-glass-subtle'
                  }`}
                >
                  <div className="text-xs font-semibold text-[#5e625d] dark:text-[#9ea49e]">
                    {isUz ? 'Oylik' : 'Monthly'}
                  </div>
                  <div className="font-display text-xl font-extrabold font-mono-tabular mt-0.5">
                    $4.99
                  </div>
                  <div className="text-[11px] text-[#5e625d] dark:text-[#9ea49e]">
                    {isUz ? 'oyiga' : 'per month'}
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setPlan('yearly')}
                  className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
                    plan === 'yearly'
                      ? 'bg-[#38bdf8]/15 border-[#38bdf8]'
                      : 'ios-glass-subtle'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 text-xs font-semibold text-[#0284c7] dark:text-[#38bdf8]">
                    <span>{isUz ? 'Yillik' : 'Yearly'}</span>
                    <span>-50%</span>
                  </div>
                  <div className="font-display text-xl font-extrabold font-mono-tabular mt-0.5">
                    $29.99
                  </div>
                  <div className="text-[11px] text-[#5e625d] dark:text-[#9ea49e]">
                    {isUz ? 'yiliga ($2.50/oy)' : 'per year ($2.50/mo)'}
                  </div>
                </button>
              </div>

              {/* Benefits */}
              <div className="ios-glass-subtle rounded-2xl p-4 space-y-2">
                {benefits.map((item) => (
                  <div key={item} className="flex items-start gap-2 text-xs">
                    <Check className="w-4 h-4 text-[#81b64c] shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </div>
                ))}
              </div>

              {errorMsg && (
                <div className="p-3 rounded-xl bg-[#dc2626]/15 border border-[#dc2626]/35 text-xs text-[#b91c1c] dark:text-[#fca5a5]">
                  {errorMsg}
                </div>
              )}

              {sandboxSheetOpen ? (
                <div className="rounded-2xl bg-[#18191c] text-white p-4 space-y-3 border border-white/15">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 font-bold text-sm">
                      <span className="px-2 py-0.5 rounded bg-white text-black text-xs font-extrabold">
                        G Pay
                      </span>
                      <span>Google Pay · Test Checkout</span>
                    </div>
                    <span className="font-mono-tabular text-sm font-bold">${price}</span>
                  </div>
                  <div className="p-3 rounded-xl bg-white/10 text-xs flex items-center justify-between">
                    <span>Visa •••• 4242 (Google Wallet Test)</span>
                    <ShieldCheck className="w-4 h-4 text-[#81b64c]" />
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setSandboxSheetOpen(false)}
                      className="flex-1 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold cursor-pointer"
                    >
                      {isUz ? 'Bekor qilish' : 'Cancel'}
                    </button>
                    <button
                      type="button"
                      disabled={processing}
                      onClick={() => finalizeServerAndFirestore(`gpay_test_${Date.now()}`)}
                      className="flex-1 py-2.5 rounded-xl bg-[#81b64c] hover:bg-[#95c75f] text-[#141a0d] text-xs font-bold cursor-pointer"
                    >
                      {processing
                        ? isUz
                          ? 'Tasdiqlanmoqda...'
                          : 'Authorizing...'
                        : isUz
                        ? 'Tasdiqlash va To‘lash'
                        : 'Confirm & Pay'}
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={processing}
                  onClick={handleGooglePayClick}
                  className="w-full py-3.5 px-5 rounded-2xl bg-[#000000] hover:bg-[#18181b] text-white font-semibold text-sm flex items-center justify-center gap-2.5 shadow-lg border border-white/15 transition-colors cursor-pointer disabled:opacity-60"
                >
                  <Sparkles className="w-4 h-4 text-[#38bdf8]" />
                  <span>{isUz ? 'Google Pay orqali to‘lash' : 'Buy with'}</span>
                  <span className="inline-flex items-center gap-0.5 font-bold tracking-tight bg-white text-[#1f1f1f] px-2 py-0.5 rounded-md text-xs">
                    <span className="text-[#4285F4]">G</span>
                    <span>Pay</span>
                  </span>
                </button>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

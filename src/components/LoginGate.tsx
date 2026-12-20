import { useState } from 'react';
import {
  Bot,
  Cloud,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Moon,
  Sun,
  User,
  WifiOff,
} from 'lucide-react';
import {
  auth,
  cloudAppleProvider,
  createUserWithEmailAndPassword,
  facebookProvider,
  googleProvider,
  registerPlayerOnServer,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
  syncFirebaseUserProfile,
  syncLeaderboardProfile,
  updateProfile,
} from '../firebase';
import type { Language, PlayerProfile } from '../types/chess';
import { ChessVideoBackdrop } from './ChessVideoBackdrop';

interface LoginGateProps {
  language: Language;
  onChangeLanguage: (lang: Language) => void;
  isDark: boolean;
  onToggleTheme: () => void;
  isOnline: boolean;
  onSuccess: (payload: {
    profile: PlayerProfile;
    bearerToken?: string;
    offlineBotOnly?: boolean;
    needsOnboarding?: boolean;
  }) => void;
}

function ChessEmblem() {
  return (
    <svg viewBox="0 0 36 36" className="w-8 h-8 shrink-0" aria-hidden="true">
      <rect width="36" height="36" rx="10" fill="#81b64c" />
      <path
        d="M18 7.2c-2.3 0-4.1 1.7-4.1 3.9 0 1.3.6 2.5 1.6 3.2-2.2 1.1-3.3 3.4-2.8 5.8.2 1.2.9 2.2 1.8 2.9-2.7 1.2-4.6 3.7-5.1 6.4h17.2c-.5-2.7-2.4-5.2-5.1-6.4.9-.7 1.6-1.7 1.8-2.9.5-2.4-.6-4.7-2.8-5.8 1-.7 1.6-1.9 1.6-3.2 0-2.2-1.8-3.9-4.1-3.9z"
        fill="#192110"
      />
    </svg>
  );
}

function GoogleGlyph() {
  return (
    <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" aria-hidden="true">
      <path
        fill="#EA4335"
        d="M12 10.2v3.9h5.5c-.2 1.2-.9 2.3-2 3l3.2 2.5c1.9-1.7 3-4.3 3-7.4 0-.7-.1-1.4-.2-2H12z"
      />
      <path
        fill="#34A853"
        d="M12 21c2.7 0 5-1 6.7-2.6l-3.2-2.5c-.9.6-2.1 1-3.5 1-2.7 0-5-1.8-5.8-4.3H2.9v2.6C4.6 18.6 8 21 12 21z"
      />
      <path
        fill="#FBBC05"
        d="M6.2 12.6c-.2-.6-.3-1.3-.3-2s.1-1.4.3-2V6H2.9C2.3 7.3 2 8.8 2 10.6s.3 3.3.9 4.6l3.3-2.6z"
      />
      <path
        fill="#4285F4"
        d="M12 5.1c1.5 0 2.8.5 3.9 1.5l2.9-2.9C17 2 14.7 1 12 1 8 1 4.6 3.4 2.9 6.8l3.3 2.6C7 6.9 9.3 5.1 12 5.1z"
      />
    </svg>
  );
}

function FacebookGlyph() {
  return (
    <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" aria-hidden="true">
      <circle cx="12" cy="12" r="10" fill="#1877F2" />
      <path
        fill="#ffffff"
        d="M13.4 19v-6.2h2.1l.3-2.4h-2.4V8.8c0-.7.2-1.2 1.2-1.2h1.3V5.5c-.2 0-1-.1-1.9-.1-1.9 0-3.2 1.1-3.2 3.3v1.7H8.7v2.4h2.1V19h2.6z"
      />
    </svg>
  );
}

export function LoginGate({
  language,
  onChangeLanguage,
  isDark,
  onToggleTheme,
  isOnline,
  onSuccess,
}: LoginGateProps) {
  const isUz = language === 'uz';
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busyProvider, setBusyProvider] = useState<
    null | 'email' | 'google' | 'cloud' | 'facebook'
  >(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!isOnline) {
      setErrorMsg(
        isUz
          ? 'Internet aloqasi yo‘q. Quyidagi "Bot bilan oflayn o‘ynash" tugmasini bosing.'
          : 'You are currently offline. Use "Play Offline vs Bot" below.'
      );
      return;
    }

    const cleanEmail = email.trim();
    if (!cleanEmail.includes('@') || password.length < 6) {
      setErrorMsg(
        isUz
          ? 'To‘g‘ri email va kamida 6 belgili parol kiriting.'
          : 'Enter a valid email and a password of at least 6 characters.'
      );
      return;
    }

    setBusyProvider('email');
    try {
      if (authMode === 'signup') {
        const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
        const displayName = name.trim() || cleanEmail.split('@')[0];
        if (displayName) {
          await updateProfile(cred.user, { displayName });
        }
        sendEmailVerification(cred.user).catch(() => {});
        const profile = await syncFirebaseUserProfile(cred.user.uid, {
          displayName,
          email: cred.user.email,
          avatarUrl: cred.user.photoURL,
          provider: 'email',
          emailVerified: cred.user.emailVerified,
        });
        syncLeaderboardProfile(profile).catch(() => {});
        registerPlayerOnServer(profile).catch(() => {});
        onSuccess({ profile, needsOnboarding: true });
      } else {
        const cred = await signInWithEmailAndPassword(auth, cleanEmail, password);
        const profile = await syncFirebaseUserProfile(cred.user.uid, {
          displayName: cred.user.displayName || cleanEmail.split('@')[0],
          email: cred.user.email,
          avatarUrl: cred.user.photoURL,
          provider: 'email',
          emailVerified: cred.user.emailVerified,
        });
        syncLeaderboardProfile(profile).catch(() => {});
        registerPlayerOnServer(profile).catch(() => {});
        onSuccess({ profile, needsOnboarding: false });
      }
    } catch (err) {
      const code = (err as { code?: string })?.code ?? '';
      if (code === 'auth/operation-not-allowed') {
        // Fallback cleanly to server-side scrypt/HMAC email auth when Firebase Email/Password isn't enabled yet
        try {
          const endpoint =
            authMode === 'signup' ? '/api/auth/register' : '/api/auth/login';
          const resp = await fetch(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              email: cleanEmail,
              password,
              name: name.trim(),
            }),
          });
          const data = (await resp.json()) as {
            error?: string;
            token?: string;
            profile?: PlayerProfile;
          };
          if (!resp.ok || !data.profile || !data.token) {
            setErrorMsg(
              data.error ||
                (isUz
                  ? 'Email yoki parol noto‘g‘ri.'
                  : 'Invalid email or password.')
            );
            return;
          }
          onSuccess({
            profile: data.profile,
            bearerToken: data.token,
            needsOnboarding: authMode === 'signup',
          });
          return;
        } catch {
          setErrorMsg(
            isUz
              ? 'Server bilan bog‘lanib bo‘lmadi.'
              : 'Unable to reach authentication server.'
          );
          return;
        }
      }

      if (code === 'auth/invalid-credential' || code === 'auth/wrong-password') {
        setErrorMsg(
          isUz ? 'Email yoki parol noto‘g‘ri.' : 'Invalid email or password.'
        );
      } else if (code === 'auth/email-already-in-use') {
        setErrorMsg(
          isUz
            ? 'Bu email allaqachon ro‘yxatdan o‘tgan. Kirishni tanlang.'
            : 'This email is already registered. Please log in.'
        );
      } else {
        setErrorMsg(
          err instanceof Error
            ? err.message
            : isUz
            ? 'Kirishda xatolik yuz berdi.'
            : 'Authentication failed.'
        );
      }
    } finally {
      setBusyProvider(null);
    }
  };

  const handleOAuthPopup = async (providerKey: 'google' | 'cloud' | 'facebook') => {
    setErrorMsg(null);
    if (!isOnline) {
      setErrorMsg(
        isUz
          ? 'Oflayn rejimdasiz. Google/Cloud/Facebook kirish uchun internet kerak.'
          : 'You are offline. Network access is required for OAuth sign-in.'
      );
      return;
    }

    setBusyProvider(providerKey);
    const provider =
      providerKey === 'google'
        ? googleProvider
        : providerKey === 'cloud'
        ? cloudAppleProvider
        : facebookProvider;

    try {
      const cred = await signInWithPopup(auth, provider);
      const fallbackProfile: PlayerProfile = {
        uid: cred.user.uid,
        name: cred.user.displayName || cred.user.email?.split('@')[0] || 'Player',
        provider: providerKey,
        rating: 1500,
        country: 'UZ',
        countryName: 'Uzbekistan',
        avatarUrl:
          cred.user.photoURL || '/src/assets/images/avatar_challenger_1796818611891.jpg',
      };

      let profile: PlayerProfile = fallbackProfile;
      try {
        profile = await syncFirebaseUserProfile(cred.user.uid, {
          displayName: fallbackProfile.name,
          email: cred.user.email,
          avatarUrl: cred.user.photoURL,
          provider: providerKey,
          emailVerified: cred.user.emailVerified,
        });
      } catch {
        // Proceed with verified auth user profile; background sync retries on auth state change
      }

      syncLeaderboardProfile(profile).catch(() => {});
      registerPlayerOnServer(profile).catch(() => {});
      onSuccess({
        profile,
        needsOnboarding: !profile.onboardingCompleted,
      });
    } catch (err) {
      const code = (err as { code?: string })?.code ?? '';
      const host =
        typeof window !== 'undefined' ? window.location.hostname : '';
      if (code === 'auth/unauthorized-domain') {
        setErrorMsg(
          isUz
            ? `Bu domen (${host}) Firebase'da ruxsat berilgan domenlar ro‘yxatiga qo‘shilmagan. Firebase Console → Authentication → Settings → Authorized domains bo‘limiga "${host}" ni qo‘shing.`
            : `This domain (${host}) is not in Firebase Authorized Domains. Add "${host}" under Firebase Console → Authentication → Settings → Authorized domains.`
        );
      } else if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setErrorMsg(
          isUz
            ? 'Kirish oynasi yopildi. Qaytadan urinib ko‘ring.'
            : 'Sign-in window was closed before completing permission.'
        );
      } else if (code === 'auth/popup-blocked') {
        setErrorMsg(
          isUz
            ? 'Brauzer qalqib chiquvchi oynani blokladi. Brauzer sozlamalaridan pop-up oynalarga ruxsat bering va qayta bosing.'
            : 'Browser blocked the sign-in popup. Please allow popups and try again.'
        );
      } else if (code === 'auth/operation-not-allowed') {
        const providerLabel =
          providerKey === 'google'
            ? 'Google'
            : providerKey === 'cloud'
            ? 'Apple / Cloud'
            : 'Facebook';
        setErrorMsg(
          isUz
            ? `${providerLabel} provayderi Firebase Console (Authentication → Sign-in method) bo‘limida yoqilmagan.`
            : `${providerLabel} sign-in must be enabled in Firebase Console (Authentication → Sign-in method).`
        );
      } else if (code === 'auth/account-exists-with-different-credential') {
        setErrorMsg(
          isUz
            ? 'Bu email boshqa kirish usuli bilan ro‘yxatdan o‘tgan. Avval Email/Parol yoki o‘sha provayder bilan kiring.'
            : 'An account already exists with this email using a different sign-in method.'
        );
      } else if (code === 'auth/network-request-failed') {
        setErrorMsg(
          isUz
            ? 'Internet yoki Firebase serveri bilan aloqa uzildi. Qaytadan urinib ko‘ring.'
            : 'Network error while connecting to Firebase. Please try again.'
        );
      } else if (code === 'auth/internal-error' || code === 'auth/invalid-api-key') {
        setErrorMsg(
          isUz
            ? 'Firebase sozlamasida xatolik yuz berdi. Sahifani yangilab qayta urinib ko‘ring yoki Email/Parol bilan kiring.'
            : 'Firebase sign-in encountered a configuration error. Refresh and try again, or use Email/Password.'
        );
      } else {
        setErrorMsg(
          err instanceof Error && !err.message.trim().startsWith('{')
            ? err.message
            : isUz
            ? 'Google orqali kirishda xatolik yuz berdi. Qaytadan urinib ko‘ring.'
            : 'Unable to complete provider sign-in. Please try again.'
        );
      }
    } finally {
      setBusyProvider(null);
    }
  };

  return (
    <div className="relative min-h-screen w-full flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
      {/* Live animated chess match video background */}
      <ChessVideoBackdrop />

      {/* Top corner Language & Theme controls */}
      <div className="fixed top-4 right-4 z-20 flex items-center gap-2">
        <button
          type="button"
          onClick={() => onChangeLanguage(isUz ? 'en' : 'uz')}
          className="px-3 py-1.5 rounded-xl bg-black/45 hover:bg-black/65 text-white border border-white/20 backdrop-blur-md text-xs font-semibold cursor-pointer"
        >
          {isUz ? 'UZ / EN' : 'EN / UZ'}
        </button>
        <button
          type="button"
          onClick={onToggleTheme}
          className="p-2 rounded-xl bg-black/45 hover:bg-black/65 text-white border border-white/20 backdrop-blur-md cursor-pointer"
          aria-label="Toggle color theme"
        >
          {isDark ? <Sun className="w-4 h-4 text-[#eab308]" /> : <Moon className="w-4 h-4" />}
        </button>
      </div>

      {/* Centered iOS 26 Liquid Glass Login Card */}
      <div className="relative z-10 w-full max-w-[430px] ios-glass rounded-3xl p-6 sm:p-7 space-y-5 shadow-2xl">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <ChessEmblem />
            <div>
              <h1 className="font-display text-xl font-bold tracking-tight">CrownBoard</h1>
              <p className="text-xs text-[#4b504a] dark:text-[#a6ada5]">
                {isUz
                  ? 'Platformaga kirish · Shaxmat arenasi'
                  : 'Sign in to enter the chess arena'}
              </p>
            </div>
          </div>

          {!isOnline && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#f59e0b]/20 border border-[#f59e0b]/40 text-[#b45309] dark:text-[#fcd34d] text-[11px] font-semibold">
              <WifiOff className="w-3 h-3" />
              <span>{isUz ? 'Oflayn' : 'Offline'}</span>
            </span>
          )}
        </div>

        {/* Mode Switcher */}
        <div className="grid grid-cols-2 p-1 rounded-xl ios-glass-subtle">
          <button
            type="button"
            onClick={() => {
              setAuthMode('login');
              setErrorMsg(null);
            }}
            className={`py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
              authMode === 'login'
                ? 'bg-[#81b64c] text-[#141a0d] shadow-sm'
                : 'text-[#444843] dark:text-[#b4bab3]'
            }`}
          >
            {isUz ? 'Kirish' : 'Log In'}
          </button>
          <button
            type="button"
            onClick={() => {
              setAuthMode('signup');
              setErrorMsg(null);
            }}
            className={`py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
              authMode === 'signup'
                ? 'bg-[#81b64c] text-[#141a0d] shadow-sm'
                : 'text-[#444843] dark:text-[#b4bab3]'
            }`}
          >
            {isUz ? "Ro'yxatdan o'tish" : 'Create Account'}
          </button>
        </div>

        <form onSubmit={handleEmailSubmit} className="space-y-3">
          {authMode === 'signup' && (
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wide text-[#4e534d] dark:text-[#a4aba3] mb-1">
                {isUz ? 'Ismingiz' : 'Player Name'}
              </label>
              <div className="relative">
                <User className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#6b706a]" />
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={isUz ? 'Masalan: Sardor' : 'e.g. Daniel Chen'}
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl ios-glass-subtle text-sm outline-none focus:border-[#81b64c]"
                />
              </div>
            </div>
          )}

          {/* Email field */}
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wide text-[#4e534d] dark:text-[#a4aba3] mb-1">
              {isUz ? 'Email manzilingiz' : 'Email'}
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#6b706a]" />
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full pl-9 pr-3 py-2.5 rounded-xl ios-glass-subtle text-sm outline-none focus:border-[#81b64c]"
              />
            </div>
          </div>

          {/* Password field directly below Email */}
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wide text-[#4e534d] dark:text-[#a4aba3] mb-1">
              {isUz ? 'Parol' : 'Password'}
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#6b706a]" />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                minLength={6}
                autoComplete={authMode === 'signup' ? 'new-password' : 'current-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-9 pr-10 py-2.5 rounded-xl ios-glass-subtle text-sm outline-none focus:border-[#81b64c]"
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#6b706a] hover:text-[#161816] dark:hover:text-white cursor-pointer"
                aria-label="Toggle password visibility"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {errorMsg && (
            <div className="p-3 rounded-xl bg-[#dc2626]/14 border border-[#dc2626]/35 text-xs text-[#991b1b] dark:text-[#fca5a5] leading-relaxed">
              {errorMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={busyProvider !== null}
            className="w-full py-2.5 rounded-xl bg-[#81b64c] hover:bg-[#95c75f] disabled:opacity-60 text-[#141a0d] text-sm font-bold transition-colors cursor-pointer shadow-sm"
          >
            {busyProvider === 'email'
              ? isUz
                ? 'Tekshirilmoqda...'
                : 'Signing in...'
              : authMode === 'signup'
              ? isUz
                ? "Ro'yxatdan o'tish va kirish"
                : 'Create Account'
              : isUz
              ? 'Email bilan kirish'
              : 'Sign In with Email'}
          </button>
        </form>

        {/* Divider */}
        <div className="flex items-center gap-3">
          <div className="h-px flex-1 bg-black/10 dark:bg-white/12" />
          <span className="text-[11px] font-semibold text-[#5e625d] dark:text-[#9ea49e]">
            {isUz ? 'yoki tezkor kirish' : 'or continue with'}
          </span>
          <div className="h-px flex-1 bg-black/10 dark:bg-white/12" />
        </div>

        {/* 3 Provider Options: Google, Cloud, Facebook */}
        <div className="grid grid-cols-3 gap-2.5">
          <button
            type="button"
            disabled={busyProvider !== null}
            onClick={() => handleOAuthPopup('google')}
            className="flex flex-col items-center justify-center gap-1.5 py-2.5 px-2 rounded-2xl ios-glass-subtle hover:bg-white/75 dark:hover:bg-white/[0.14] border border-black/10 dark:border-white/15 transition-colors cursor-pointer disabled:opacity-60"
            title={isUz ? 'Google orqali ruxsat bilan kirish' : 'Sign in with Google'}
          >
            <GoogleGlyph />
            <span className="text-xs font-semibold">
              {busyProvider === 'google' ? '...' : 'Google'}
            </span>
          </button>

          <button
            type="button"
            disabled={busyProvider !== null}
            onClick={() => handleOAuthPopup('cloud')}
            className="flex flex-col items-center justify-center gap-1.5 py-2.5 px-2 rounded-2xl ios-glass-subtle hover:bg-white/75 dark:hover:bg-white/[0.14] border border-black/10 dark:border-white/15 transition-colors cursor-pointer disabled:opacity-60"
            title={isUz ? 'Cloud (Apple/iCloud) orqali kirish' : 'Sign in with Cloud'}
          >
            <Cloud className="w-4 h-4 text-[#0284c7] dark:text-[#38bdf8]" />
            <span className="text-xs font-semibold">
              {busyProvider === 'cloud' ? '...' : 'Cloud'}
            </span>
          </button>

          <button
            type="button"
            disabled={busyProvider !== null}
            onClick={() => handleOAuthPopup('facebook')}
            className="flex flex-col items-center justify-center gap-1.5 py-2.5 px-2 rounded-2xl ios-glass-subtle hover:bg-white/75 dark:hover:bg-white/[0.14] border border-black/10 dark:border-white/15 transition-colors cursor-pointer disabled:opacity-60"
            title={isUz ? 'Facebook orqali kirish' : 'Sign in with Facebook'}
          >
            <FacebookGlyph />
            <span className="text-xs font-semibold">
              {busyProvider === 'facebook' ? '...' : 'Facebook'}
            </span>
          </button>
        </div>

        {/* Offline Bot Play Button */}
        <div className="pt-1 border-t border-black/[0.08] dark:border-white/[0.10]">
          <button
            type="button"
            onClick={() =>
              onSuccess({
                profile: {
                  name: isUz ? 'Oflayn O‘yinchi' : 'Offline Player',
                  rating: 1400,
                  country: 'UZ',
                  countryName: 'Uzbekistan',
                  avatarUrl: '/src/assets/images/avatar_challenger_1796818611891.jpg',
                },
                offlineBotOnly: true,
              })
            }
            className={`w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
              !isOnline
                ? 'bg-[#f59e0b] hover:bg-[#fbbf24] text-[#141a0d] font-bold'
                : 'ios-glass-subtle hover:bg-white/65 dark:hover:bg-white/[0.12]'
            }`}
          >
            <Bot className="w-4 h-4 text-[#4e7a24] dark:text-[#81b64c]" />
            <span>
              {isUz
                ? 'Internet yo‘qmi? Bot bilan oflayn o‘ynash'
                : 'Play Offline vs Bot'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}

import { initializeApp } from 'firebase/app';
import {
  FacebookAuthProvider,
  GoogleAuthProvider,
  OAuthProvider,
  createUserWithEmailAndPassword,
  getAuth,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import type {
  DirectMessageItem,
  LeaderboardEntry,
  PlayerProfile,
  RegisteredPlayerItem,
  SavedGameRecord,
} from './types/chess';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export const facebookProvider = new FacebookAuthProvider();
export const cloudAppleProvider = new OAuthProvider('apple.com');

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
testConnection();

const inFlightProfileSyncs = new Map<string, Promise<PlayerProfile>>();
const inFlightLeaderboardSyncs = new Map<string, Promise<void>>();

export async function syncFirebaseUserProfile(
  uid: string,
  opts: {
    displayName: string;
    email?: string | null;
    avatarUrl?: string | null;
    provider: 'google' | 'email' | 'cloud' | 'facebook';
    emailVerified?: boolean;
  }
): Promise<PlayerProfile> {
  const existingPromise = inFlightProfileSyncs.get(uid);
  if (existingPromise) {
    return existingPromise;
  }

  const task = (async (): Promise<PlayerProfile> => {
    const fallbackAvatar = '/src/assets/images/avatar_challenger_1796818611891.jpg';
    const profilePath = `users/${uid}`;
    const privatePath = `users/${uid}/private/info`;

    let existingRating = 1500;
    let existingCountry: PlayerProfile['country'] = 'UZ';
    let existingCountryName = 'Uzbekistan';
    let existingName = (opts.displayName || '').trim().slice(0, 60) || 'Player';
    let existingNickname: string | undefined;
    let existingAge: number | undefined;
    let existingReferral: string | undefined;
    let existingOnboarded = false;
    let existingIsPremium = false;
    let existingPremiumPlan: 'monthly' | 'yearly' | undefined;

    if (opts.emailVerified) {
      try {
        const snap = await getDoc(doc(db, 'users', uid));
        if (snap.exists()) {
          const d = snap.data();
          if (typeof d.displayName === 'string' && d.displayName.trim()) {
            existingName = d.displayName.trim().slice(0, 60);
          }
          if (typeof d.rating === 'number') existingRating = Math.min(3500, Math.max(100, Math.round(d.rating)));
          if (typeof d.country === 'string') existingCountry = d.country as PlayerProfile['country'];
          if (typeof d.countryName === 'string' && d.countryName.trim().length >= 2) {
            existingCountryName = d.countryName.trim().slice(0, 60);
          }
          if (typeof d.nickname === 'string' && d.nickname.trim()) existingNickname = d.nickname;
          if (typeof d.age === 'number') existingAge = d.age;
          if (typeof d.referralSource === 'string') existingReferral = d.referralSource;
          if (typeof d.onboardingCompleted === 'boolean') {
            existingOnboarded = d.onboardingCompleted;
          }
          if (typeof d.isPremium === 'boolean') existingIsPremium = d.isPremium;
          if (d.premiumPlan === 'monthly' || d.premiumPlan === 'yearly') {
            existingPremiumPlan = d.premiumPlan;
          }
        } else {
          await setDoc(doc(db, 'users', uid), {
            uid,
            displayName: existingName.trim().slice(0, 60) || 'Player',
            rating: existingRating,
            country: existingCountry,
            countryName: existingCountryName,
            avatarUrl: (opts.avatarUrl || fallbackAvatar).slice(0, 500),
            provider: opts.provider,
            onboardingCompleted: false,
            isPremium: false,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });

          const cleanEmail = (opts.email || '').trim().slice(0, 200);
          if (cleanEmail.length >= 3) {
            try {
              const privSnap = await getDoc(doc(db, 'users', uid, 'private', 'info'));
              if (!privSnap.exists()) {
                await setDoc(doc(db, 'users', uid, 'private', 'info'), {
                  uid,
                  email: cleanEmail,
                  createdAt: serverTimestamp(),
                  updatedAt: serverTimestamp(),
                });
              }
            } catch (err) {
              handleFirestoreError(err, OperationType.WRITE, privatePath);
            }
          }
        }
      } catch (err) {
        if (err instanceof Error && err.message.includes('permission')) {
          handleFirestoreError(err, OperationType.WRITE, profilePath);
        }
      }
    }

    return {
      uid,
      name: existingNickname || existingName,
      nickname: existingNickname,
      age: existingAge,
      referralSource: existingReferral,
      onboardingCompleted: existingOnboarded,
      provider: opts.provider,
      rating: existingRating,
      country: existingCountry,
      countryName: existingCountryName,
      avatarUrl: opts.avatarUrl || fallbackAvatar,
      isPremium: existingIsPremium,
      premiumPlan: existingPremiumPlan,
    };
  })();

  inFlightProfileSyncs.set(uid, task);
  try {
    return await task;
  } finally {
    inFlightProfileSyncs.delete(uid);
  }
}

export async function saveOnboardingProfile(data: {
  nickname: string;
  age: number;
  referralSource: string;
}): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return;

  const cleanNickname = data.nickname.trim().slice(0, 40) || 'Player';
  const cleanAge = Math.min(120, Math.max(5, Math.round(data.age)));
  const cleanReferral = data.referralSource.trim().slice(0, 60);
  const profilePath = `users/${user.uid}`;

  try {
    await setDoc(
      doc(db, 'users', user.uid),
      {
        displayName: cleanNickname.slice(0, 60),
        nickname: cleanNickname,
        age: cleanAge,
        referralSource: cleanReferral,
        onboardingCompleted: true,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  } catch (err) {
    if (err instanceof Error && err.message.includes('permission')) {
      handleFirestoreError(err, OperationType.UPDATE, profilePath);
    }
  }
}

export async function savePremiumMembership(plan: 'monthly' | 'yearly'): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return;
  const profilePath = `users/${user.uid}`;

  try {
    await setDoc(
      doc(db, 'users', user.uid),
      {
        isPremium: true,
        premiumPlan: plan,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  } catch (err) {
    if (err instanceof Error && err.message.includes('permission')) {
      handleFirestoreError(err, OperationType.UPDATE, profilePath);
    }
  }
}

export async function syncLeaderboardProfile(profile: PlayerProfile): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return;

  const existingTask = inFlightLeaderboardSyncs.get(user.uid);
  if (existingTask) {
    return existingTask;
  }

  const task = (async () => {
    const rapid = Math.min(3500, Math.max(100, Math.round(profile.rating || 1500)));
    const blitz = Math.min(3500, Math.max(100, rapid - 120));
    const bullet = Math.min(3500, Math.max(100, rapid - 210));
    const cleanName = (profile.nickname || profile.name || 'Player').trim().slice(0, 60) || 'Player';
    const rawCountry = (profile.country || 'UZ').trim().slice(0, 4);
    const cleanCountry = rawCountry.length >= 2 ? rawCountry : 'UZ';
    const rawCountryName = (profile.countryName || 'Uzbekistan').trim().slice(0, 60);
    const cleanCountryName = rawCountryName.length >= 2 ? rawCountryName : 'Uzbekistan';
    const cleanAvatarUrl = (
      profile.avatarUrl || '/src/assets/images/avatar_challenger_1796818611891.jpg'
    ).slice(0, 500);
    const lbRef = doc(db, 'leaderboard', user.uid);
    const lbPath = `leaderboard/${user.uid}`;

    let existingSnap;
    try {
      existingSnap = await getDoc(lbRef);
    } catch (err) {
      if (err instanceof Error && err.message.includes('permission')) {
        handleFirestoreError(err, OperationType.GET, lbPath);
      }
      return;
    }

    const existingData = existingSnap.exists() ? existingSnap.data() : null;
    const rawWins = existingData && typeof existingData.wins === 'number' ? existingData.wins : 12;
    const cleanWins = Math.min(100000, Math.max(0, Math.round(rawWins)));

    const basePayload = {
      uid: user.uid,
      name: cleanName,
      rating: rapid,
      blitzRating: blitz,
      bulletRating: bullet,
      wins: cleanWins,
      country: cleanCountry,
      countryName: cleanCountryName,
      avatarUrl: cleanAvatarUrl,
      isPremium: Boolean(profile.isPremium),
      isPublic: true,
      updatedAt: serverTimestamp(),
    };

    try {
      if (existingSnap.exists()) {
        await setDoc(lbRef, basePayload, { merge: true });
      } else {
        await setDoc(lbRef, {
          ...basePayload,
          createdAt: serverTimestamp(),
        });
      }
    } catch (err) {
      if (err instanceof Error && err.message.includes('permission')) {
        handleFirestoreError(
          err,
          existingSnap.exists() ? OperationType.UPDATE : OperationType.CREATE,
          lbPath
        );
      }
    }
  })();

  inFlightLeaderboardSyncs.set(user.uid, task);
  try {
    await task;
  } finally {
    inFlightLeaderboardSyncs.delete(user.uid);
  }
}

export async function registerPlayerOnServer(profile: PlayerProfile): Promise<void> {
  if (!profile.uid) return;
  try {
    await fetch('/api/players/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        uid: profile.uid,
        name: profile.nickname || profile.name || 'Player',
        title: profile.title,
        rating: profile.rating || 1500,
        country: profile.country || 'UZ',
        countryName: profile.countryName || 'Uzbekistan',
        avatarUrl:
          profile.avatarUrl || '/src/assets/images/avatar_challenger_1796818611891.jpg',
        isPremium: Boolean(profile.isPremium),
        provider: profile.provider || 'google',
      }),
    });
  } catch {
    // Offline or server temporarily unreachable
  }
}

export async function fetchRegisteredPlayers(): Promise<RegisteredPlayerItem[]> {
  if (!auth.currentUser) return [];
  try {
    const q = query(
      collection(db, 'leaderboard'),
      where('isPublic', '==', true),
      orderBy('rating', 'desc'),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      const updatedMs =
        data.updatedAt && typeof data.updatedAt.toMillis === 'function'
          ? data.updatedAt.toMillis()
          : Date.now();
      return {
        uid: String(data.uid || d.id),
        name: String(data.name || 'Player'),
        rating: Number(data.rating) || 1500,
        country: (data.country as RegisteredPlayerItem['country']) || 'UZ',
        countryName: String(data.countryName || 'Uzbekistan'),
        avatarUrl: String(
          data.avatarUrl || '/src/assets/images/avatar_challenger_1796818611891.jpg'
        ),
        isPremium: Boolean(data.isPremium),
        status: 'offline',
        lastSeenAt: updatedMs,
        isRegistered: true,
      };
    });
  } catch {
    return [];
  }
}

export async function fetchFirestoreLeaderboard(): Promise<LeaderboardEntry[]> {
  if (!auth.currentUser) return [];
  try {
    const q = query(
      collection(db, 'leaderboard'),
      where('isPublic', '==', true),
      orderBy('rating', 'desc'),
      limit(25)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        uid: String(data.uid || d.id),
        name: String(data.name || 'Player'),
        rating: Number(data.rating) || 1500,
        blitzRating: Number(data.blitzRating) || 1380,
        bulletRating: Number(data.bulletRating) || 1290,
        wins: Number(data.wins) || 0,
        country: (data.country as LeaderboardEntry['country']) || 'UZ',
        countryName: String(data.countryName || 'Uzbekistan'),
        avatarUrl: String(
          data.avatarUrl || '/src/assets/images/avatar_challenger_1796818611891.jpg'
        ),
        isPremium: Boolean(data.isPremium),
      };
    });
  } catch {
    return [];
  }
}

export async function fetchFirestoreMessages(): Promise<DirectMessageItem[]> {
  const user = auth.currentUser;
  if (!user) return [];
  try {
    const clubQ = query(
      collection(db, 'messages'),
      where('recipientId', '==', 'club'),
      orderBy('createdAt', 'desc'),
      limit(30)
    );
    const inboxQ = query(
      collection(db, 'messages'),
      where('recipientId', '==', user.uid),
      orderBy('createdAt', 'desc'),
      limit(20)
    );
    const sentQ = query(
      collection(db, 'messages'),
      where('senderId', '==', user.uid),
      orderBy('createdAt', 'desc'),
      limit(20)
    );
    const [clubSnap, inboxSnap, sentSnap] = await Promise.all([
      getDocs(clubQ),
      getDocs(inboxQ),
      getDocs(sentQ),
    ]);
    const map = new Map<string, DirectMessageItem>();
    for (const s of [clubSnap, inboxSnap, sentSnap]) {
      for (const d of s.docs) {
        const data = d.data();
        const ts =
          data.createdAt && typeof data.createdAt.toDate === 'function'
            ? data.createdAt.toDate().toISOString()
            : new Date().toISOString();
        map.set(d.id, {
          id: String(data.id || d.id),
          senderId: String(data.senderId || ''),
          senderName: String(data.senderName || 'Player'),
          senderAvatar: typeof data.senderAvatar === 'string' ? data.senderAvatar : undefined,
          recipientId: String(data.recipientId || 'club'),
          recipientName: String(data.recipientName || 'Chess Lounge'),
          text: String(data.text || ''),
          createdAt: ts,
        });
      }
    }
    return Array.from(map.values()).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  } catch {
    return [];
  }
}

export async function sendFirestoreMessage(params: {
  senderName: string;
  senderAvatar?: string;
  recipientId: string;
  recipientName: string;
  text: string;
}): Promise<DirectMessageItem | null> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return null;

  const cleanText = params.text.trim().slice(0, 400);
  if (!cleanText) return null;

  const msgId = `msg_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const cleanRecipientId = params.recipientId.replace(/[^a-zA-Z0-9_\-]/g, '') || 'club';

  try {
    await setDoc(doc(db, 'messages', msgId), {
      id: msgId,
      senderId: user.uid,
      senderName: params.senderName.trim().slice(0, 60) || 'Player',
      senderAvatar: (
        params.senderAvatar || '/src/assets/images/avatar_challenger_1796818611891.jpg'
      ).slice(0, 500),
      recipientId: cleanRecipientId.slice(0, 128),
      recipientName: params.recipientName.trim().slice(0, 60) || 'Chess Lounge',
      text: cleanText,
      createdAt: serverTimestamp(),
    });
    return {
      id: msgId,
      senderId: user.uid,
      senderName: params.senderName.trim().slice(0, 60) || 'Player',
      senderAvatar: params.senderAvatar,
      recipientId: cleanRecipientId,
      recipientName: params.recipientName,
      text: cleanText,
      createdAt: new Date().toISOString(),
    };
  } catch (err) {
    if (err instanceof Error && err.message.includes('permission')) {
      handleFirestoreError(err, OperationType.CREATE, `messages/${msgId}`);
    }
    return null;
  }
}

export async function savePlayerRating(rating: number): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return;
  const cleanRating = Math.min(3500, Math.max(100, Math.round(rating)));
  const profilePath = `users/${user.uid}`;
  try {
    await setDoc(
      doc(db, 'users', user.uid),
      {
        rating: cleanRating,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  } catch (err) {
    if (err instanceof Error && err.message.includes('permission')) {
      handleFirestoreError(err, OperationType.UPDATE, profilePath);
    }
  }
}

export async function saveSavedGame(game: Omit<SavedGameRecord, 'userId' | 'createdAt'>): Promise<SavedGameRecord | null> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return null;

  const cleanId = game.id.replace(/[^a-zA-Z0-9_\-]/g, '').slice(0, 80) || `g_${Date.now()}`;
  const path = `users/${user.uid}/games/${cleanId}`;
  const cleanOpponent = (game.opponentName.trim() || 'Opponent').slice(0, 60);
  const cleanOppRating = Math.min(3500, Math.max(100, Math.round(game.opponentRating || 1200)));
  const cleanReason = (game.reason.trim() || 'checkmate').slice(0, 32);
  const cleanOpening = (game.opening.trim() || 'Standard Opening').slice(0, 80);
  const cleanMoveCount = Math.min(1000, Math.max(0, Math.round(game.moveCount || 0)));
  const cleanEloDelta = Math.min(200, Math.max(-200, Math.round(game.eloDelta || 0)));
  const cleanPgn = (game.pgn || '').slice(0, 4000);

  try {
    await setDoc(doc(db, 'users', user.uid, 'games', cleanId), {
      id: cleanId,
      userId: user.uid,
      opponentName: cleanOpponent,
      opponentRating: cleanOppRating,
      playerColor: game.playerColor === 'b' ? 'b' : 'w',
      result: game.result === 'win' || game.result === 'loss' ? game.result : 'draw',
      reason: cleanReason,
      opening: cleanOpening,
      timeControlId: game.timeControlId,
      mode: game.mode,
      moveCount: cleanMoveCount,
      eloDelta: cleanEloDelta,
      pgn: cleanPgn,
      createdAt: serverTimestamp(),
    });
    return {
      ...game,
      id: cleanId,
      userId: user.uid,
      opponentName: cleanOpponent,
      opponentRating: cleanOppRating,
      reason: cleanReason,
      opening: cleanOpening,
      moveCount: cleanMoveCount,
      eloDelta: cleanEloDelta,
      pgn: cleanPgn,
      createdAt: new Date().toISOString(),
    };
  } catch (err) {
    if (err instanceof Error && err.message.includes('permission')) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
    return null;
  }
}

export async function fetchSavedGames(): Promise<SavedGameRecord[]> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return [];
  const colPath = `users/${user.uid}/games`;
  try {
    const q = query(
      collection(db, 'users', user.uid, 'games'),
      where('userId', '==', user.uid),
      orderBy('createdAt', 'desc'),
      limit(30)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      const ts =
        data.createdAt && typeof data.createdAt.toDate === 'function'
          ? data.createdAt.toDate().toISOString()
          : new Date().toISOString();
      return {
        id: String(data.id || d.id),
        userId: String(data.userId || user.uid),
        opponentName: String(data.opponentName || 'Opponent'),
        opponentRating: Number(data.opponentRating) || 1200,
        playerColor: data.playerColor === 'b' ? 'b' : 'w',
        result:
          data.result === 'win' || data.result === 'loss' || data.result === 'draw'
            ? data.result
            : 'draw',
        reason: String(data.reason || 'finished'),
        opening: String(data.opening || 'Standard Opening'),
        timeControlId: (data.timeControlId as SavedGameRecord['timeControlId']) || 'rapid_10',
        mode: (data.mode as SavedGameRecord['mode']) || 'bot',
        moveCount: Number(data.moveCount) || 0,
        eloDelta: Number(data.eloDelta) || 0,
        pgn: String(data.pgn || ''),
        createdAt: ts,
      };
    });
  } catch (err) {
    if (err instanceof Error && err.message.includes('permission')) {
      handleFirestoreError(err, OperationType.LIST, colPath);
    }
    return [];
  }
}

export async function deleteSavedGame(gameId: string): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return;
  const cleanId = gameId.replace(/[^a-zA-Z0-9_\-]/g, '').slice(0, 80);
  if (!cleanId) return;
  const path = `users/${user.uid}/games/${cleanId}`;
  try {
    await deleteDoc(doc(db, 'users', user.uid, 'games', cleanId));
  } catch (err) {
    if (err instanceof Error && err.message.includes('permission')) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  }
}

export {
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendEmailVerification,
  updateProfile,
  signOut,
};

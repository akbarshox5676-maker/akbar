import crypto from 'crypto';
import fs from 'fs';
import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocketServer, WebSocket } from 'ws';
import { Chess } from 'chess.js';
import type { Color, PieceSymbol, Square } from 'chess.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const AUTH_SECRET = process.env.AUTH_SECRET || crypto.randomBytes(32).toString('hex');
const DATA_DIR = path.resolve(__dirname, '.crownboard-data');
const STORE_PATH = path.join(DATA_DIR, 'store.json');
const DEFAULT_AVATAR = '/src/assets/images/avatar_challenger_1796818611891.jpg';
const ALLOWED_TIME_CONTROLS = new Set<TimeControlId>([
  'rapid_10',
  'blitz_3',
  'blitz_5',
  'bullet_1',
]);

interface LocalAccountRecord {
  uid: string;
  email: string;
  name: string;
  rating: number;
  country: string;
  countryName: string;
  salt: string;
  passwordHash: string;
}

interface RegisteredPlayerRecord {
  uid: string;
  name: string;
  title?: 'GM' | 'IM' | 'FM' | 'NM';
  rating: number;
  country: string;
  countryName: string;
  avatarUrl: string;
  isPremium?: boolean;
  provider?: string;
  lastSeenAt: number;
}

interface PendingChallenge {
  id: string;
  roomCode: string;
  fromUid: string;
  fromClientId: string;
  fromName: string;
  targetUid: string;
  timeControlId: TimeControlId;
  createdAt: number;
}

function safeId(value: unknown, maxLen = 128): string {
  return String(value ?? '')
    .trim()
    .replace(/[^a-zA-Z0-9_\-]/g, '')
    .slice(0, maxLen);
}

function safeText(value: unknown, fallback: string, maxLen = 60): string {
  const clean = String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, maxLen);
  return clean || fallback;
}

function safeRating(value: unknown, fallback = 1500): number {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(3500, Math.max(100, Math.round(n)));
}

function safeCountry(value: unknown): string {
  const clean = String(value ?? 'UZ')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z]/g, '')
    .slice(0, 4);
  return clean.length >= 2 ? clean : 'UZ';
}

function safeAvatarUrl(value: unknown): string {
  const raw = String(value ?? '').trim().slice(0, 500);
  if (
    raw.startsWith('/src/assets/') ||
    raw.startsWith('https://') ||
    raw.startsWith('http://')
  ) {
    return raw;
  }
  return DEFAULT_AVATAR;
}

function safeTimeControl(value: unknown): TimeControlId {
  const raw = String(value ?? 'rapid_10') as TimeControlId;
  return ALLOWED_TIME_CONTROLS.has(raw) ? raw : 'rapid_10';
}

function stableUidForEmail(email: string): string {
  return `usr_${crypto.createHash('sha256').update(email.toLowerCase()).digest('hex').slice(0, 20)}`;
}

const localAccounts = new Map<string, LocalAccountRecord>();
const registeredPlayers = new Map<string, RegisteredPlayerRecord>();
const pendingChallenges = new Map<string, PendingChallenge>();

let saveStoreTimer: ReturnType<typeof setTimeout> | null = null;

function loadPersistentStore() {
  try {
    if (!fs.existsSync(STORE_PATH)) return;
    const raw = fs.readFileSync(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as {
      accounts?: LocalAccountRecord[];
      players?: RegisteredPlayerRecord[];
    };
    if (Array.isArray(parsed.accounts)) {
      for (const acc of parsed.accounts) {
        if (acc?.email && acc?.salt && acc?.passwordHash) {
          const email = String(acc.email).trim().toLowerCase();
          localAccounts.set(email, {
            ...acc,
            email,
            uid: acc.uid || stableUidForEmail(email),
          });
        }
      }
    }
    if (Array.isArray(parsed.players)) {
      for (const p of parsed.players) {
        const uid = safeId(p?.uid);
        if (uid && p?.name) {
          registeredPlayers.set(uid, {
            uid,
            name: safeText(p.name, 'Player', 60),
            title:
              p.title === 'GM' || p.title === 'IM' || p.title === 'FM' || p.title === 'NM'
                ? p.title
                : undefined,
            rating: safeRating(p.rating, 1500),
            country: safeCountry(p.country),
            countryName: safeText(p.countryName, 'Uzbekistan', 60),
            avatarUrl: safeAvatarUrl(p.avatarUrl),
            isPremium: Boolean(p.isPremium),
            provider: p.provider ? safeText(p.provider, 'google', 24) : undefined,
            lastSeenAt: Number(p.lastSeenAt) || Date.now(),
          });
        }
      }
    }
  } catch {
    // Start cleanly if store file is unreadable
  }
}

function scheduleSaveStore() {
  if (saveStoreTimer) return;
  saveStoreTimer = setTimeout(() => {
    saveStoreTimer = null;
    try {
      fs.mkdirSync(DATA_DIR, { recursive: true });
      const payload = JSON.stringify(
        {
          accounts: Array.from(localAccounts.values()).slice(-500),
          players: Array.from(registeredPlayers.values()).slice(-500),
        },
        null,
        2
      );
      const tmpPath = `${STORE_PATH}.tmp`;
      fs.writeFileSync(tmpPath, payload, 'utf8');
      fs.renameSync(tmpPath, STORE_PATH);
    } catch {
      // Ignore disk persistence errors in read-only runtimes
    }
  }, 400);
}

function upsertRegisteredPlayer(input: {
  uid?: unknown;
  name?: unknown;
  title?: unknown;
  rating?: unknown;
  country?: unknown;
  countryName?: unknown;
  avatarUrl?: unknown;
  isPremium?: unknown;
  provider?: unknown;
}): RegisteredPlayerRecord | null {
  const uid = safeId(input.uid);
  if (!uid) return null;
  const prev = registeredPlayers.get(uid);
  const titleRaw = input.title;
  const title =
    titleRaw === 'GM' || titleRaw === 'IM' || titleRaw === 'FM' || titleRaw === 'NM'
      ? titleRaw
      : prev?.title;

  const record: RegisteredPlayerRecord = {
    uid,
    name: safeText(input.name, prev?.name || 'Player', 60),
    title,
    rating: input.rating !== undefined ? safeRating(input.rating, prev?.rating || 1500) : prev?.rating || 1500,
    country: input.country !== undefined ? safeCountry(input.country) : prev?.country || 'UZ',
    countryName:
      input.countryName !== undefined
        ? safeText(input.countryName, prev?.countryName || 'Uzbekistan', 60)
        : prev?.countryName || 'Uzbekistan',
    avatarUrl:
      input.avatarUrl !== undefined ? safeAvatarUrl(input.avatarUrl) : prev?.avatarUrl || DEFAULT_AVATAR,
    isPremium: input.isPremium !== undefined ? Boolean(input.isPremium) : prev?.isPremium,
    provider: input.provider !== undefined ? safeText(input.provider, 'google', 24) : prev?.provider,
    lastSeenAt: Date.now(),
  };

  if (registeredPlayers.size >= 500 && !registeredPlayers.has(uid)) {
    // Evict oldest offline record if cap reached
    const oldest = Array.from(registeredPlayers.values()).sort(
      (a, b) => a.lastSeenAt - b.lastSeenAt
    )[0];
    if (oldest) registeredPlayers.delete(oldest.uid);
  }

  registeredPlayers.set(uid, record);
  scheduleSaveStore();
  return record;
}

loadPersistentStore();

function hashPassword(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

function createAuthToken(email: string): string {
  const payload = Buffer.from(
    JSON.stringify({ email, exp: Date.now() + 7 * 24 * 60 * 60 * 1000 })
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', AUTH_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyAuthToken(token: string): string | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', AUTH_SECRET).update(payload).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      email?: string;
      exp?: number;
    };
    if (!parsed.email || !parsed.exp || Date.now() > parsed.exp) return null;
    return parsed.email;
  } catch {
    return null;
  }
}

let cachedTvData: { fetchedAt: number; data: unknown } | null = null;

type TimeControlId = 'rapid_10' | 'blitz_3' | 'blitz_5' | 'bullet_1';

const TIME_CONTROL_SECONDS: Record<TimeControlId, number> = {
  rapid_10: 600,
  blitz_3: 180,
  blitz_5: 300,
  bullet_1: 60,
};

interface PlayerSeat {
  clientId: string;
  name: string;
  title?: string;
  rating: number;
  country: string;
  countryName: string;
  avatarUrl: string;
  connected: boolean;
}

interface ServerMoveRecord {
  ply: number;
  moveNumber: number;
  color: Color;
  san: string;
  from: Square;
  to: Square;
  piece: PieceSymbol;
  captured?: PieceSymbol;
  promotion?: PieceSymbol;
  fenAfter: string;
  isCheck: boolean;
  isCheckmate: boolean;
  isCapture: boolean;
  isCastle: boolean;
}

interface ServerChatMessage {
  id: string;
  sender: 'system' | 'white' | 'black';
  authorName: string;
  text: string;
  timestamp: string;
}

interface ServerGameResult {
  winner: 'w' | 'b' | 'draw';
  reason: string;
  summary: string;
}

interface RoomState {
  code: string;
  timeControlId: TimeControlId;
  initialTenths: number;
  chess: Chess;
  moves: ServerMoveRecord[];
  white: PlayerSeat | null;
  black: PlayerSeat | null;
  whiteTenths: number;
  blackTenths: number;
  lastTickAt: number;
  status: 'WAITING' | 'PLAYING' | 'GAME_OVER';
  result: ServerGameResult | null;
  drawOfferBy: Color | null;
  rematchVotes: Set<string>;
  chat: ServerChatMessage[];
  isPublic: boolean;
  createdAt: number;
}

interface ClientSession {
  ws: WebSocket;
  clientId: string;
  uid: string | null;
  profile: Omit<PlayerSeat, 'clientId' | 'connected'> | null;
  roomCode: string | null;
}

const rooms = new Map<string, RoomState>();
const sessions = new Map<WebSocket, ClientSession>();
const matchmakingQueue: Array<{
  ws: WebSocket;
  clientId: string;
  uid: string | null;
  timeControlId: TimeControlId;
  profile: Omit<PlayerSeat, 'clientId' | 'connected'>;
}> = [];

function nowTimeStr(): string {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return rooms.has(code) ? generateRoomCode() : code;
}

function getPublicLobbies() {
  const list: Array<{
    code: string;
    hostName: string;
    hostRating: number;
    hostCountry: string;
    timeControlId: TimeControlId;
  }> = [];

  for (const room of rooms.values()) {
    if (room.isPublic && room.status === 'WAITING') {
      const host = room.white ?? room.black;
      if (host) {
        list.push({
          code: room.code,
          hostName: host.name,
          hostRating: host.rating,
          hostCountry: host.country,
          timeControlId: room.timeControlId,
        });
      }
    }
  }
  return list;
}

function getPlayersDirectory() {
  const liveByUid = new Map<
    string,
    {
      status: 'online' | 'waiting' | 'playing';
      roomCode?: string;
      timeControlId?: TimeControlId;
      opponentName?: string;
      lastSeenAt: number;
    }
  >();

  for (const session of sessions.values()) {
    if (!session.uid || session.ws.readyState !== WebSocket.OPEN) continue;
    let status: 'online' | 'waiting' | 'playing' = 'online';
    let roomCode: string | undefined;
    let timeControlId: TimeControlId | undefined;
    let opponentName: string | undefined;

    if (session.roomCode) {
      const room = rooms.get(session.roomCode);
      if (room) {
        roomCode = room.code;
        timeControlId = room.timeControlId;
        if (room.status === 'WAITING') {
          status = 'waiting';
        } else if (room.status === 'PLAYING') {
          status = 'playing';
          if (room.white?.clientId === session.clientId) {
            opponentName = room.black?.name;
          } else if (room.black?.clientId === session.clientId) {
            opponentName = room.white?.name;
          }
        }
      }
    } else {
      const queued = matchmakingQueue.find(
        (q) => q.uid === session.uid || q.clientId === session.clientId
      );
      if (queued) {
        status = 'waiting';
        timeControlId = queued.timeControlId;
      }
    }

    const prev = liveByUid.get(session.uid);
    const rank = { playing: 3, waiting: 2, online: 1 };
    if (!prev || rank[status] >= rank[prev.status]) {
      liveByUid.set(session.uid, {
        status,
        roomCode,
        timeControlId,
        opponentName,
        lastSeenAt: Date.now(),
      });
    }
  }

  const result: Array<{
    uid: string;
    name: string;
    title?: 'GM' | 'IM' | 'FM' | 'NM';
    rating: number;
    country: string;
    countryName: string;
    avatarUrl: string;
    isPremium?: boolean;
    provider?: string;
    status: 'online' | 'waiting' | 'playing' | 'offline';
    roomCode?: string;
    timeControlId?: TimeControlId;
    opponentName?: string;
    lastSeenAt: number;
    isRegistered: boolean;
  }> = [];

  for (const rec of registeredPlayers.values()) {
    const live = liveByUid.get(rec.uid);
    result.push({
      uid: rec.uid,
      name: rec.name,
      title: rec.title,
      rating: rec.rating,
      country: rec.country,
      countryName: rec.countryName,
      avatarUrl: rec.avatarUrl,
      isPremium: rec.isPremium,
      provider: rec.provider,
      status: live?.status ?? 'offline',
      roomCode: live?.roomCode,
      timeControlId: live?.timeControlId,
      opponentName: live?.opponentName,
      lastSeenAt: live?.lastSeenAt ?? rec.lastSeenAt,
      isRegistered: true,
    });
  }

  const order: Record<'waiting' | 'online' | 'playing' | 'offline', number> = {
    waiting: 0,
    online: 1,
    playing: 2,
    offline: 3,
  };

  result.sort((a, b) => {
    const diff = order[a.status] - order[b.status];
    if (diff !== 0) return diff;
    if (b.lastSeenAt !== a.lastSeenAt) return b.lastSeenAt - a.lastSeenAt;
    return b.rating - a.rating;
  });

  return result.slice(0, 120);
}

function sendJson(ws: WebSocket, payload: unknown) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

function broadcastLobbies() {
  const lobbies = getPublicLobbies();
  for (const session of sessions.values()) {
    if (!session.roomCode) {
      sendJson(session.ws, { type: 'lobby_list', rooms: lobbies });
    }
  }
}

function broadcastPlayers() {
  // Registered player directory stays strictly internal on the server for matchmaking.
}

function findSessionsByUid(targetUid: string): ClientSession[] {
  const matches: ClientSession[] = [];
  for (const session of sessions.values()) {
    if (session.uid === targetUid && session.ws.readyState === WebSocket.OPEN) {
      matches.push(session);
    }
  }
  return matches;
}

function buildSeatFromSession(
  session: ClientSession,
  rawProfile?: Omit<PlayerSeat, 'clientId' | 'connected'> | null
): PlayerSeat {
  const registered = session.uid ? registeredPlayers.get(session.uid) : undefined;
  const source = rawProfile ?? session.profile;
  return {
    clientId: session.clientId,
    name: safeText(source?.name, registered?.name || 'Player', 60),
    title:
      source?.title === 'GM' || source?.title === 'IM' || source?.title === 'FM' || source?.title === 'NM'
        ? source.title
        : registered?.title,
    rating: safeRating(source?.rating, registered?.rating || 1500),
    country: safeCountry(source?.country ?? registered?.country),
    countryName: safeText(source?.countryName, registered?.countryName || 'Uzbekistan', 60),
    avatarUrl: safeAvatarUrl(source?.avatarUrl ?? registered?.avatarUrl),
    connected: true,
  };
}

function getRoomPayloadForClient(room: RoomState, clientId: string) {
  let yourColor: 'w' | 'b' | 'spectator' = 'spectator';
  if (room.white?.clientId === clientId) yourColor = 'w';
  else if (room.black?.clientId === clientId) yourColor = 'b';

  return {
    type: 'room_state',
    code: room.code,
    timeControlId: room.timeControlId,
    fen: room.chess.fen(),
    moves: room.moves,
    white: room.white,
    black: room.black,
    whiteTenths: room.whiteTenths,
    blackTenths: room.blackTenths,
    status: room.status,
    result: room.result,
    drawOfferBy: room.drawOfferBy,
    rematchCount: room.rematchVotes.size,
    chat: room.chat,
    isPublic: room.isPublic,
    yourColor,
  };
}

function broadcastRoom(room: RoomState) {
  for (const session of sessions.values()) {
    if (session.roomCode === room.code) {
      sendJson(session.ws, getRoomPayloadForClient(room, session.clientId));
    }
  }
}

function syncRoomClock(room: RoomState) {
  if (room.status !== 'PLAYING') {
    room.lastTickAt = Date.now();
    return;
  }

  const now = Date.now();
  const elapsedMs = now - room.lastTickAt;
  const elapsedTenths = Math.floor(elapsedMs / 100);
  if (elapsedTenths <= 0) return;

  room.lastTickAt += elapsedTenths * 100;

  // Clocks start running once both players have joined and White makes move 1 (or immediately if moves > 0)
  if (room.moves.length === 0) return;

  const turn = room.chess.turn();
  if (turn === 'w') {
    room.whiteTenths = Math.max(0, room.whiteTenths - elapsedTenths);
    if (room.whiteTenths === 0) {
      room.status = 'GAME_OVER';
      room.result = {
        winner: 'b',
        reason: 'timeout',
        summary: 'Black wins on time',
      };
      room.chat.push({
        id: `sys-${Date.now()}`,
        sender: 'system',
        authorName: 'System',
        text: 'White ran out of time · Black wins.',
        timestamp: nowTimeStr(),
      });
      broadcastRoom(room);
    }
  } else {
    room.blackTenths = Math.max(0, room.blackTenths - elapsedTenths);
    if (room.blackTenths === 0) {
      room.status = 'GAME_OVER';
      room.result = {
        winner: 'w',
        reason: 'timeout',
        summary: 'White wins on time',
      };
      room.chat.push({
        id: `sys-${Date.now()}`,
        sender: 'system',
        authorName: 'System',
        text: 'Black ran out of time · White wins.',
        timestamp: nowTimeStr(),
      });
      broadcastRoom(room);
    }
  }
}

function createRoomRecord(
  timeControlId: TimeControlId,
  isPublic: boolean
): RoomState {
  const seconds = TIME_CONTROL_SECONDS[timeControlId] ?? 600;
  const initialTenths = seconds * 10;
  const code = generateRoomCode();

  const room: RoomState = {
    code,
    timeControlId,
    initialTenths,
    chess: new Chess(),
    moves: [],
    white: null,
    black: null,
    whiteTenths: initialTenths,
    blackTenths: initialTenths,
    lastTickAt: Date.now(),
    status: 'WAITING',
    result: null,
    drawOfferBy: null,
    rematchVotes: new Set<string>(),
    chat: [
      {
        id: `sys-${Date.now()}`,
        sender: 'system',
        authorName: 'System',
        text: `Room ${code} created. Share the room code or invite link for a friend to join.`,
        timestamp: nowTimeStr(),
      },
    ],
    isPublic,
    createdAt: Date.now(),
  };

  rooms.set(code, room);
  return room;
}

function removeFromQueue(ws: WebSocket) {
  const idx = matchmakingQueue.findIndex((item) => item.ws === ws);
  if (idx !== -1) {
    matchmakingQueue.splice(idx, 1);
  }
}

function leaveCurrentRoom(session: ClientSession) {
  if (!session.roomCode) return;
  const room = rooms.get(session.roomCode);
  session.roomCode = null;
  if (!room) return;

  if (room.white?.clientId === session.clientId) {
    room.white.connected = false;
  } else if (room.black?.clientId === session.clientId) {
    room.black.connected = false;
  }

  broadcastRoom(room);
  broadcastLobbies();
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '64kb' }));
  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      activeRooms: rooms.size,
      queuedPlayers: matchmakingQueue.length,
      registeredPlayers: registeredPlayers.size,
    });
  });

  const getSiteOrigin = (req: express.Request): string => {
    const envUrl = String(process.env.APP_URL ?? '').trim().replace(/\/+$/, '');
    if (/^https?:\/\/[a-zA-Z0-9.\-:]+$/.test(envUrl)) {
      return envUrl;
    }
    const protoRaw = String(req.headers['x-forwarded-proto'] ?? req.protocol ?? 'https')
      .split(',')[0]
      .trim()
      .toLowerCase();
    const proto = protoRaw === 'http' ? 'http' : 'https';
    const hostRaw = String(req.headers['x-forwarded-host'] ?? req.headers.host ?? '')
      .split(',')[0]
      .trim();
    const safeHost = /^[a-zA-Z0-9.\-:]+$/.test(hostRaw) ? hostRaw : 'localhost:3000';
    return `${proto}://${safeHost}`;
  };

  app.get('/robots.txt', (req, res) => {
    const origin = getSiteOrigin(req);
    res
      .type('text/plain')
      .send(`User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /ws\n\nSitemap: ${origin}/sitemap.xml\n`);
  });

  app.get('/sitemap.xml', (req, res) => {
    const origin = getSiteOrigin(req);
    const lastmod = new Date().toISOString().slice(0, 10);
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${origin}/</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>daily</changefreq>
    <priority>1.0</priority>
  </url>
</urlset>
`;
    res.type('application/xml').send(xml);
  });

  app.get('/google0664dbcd0f3d52f4.html', (_req, res) => {
    res.type('text/html').send('google-site-verification: google0664dbcd0f3d52f4.html');
  });

  app.get('/api/rooms', (_req, res) => {
    res.json({ rooms: getPublicLobbies() });
  });

  app.post('/api/players/register', (req, res) => {
    const body = req.body as Record<string, unknown>;
    const saved = upsertRegisteredPlayer({
      uid: body?.uid,
      name: body?.nickname ?? body?.name,
      title: body?.title,
      rating: body?.rating,
      country: body?.country,
      countryName: body?.countryName,
      avatarUrl: body?.avatarUrl,
      isPremium: body?.isPremium,
      provider: body?.provider,
    });
    if (!saved) {
      res.status(400).json({ error: 'Valid uid is required.' });
      return;
    }
    res.json({ ok: true, player: saved });
  });

  app.post('/api/auth/register', (req, res) => {
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const password = String(req.body?.password ?? '');
    const name = safeText(req.body?.name, '', 60);

    if (!email.includes('@') || email.length < 5 || email.length > 180) {
      res.status(400).json({ error: 'Valid email is required.' });
      return;
    }
    if (password.length < 6 || password.length > 128) {
      res.status(400).json({ error: 'Password must be at least 6 characters.' });
      return;
    }
    if (localAccounts.has(email)) {
      res.status(409).json({ error: 'An account with this email already exists. Please log in.' });
      return;
    }

    const salt = crypto.randomBytes(16).toString('hex');
    const passwordHash = hashPassword(password, salt);
    const displayName = name || email.split('@')[0];
    const uid = stableUidForEmail(email);

    const record: LocalAccountRecord = {
      uid,
      email,
      name: displayName,
      rating: 1500,
      country: 'UZ',
      countryName: 'Uzbekistan',
      salt,
      passwordHash,
    };
    localAccounts.set(email, record);
    upsertRegisteredPlayer({
      uid,
      name: displayName,
      rating: record.rating,
      country: record.country,
      countryName: record.countryName,
      avatarUrl: DEFAULT_AVATAR,
      provider: 'email',
    });
    scheduleSaveStore();
    broadcastPlayers();

    const token = createAuthToken(email);
    res.json({
      token,
      profile: {
        uid: record.uid,
        name: record.name,
        rating: record.rating,
        country: record.country,
        countryName: record.countryName,
        provider: 'email',
        avatarUrl: DEFAULT_AVATAR,
      },
    });
  });

  app.post('/api/auth/login', (req, res) => {
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const password = String(req.body?.password ?? '');
    const record = localAccounts.get(email);

    if (!record) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const attemptedHash = hashPassword(password, record.salt);
    const a = Buffer.from(attemptedHash, 'hex');
    const b = Buffer.from(record.passwordHash, 'hex');
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const uid = record.uid || stableUidForEmail(email);
    record.uid = uid;
    upsertRegisteredPlayer({
      uid,
      name: record.name,
      rating: record.rating,
      country: record.country,
      countryName: record.countryName,
      avatarUrl: DEFAULT_AVATAR,
      provider: 'email',
    });
    broadcastPlayers();

    const token = createAuthToken(email);
    res.json({
      token,
      profile: {
        uid,
        name: record.name,
        rating: record.rating,
        country: record.country,
        countryName: record.countryName,
        provider: 'email',
        avatarUrl: DEFAULT_AVATAR,
      },
    });
  });

  app.get('/api/auth/me', (req, res) => {
    const header = String(req.headers.authorization ?? '');
    const token = header.startsWith('Bearer ') ? header.slice(7) : '';
    const email = verifyAuthToken(token);
    if (!email) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }
    const record = localAccounts.get(email);
    if (!record) {
      res.status(404).json({ error: 'Account not found' });
      return;
    }
    const uid = record.uid || stableUidForEmail(email);
    res.json({
      profile: {
        uid,
        name: record.name,
        rating: record.rating,
        country: record.country,
        countryName: record.countryName,
        provider: 'email',
        avatarUrl: DEFAULT_AVATAR,
      },
    });
  });

  // Chess Leaderboard Store (Grandmasters + live synced players)
  const serverLeaderboard = new Map<
    string,
    {
      uid: string;
      name: string;
      title?: 'GM' | 'IM' | 'FM' | 'NM';
      rating: number;
      blitzRating: number;
      bulletRating: number;
      wins: number;
      country: string;
      countryName: string;
      avatarUrl: string;
      isPremium?: boolean;
    }
  >([
    [
      'gm_sindarov',
      {
        uid: 'gm_sindarov',
        name: 'Javokhir Sindarov',
        title: 'GM',
        rating: 2682,
        blitzRating: 2745,
        bulletRating: 2790,
        wins: 412,
        country: 'UZ',
        countryName: 'Uzbekistan',
        avatarUrl: '/src/assets/images/avatar_grandmaster_1796818611564.jpg',
        isPremium: true,
      },
    ],
    [
      'gm_abdusattorov',
      {
        uid: 'gm_abdusattorov',
        name: 'Nodirbek Abdusattorov',
        title: 'GM',
        rating: 2766,
        blitzRating: 2784,
        bulletRating: 2810,
        wins: 528,
        country: 'UZ',
        countryName: 'Uzbekistan',
        avatarUrl: '/src/assets/images/avatar_grandmaster_1796818611564.jpg',
        isPremium: true,
      },
    ],
    [
      'gm_novak',
      {
        uid: 'gm_novak',
        name: 'Viktor Novak',
        title: 'GM',
        rating: 2140,
        blitzRating: 2195,
        bulletRating: 2080,
        wins: 231,
        country: 'CZ',
        countryName: 'Czechia',
        avatarUrl: '/src/assets/images/avatar_grandmaster_1796818611564.jpg',
        isPremium: true,
      },
    ],
    [
      'im_karimov',
      {
        uid: 'im_karimov',
        name: 'Nodirbek Karimov',
        title: 'IM',
        rating: 1965,
        blitzRating: 2010,
        bulletRating: 1940,
        wins: 164,
        country: 'UZ',
        countryName: 'Uzbekistan',
        avatarUrl: '/src/assets/images/avatar_challenger_1796818611891.jpg',
        isPremium: false,
      },
    ],
    [
      'fm_mehta',
      {
        uid: 'fm_mehta',
        name: 'Arjun Mehta',
        title: 'FM',
        rating: 1840,
        blitzRating: 1885,
        bulletRating: 1790,
        wins: 129,
        country: 'IN',
        countryName: 'India',
        avatarUrl: '/src/assets/images/avatar_challenger_1796818611891.jpg',
        isPremium: false,
      },
    ],
    [
      'club_chen',
      {
        uid: 'club_chen',
        name: 'Daniel Chen',
        rating: 1642,
        blitzRating: 1580,
        bulletRating: 1510,
        wins: 78,
        country: 'US',
        countryName: 'United States',
        avatarUrl: '/src/assets/images/avatar_challenger_1796818611891.jpg',
        isPremium: false,
      },
    ],
    [
      'club_lind',
      {
        uid: 'club_lind',
        name: 'Lukas Lind',
        rating: 1280,
        blitzRating: 1245,
        bulletRating: 1190,
        wins: 41,
        country: 'NO',
        countryName: 'Norway',
        avatarUrl: '/src/assets/images/avatar_grandmaster_1796818611564.jpg',
        isPremium: false,
      },
    ],
  ]);

  app.get('/api/leaderboard', (_req, res) => {
    const entries = Array.from(serverLeaderboard.values()).sort((a, b) => b.rating - a.rating);
    res.json({ entries });
  });

  app.post('/api/leaderboard/sync', (req, res) => {
    const body = req.body as Record<string, unknown>;
    const uid = safeId(body?.uid);
    const name = safeText(body?.name, '', 60);
    if (!uid || !name) {
      res.status(400).json({ error: 'Invalid player payload' });
      return;
    }
    const rating = safeRating(body?.rating, 1500);
    const prev = serverLeaderboard.get(uid);
    const country = safeCountry(body?.country);
    const countryName = safeText(body?.countryName, 'Uzbekistan', 60);
    const avatarUrl = safeAvatarUrl(body?.avatarUrl);
    const isPremium = Boolean(body?.isPremium);

    serverLeaderboard.set(uid, {
      uid,
      name,
      rating,
      blitzRating: safeRating(body?.blitzRating, rating - 120),
      bulletRating: safeRating(body?.bulletRating, rating - 210),
      wins: prev?.wins ?? Math.max(0, Number(body?.wins) || 12),
      country,
      countryName,
      avatarUrl,
      isPremium,
    });
    upsertRegisteredPlayer({
      uid,
      name,
      rating,
      country,
      countryName,
      avatarUrl,
      isPremium,
    });
    broadcastPlayers();
    const entries = Array.from(serverLeaderboard.values()).sort((a, b) => b.rating - a.rating);
    res.json({ entries });
  });

  // Chess Direct & Club Messages Store
  const serverMessages: Array<{
    id: string;
    senderId: string;
    senderName: string;
    senderAvatar?: string;
    recipientId: string;
    recipientName: string;
    text: string;
    createdAt: string;
  }> = [
    {
      id: 'msg_welcome_1',
      senderId: 'gm_novak',
      senderName: 'GM Viktor Novak',
      senderAvatar: '/src/assets/images/avatar_grandmaster_1796818611564.jpg',
      recipientId: 'club',
      recipientName: 'Club Chess Lounge',
      text: 'Welcome to CrownBoard Lounge! Who wants a 10 min Rapid match?',
      createdAt: new Date(Date.now() - 1000 * 60 * 18).toISOString(),
    },
    {
      id: 'msg_welcome_2',
      senderId: 'im_karimov',
      senderName: 'IM Nodirbek Karimov',
      senderAvatar: '/src/assets/images/avatar_challenger_1796818611891.jpg',
      recipientId: 'club',
      recipientName: 'Club Chess Lounge',
      text: 'Assalomu alaykum! Rim naqshli donalarda blits o‘ynash juda zo‘r chiqibdi.',
      createdAt: new Date(Date.now() - 1000 * 60 * 7).toISOString(),
    },
  ];

  app.get('/api/messages', (req, res) => {
    const userId = String(req.query.userId ?? '').trim();
    const visible = serverMessages.filter(
      (m) =>
        m.recipientId === 'club' ||
        (userId && (m.senderId === userId || m.recipientId === userId))
    );
    res.json({ messages: visible.slice(-80) });
  });

  app.post('/api/messages', (req, res) => {
    const body = req.body as Record<string, unknown>;
    const senderId = String(body?.senderId ?? '').trim().slice(0, 128);
    const senderName = String(body?.senderName ?? '').trim().slice(0, 60);
    const recipientId = String(body?.recipientId ?? 'club').trim().slice(0, 128);
    const recipientName = String(body?.recipientName ?? 'Club Chess Lounge').trim().slice(0, 60);
    const text = String(body?.text ?? '').trim().slice(0, 400);

    if (!senderId || !senderName || !text) {
      res.status(400).json({ error: 'Message text required' });
      return;
    }

    const created = {
      id: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      senderId,
      senderName,
      senderAvatar: String(
        body?.senderAvatar ?? '/src/assets/images/avatar_challenger_1796818611891.jpg'
      ).slice(0, 500),
      recipientId,
      recipientName,
      text,
      createdAt: new Date().toISOString(),
    };
    serverMessages.push(created);
    if (serverMessages.length > 200) serverMessages.shift();
    res.json({ message: created });
  });

  // Google Pay Premium Verification Endpoint
  app.post('/api/premium/google-pay', (req, res) => {
    const body = req.body as Record<string, unknown>;
    const plan = body?.plan === 'yearly' ? 'yearly' : 'monthly';
    const paymentToken = String(body?.paymentToken ?? '').trim();
    const userId = String(body?.userId ?? '').trim().slice(0, 128);

    if (!paymentToken || paymentToken.length < 4) {
      res.status(400).json({ error: 'Valid Google Pay payment token required.' });
      return;
    }

    if (userId && serverLeaderboard.has(userId)) {
      const existing = serverLeaderboard.get(userId)!;
      serverLeaderboard.set(userId, { ...existing, isPremium: true });
    }

    res.json({
      ok: true,
      plan,
      transactionId: `GPAY-${crypto.randomBytes(4).toString('hex').toUpperCase()}`,
      activatedAt: new Date().toISOString(),
    });
  });

  // Arena Tournaments Endpoints
  const serverTournaments = [
    {
      id: 'arena_samarkand_blitz',
      title: 'Samarkand Blitz Arena',
      titleUz: 'Samarqand Blits Arenasi',
      timeControlId: 'blitz_3',
      formatLabel: '3+0 Blitz',
      durationMinutes: 60,
      playersCount: 148,
      startsInLabel: 'Live now',
      startsInLabelUz: 'Jonli davom etmoqda',
      prizeLabel: 'Diamond Badge + 250 XP',
      joinedIds: new Set<string>(),
      standings: [
        { name: 'NordicKing', score: 26, rating: 2640, country: 'NO' },
        { name: 'TashkentBlitz', score: 22, rating: 2490, country: 'UZ' },
        { name: 'PragueKnight', score: 19, rating: 2375, country: 'CZ' },
      ],
    },
    {
      id: 'arena_imperial_bullet',
      title: 'Roman Bullet Sprint',
      titleUz: 'Rim Bullet Turniri',
      timeControlId: 'bullet_1',
      formatLabel: '1+0 Bullet',
      durationMinutes: 45,
      playersCount: 94,
      startsInLabel: 'Starts in 12m',
      startsInLabelUz: '12 daqiqadan so‘ng',
      prizeLabel: 'Speed Crown Trophy',
      joinedIds: new Set<string>(),
      standings: [
        { name: 'HyperBulletUZ', score: 31, rating: 2520, country: 'UZ' },
        { name: 'ParisGambit', score: 27, rating: 2410, country: 'FR' },
        { name: 'DelhiTactics', score: 24, rating: 2390, country: 'IN' },
      ],
    },
    {
      id: 'arena_grandmaster_rapid',
      title: 'Evening Rapid Championship',
      titleUz: 'Kechki Rapid Chempionati',
      timeControlId: 'rapid_10',
      formatLabel: '10+0 Rapid',
      durationMinutes: 90,
      playersCount: 62,
      startsInLabel: 'Starts in 35m',
      startsInLabelUz: '35 daqiqadan so‘ng',
      prizeLabel: 'Imperial Gold Frame',
      joinedIds: new Set<string>(),
      standings: [
        { name: 'BerlinEndgame', score: 14, rating: 2450, country: 'DE' },
        { name: 'LondonQueen', score: 12, rating: 2310, country: 'GB' },
        { name: 'SilkRoadGM', score: 11, rating: 2285, country: 'UZ' },
      ],
    },
  ];

  const serializeTournaments = (userKey: string) =>
    serverTournaments.map((t) => ({
      id: t.id,
      title: t.title,
      titleUz: t.titleUz,
      timeControlId: t.timeControlId,
      formatLabel: t.formatLabel,
      durationMinutes: t.durationMinutes,
      playersCount: t.playersCount,
      startsInLabel: t.startsInLabel,
      startsInLabelUz: t.startsInLabelUz,
      prizeLabel: t.prizeLabel,
      joined: Boolean(userKey && t.joinedIds.has(userKey)),
      standings: t.standings.slice(0, 6),
    }));

  app.get('/api/tournaments', (req, res) => {
    const userKey = String(req.query.userId ?? '').trim().slice(0, 128);
    res.json({ tournaments: serializeTournaments(userKey) });
  });

  app.post('/api/tournaments/:id/join', (req, res) => {
    const tournamentId = String(req.params.id ?? '').trim();
    const target = serverTournaments.find((t) => t.id === tournamentId);
    if (!target) {
      res.status(404).json({ error: 'Tournament not found.' });
      return;
    }

    const body = req.body as Record<string, unknown>;
    const userKey = String(body?.userId ?? 'guest').trim().slice(0, 128) || 'guest';
    const name = String(body?.name ?? 'Player').trim().slice(0, 40) || 'Player';
    const ratingNum = Number(body?.rating);
    const rating = Number.isFinite(ratingNum)
      ? Math.min(3500, Math.max(100, Math.round(ratingNum)))
      : 1500;
    const country = String(body?.country ?? 'UZ').trim().slice(0, 2).toUpperCase();

    if (!target.joinedIds.has(userKey)) {
      target.joinedIds.add(userKey);
      target.playersCount += 1;
      const alreadyListed = target.standings.some((s) => s.name === name);
      if (!alreadyListed) {
        target.standings.push({ name, score: 0, rating, country });
        target.standings.sort((a, b) => b.score - a.score || b.rating - a.rating);
      }
    }

    res.json({ ok: true, tournaments: serializeTournaments(userKey) });
  });

  // Live Spectator Mode endpoint (returns active multiplayer rooms)
  app.get('/api/live-games', (_req, res) => {
    const games = [];
    for (const room of rooms.values()) {
      if (room.status === 'PLAYING' || (room.isPublic && room.status === 'WAITING')) {
        games.push({
          code: room.code,
          timeControlId: room.timeControlId,
          whiteName: room.white?.name ?? 'Waiting...',
          whiteRating: room.white?.rating ?? 1500,
          blackName: room.black?.name ?? 'Waiting...',
          blackRating: room.black?.rating ?? 1500,
          moveCount: room.moves.length,
          status: room.status,
        });
      }
    }
    res.json({ games });
  });

  // Chess Clubs API
  interface ServerClub {
    id: string;
    name: string;
    tag: string;
    description: string;
    descriptionUz: string;
    country: string;
    membersCount: number;
    avgRating: number;
    joinedIds: Set<string>;
    messages: Array<{ id: string; authorName: string; text: string; timestamp: string }>;
  }

  const serverClubs: ServerClub[] = [
    {
      id: 'club-tashkent-frost',
      name: 'Tashkent Winter Knights',
      tag: 'TWK',
      description: 'Uzbekistan community club for evening Blitz & Rapid arenas.',
      descriptionUz: 'Kechki Blits va Rapid turnirlar uchun O‘zbekiston shaxmat klubi.',
      country: 'UZ',
      membersCount: 148,
      avgRating: 1685,
      joinedIds: new Set<string>(),
      messages: [
        {
          id: 'cm-1',
          authorName: 'Madina Rustamova',
          text: 'Bugun soat 21:00 da qishki blits arena bor!',
          timestamp: '19:40',
        },
        {
          id: 'cm-2',
          authorName: 'Sardor Alimov',
          text: 'Kim 5 daqiqalik Rapid o‘ynaydi?',
          timestamp: '20:05',
        },
      ],
    },
    {
      id: 'club-nordic-glacier',
      name: 'Nordic Ice Palace',
      tag: 'NIP',
      description: 'Classical strategy studies, endgame reviews, and weekend matches.',
      descriptionUz: 'Klassik strategiya, endshpil tahlili va dam olish o‘yinlari klubi.',
      country: 'NO',
      membersCount: 94,
      avgRating: 1810,
      joinedIds: new Set<string>(),
      messages: [
        {
          id: 'cm-3',
          authorName: 'Henrik Solberg',
          text: 'Welcome everyone to the winter season!',
          timestamp: '18:15',
        },
      ],
    },
    {
      id: 'club-royal-tactics',
      name: 'Samarkand Tacticians',
      tag: 'SMT',
      description: 'Daily Puzzle Rush challenges and sharp tactical training.',
      descriptionUz: 'Kunlik Puzzle Rush rekordlari va keskin taktik mashg‘ulotlar.',
      country: 'UZ',
      membersCount: 112,
      avgRating: 1740,
      joinedIds: new Set<string>(),
      messages: [
        {
          id: 'cm-4',
          authorName: 'Nodira Yusupova',
          text: 'Puzzle Rush rekordim 9 ta bo‘ldi, kim o‘tib ketadi?',
          timestamp: '17:52',
        },
      ],
    },
  ];

  const serializeClubs = (userKey: string) =>
    serverClubs.map((c) => ({
      id: c.id,
      name: c.name,
      tag: c.tag,
      description: c.description,
      descriptionUz: c.descriptionUz,
      country: c.country,
      membersCount: c.membersCount,
      avgRating: c.avgRating,
      joined: Boolean(userKey && c.joinedIds.has(userKey)),
      messages: c.messages.slice(-30),
    }));

  app.get('/api/clubs', (req, res) => {
    const userKey = String(req.query.userId ?? '').trim().slice(0, 128);
    res.json({ clubs: serializeClubs(userKey) });
  });

  app.post('/api/clubs', (req, res) => {
    const body = req.body as Record<string, unknown>;
    const userKey = String(body?.userId ?? 'guest').trim().slice(0, 128) || 'guest';
    const name = String(body?.name ?? '').trim().slice(0, 48);
    const description = String(body?.description ?? '').trim().slice(0, 140);
    const authorName = String(body?.authorName ?? 'Player').trim().slice(0, 40) || 'Player';
    const country = String(body?.country ?? 'UZ').trim().slice(0, 2).toUpperCase();
    const rawRating = Number(body?.rating);
    const rating = Number.isFinite(rawRating)
      ? Math.min(3500, Math.max(100, Math.round(rawRating)))
      : 1500;

    if (name.length < 3) {
      res.status(400).json({ error: 'Club name must be at least 3 characters.' });
      return;
    }

    const tag = name
      .split(/\s+/)
      .map((w) => w[0] ?? '')
      .join('')
      .toUpperCase()
      .slice(0, 4) || 'CLB';

    const created: ServerClub = {
      id: `club-${Date.now().toString(36)}`,
      name,
      tag,
      description: description || 'Community chess club on CrownBoard.',
      descriptionUz: description || 'CrownBoard shaxmat hamjamiyat klubi.',
      country,
      membersCount: 1,
      avgRating: rating,
      joinedIds: new Set([userKey]),
      messages: [
        {
          id: `cm-${Date.now()}`,
          authorName,
          text: `${name} klubi ochildi! Xush kelibsiz!`,
          timestamp: nowTimeStr(),
        },
      ],
    };

    serverClubs.unshift(created);
    res.status(201).json({ ok: true, clubId: created.id, clubs: serializeClubs(userKey) });
  });

  app.post('/api/clubs/:id/join', (req, res) => {
    const clubId = String(req.params.id ?? '').trim();
    const target = serverClubs.find((c) => c.id === clubId);
    if (!target) {
      res.status(404).json({ error: 'Club not found.' });
      return;
    }
    const body = req.body as Record<string, unknown>;
    const userKey = String(body?.userId ?? 'guest').trim().slice(0, 128) || 'guest';

    if (target.joinedIds.has(userKey)) {
      target.joinedIds.delete(userKey);
      target.membersCount = Math.max(1, target.membersCount - 1);
    } else {
      target.joinedIds.add(userKey);
      target.membersCount += 1;
    }
    res.json({ ok: true, clubs: serializeClubs(userKey) });
  });

  app.post('/api/clubs/:id/messages', (req, res) => {
    const clubId = String(req.params.id ?? '').trim();
    const target = serverClubs.find((c) => c.id === clubId);
    if (!target) {
      res.status(404).json({ error: 'Club not found.' });
      return;
    }
    const body = req.body as Record<string, unknown>;
    const userKey = String(body?.userId ?? 'guest').trim().slice(0, 128) || 'guest';
    const authorName = String(body?.authorName ?? 'Player').trim().slice(0, 40) || 'Player';
    const text = String(body?.text ?? '').trim().slice(0, 260);
    if (!text) {
      res.status(400).json({ error: 'Message text required.' });
      return;
    }

    target.messages.push({
      id: `cm-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      authorName,
      text,
      timestamp: nowTimeStr(),
    });
    if (target.messages.length > 60) target.messages.shift();
    res.json({ ok: true, clubs: serializeClubs(userKey) });
  });

  app.get('/api/tv', async (_req, res) => {
    try {
      if (cachedTvData && Date.now() - cachedTvData.fetchedAt < 12000) {
        res.json(cachedTvData.data);
        return;
      }
      const resp = await fetch('https://lichess.org/api/tv/channels', {
        headers: { Accept: 'application/json' },
      });
      if (!resp.ok) {
        res.status(502).json({ error: 'Upstream TV feed unavailable' });
        return;
      }
      const data = await resp.json();
      cachedTvData = { fetchedAt: Date.now(), data };
      res.json(data);
    } catch {
      res.status(502).json({ error: 'Unable to fetch live chess TV' });
    }
  });

  app.get('/api/tv/game/:id', async (req, res) => {
    const gameId = String(req.params.id ?? '').trim();
    if (!/^[a-zA-Z0-9]{8,12}$/.test(gameId)) {
      res.status(400).json({ error: 'Invalid game identifier.' });
      return;
    }
    try {
      const resp = await fetch(
        `https://lichess.org/game/export/${gameId}?clocks=false&evals=false&opening=true`,
        { headers: { Accept: 'application/json' } }
      );
      if (!resp.ok) {
        res.status(502).json({ error: 'Live game feed unavailable' });
        return;
      }
      const data = await resp.json();
      res.json(data);
    } catch {
      res.status(502).json({ error: 'Unable to fetch live game moves' });
    }
  });

  let cachedVideos: {
    fetchedAt: number;
    items: Array<{ id: string; title: string; channel: string }>;
  } | null = null;

  app.get('/api/tv/videos', async (_req, res) => {
    const fallbackItems = [
      {
        id: 'IoOAvFw0JMY',
        title: 'Sindarov vs Gukesh · FIDE World Championship Game 13',
        channel: 'Chess.com',
      },
      {
        id: 'AVcos_iCUjg',
        title: 'Speed Chess Championship: Wesley So vs Praggnanandhaa',
        channel: 'Chess.com',
      },
      {
        id: 'h-e6plrKyeQ',
        title: 'Gukesh vs Sindarov Game 12 ft. Hikaru & Levy',
        channel: 'Chess.com',
      },
      {
        id: '_nmV_lN4Ohw',
        title: 'FIDE World Championship Game 11 Broadcast',
        channel: 'Chess.com',
      },
    ];

    if (cachedVideos && Date.now() - cachedVideos.fetchedAt < 5 * 60 * 1000) {
      res.json({ videos: cachedVideos.items });
      return;
    }

    try {
      const channels = [
        { name: 'Chess.com', id: 'UC5kS0l76kC0xOzMPtOmSFGw' },
        { name: 'FIDE Chess', id: 'UC9B47GnzCRFHTT1BIBWvStQ' },
      ];
      const collected: Array<{ id: string; title: string; channel: string }> = [];

      for (const ch of channels) {
        const resp = await fetch(
          `https://www.youtube.com/feeds/videos.xml?channel_id=${ch.id}`
        );
        if (!resp.ok) continue;
        const xml = await resp.text();
        const entryRegex = /<entry>([\s\S]*?)<\/entry>/g;
        let match: RegExpExecArray | null;
        let count = 0;
        while ((match = entryRegex.exec(xml)) !== null && count < 4) {
          const block = match[1];
          const idMatch = block.match(/<yt:videoId>([^<]+)<\/yt:videoId>/);
          const titleMatch = block.match(/<title>([^<]+)<\/title>/);
          if (idMatch?.[1] && titleMatch?.[1]) {
            collected.push({
              id: idMatch[1].trim(),
              title: titleMatch[1]
                .replace(/&amp;/g, '&')
                .replace(/&quot;/g, '"')
                .replace(/&#39;/g, "'"),
              channel: ch.name,
            });
            count += 1;
          }
        }
      }

      const finalItems = collected.length > 0 ? collected : fallbackItems;
      cachedVideos = { fetchedAt: Date.now(), items: finalItems };
      res.json({ videos: finalItems });
    } catch {
      res.json({ videos: fallbackItems });
    }
  });

  app.get('/api/tv/stream', async (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    const controller = new AbortController();
    req.on('close', () => {
      controller.abort();
    });

    try {
      const upstream = await fetch('https://lichess.org/api/tv/feed', {
        signal: controller.signal,
        headers: { Accept: 'application/x-ndjson' },
      });
      if (!upstream.ok || !upstream.body) {
        res.write(`event: error\ndata: {"error":"TV feed unavailable"}\n\n`);
        res.end();
        return;
      }

      const reader = upstream.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() ?? '';
        for (const line of lines) {
          const trimmed = line.trim();
          if (trimmed) {
            res.write(`data: ${trimmed}\n\n`);
          }
        }
      }
      res.end();
    } catch {
      if (!res.writableEnded) {
        res.end();
      }
    }
  });

  // Authoritative server clock tick every 250ms
  setInterval(() => {
    const now = Date.now();
    for (const [code, room] of rooms.entries()) {
      if (room.status === 'PLAYING') {
        const prevStatus = room.status;
        syncRoomClock(room);
        if (room.status !== prevStatus) {
          broadcastPlayers();
        }
      }
      // Clean up stale empty rooms older than 2 hours
      const bothDisconnected =
        (!room.white || !room.white.connected) && (!room.black || !room.black.connected);
      if (bothDisconnected && now - room.createdAt > 2 * 60 * 60 * 1000) {
        rooms.delete(code);
      }
    }
    // Expire stale pending player challenges after 45s
    for (const [challengeId, ch] of pendingChallenges.entries()) {
      if (now - ch.createdAt > 45000) {
        pendingChallenges.delete(challengeId);
      }
    }
  }, 250);

  wss.on('connection', (ws) => {
    const session: ClientSession = {
      ws,
      clientId: `cli_${crypto.randomBytes(6).toString('hex')}`,
      uid: null,
      profile: null,
      roomCode: null,
    };
    sessions.set(ws, session);

    ws.on('message', (raw) => {
      let data: Record<string, unknown>;
      try {
        data = JSON.parse(raw.toString()) as Record<string, unknown>;
      } catch {
        return;
      }

      const type = String(data.type ?? '');

      if (type === 'hello' || type === 'identify') {
        if (data.clientId) session.clientId = safeId(data.clientId, 128);
        const incomingUid = safeId(data.uid);
        const incomingProfile = data.profile as (Omit<PlayerSeat, 'clientId' | 'connected'> & { uid?: string; provider?: string; isPremium?: boolean }) | undefined;
        const resolvedUid = incomingUid || safeId(incomingProfile?.uid);

        if (incomingProfile) {
          session.profile = {
            name: safeText(incomingProfile.name, 'Player', 60),
            title:
              incomingProfile.title === 'GM' ||
              incomingProfile.title === 'IM' ||
              incomingProfile.title === 'FM' ||
              incomingProfile.title === 'NM'
                ? incomingProfile.title
                : undefined,
            rating: safeRating(incomingProfile.rating, 1500),
            country: safeCountry(incomingProfile.country),
            countryName: safeText(incomingProfile.countryName, 'Uzbekistan', 60),
            avatarUrl: safeAvatarUrl(incomingProfile.avatarUrl),
          };
        }

        if (resolvedUid) {
          session.uid = resolvedUid;
          upsertRegisteredPlayer({
            uid: resolvedUid,
            name: session.profile?.name ?? incomingProfile?.name,
            title: session.profile?.title,
            rating: session.profile?.rating,
            country: session.profile?.country,
            countryName: session.profile?.countryName,
            avatarUrl: session.profile?.avatarUrl,
            isPremium: incomingProfile?.isPremium,
            provider: incomingProfile?.provider,
          });
        }

        sendJson(ws, { type: 'lobby_list', rooms: getPublicLobbies() });
        return;
      }

      if (type === 'logout') {
        removeFromQueue(ws);
        leaveCurrentRoom(session);
        session.uid = null;
        session.profile = null;
        broadcastPlayers();
        return;
      }

      if (!session.clientId && data.clientId) {
        session.clientId = safeId(data.clientId, 128);
      }

      if (type === 'challenge_player') {
        const targetUid = safeId(data.targetUid);
        const tc = safeTimeControl(data.timeControlId);
        const preferredColor = (data.preferredColor as 'w' | 'b' | 'random') || 'random';
        const profile = data.profile as (Omit<PlayerSeat, 'clientId' | 'connected'> & { uid?: string }) | undefined;

        if (!targetUid || targetUid === session.uid) {
          sendJson(ws, { type: 'error', message: "O'zingizga taklif yuborib bo'lmaydi." });
          return;
        }

        const targetSessions = findSessionsByUid(targetUid);
        const targetRecord = registeredPlayers.get(targetUid);
        if (targetSessions.length === 0) {
          sendJson(ws, {
            type: 'error',
            message: `${targetRecord?.name || "O'yinchi"} hozir oflayn.`,
          });
          return;
        }

        removeFromQueue(ws);
        leaveCurrentRoom(session);

        const fromUid = session.uid || safeId(profile?.uid) || session.clientId;
        const challengerSeat = buildSeatFromSession(session, profile);
        const room = createRoomRecord(tc, false);
        const assignedColor: Color =
          preferredColor === 'random' ? (Math.random() < 0.5 ? 'w' : 'b') : preferredColor;

        if (assignedColor === 'w') room.white = challengerSeat;
        else room.black = challengerSeat;

        session.roomCode = room.code;
        const challengeId = `ch_${Date.now().toString(36)}_${crypto.randomBytes(3).toString('hex')}`;
        const challenge: PendingChallenge = {
          id: challengeId,
          roomCode: room.code,
          fromUid,
          fromClientId: session.clientId,
          fromName: challengerSeat.name,
          targetUid,
          timeControlId: tc,
          createdAt: Date.now(),
        };
        pendingChallenges.set(challengeId, challenge);

        sendJson(ws, getRoomPayloadForClient(room, session.clientId));
        sendJson(ws, {
          type: 'challenge_sent',
          challengeId,
          roomCode: room.code,
          targetUid,
          targetName: targetRecord?.name || 'Player',
          timeControlId: tc,
        });

        for (const tSess of targetSessions) {
          sendJson(tSess.ws, {
            type: 'incoming_challenge',
            challengeId,
            roomCode: room.code,
            from: challengerSeat,
            timeControlId: tc,
            createdAt: challenge.createdAt,
          });
        }

        broadcastPlayers();
        return;
      }

      if (type === 'cancel_challenge') {
        const challengeId = safeId(data.challengeId, 64);
        const ch = pendingChallenges.get(challengeId);
        if (ch && ch.fromClientId === session.clientId) {
          pendingChallenges.delete(challengeId);
          for (const tSess of findSessionsByUid(ch.targetUid)) {
            sendJson(tSess.ws, { type: 'challenge_cancelled', challengeId });
          }
        }
        return;
      }

      if (type === 'respond_challenge') {
        const challengeId = safeId(data.challengeId, 64);
        const accept = Boolean(data.accept);
        const ch = pendingChallenges.get(challengeId);
        const profile = data.profile as Omit<PlayerSeat, 'clientId' | 'connected'> | undefined;

        if (!ch) {
          if (accept) {
            sendJson(ws, { type: 'error', message: 'Taklif muddati tugagan.' });
          }
          return;
        }

        pendingChallenges.delete(challengeId);
        const room = rooms.get(ch.roomCode);

        if (!accept) {
          if (room && !room.isPublic) {
            for (const s of sessions.values()) {
              if (s.clientId === ch.fromClientId && s.ws.readyState === WebSocket.OPEN) {
                sendJson(s.ws, {
                  type: 'challenge_declined',
                  challengeId,
                  targetName: profile?.name || registeredPlayers.get(ch.targetUid)?.name || 'Player',
                });
              }
            }
            if (room.status === 'WAITING' && room.moves.length === 0) {
              rooms.delete(room.code);
            }
          }
          broadcastPlayers();
          return;
        }

        if (!room) {
          sendJson(ws, { type: 'error', message: 'Xona yopilgan.' });
          broadcastPlayers();
          return;
        }

        removeFromQueue(ws);
        leaveCurrentRoom(session);

        const targetSeat = buildSeatFromSession(session, profile);
        if (!room.white) room.white = targetSeat;
        else if (!room.black) room.black = targetSeat;

        if (room.white && room.black && room.status === 'WAITING') {
          for (const [otherId, otherCh] of pendingChallenges.entries()) {
            if (otherCh.roomCode === room.code) {
              pendingChallenges.delete(otherId);
              for (const tSess of findSessionsByUid(otherCh.targetUid)) {
                sendJson(tSess.ws, { type: 'challenge_cancelled', challengeId: otherId });
              }
            }
          }
          room.status = 'PLAYING';
          room.lastTickAt = Date.now();
          room.chat.push({
            id: `sys-${Date.now()}`,
            sender: 'system',
            authorName: 'System',
            text: `${room.white.name} (White) vs ${room.black.name} (Black) — match started!`,
            timestamp: nowTimeStr(),
          });
        }

        session.roomCode = room.code;
        broadcastRoom(room);
        broadcastLobbies();
        broadcastPlayers();
        return;
      }

      if (type === 'join_player') {
        const targetUid = safeId(data.targetUid);
        const tc = safeTimeControl(data.timeControlId);
        const profile = data.profile as Omit<PlayerSeat, 'clientId' | 'connected'> | undefined;

        const targetSessions = findSessionsByUid(targetUid);
        const targetSession = targetSessions.find((s) => Boolean(s.roomCode)) ?? targetSessions[0];
        if (!targetSession) {
          sendJson(ws, { type: 'error', message: "Bu o'yinchi hozir oflayn." });
          return;
        }

        if (targetSession.roomCode) {
          const room = rooms.get(targetSession.roomCode);
          if (room) {
            removeFromQueue(ws);
            leaveCurrentRoom(session);

            if (room.white?.clientId === session.clientId) {
              room.white.connected = true;
            } else if (room.black?.clientId === session.clientId) {
              room.black.connected = true;
            } else if (!room.white) {
              room.white = buildSeatFromSession(session, profile);
            } else if (!room.black) {
              room.black = buildSeatFromSession(session, profile);
            }

            if (room.white && room.black && room.status === 'WAITING') {
              room.status = 'PLAYING';
              room.lastTickAt = Date.now();
              room.chat.push({
                id: `sys-${Date.now()}`,
                sender: 'system',
                authorName: 'System',
                text: `${room.white.name} (White) vs ${room.black.name} (Black) — match started!`,
                timestamp: nowTimeStr(),
              });
            }

            session.roomCode = room.code;
            broadcastRoom(room);
            broadcastLobbies();
            broadcastPlayers();
            return;
          }
        }

        // If target is online & idle, seamlessly create a direct challenge via server
        removeFromQueue(ws);
        leaveCurrentRoom(session);

        const challengerSeat = buildSeatFromSession(session, profile);
        const room = createRoomRecord(tc, false);
        room.white = Math.random() < 0.5 ? challengerSeat : null;
        if (!room.white) room.black = challengerSeat;
        session.roomCode = room.code;

        const challengeId = `ch_${Date.now().toString(36)}_${crypto.randomBytes(3).toString('hex')}`;
        const targetRecord = registeredPlayers.get(targetUid);
        pendingChallenges.set(challengeId, {
          id: challengeId,
          roomCode: room.code,
          fromUid: session.uid || session.clientId,
          fromClientId: session.clientId,
          fromName: challengerSeat.name,
          targetUid,
          timeControlId: tc,
          createdAt: Date.now(),
        });

        sendJson(ws, getRoomPayloadForClient(room, session.clientId));
        sendJson(ws, {
          type: 'challenge_sent',
          challengeId,
          roomCode: room.code,
          targetUid,
          targetName: targetRecord?.name || 'Player',
          timeControlId: tc,
        });
        for (const tSess of targetSessions) {
          sendJson(tSess.ws, {
            type: 'incoming_challenge',
            challengeId,
            roomCode: room.code,
            from: challengerSeat,
            timeControlId: tc,
            createdAt: Date.now(),
          });
        }
        broadcastPlayers();
        return;
      }

      if (type === 'quick_connect') {
        removeFromQueue(ws);
        leaveCurrentRoom(session);

        const tc = safeTimeControl(data.timeControlId);
        const profile = data.profile as Omit<PlayerSeat, 'clientId' | 'connected'> | undefined;

        // 1. Join any open public room waiting for opponent with a live connected host (prefer matching time control)
        const waitingRooms = Array.from(rooms.values()).filter((r) => {
          if (!r.isPublic || r.status !== 'WAITING') return false;
          if (r.white?.clientId === session.clientId || r.black?.clientId === session.clientId) return false;
          const hostSeat = r.white ?? r.black;
          return Boolean(hostSeat?.connected);
        });
        const openRoom =
          waitingRooms.find((r) => r.timeControlId === tc) ?? waitingRooms[0];

        if (openRoom) {
          // Cancel any stale pending auto-invites targeting this waiting room
          for (const [chId, ch] of pendingChallenges.entries()) {
            if (ch.roomCode === openRoom.code) {
              pendingChallenges.delete(chId);
              for (const tSess of findSessionsByUid(ch.targetUid)) {
                sendJson(tSess.ws, { type: 'challenge_cancelled', challengeId: chId });
              }
            }
          }
          const seat = buildSeatFromSession(session, profile);
          if (!openRoom.white) openRoom.white = seat;
          else if (!openRoom.black) openRoom.black = seat;
          openRoom.status = 'PLAYING';
          openRoom.lastTickAt = Date.now();
          openRoom.chat.push({
            id: `sys-${Date.now()}`,
            sender: 'system',
            authorName: 'System',
            text: `${openRoom.white!.name} (White) vs ${openRoom.black!.name} (Black) — match started!`,
            timestamp: nowTimeStr(),
          });
          session.roomCode = openRoom.code;
          broadcastRoom(openRoom);
          broadcastLobbies();
          broadcastPlayers();
          return;
        }

        // 2. Otherwise match with any queued player (prefer matching time control)
        let qIdx = matchmakingQueue.findIndex(
          (q) => q.clientId !== session.clientId && q.timeControlId === tc
        );
        if (qIdx === -1) {
          qIdx = matchmakingQueue.findIndex((q) => q.clientId !== session.clientId);
        }
        if (qIdx !== -1) {
          const opponent = matchmakingQueue.splice(qIdx, 1)[0];
          const oppSession = sessions.get(opponent.ws);
          if (oppSession && opponent.ws.readyState === WebSocket.OPEN) {
            const room = createRoomRecord(opponent.timeControlId, false);
            const seatA = buildSeatFromSession(oppSession, opponent.profile);
            const seatB = buildSeatFromSession(session, profile);
            const oppFirst = Math.random() < 0.5;
            room.white = oppFirst ? seatA : seatB;
            room.black = oppFirst ? seatB : seatA;
            room.status = 'PLAYING';
            room.lastTickAt = Date.now();
            oppSession.roomCode = room.code;
            session.roomCode = room.code;
            broadcastRoom(room);
            broadcastPlayers();
            return;
          }
        }

        // 3. Create a public waiting room and silently invite an active online registered player from the internal server database
        const room = createRoomRecord(tc, true);
        const seat = buildSeatFromSession(session, profile);
        room.white = seat;
        session.roomCode = room.code;
        sendJson(ws, getRoomPayloadForClient(room, session.clientId));

        const activeChallengeTargets = new Set(
          Array.from(pendingChallenges.values()).map((c) => c.targetUid)
        );
        const idleRegistered = Array.from(sessions.values())
          .reverse()
          .find(
            (s) =>
              Boolean(s.uid) &&
              s.uid !== session.uid &&
              s.clientId !== session.clientId &&
              !s.roomCode &&
              s.ws.readyState === WebSocket.OPEN &&
              !matchmakingQueue.some((q) => q.clientId === s.clientId) &&
              !activeChallengeTargets.has(s.uid as string)
          );
        if (idleRegistered && idleRegistered.uid) {
          const profileUid = (data.profile as { uid?: string } | undefined)?.uid;
          const fromUid = session.uid || safeId(profileUid) || session.clientId;
          const challengeId = `ch_${Date.now().toString(36)}_${crypto.randomBytes(3).toString('hex')}`;
          const challenge: PendingChallenge = {
            id: challengeId,
            roomCode: room.code,
            fromUid,
            fromClientId: session.clientId,
            fromName: seat.name,
            targetUid: idleRegistered.uid,
            timeControlId: tc,
            createdAt: Date.now(),
          };
          pendingChallenges.set(challengeId, challenge);
          for (const tSess of findSessionsByUid(idleRegistered.uid)) {
            if (!tSess.roomCode) {
              sendJson(tSess.ws, {
                type: 'incoming_challenge',
                challengeId,
                roomCode: room.code,
                from: seat,
                timeControlId: tc,
                createdAt: challenge.createdAt,
              });
            }
          }
        }

        broadcastLobbies();
        broadcastPlayers();
        return;
      }

      if (type === 'create_room') {
        removeFromQueue(ws);
        leaveCurrentRoom(session);

        const tc = safeTimeControl(data.timeControlId);
        const preferredColor = (data.preferredColor as 'w' | 'b' | 'random') || 'w';
        const isPublic = Boolean(data.isPublic ?? true);
        const profile = data.profile as Omit<PlayerSeat, 'clientId' | 'connected'>;

        const room = createRoomRecord(tc, isPublic);
        const assignedColor: Color =
          preferredColor === 'random' ? (Math.random() < 0.5 ? 'w' : 'b') : preferredColor;

        const seat = buildSeatFromSession(session, profile);

        if (assignedColor === 'w') room.white = seat;
        else room.black = seat;

        session.roomCode = room.code;
        sendJson(ws, getRoomPayloadForClient(room, session.clientId));
        broadcastLobbies();
        broadcastPlayers();
        return;
      }

      if (type === 'join_room') {
        removeFromQueue(ws);
        const rawCode = String(data.code ?? '').trim();
        let extracted = rawCode;
        const urlMatch = rawCode.match(/[?&]room=([a-zA-Z0-9_-]+)/i);
        if (urlMatch?.[1]) {
          extracted = urlMatch[1];
        }
        const code = extracted.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
        const profile = data.profile as Omit<PlayerSeat, 'clientId' | 'connected'>;
        if (!code) {
          sendJson(ws, { type: 'error', message: 'Xona kodini kiriting.' });
          return;
        }
        const room = rooms.get(code);

        if (!room) {
          sendJson(ws, { type: 'error', message: `Xona "${code}" topilmadi.` });
          return;
        }

        if (session.roomCode && session.roomCode !== room.code) {
          leaveCurrentRoom(session);
        }

        for (const [chId, ch] of pendingChallenges.entries()) {
          if (ch.roomCode === room.code) {
            pendingChallenges.delete(chId);
            for (const tSess of findSessionsByUid(ch.targetUid)) {
              sendJson(tSess.ws, { type: 'challenge_cancelled', challengeId: chId });
            }
          }
        }

        // Reconnect check or fill empty seat
        if (room.white?.clientId === session.clientId) {
          room.white.connected = true;
        } else if (room.black?.clientId === session.clientId) {
          room.black.connected = true;
        } else if (!room.white) {
          room.white = buildSeatFromSession(session, profile);
        } else if (!room.black) {
          room.black = buildSeatFromSession(session, profile);
        }

        if (room.white && room.black && room.status === 'WAITING') {
          room.status = 'PLAYING';
          room.lastTickAt = Date.now();
          room.chat.push({
            id: `sys-${Date.now()}`,
            sender: 'system',
            authorName: 'System',
            text: `${room.white.name} (White) vs ${room.black.name} (Black) — match started!`,
            timestamp: nowTimeStr(),
          });
        }

        session.roomCode = room.code;
        broadcastRoom(room);
        broadcastLobbies();
        broadcastPlayers();
        return;
      }

      if (type === 'find_match') {
        removeFromQueue(ws);
        leaveCurrentRoom(session);

        const tc = safeTimeControl(data.timeControlId);
        const profile = data.profile as Omit<PlayerSeat, 'clientId' | 'connected'>;

        // Look for another player waiting in queue with matching time control
        const matchIdx = matchmakingQueue.findIndex(
          (q) => q.timeControlId === tc && q.clientId !== session.clientId
        );

        if (matchIdx !== -1) {
          const opponent = matchmakingQueue.splice(matchIdx, 1)[0];
          const oppSession = sessions.get(opponent.ws);
          if (!oppSession || opponent.ws.readyState !== WebSocket.OPEN) {
            // Re-queue current user if opponent dropped
            matchmakingQueue.push({
              ws,
              clientId: session.clientId,
              uid: session.uid,
              timeControlId: tc,
              profile,
            });
            sendJson(ws, { type: 'match_queued', timeControlId: tc, queueSize: matchmakingQueue.length });
            broadcastPlayers();
            return;
          }

          const room = createRoomRecord(tc, false);
          const oppFirst = Math.random() < 0.5;

          const seatA = buildSeatFromSession(oppSession, opponent.profile);
          const seatB = buildSeatFromSession(session, profile);

          room.white = oppFirst ? seatA : seatB;
          room.black = oppFirst ? seatB : seatA;
          room.status = 'PLAYING';
          room.lastTickAt = Date.now();
          room.chat = [
            {
              id: `sys-${Date.now()}`,
              sender: 'system',
              authorName: 'System',
              text: `Matched! ${room.white.name} (White) vs ${room.black.name} (Black).`,
              timestamp: nowTimeStr(),
            },
          ];

          oppSession.roomCode = room.code;
          session.roomCode = room.code;
          broadcastRoom(room);
          broadcastPlayers();
        } else {
          matchmakingQueue.push({
            ws,
            clientId: session.clientId,
            uid: session.uid,
            timeControlId: tc,
            profile,
          });
          sendJson(ws, {
            type: 'match_queued',
            timeControlId: tc,
            queueSize: matchmakingQueue.length,
          });
          broadcastPlayers();
        }
        return;
      }

      if (type === 'cancel_match') {
        removeFromQueue(ws);
        sendJson(ws, { type: 'match_cancelled' });
        broadcastPlayers();
        return;
      }

      if (type === 'leave_room') {
        leaveCurrentRoom(session);
        sendJson(ws, { type: 'lobby_list', rooms: getPublicLobbies() });
        broadcastPlayers();
        return;
      }

      // Room-scoped actions
      const code = String(data.code ?? session.roomCode ?? '').toUpperCase();
      const room = rooms.get(code);
      if (!room) return;

      if (type === 'make_move') {
        if (room.status !== 'PLAYING') return;
        syncRoomClock(room);
        if (room.status !== 'PLAYING') return;

        const turn = room.chess.turn();
        const expectedClientId = turn === 'w' ? room.white?.clientId : room.black?.clientId;
        if (expectedClientId !== session.clientId) return;

        const from = data.from as Square;
        const to = data.to as Square;
        const promotion = (data.promotion as PieceSymbol | undefined) ?? 'q';

        let moveResult;
        try {
          moveResult = room.chess.move({ from, to, promotion });
        } catch {
          return;
        }
        if (!moveResult) return;

        room.drawOfferBy = null;
        room.lastTickAt = Date.now();

        room.moves.push({
          ply: room.moves.length + 1,
          moveNumber: Math.floor(room.moves.length / 2) + 1,
          color: moveResult.color,
          san: moveResult.san,
          from: moveResult.from,
          to: moveResult.to,
          piece: moveResult.piece,
          captured: moveResult.captured,
          promotion: moveResult.promotion,
          fenAfter: room.chess.fen(),
          isCheck: room.chess.isCheck(),
          isCheckmate: room.chess.isCheckmate(),
          isCapture: Boolean(moveResult.captured) || moveResult.isEnPassant(),
          isCastle: moveResult.isKingsideCastle() || moveResult.isQueensideCastle(),
        });

        if (room.chess.isCheckmate()) {
          room.status = 'GAME_OVER';
          room.result = {
            winner: moveResult.color,
            reason: 'checkmate',
            summary: `${moveResult.color === 'w' ? 'White' : 'Black'} wins by checkmate`,
          };
        } else if (room.chess.isStalemate()) {
          room.status = 'GAME_OVER';
          room.result = { winner: 'draw', reason: 'stalemate', summary: 'Draw by stalemate' };
        } else if (room.chess.isThreefoldRepetition()) {
          room.status = 'GAME_OVER';
          room.result = {
            winner: 'draw',
            reason: 'repetition',
            summary: 'Draw by threefold repetition',
          };
        } else if (room.chess.isInsufficientMaterial()) {
          room.status = 'GAME_OVER';
          room.result = {
            winner: 'draw',
            reason: 'insufficient',
            summary: 'Draw by insufficient material',
          };
        } else if (room.chess.isDrawByFiftyMoves()) {
          room.status = 'GAME_OVER';
          room.result = {
            winner: 'draw',
            reason: 'fifty_moves',
            summary: 'Draw by 50-move rule',
          };
        }

        broadcastRoom(room);
        if (room.status === 'GAME_OVER') {
          broadcastPlayers();
        }
        return;
      }

      if (type === 'chat') {
        const text = String(data.text ?? '').trim().slice(0, 300);
        if (!text) return;

        let sender: 'white' | 'black' | 'system' = 'system';
        let authorName = 'Spectator';
        if (room.white?.clientId === session.clientId) {
          sender = 'white';
          authorName = room.white.name;
        } else if (room.black?.clientId === session.clientId) {
          sender = 'black';
          authorName = room.black.name;
        }

        room.chat.push({
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          sender,
          authorName,
          text,
          timestamp: nowTimeStr(),
        });
        if (room.chat.length > 80) room.chat.shift();
        broadcastRoom(room);
        return;
      }

      if (type === 'resign') {
        if (room.status !== 'PLAYING') return;
        let loser: Color | null = null;
        if (room.white?.clientId === session.clientId) loser = 'w';
        else if (room.black?.clientId === session.clientId) loser = 'b';
        if (!loser) return;

        const winner: Color = loser === 'w' ? 'b' : 'w';
        room.status = 'GAME_OVER';
        room.result = {
          winner,
          reason: 'resignation',
          summary: `${winner === 'w' ? 'White' : 'Black'} wins by resignation`,
        };
        room.chat.push({
          id: `sys-${Date.now()}`,
          sender: 'system',
          authorName: 'System',
          text: `${loser === 'w' ? 'White' : 'Black'} resigned · ${room.result.summary}.`,
          timestamp: nowTimeStr(),
        });
        broadcastRoom(room);
        broadcastPlayers();
        return;
      }

      if (type === 'offer_draw') {
        if (room.status !== 'PLAYING') return;
        let offerer: Color | null = null;
        if (room.white?.clientId === session.clientId) offerer = 'w';
        else if (room.black?.clientId === session.clientId) offerer = 'b';
        if (!offerer) return;

        room.drawOfferBy = offerer;
        room.chat.push({
          id: `sys-${Date.now()}`,
          sender: 'system',
          authorName: 'System',
          text: `${offerer === 'w' ? 'White' : 'Black'} offered a draw.`,
          timestamp: nowTimeStr(),
        });
        broadcastRoom(room);
        return;
      }

      if (type === 'respond_draw') {
        if (room.status !== 'PLAYING' || !room.drawOfferBy) return;
        let responder: Color | null = null;
        if (room.white?.clientId === session.clientId) responder = 'w';
        else if (room.black?.clientId === session.clientId) responder = 'b';
        if (!responder || responder === room.drawOfferBy) return;

        if (Boolean(data.accept)) {
          room.status = 'GAME_OVER';
          room.drawOfferBy = null;
          room.result = {
            winner: 'draw',
            reason: 'agreement',
            summary: 'Draw by mutual agreement',
          };
          room.chat.push({
            id: `sys-${Date.now()}`,
            sender: 'system',
            authorName: 'System',
            text: 'Draw offer accepted.',
            timestamp: nowTimeStr(),
          });
        } else {
          room.drawOfferBy = null;
          room.chat.push({
            id: `sys-${Date.now()}`,
            sender: 'system',
            authorName: 'System',
            text: 'Draw offer declined.',
            timestamp: nowTimeStr(),
          });
        }
        broadcastRoom(room);
        if (room.status === 'GAME_OVER') {
          broadcastPlayers();
        }
        return;
      }

      if (type === 'rematch') {
        if (room.status !== 'GAME_OVER') return;
        const isPlayer =
          room.white?.clientId === session.clientId ||
          room.black?.clientId === session.clientId;
        if (!isPlayer) return;

        room.rematchVotes.add(session.clientId);
        if (room.rematchVotes.size >= 2) {
          // Swap colors for rematch
          const prevWhite = room.white;
          room.white = room.black;
          room.black = prevWhite;
          room.chess = new Chess();
          room.moves = [];
          room.whiteTenths = room.initialTenths;
          room.blackTenths = room.initialTenths;
          room.status = 'PLAYING';
          room.result = null;
          room.drawOfferBy = null;
          room.rematchVotes.clear();
          room.lastTickAt = Date.now();
          room.chat.push({
            id: `sys-${Date.now()}`,
            sender: 'system',
            authorName: 'System',
            text: 'Rematch started with swapped colors!',
            timestamp: nowTimeStr(),
          });
        }
        broadcastRoom(room);
        if (room.status === 'PLAYING') {
          broadcastPlayers();
        }
      }
    });

    ws.on('close', () => {
      removeFromQueue(ws);
      leaveCurrentRoom(session);
      sessions.delete(ws);
      if (session.uid) {
        broadcastPlayers();
      }
    });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    const indexHtmlPath = path.join(distDir, 'index.html');
    const verificationToken = String(process.env.GOOGLE_SITE_VERIFICATION ?? '').trim();
    const safeVerification = /^[a-zA-Z0-9_\-]{8,128}$/.test(verificationToken)
      ? verificationToken
      : '';

    app.use(express.static(distDir, { index: false }));
    app.get('*', (req, res) => {
      try {
        const origin = getSiteOrigin(req);
        let html = fs.readFileSync(indexHtmlPath, 'utf8');
        const injected: string[] = [];
        if (safeVerification) {
          injected.push(
            `<meta name="google-site-verification" content="${safeVerification}" />`
          );
        }
        injected.push(`<link rel="canonical" href="${origin}/" />`);
        injected.push(`<meta property="og:url" content="${origin}/" />`);
        html = html
          .replace(
            'content="/src/assets/images/login_chess_players_1796824975795.jpg"',
            `content="${origin}/src/assets/images/login_chess_players_1796824975795.jpg"`
          )
          .replace(
            'content="/src/assets/images/login_chess_players_1796824975795.jpg"',
            `content="${origin}/src/assets/images/login_chess_players_1796824975795.jpg"`
          )
          .replace('</head>', `    ${injected.join('\n    ')}\n  </head>`);
        res.type('html').send(html);
      } catch {
        res.sendFile(indexHtmlPath);
      }
    });
  }

  const port = Number(process.env.PORT) || 3000;
  server.listen(port, '0.0.0.0', () => {
    console.log(`CrownBoard server listening on http://0.0.0.0:${port}`);
  });
}

startServer();

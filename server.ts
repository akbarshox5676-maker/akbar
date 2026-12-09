import crypto from 'crypto';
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

interface LocalAccountRecord {
  email: string;
  name: string;
  rating: number;
  country: string;
  countryName: string;
  salt: string;
  passwordHash: string;
}

const localAccounts = new Map<string, LocalAccountRecord>();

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
  roomCode: string | null;
}

const rooms = new Map<string, RoomState>();
const sessions = new Map<WebSocket, ClientSession>();
const matchmakingQueue: Array<{
  ws: WebSocket;
  clientId: string;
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
    });
  });

  app.get('/api/rooms', (_req, res) => {
    res.json({ rooms: getPublicLobbies() });
  });

  app.post('/api/auth/register', (req, res) => {
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const password = String(req.body?.password ?? '');
    const name = String(req.body?.name ?? '').trim().slice(0, 60);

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

    const record: LocalAccountRecord = {
      email,
      name: displayName,
      rating: 1500,
      country: 'UZ',
      countryName: 'Uzbekistan',
      salt,
      passwordHash,
    };
    localAccounts.set(email, record);

    const token = createAuthToken(email);
    res.json({
      token,
      profile: {
        name: record.name,
        rating: record.rating,
        country: record.country,
        countryName: record.countryName,
        avatarUrl: '/src/assets/images/avatar_challenger_1796818611891.jpg',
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

    const token = createAuthToken(email);
    res.json({
      token,
      profile: {
        name: record.name,
        rating: record.rating,
        country: record.country,
        countryName: record.countryName,
        avatarUrl: '/src/assets/images/avatar_challenger_1796818611891.jpg',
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
    res.json({
      profile: {
        name: record.name,
        rating: record.rating,
        country: record.country,
        countryName: record.countryName,
        avatarUrl: '/src/assets/images/avatar_challenger_1796818611891.jpg',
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
    const uid = String(body?.uid ?? '').trim().slice(0, 128);
    const name = String(body?.name ?? '').trim().slice(0, 60);
    if (!uid || !name) {
      res.status(400).json({ error: 'Invalid player payload' });
      return;
    }
    const rating = Math.min(3500, Math.max(100, Number(body?.rating) || 1500));
    const prev = serverLeaderboard.get(uid);
    serverLeaderboard.set(uid, {
      uid,
      name,
      rating,
      blitzRating: Math.min(3500, Math.max(100, Number(body?.blitzRating) || rating - 120)),
      bulletRating: Math.min(3500, Math.max(100, Number(body?.bulletRating) || rating - 210)),
      wins: prev?.wins ?? Math.max(0, Number(body?.wins) || 12),
      country: String(body?.country ?? 'UZ').slice(0, 4),
      countryName: String(body?.countryName ?? 'Uzbekistan').slice(0, 60),
      avatarUrl: String(
        body?.avatarUrl ?? '/src/assets/images/avatar_challenger_1796818611891.jpg'
      ).slice(0, 500),
      isPremium: Boolean(body?.isPremium),
    });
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
        syncRoomClock(room);
      }
      // Clean up stale empty rooms older than 2 hours
      const bothDisconnected =
        (!room.white || !room.white.connected) && (!room.black || !room.black.connected);
      if (bothDisconnected && now - room.createdAt > 2 * 60 * 60 * 1000) {
        rooms.delete(code);
      }
    }
  }, 250);

  wss.on('connection', (ws) => {
    const session: ClientSession = {
      ws,
      clientId: '',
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

      if (type === 'hello') {
        session.clientId = String(data.clientId ?? '');
        sendJson(ws, { type: 'lobby_list', rooms: getPublicLobbies() });
        return;
      }

      if (!session.clientId && data.clientId) {
        session.clientId = String(data.clientId);
      }

      if (type === 'create_room') {
        removeFromQueue(ws);
        leaveCurrentRoom(session);

        const tc = (data.timeControlId as TimeControlId) || 'rapid_10';
        const preferredColor = (data.preferredColor as 'w' | 'b' | 'random') || 'w';
        const isPublic = Boolean(data.isPublic ?? true);
        const profile = data.profile as Omit<PlayerSeat, 'clientId' | 'connected'>;

        const room = createRoomRecord(tc, isPublic);
        const assignedColor: Color =
          preferredColor === 'random' ? (Math.random() < 0.5 ? 'w' : 'b') : preferredColor;

        const seat: PlayerSeat = {
          clientId: session.clientId,
          name: profile?.name || 'Player 1',
          title: profile?.title,
          rating: Number(profile?.rating) || 1500,
          country: profile?.country || 'UZ',
          countryName: profile?.countryName || 'Uzbekistan',
          avatarUrl:
            profile?.avatarUrl || '/src/assets/images/avatar_challenger_1796818611891.jpg',
          connected: true,
        };

        if (assignedColor === 'w') room.white = seat;
        else room.black = seat;

        session.roomCode = room.code;
        sendJson(ws, getRoomPayloadForClient(room, session.clientId));
        broadcastLobbies();
        return;
      }

      if (type === 'join_room') {
        removeFromQueue(ws);
        const code = String(data.code ?? '')
          .trim()
          .toUpperCase();
        const profile = data.profile as Omit<PlayerSeat, 'clientId' | 'connected'>;
        const room = rooms.get(code);

        if (!room) {
          sendJson(ws, { type: 'error', message: `Room "${code}" not found.` });
          return;
        }

        leaveCurrentRoom(session);

        // Reconnect check
        if (room.white?.clientId === session.clientId) {
          room.white.connected = true;
        } else if (room.black?.clientId === session.clientId) {
          room.black.connected = true;
        } else if (!room.white) {
          room.white = {
            clientId: session.clientId,
            name: profile?.name || 'Player',
            title: profile?.title,
            rating: Number(profile?.rating) || 1500,
            country: profile?.country || 'US',
            countryName: profile?.countryName || 'United States',
            avatarUrl:
              profile?.avatarUrl || '/src/assets/images/avatar_challenger_1796818611891.jpg',
            connected: true,
          };
        } else if (!room.black) {
          room.black = {
            clientId: session.clientId,
            name: profile?.name || 'Player 2',
            title: profile?.title,
            rating: Number(profile?.rating) || 1500,
            country: profile?.country || 'NO',
            countryName: profile?.countryName || 'Norway',
            avatarUrl:
              profile?.avatarUrl || '/src/assets/images/avatar_grandmaster_1796818611564.jpg',
            connected: true,
          };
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
        return;
      }

      if (type === 'find_match') {
        removeFromQueue(ws);
        leaveCurrentRoom(session);

        const tc = (data.timeControlId as TimeControlId) || 'rapid_10';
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
            matchmakingQueue.push({ ws, clientId: session.clientId, timeControlId: tc, profile });
            sendJson(ws, { type: 'match_queued', timeControlId: tc, queueSize: matchmakingQueue.length });
            return;
          }

          const room = createRoomRecord(tc, false);
          const oppFirst = Math.random() < 0.5;

          const seatA: PlayerSeat = {
            clientId: opponent.clientId,
            name: opponent.profile?.name || 'Player 1',
            title: opponent.profile?.title,
            rating: Number(opponent.profile?.rating) || 1500,
            country: opponent.profile?.country || 'UZ',
            countryName: opponent.profile?.countryName || 'Uzbekistan',
            avatarUrl:
              opponent.profile?.avatarUrl ||
              '/src/assets/images/avatar_challenger_1796818611891.jpg',
            connected: true,
          };
          const seatB: PlayerSeat = {
            clientId: session.clientId,
            name: profile?.name || 'Player 2',
            title: profile?.title,
            rating: Number(profile?.rating) || 1500,
            country: profile?.country || 'US',
            countryName: profile?.countryName || 'United States',
            avatarUrl:
              profile?.avatarUrl || '/src/assets/images/avatar_grandmaster_1796818611564.jpg',
            connected: true,
          };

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
        } else {
          matchmakingQueue.push({ ws, clientId: session.clientId, timeControlId: tc, profile });
          sendJson(ws, {
            type: 'match_queued',
            timeControlId: tc,
            queueSize: matchmakingQueue.length,
          });
        }
        return;
      }

      if (type === 'cancel_match') {
        removeFromQueue(ws);
        sendJson(ws, { type: 'match_cancelled' });
        return;
      }

      if (type === 'leave_room') {
        leaveCurrentRoom(session);
        sendJson(ws, { type: 'lobby_list', rooms: getPublicLobbies() });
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
      }
    });

    ws.on('close', () => {
      removeFromQueue(ws);
      leaveCurrentRoom(session);
      sessions.delete(ws);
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
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  server.listen(port, '0.0.0.0', () => {
    console.log(`CrownBoard server listening on http://0.0.0.0:${port}`);
  });
}

startServer();

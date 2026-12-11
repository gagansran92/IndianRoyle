import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import express from 'express';
import { WebSocketServer, WebSocket } from 'ws';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

interface IndianServerNode {
  id: string;
  name: string;
  city: string;
  code: string;
  datacenter: string;
  baseLatencyOffsetMs: number;
  tickRateHz: number;
  capacity: number;
}

const INDIAN_SERVERS: IndianServerNode[] = [
  {
    id: 'in-west',
    name: 'Mumbai Central',
    city: 'Mumbai, MH',
    code: 'IN-WEST-01',
    datacenter: 'Navi Mumbai Edge',
    baseLatencyOffsetMs: 14,
    tickRateHz: 60,
    capacity: 200,
  },
  {
    id: 'in-north',
    name: 'New Delhi NCR',
    city: 'New Delhi, DL',
    code: 'IN-NORTH-01',
    datacenter: 'Noida Sector-62',
    baseLatencyOffsetMs: 19,
    tickRateHz: 60,
    capacity: 200,
  },
  {
    id: 'in-south',
    name: 'Bengaluru Tech',
    city: 'Bengaluru, KA',
    code: 'IN-SOUTH-01',
    datacenter: 'Whitefield Core',
    baseLatencyOffsetMs: 17,
    tickRateHz: 60,
    capacity: 200,
  },
  {
    id: 'in-east',
    name: 'Chennai Coast',
    city: 'Chennai, TN',
    code: 'IN-EAST-01',
    datacenter: 'Ambattur Hub',
    baseLatencyOffsetMs: 22,
    tickRateHz: 60,
    capacity: 200,
  },
];

interface LeaderboardEntry {
  id: string;
  playerName: string;
  regionId: string;
  characterId: string;
  rank: number;
  kills: number;
  headshots: number;
  damage: number;
  survivalSec: number;
  booyah: boolean;
  timestamp: number;
}

interface PlayerProfileRecord {
  uid: string;
  clientToken: string;
  playerName: string;
  characterId: string;
  level: number;
  totalXp: number;
  coins: number;
  regionId: string;
  kills: number;
  booyahs: number;
  matchesPlayed: number;
  damage: number;
  selectedWeaponId: string;
  equippedGlooSkinId: string;
  lastSeen: number;
}

const DATA_DIR = path.join(__dirname, '.data');
const LEADERBOARD_FILE = path.join(DATA_DIR, 'leaderboard.json');
const PLAYERS_FILE = path.join(DATA_DIR, 'players.json');

const SEED_LEADERBOARD: LeaderboardEntry[] = [
  {
    id: 'seed-1',
    playerName: 'Aarav_PB10',
    regionId: 'in-north',
    characterId: 'veer',
    rank: 1,
    kills: 11,
    headshots: 5,
    damage: 2140,
    survivalSec: 342,
    booyah: true,
    timestamp: Date.now() - 3600 * 1000 * 5,
  },
  {
    id: 'seed-2',
    playerName: 'KabirOp_IN',
    regionId: 'in-west',
    characterId: 'rana',
    rank: 1,
    kills: 9,
    headshots: 4,
    damage: 1860,
    survivalSec: 318,
    booyah: true,
    timestamp: Date.now() - 3600 * 1000 * 3,
  },
  {
    id: 'seed-3',
    playerName: 'NishaStrike',
    regionId: 'in-south',
    characterId: 'kavya',
    rank: 1,
    kills: 8,
    headshots: 3,
    damage: 1620,
    survivalSec: 295,
    booyah: true,
    timestamp: Date.now() - 3600 * 1000 * 2,
  },
  {
    id: 'seed-4',
    playerName: 'Vikram_777',
    regionId: 'in-east',
    characterId: 'meera',
    rank: 2,
    kills: 7,
    headshots: 2,
    damage: 1410,
    survivalSec: 280,
    booyah: false,
    timestamp: Date.now() - 3600 * 1000 * 1,
  },
];

const SEED_PLAYERS: PlayerProfileRecord[] = [
  {
    uid: '1048295731',
    clientToken: 'seed-uid-1',
    playerName: 'Aarav_PB10',
    characterId: 'kabir',
    level: 62,
    totalXp: 128400,
    coins: 5840,
    regionId: 'in-north',
    kills: 312,
    booyahs: 49,
    matchesPlayed: 118,
    damage: 64200,
    selectedWeaponId: 'mp40',
    equippedGlooSkinId: 'gloo-cobra',
    lastSeen: Date.now() - 1000 * 60 * 12,
  },
  {
    uid: '2849103847',
    clientToken: 'seed-uid-2',
    playerName: 'KabirOp_IN',
    characterId: 'rana',
    level: 58,
    totalXp: 114200,
    coins: 4210,
    regionId: 'in-west',
    kills: 245,
    booyahs: 36,
    matchesPlayed: 94,
    damage: 51900,
    selectedWeaponId: 'ak47',
    equippedGlooSkinId: 'gloo-flame',
    lastSeen: Date.now() - 1000 * 60 * 24,
  },
  {
    uid: '3910482756',
    clientToken: 'seed-uid-3',
    playerName: 'NishaStrike',
    characterId: 'kavya',
    level: 54,
    totalXp: 99800,
    coins: 3680,
    regionId: 'in-south',
    kills: 198,
    booyahs: 29,
    matchesPlayed: 81,
    damage: 43120,
    selectedWeaponId: 'scar',
    equippedGlooSkinId: 'gloo-peacock',
    lastSeen: Date.now() - 1000 * 60 * 35,
  },
  {
    uid: '4729105834',
    clientToken: 'seed-uid-4',
    playerName: 'Vikram_777',
    characterId: 'vikram',
    level: 51,
    totalXp: 90400,
    coins: 2920,
    regionId: 'in-east',
    kills: 174,
    booyahs: 22,
    matchesPlayed: 75,
    damage: 38400,
    selectedWeaponId: 'm1887',
    equippedGlooSkinId: 'gloo-cyber',
    lastSeen: Date.now() - 1000 * 60 * 48,
  },
  {
    uid: '5682039147',
    clientToken: 'seed-uid-5',
    playerName: 'ZoyaSniper_UP',
    characterId: 'zoya',
    level: 64,
    totalXp: 137500,
    coins: 6400,
    regionId: 'in-north',
    kills: 356,
    booyahs: 58,
    matchesPlayed: 132,
    damage: 78500,
    selectedWeaponId: 'awm',
    equippedGlooSkinId: 'gloo-obsidian',
    lastSeen: Date.now() - 1000 * 60 * 70,
  },
  {
    uid: '6194827305',
    clientToken: 'seed-uid-6',
    playerName: 'Roshni_KL',
    characterId: 'roshni',
    level: 49,
    totalXp: 83200,
    coins: 2150,
    regionId: 'in-south',
    kills: 138,
    booyahs: 19,
    matchesPlayed: 64,
    damage: 31200,
    selectedWeaponId: 'ump',
    equippedGlooSkinId: 'gloo-ice',
    lastSeen: Date.now() - 1000 * 60 * 95,
  },
];

function loadLeaderboard(): LeaderboardEntry[] {
  try {
    if (fs.existsSync(LEADERBOARD_FILE)) {
      const raw = fs.readFileSync(LEADERBOARD_FILE, 'utf-8');
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch {
    // Fall back to seeded records if file unreadable
  }
  return [...SEED_LEADERBOARD];
}

function saveLeaderboard(entries: LeaderboardEntry[]) {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(LEADERBOARD_FILE, JSON.stringify(entries, null, 2), 'utf-8');
  } catch {
    // Ignore disk write failure in read-only environments
  }
}

function loadPlayers(): PlayerProfileRecord[] {
  try {
    if (fs.existsSync(PLAYERS_FILE)) {
      const raw = fs.readFileSync(PLAYERS_FILE, 'utf-8');
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch {
    // Fall back to seeded players
  }
  return [...SEED_PLAYERS];
}

function savePlayers(records: PlayerProfileRecord[]) {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(PLAYERS_FILE, JSON.stringify(records, null, 2), 'utf-8');
  } catch {
    // Ignore disk write failure in read-only environments
  }
}

function generateUnique10DigitUid(existing: Set<string>): string {
  for (let i = 0; i < 64; i++) {
    const first = 1 + Math.floor(Math.random() * 9);
    let rest = '';
    for (let j = 0; j < 9; j++) {
      rest += Math.floor(Math.random() * 10).toString();
    }
    const candidate = `${first}${rest}`;
    if (!existing.has(candidate)) {
      return candidate;
    }
  }
  return `${1 + Math.floor(Math.random() * 8)}${Date.now().toString().slice(-9)}`;
}

function toPublicProfile(p: PlayerProfileRecord) {
  return {
    uid: p.uid,
    playerName: p.playerName,
    characterId: p.characterId,
    level: p.level,
    coins: p.coins,
    regionId: p.regionId,
    kills: p.kills,
    booyahs: p.booyahs,
    matchesPlayed: p.matchesPlayed,
    damage: p.damage,
    selectedWeaponId: p.selectedWeaponId,
    equippedGlooSkinId: p.equippedGlooSkinId,
    lastSeen: p.lastSeen,
  };
}

let leaderboard: LeaderboardEntry[] = loadLeaderboard();
let playerProfiles: PlayerProfileRecord[] = loadPlayers();

interface RemotePlayerState {
  id: string;
  uid?: string;
  name: string;
  characterId: string;
  regionId: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
  crouch: boolean;
  hp: number;
  alive: boolean;
  weaponId: string;
  inVehicle: boolean;
  lastUpdate: number;
}

interface RoomClient {
  ws: WebSocket;
  playerId: string;
  uid: string;
  regionId: string;
  name: string;
  characterId: string;
  inMatch: boolean;
}

const roomPlayers = new Map<string, Map<string, RemotePlayerState>>();
const clients = new Map<WebSocket, RoomClient>();

for (const srv of INDIAN_SERVERS) {
  roomPlayers.set(srv.id, new Map());
}

function broadcastToRegion(regionId: string, senderWs: WebSocket | null, payload: unknown) {
  const msg = JSON.stringify(payload);
  for (const [clientWs, meta] of clients.entries()) {
    if (meta.regionId === regionId && clientWs !== senderWs && clientWs.readyState === WebSocket.OPEN) {
      clientWs.send(msg);
    }
  }
}

function broadcastVoice(senderWs: WebSocket, senderMeta: RoomClient, payload: unknown) {
  const msg = JSON.stringify(payload);
  for (const [clientWs, meta] of clients.entries()) {
    if (clientWs === senderWs || clientWs.readyState !== WebSocket.OPEN) continue;
    // Allow players on same server or across lobby/squad to hear voice packets
    if (meta.regionId === senderMeta.regionId || !senderMeta.inMatch) {
      clientWs.send(msg);
    }
  }
}

async function startServer() {
  const app = express();
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, cluster: 'india-mesh', timestamp: Date.now() });
  });

  app.get('/api/maps-config', (_req, res) => {
    res.json({
      apiKey: process.env.VITE_GOOGLE_MAPS_API_KEY || process.env.GOOGLE_MAPS_API_KEY || '',
    });
  });

  app.get('/api/servers', (_req, res) => {
    const nodes = INDIAN_SERVERS.map((srv) => {
      const activePlayers = roomPlayers.get(srv.id)?.size ?? 0;
      return {
        ...srv,
        activePlayers,
        status: 'online',
        serverTime: Date.now(),
      };
    });
    res.json({ servers: nodes });
  });

  app.get('/api/players', (_req, res) => {
    const sorted = [...playerProfiles]
      .sort((a, b) => b.lastSeen - a.lastSeen)
      .slice(0, 40)
      .map(toPublicProfile);
    res.json({ players: sorted });
  });

  app.get('/api/players/uid/:uid', (req, res) => {
    const uid = String(req.params.uid || '').trim();
    if (!/^\d{10}$/.test(uid)) {
      res.status(400).json({ error: 'UID must be exactly 10 digits (0-9).' });
      return;
    }
    const found = playerProfiles.find((p) => p.uid === uid);
    if (!found) {
      res.status(404).json({ error: `No player found with UID ${uid}.` });
      return;
    }
    res.json({ profile: toPublicProfile(found) });
  });

  app.post('/api/players/register', (req, res) => {
    const body = req.body ?? {};
    const clientToken = String(body.clientToken || '').trim().slice(0, 64);
    if (!clientToken) {
      res.status(400).json({ error: 'clientToken required' });
      return;
    }

    const existingByToken = playerProfiles.find((p) => p.clientToken === clientToken);
    const existingUids = new Set(playerProfiles.map((p) => p.uid));
    const requestedUid = typeof body.preferredUid === 'string' && /^\d{10}$/.test(body.preferredUid)
      ? body.preferredUid
      : '';

    let assignedUid = existingByToken?.uid ?? '';
    if (!assignedUid) {
      if (requestedUid && !existingUids.has(requestedUid)) {
        assignedUid = requestedUid;
      } else {
        assignedUid = generateUnique10DigitUid(existingUids);
      }
    }

    const playerName = String(body.playerName || existingByToken?.playerName || 'Veer_IN').slice(0, 20).trim() || 'Veer_IN';
    const regionId = INDIAN_SERVERS.some((s) => s.id === body.regionId) ? String(body.regionId) : (existingByToken?.regionId ?? 'in-west');
    const characterId = String(body.characterId || existingByToken?.characterId || 'veer');
    const level = Math.max(1, Math.min(100, Number(body.level) || existingByToken?.level || 48));
    const totalXp = Math.max(0, Number(body.totalXp) || existingByToken?.totalXp || 0);
    const coins = Math.max(0, Number(body.coins) ?? existingByToken?.coins ?? 500);
    const kills = Math.max(0, Number(body.kills) ?? existingByToken?.kills ?? 0);
    const booyahs = Math.max(0, Number(body.booyahs) ?? existingByToken?.booyahs ?? 0);
    const matchesPlayed = Math.max(0, Number(body.matchesPlayed) ?? existingByToken?.matchesPlayed ?? 0);
    const damage = Math.max(0, Number(body.damage) ?? existingByToken?.damage ?? 0);
    const selectedWeaponId = String(body.selectedWeaponId || existingByToken?.selectedWeaponId || 'ak47');
    const equippedGlooSkinId = String(body.equippedGlooSkinId || existingByToken?.equippedGlooSkinId || 'gloo-std');

    const updated: PlayerProfileRecord = {
      uid: assignedUid,
      clientToken,
      playerName,
      characterId,
      level,
      totalXp,
      coins,
      regionId,
      kills,
      booyahs,
      matchesPlayed,
      damage,
      selectedWeaponId,
      equippedGlooSkinId,
      lastSeen: Date.now(),
    };

    if (existingByToken) {
      playerProfiles = playerProfiles.map((p) => (p.clientToken === clientToken ? updated : p));
    } else {
      playerProfiles = [updated, ...playerProfiles].slice(0, 500);
    }
    savePlayers(playerProfiles);
    res.json({ profile: toPublicProfile(updated) });
  });

  app.get('/api/leaderboard', (req, res) => {
    const region = typeof req.query.region === 'string' ? req.query.region : 'all';
    const filtered =
      region === 'all'
        ? leaderboard
        : leaderboard.filter((item) => item.regionId === region);
    const sorted = [...filtered]
      .sort((a, b) => {
        if (a.booyah !== b.booyah) return a.booyah ? -1 : 1;
        if (b.kills !== a.kills) return b.kills - a.kills;
        return b.damage - a.damage;
      })
      .slice(0, 25);
    res.json({ entries: sorted });
  });

  app.post('/api/matches', (req, res) => {
    const body = req.body ?? {};
    const playerName = String(body.playerName || 'Survivor').slice(0, 20).trim() || 'Survivor';
    const regionId = INDIAN_SERVERS.some((s) => s.id === body.regionId) ? String(body.regionId) : 'in-west';
    const characterId = String(body.characterId || 'veer');
    const rank = Math.max(1, Math.min(24, Number(body.rank) || 24));
    const kills = Math.max(0, Math.min(50, Number(body.kills) || 0));
    const headshots = Math.max(0, Math.min(kills, Number(body.headshots) || 0));
    const damage = Math.max(0, Math.min(20000, Math.round(Number(body.damage) || 0)));
    const survivalSec = Math.max(1, Math.min(3600, Math.round(Number(body.survivalSec) || 1)));
    const booyah = Boolean(body.booyah) || rank === 1;

    const entry: LeaderboardEntry = {
      id: `m-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      playerName,
      regionId,
      characterId,
      rank,
      kills,
      headshots,
      damage,
      survivalSec,
      booyah,
      timestamp: Date.now(),
    };

    leaderboard = [entry, ...leaderboard].slice(0, 100);
    saveLeaderboard(leaderboard);
    res.status(201).json({ entry });
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (ws) => {
    ws.on('message', (raw) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(String(raw));
      } catch {
        return;
      }

      const type = String(msg.type || '');

      if (type === 'ping') {
        ws.send(
          JSON.stringify({
            type: 'pong',
            clientTime: msg.clientTime,
            serverTime: Date.now(),
          }),
        );
        return;
      }

      if (type === 'identify') {
        const regionId = INDIAN_SERVERS.some((s) => s.id === msg.regionId)
          ? String(msg.regionId)
          : 'in-west';
        const playerId = String(msg.playerId || `p-${Math.random().toString(36).slice(2, 8)}`);
        const uid = String(msg.uid || '');
        const name = String(msg.name || 'Survivor').slice(0, 18);
        const characterId = String(msg.characterId || 'veer');
        const prev = clients.get(ws);
        clients.set(ws, {
          ws,
          playerId,
          uid,
          regionId,
          name,
          characterId,
          inMatch: prev?.inMatch ?? false,
        });
        return;
      }

      if (type === 'join_room') {
        const regionId = INDIAN_SERVERS.some((s) => s.id === msg.regionId)
          ? String(msg.regionId)
          : 'in-west';
        const playerId = String(msg.playerId || `p-${Math.random().toString(36).slice(2, 8)}`);
        const uid = String(msg.uid || clients.get(ws)?.uid || '');
        const name = String(msg.name || 'Survivor').slice(0, 18);
        const characterId = String(msg.characterId || 'veer');

        // Clean up previous room if switching
        const prev = clients.get(ws);
        if (prev && prev.inMatch) {
          roomPlayers.get(prev.regionId)?.delete(prev.playerId);
          broadcastToRegion(prev.regionId, ws, {
            type: 'player_left',
            playerId: prev.playerId,
          });
        }

        clients.set(ws, { ws, playerId, uid, regionId, name, characterId, inMatch: true });

        const state: RemotePlayerState = {
          id: playerId,
          uid,
          name,
          characterId,
          regionId,
          x: Number(msg.x) || 0,
          y: Number(msg.y) || 0,
          z: Number(msg.z) || 0,
          yaw: Number(msg.yaw) || 0,
          crouch: false,
          hp: 200,
          alive: true,
          weaponId: String(msg.weaponId || 'ak47'),
          inVehicle: false,
          lastUpdate: Date.now(),
        };

        const regionMap = roomPlayers.get(regionId);
        if (regionMap) {
          regionMap.set(playerId, state);
          const existing = Array.from(regionMap.values()).filter((p) => p.id !== playerId);
          ws.send(
            JSON.stringify({
              type: 'room_joined',
              regionId,
              playerId,
              players: existing,
            }),
          );
          broadcastToRegion(regionId, ws, {
            type: 'player_joined',
            player: state,
          });
        }
        return;
      }

      if (type === 'leave_room') {
        const prev = clients.get(ws);
        if (prev && prev.inMatch) {
          roomPlayers.get(prev.regionId)?.delete(prev.playerId);
          broadcastToRegion(prev.regionId, ws, {
            type: 'player_left',
            playerId: prev.playerId,
          });
          prev.inMatch = false;
        }
        return;
      }

      const clientMeta = clients.get(ws);
      if (!clientMeta) return;

      if (type === 'voice_audio') {
        const pcmBase64 = typeof msg.pcmBase64 === 'string' ? msg.pcmBase64 : '';
        if (!pcmBase64 || pcmBase64.length > 24000) return;
        broadcastVoice(ws, clientMeta, {
          type: 'voice_audio',
          playerId: clientMeta.playerId,
          senderUid: clientMeta.uid || String(msg.senderUid || ''),
          senderName: clientMeta.name || String(msg.senderName || 'Player'),
          channel: msg.channel === 'all' ? 'all' : 'squad',
          sampleRate: Number(msg.sampleRate) || 8000,
          pcmBase64,
        });
        return;
      }

      if (type === 'player_update') {
        const regionMap = roomPlayers.get(clientMeta.regionId);
        const existing = regionMap?.get(clientMeta.playerId);
        if (existing) {
          existing.x = Number(msg.x) || 0;
          existing.y = Number(msg.y) || 0;
          existing.z = Number(msg.z) || 0;
          existing.yaw = Number(msg.yaw) || 0;
          existing.crouch = Boolean(msg.crouch);
          existing.hp = Number(msg.hp) ?? 200;
          existing.alive = msg.alive !== false;
          existing.weaponId = String(msg.weaponId || existing.weaponId);
          existing.inVehicle = Boolean(msg.inVehicle);
          existing.lastUpdate = Date.now();
        }
        broadcastToRegion(clientMeta.regionId, ws, {
          type: 'player_update',
          playerId: clientMeta.playerId,
          x: msg.x,
          y: msg.y,
          z: msg.z,
          yaw: msg.yaw,
          crouch: msg.crouch,
          hp: msg.hp,
          alive: msg.alive,
          weaponId: msg.weaponId,
          inVehicle: msg.inVehicle,
        });
        return;
      }

      if (type === 'bullet_fired' || type === 'gloo_deployed' || type === 'player_eliminated') {
        broadcastToRegion(clientMeta.regionId, ws, {
          ...msg,
          playerId: clientMeta.playerId,
        });
      }
    });

    ws.on('close', () => {
      const meta = clients.get(ws);
      if (meta) {
        if (meta.inMatch) {
          roomPlayers.get(meta.regionId)?.delete(meta.playerId);
          broadcastToRegion(meta.regionId, ws, {
            type: 'player_left',
            playerId: meta.playerId,
          });
        }
        clients.delete(ws);
      }
    });
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.join(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Indus Fire India Cluster listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

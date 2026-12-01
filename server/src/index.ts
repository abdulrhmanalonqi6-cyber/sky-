import http from 'node:http';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { WebSocketServer, WebSocket } from 'ws';
import {
  PROTOCOL_VERSION, TICK_HZ, ARENA, MAX_SPEED,
  type ClientMsg, type ServerMsg, type PlayerState,
} from '../../shared/protocol.ts';

// ---------- storage (JSON file for now; PostgreSQL later) ----------
const DATA_DIR = path.join(path.dirname(new URL(import.meta.url).pathname), '..', 'data');
fs.mkdirSync(DATA_DIR, { recursive: true });
interface User { salt: string; hash: string; created: number; profile: Record<string, unknown> }
const DB_FILE = path.join(DATA_DIR, 'db.json');
const users = new Map<string, User>();
try {
  for (const [k, v] of Object.entries(JSON.parse(fs.readFileSync(DB_FILE, 'utf8')))) users.set(k, v as User);
} catch { /* first run */ }
let saveTimer: NodeJS.Timeout | null = null;
function saveDb(): void {
  if (saveTimer) return;
  saveTimer = setTimeout(() => {
    saveTimer = null;
    const tmp = DB_FILE + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(Object.fromEntries(users)));
    fs.renameSync(tmp, DB_FILE);
  }, 200);
}

// ---------- auth ----------
const SECRET_FILE = path.join(DATA_DIR, 'secret');
let secret = process.env.SR_SECRET ?? '';
if (!secret) {
  try { secret = fs.readFileSync(SECRET_FILE, 'utf8').trim(); }
  catch { secret = crypto.randomBytes(32).toString('hex'); fs.writeFileSync(SECRET_FILE, secret, { mode: 0o600 }); }
}
const NAME_RE = /^[A-Za-z0-9_]{3,16}$/;
const hashPw = (pw: string, salt: string) => crypto.scryptSync(pw, salt, 64).toString('hex');
function sign(u: string): string {
  const body = u + '.' + (Date.now() + 7 * 24 * 3600 * 1000);
  return body + '.' + crypto.createHmac('sha256', secret).update(body).digest('base64url');
}
function verify(tok: string): string | null {
  const parts = tok.split('.');
  if (parts.length !== 3) return null;
  const [u, expS, mac] = parts;
  const exp = Number(expS);
  if (!Number.isFinite(exp) || exp < Date.now()) return null;
  const good = crypto.createHmac('sha256', secret).update(u + '.' + expS).digest('base64url');
  const a = Buffer.from(mac), b = Buffer.from(good);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  return users.has(u) ? u : null;
}

// ---------- tiny rate limiter (per IP, auth routes) ----------
const hits = new Map<string, { n: number; reset: number }>();
function limited(ip: string, max = 20): boolean {
  const now = Date.now();
  const h = hits.get(ip);
  if (!h || h.reset < now) { hits.set(ip, { n: 1, reset: now + 60000 }); return false; }
  return ++h.n > max;
}

// ---------- HTTP ----------
const CORS = {
  'access-control-allow-origin': '*', // dev only: restrict to your domain before release
  'access-control-allow-headers': 'content-type,authorization',
  'access-control-allow-methods': 'GET,POST,PUT,OPTIONS',
};
function json(res: http.ServerResponse, code: number, obj: unknown): void {
  res.writeHead(code, { 'content-type': 'application/json', ...CORS });
  res.end(JSON.stringify(obj));
}
function readJson(req: http.IncomingMessage): Promise<any> {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks: Buffer[] = [];
    req.on('data', (c: Buffer) => {
      size += c.length;
      if (size > 10_000) { reject(new Error('too big')); req.destroy(); return; }
      chunks.push(c);
    });
    req.on('end', () => { try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}')); } catch (e) { reject(e); } });
    req.on('error', reject);
  });
}

type Player = { id: string; name: string; x: number; z: number; dx: number; dz: number; ack: number; ws: WebSocket; msgs: number; win: number };
const players = new Map<string, Player>();
const MAX_PLAYERS = 16;

const server = http.createServer(async (req, res) => {
  try {
    if (req.method === 'OPTIONS') { res.writeHead(204, CORS); res.end(); return; }
    const url = new URL(req.url ?? '/', 'http://x');
    const ip = req.socket.remoteAddress ?? '?';
    if (url.pathname === '/health') return json(res, 200, { ok: true, v: PROTOCOL_VERSION, players: players.size });

    if (req.method === 'POST' && (url.pathname === '/auth/register' || url.pathname === '/auth/login')) {
      if (limited(ip)) return json(res, 429, { error: 'too many requests' });
      const b = await readJson(req);
      const name = String(b.username ?? ''), pw = String(b.password ?? '');
      if (!NAME_RE.test(name)) return json(res, 400, { error: 'username must be 3-16 letters, digits or _' });
      if (pw.length < 6 || pw.length > 100) return json(res, 400, { error: 'password must be 6-100 characters' });
      if (url.pathname === '/auth/register') {
        if (users.has(name)) return json(res, 409, { error: 'username taken' });
        const salt = crypto.randomBytes(16).toString('hex');
        users.set(name, { salt, hash: hashPw(pw, salt), created: Date.now(), profile: {} });
        saveDb();
        return json(res, 201, { token: sign(name), username: name });
      }
      const u = users.get(name);
      if (!u) return json(res, 401, { error: 'invalid credentials' });
      const a = Buffer.from(hashPw(pw, u.salt), 'hex'), c = Buffer.from(u.hash, 'hex');
      if (a.length !== c.length || !crypto.timingSafeEqual(a, c)) return json(res, 401, { error: 'invalid credentials' });
      return json(res, 200, { token: sign(name), username: name });
    }

    if (url.pathname === '/profile') {
      const user = verify((req.headers.authorization ?? '').replace(/^Bearer /, ''));
      if (!user) return json(res, 401, { error: 'unauthorized' });
      const u = users.get(user)!;
      if (req.method === 'GET') return json(res, 200, { profile: u.profile });
      if (req.method === 'PUT') {
        const b = await readJson(req);
        if (typeof b.profile !== 'object' || b.profile === null || Array.isArray(b.profile)) return json(res, 400, { error: 'profile must be an object' });
        if (JSON.stringify(b.profile).length > 4000) return json(res, 413, { error: 'profile too large' });
        u.profile = b.profile; // NOTE: stored as sent. Not trusted for economy until server-side rules exist.
        saveDb();
        return json(res, 200, { ok: true });
      }
    }
    return json(res, 404, { error: 'not found' });
  } catch {
    return json(res, 400, { error: 'bad request' });
  }
});

// ---------- WebSocket lobby: server is authoritative ----------
const wss = new WebSocketServer({ noServer: true, maxPayload: 1024 });
function sendTo(ws: WebSocket, m: ServerMsg): void {
  if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(m));
}
server.on('upgrade', (req, socket, head) => {
  const url = new URL(req.url ?? '/', 'http://x');
  const user = url.pathname === '/ws' ? verify(url.searchParams.get('token') ?? '') : null;
  if (!user) { socket.write('HTTP/1.1 401 Unauthorized\r\n\r\n'); socket.destroy(); return; }
  wss.handleUpgrade(req, socket, head, (ws) => onConnect(ws, user));
});

function onConnect(ws: WebSocket, user: string): void {
  ws.on('error', () => { /* ignore socket errors */ });
  const old = players.get(user);
  if (old) { sendTo(old.ws, { t: 'error', msg: 'logged in elsewhere' }); old.ws.close(); players.delete(user); }
  if (players.size >= MAX_PLAYERS) { sendTo(ws, { t: 'error', msg: 'room full' }); ws.close(); return; }
  const p: Player = {
    id: crypto.randomBytes(4).toString('hex'), name: user,
    x: (Math.random() - 0.5) * 10, z: (Math.random() - 0.5) * 10,
    dx: 0, dz: 0, ack: 0, ws, msgs: 0, win: Date.now(),
  };
  players.set(user, p);
  sendTo(ws, { t: 'welcome', id: p.id, v: PROTOCOL_VERSION, room: 'lobby', tickHz: TICK_HZ });

  ws.on('message', (data, isBinary) => {
    if (isBinary) return;
    const now = Date.now();
    if (now - p.win > 1000) { p.win = now; p.msgs = 0; }
    if (++p.msgs > 60) return; // flood protection
    let m: ClientMsg;
    try {
      const parsed = JSON.parse(data.toString());
      if (typeof parsed !== 'object' || parsed === null) return;
      m = parsed;
    } catch { return; }
    if (m.t === 'input') {
      if (!Number.isFinite(m.dx) || !Number.isFinite(m.dz) || !Number.isInteger(m.seq)) return;
      let { dx, dz } = m;
      const len = Math.hypot(dx, dz);
      if (len > 1) { dx /= len; dz /= len; } // the client can never exceed MAX_SPEED
      p.dx = dx; p.dz = dz; p.ack = m.seq;
    } else if (m.t === 'ping' && Number.isFinite(m.ts)) {
      sendTo(ws, { t: 'pong', ts: m.ts });
    }
  });
  ws.on('close', () => { if (players.get(user) === p) players.delete(user); });
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
let tick = 0;
const dt = 1 / TICK_HZ;
setInterval(() => {
  tick++;
  for (const p of players.values()) {
    p.x = clamp(p.x + p.dx * MAX_SPEED * dt, -ARENA, ARENA);
    p.z = clamp(p.z + p.dz * MAX_SPEED * dt, -ARENA, ARENA);
  }
  const list: PlayerState[] = [...players.values()].map((p) => ({
    id: p.id, name: p.name, x: Math.round(p.x * 100) / 100, z: Math.round(p.z * 100) / 100,
  }));
  for (const p of players.values()) sendTo(p.ws, { t: 'snap', tick, ack: p.ack, players: list });
}, 1000 / TICK_HZ);

const PORT = Number(process.env.PORT ?? 8787);
server.listen(PORT, '0.0.0.0', () => console.log('SKY RUNNER server listening on :' + PORT + '  (GET /health, WS /ws)'));

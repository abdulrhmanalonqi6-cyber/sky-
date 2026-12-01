import os, sys, shutil, signal, subprocess, time, urllib.request
from pathlib import Path

os.chdir(Path.home() / "sky-runner")

def run(cmd, cwd=None, timeout=900):
    r = subprocess.run(cmd, shell=True, capture_output=True, text=True, cwd=cwd, timeout=timeout)
    return r.returncode, (r.stdout + r.stderr).strip()

def step(m): print("\n==> " + m)

F = {}

F["shared/package.json"] = '{"type":"module"}\n'

F["shared/protocol.ts"] = r"""// Single source of truth for client <-> server messages.
export const PROTOCOL_VERSION = 1;
export const TICK_HZ = 20;
export const ARENA = 50;      // world is [-ARENA, ARENA] on x and z
export const MAX_SPEED = 8;   // units per second, enforced by the server

export type ClientMsg =
  | { t: 'input'; seq: number; dx: number; dz: number }
  | { t: 'ping'; ts: number };

export interface PlayerState { id: string; name: string; x: number; z: number }

export type ServerMsg =
  | { t: 'welcome'; id: string; v: number; room: string; tickHz: number }
  | { t: 'snap'; tick: number; ack: number; players: PlayerState[] }
  | { t: 'pong'; ts: number }
  | { t: 'error'; msg: string };
"""

F["server/package.json"] = r"""{
  "name": "sky-runner-server",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "tsx watch src/index.ts",
    "start": "tsx src/index.ts",
    "bot": "tsx src/bot.ts",
    "typecheck": "tsc --noEmit -p ."
  },
  "dependencies": { "ws": "^8.18.0" },
  "devDependencies": {
    "@types/node": "^20.14.0",
    "@types/ws": "^8.5.12",
    "tsx": "^4.19.0",
    "typescript": "^5.5.0"
  }
}
"""

F["server/tsconfig.json"] = r"""{
  "compilerOptions": {
    "target": "ES2022",
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "strict": true,
    "skipLibCheck": true,
    "noEmit": true,
    "types": ["node"]
  },
  "include": ["src", "../shared"]
}
"""

F["server/src/index.ts"] = r"""import http from 'node:http';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { WebSocketServer, WebSocket } from 'ws';
import {
  PROTOCOL_VERSION, TICK_HZ, ARENA, MAX_SPEED,
  type ClientMsg, type ServerMsg, type PlayerState,
} from '../../shared/protocol.js';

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
"""

F["server/src/bot.ts"] = r"""import { WebSocket } from 'ws';
import { MAX_SPEED, TICK_HZ } from '../../shared/protocol.js';

const BASE = process.env.BASE ?? 'http://127.0.0.1:8787';
const WS_BASE = BASE.replace(/^http/, 'ws');
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function register(name: string): Promise<string> {
  const r = await fetch(BASE + '/auth/register', {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ username: name, password: 'botpass123' }),
  });
  const j = (await r.json()) as { token?: string; error?: string };
  if (!j.token) throw new Error('register ' + name + ': ' + j.error);
  return j.token;
}
function connect(token: string) {
  return new Promise<{ ws: WebSocket; snaps: any[] }>((resolve, reject) => {
    const ws = new WebSocket(WS_BASE + '/ws?token=' + token);
    const snaps: any[] = [];
    ws.on('message', (d) => {
      const m = JSON.parse(d.toString());
      if (m.t === 'snap') snaps.push(m);
      if (m.t === 'welcome') resolve({ ws, snaps });
    });
    ws.on('error', reject);
  });
}

const sfx = Math.random().toString(36).slice(2, 7);
const nameA = 'bot_a_' + sfx, nameB = 'bot_b_' + sfx;
const a = await connect(await register(nameA));
const b = await connect(await register(nameB));

// Bot A tries to cheat: asks for 100x speed. The server must clamp it.
let seq = 0;
const iv = setInterval(() => a.ws.send(JSON.stringify({ t: 'input', seq: ++seq, dx: 100, dz: 0 })), 50);
await sleep(1500);
clearInterval(iv);
await sleep(300);

const first = b.snaps.find((s) => s.players.some((p: any) => p.name === nameA));
const last = b.snaps.at(-1);
let pass = false;
if (first && last) {
  const x0 = first.players.find((p: any) => p.name === nameA).x;
  const x1 = last.players.find((p: any) => p.name === nameA).x;
  const secs = (last.tick - first.tick) / TICK_HZ;
  const moved = x1 - x0;
  const limit = MAX_SPEED * secs + 0.5;
  console.log('B sees ' + last.players.length + ' players');
  console.log('A moved ' + moved.toFixed(1) + ' units in ' + secs.toFixed(2) + 's (server limit ' + limit.toFixed(1) + ')');
  pass = last.players.length >= 2 && moved > 3 && moved <= limit;
}
console.log(pass ? 'BOT TEST: PASS' : 'BOT TEST: FAIL');
a.ws.close(); b.ws.close();
process.exit(pass ? 0 : 1);
"""

F["src/net/NetClient.ts"] = r"""import type { ClientMsg, ServerMsg, PlayerState } from '../../shared/protocol';

export interface NetEvents {
  onSnap?: (players: PlayerState[], ack: number) => void;
  onStatus?: (s: string) => void;
  onPing?: (ms: number) => void;
}

/** Client side of the server protocol. Not wired into the game yet. */
export class NetClient {
  id = '';
  private ws: WebSocket | null = null;
  private seq = 0;
  private token = '';
  private pingTimer = 0;

  constructor(public base: string, private ev: NetEvents = {}) {}

  async auth(username: string, password: string): Promise<void> {
    const post = async (path: string) => {
      const r = await fetch(this.base + path, {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      const body = (await r.json().catch(() => ({}))) as { token?: string; error?: string };
      return { status: r.status, body };
    };
    let r = await post('/auth/login');
    if (r.status === 401) {
      r = await post('/auth/register');
      if (r.status === 409) throw new Error('Wrong password for this username');
    }
    if (!r.body.token) throw new Error(r.body.error ?? 'auth failed');
    this.token = r.body.token;
  }

  connect(): void {
    const url = this.base.replace(/^http/, 'ws') + '/ws?token=' + encodeURIComponent(this.token);
    const ws = new WebSocket(url);
    this.ws = ws;
    ws.onopen = () => {
      this.ev.onStatus?.('connected');
      this.pingTimer = window.setInterval(() => this.send({ t: 'ping', ts: performance.now() }), 2000);
    };
    ws.onclose = () => { window.clearInterval(this.pingTimer); this.ev.onStatus?.('disconnected'); };
    ws.onmessage = (e) => {
      const m = JSON.parse(String(e.data)) as ServerMsg;
      if (m.t === 'welcome') this.id = m.id;
      else if (m.t === 'snap') this.ev.onSnap?.(m.players, m.ack);
      else if (m.t === 'pong') this.ev.onPing?.(performance.now() - m.ts);
      else if (m.t === 'error') this.ev.onStatus?.('error: ' + m.msg);
    };
  }

  sendInput(dx: number, dz: number): void { this.send({ t: 'input', seq: ++this.seq, dx, dz }); }

  private send(m: ClientMsg): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) this.ws.send(JSON.stringify(m));
  }
}
"""

F["net-test.html"] = r"""<!doctype html>
<html><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,user-scalable=no">
<title>SKY RUNNER net test</title>
<style>
body{margin:0;background:#0b1020;color:#cfe;font:14px monospace;overflow:hidden;touch-action:none}
#ui{position:fixed;top:0;left:0;right:0;padding:8px;background:#000a;z-index:2}
input,button{font:16px monospace;padding:6px;margin:2px}
canvas{display:block;width:100vw;height:100vh}
</style></head><body>
<div id="ui">
  <input id="u" placeholder="username" size="10" autocapitalize="none">
  <input id="p" type="password" placeholder="password" size="10">
  <button id="go">Join</button>
  <div id="st">idle. Drag on the screen to move.</div>
</div>
<canvas id="c"></canvas>
<script type="module">
import { NetClient } from '/src/net/NetClient.ts';
const $ = (id) => document.getElementById(id);
const cv = $('c'), ctx = cv.getContext('2d');
function fit() { const d = devicePixelRatio || 1; cv.width = innerWidth * d; cv.height = innerHeight * d; }
fit(); addEventListener('resize', fit);

const base = 'http://' + location.hostname + ':8787';
let status = 'idle', ping = 0, players = [], myId = '';
const shown = new Map();
const net = new NetClient(base, {
  onStatus: (s) => { status = s; refresh(); },
  onPing: (ms) => { ping = Math.round(ms); refresh(); },
  onSnap: (list) => { players = list; myId = net.id; refresh(); },
});
function refresh() { $('st').textContent = status + ' | players ' + players.length + ' | ping ' + ping + ' ms'; }

$('go').onclick = async () => {
  try {
    status = 'logging in...'; refresh();
    await net.auth($('u').value.trim(), $('p').value);
    net.connect();
  } catch (e) { status = 'error: ' + e.message; refresh(); }
};

let ox = 0, oy = 0, dx = 0, dz = 0, down = false;
cv.addEventListener('pointerdown', (e) => { down = true; ox = e.clientX; oy = e.clientY; });
cv.addEventListener('pointermove', (e) => {
  if (!down) return;
  dx = Math.max(-1, Math.min(1, (e.clientX - ox) / 60));
  dz = Math.max(-1, Math.min(1, (e.clientY - oy) / 60));
});
const stop = () => { down = false; dx = 0; dz = 0; };
cv.addEventListener('pointerup', stop); cv.addEventListener('pointercancel', stop);
setInterval(() => net.sendInput(dx, dz), 50);

function draw() {
  const W = cv.width, H = cv.height, s = Math.min(W, H) / 112;
  ctx.fillStyle = '#0b1020'; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = '#0ff6'; ctx.lineWidth = 2;
  ctx.strokeRect(W / 2 - 50 * s, H / 2 - 50 * s, 100 * s, 100 * s);
  for (const p of players) {
    let q = shown.get(p.id);
    if (!q) { q = { x: p.x, z: p.z }; shown.set(p.id, q); }
    q.x += (p.x - q.x) * 0.3; q.z += (p.z - q.z) * 0.3;
    const X = W / 2 + q.x * s, Y = H / 2 + q.z * s, me = p.id === myId;
    ctx.fillStyle = me ? '#0ff' : '#f0a';
    ctx.beginPath(); ctx.arc(X, Y, 8 * (devicePixelRatio || 1), 0, 7); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = 12 * (devicePixelRatio || 1) + 'px monospace';
    ctx.fillText(p.name, X + 12, Y - 10);
  }
  requestAnimationFrame(draw);
}
draw();
</script></body></html>
"""

# ---------------------------------------------------------------- run
step("Check project")
if not Path("src/main.ts").exists():
    sys.exit("Run this from ~/sky-runner (src/main.ts not found).")
server_existed = Path("server").exists()
created = []

def rollback(why, out=""):
    print(out[-1800:])
    for f in created:
        try: Path(f).unlink()
        except Exception: pass
    if not server_existed:
        shutil.rmtree("server", ignore_errors=True)
    sys.exit("\nFAILED: " + why + ". Added files were removed. Your game is unchanged.")

step("Write new files (nothing existing is overwritten)")
for path, content in F.items():
    p = Path(path)
    if p.exists():
        print("skip (exists): " + path); continue
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(content, encoding="utf-8")
    created.append(path)
    print("created: " + path)

gi = Path(".gitignore")
txt = gi.read_text() if gi.exists() else ""
if "server/data/" not in txt:
    gi.write_text(txt.rstrip("\n") + "\nserver/data/\n")

step("npm install in server/ (needs internet, may take a minute)")
code, out = run("npm install --no-audit --no-fund", cwd="server")
if code != 0: rollback("npm install failed", out)
print("OK")

step("Typecheck server")
code, out = run("npm run typecheck", cwd="server")
if code != 0: rollback("server typecheck failed", out)
print("OK")

step("Typecheck game client (must stay clean)")
code, out = run("npx tsc --noEmit")
if code != 0: rollback("client typecheck failed", out)
print("OK")

step("Self-test: start server, run 2 bots, one tries to cheat")
srv = subprocess.Popen("exec npx tsx src/index.ts", shell=True, cwd="server",
                       stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True,
                       start_new_session=True)
ready = False
for _ in range(40):
    try:
        urllib.request.urlopen("http://127.0.0.1:8787/health", timeout=1)
        ready = True; break
    except Exception:
        time.sleep(0.5)
if not ready:
    os.killpg(srv.pid, signal.SIGTERM)
    rollback("server did not start in 20s")
code, out = run("npx tsx src/bot.ts", cwd="server", timeout=60)
os.killpg(srv.pid, signal.SIGTERM)
print(out)
if code != 0 or "BOT TEST: PASS" not in out:
    rollback("bot test failed", out)

step("Commit and push")
run("git add server shared src/net net-test.html .gitignore tools")
print(run('git commit -m "feat(server): auth, profile API and authoritative WebSocket lobby with bot test"')[1][:200])
print(run("git push")[1][-250:])

print("\nDONE. Server + bot test passed on THIS phone only.")
print("Run the server:   cd ~/sky-runner/server && npm start")
print("Run the client:   (second session) cd ~/sky-runner && npm run dev -- --host")
print("Open on 2 phones: http://<your-wifi-ip>:5173/net-test.html")

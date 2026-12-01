import { WebSocket } from 'ws';
import { MAX_SPEED, TICK_HZ } from '../../shared/protocol.ts';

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

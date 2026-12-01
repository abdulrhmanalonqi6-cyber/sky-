import type { ClientMsg, ServerMsg, PlayerState } from '../../shared/protocol';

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

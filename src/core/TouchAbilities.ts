// نقرة = قفز | نقرتان = زلاجة | 3 نقرات في وسط الشاشة = مغناطيس | 4 نقرات = درع
type SR = { live(): boolean; jump(): void; dive(): void; board?(): void; magnet(): void; bubble(): void };
const api = (): SR | undefined => (window as unknown as { __sr?: SR }).__sr;

const WINDOW_MS = 300, MAX_TAP_MS = 250, MAX_MOVE = 14;
const CD = { magnet: 12000, shield: 18000 };
const until = { magnet: 0, shield: 0 };
let count = 0, lastTap = -Infinity, downT = 0, x0 = 0, y0 = 0, pid = -1;
let allCenter = true;
let timer = 0;

// وسط الشاشة: الربع الأوسط عرضاً وطولاً (غيّر الأرقام لتوسيعه)
const inCenter = (x: number, y: number): boolean => {
  const w = window.innerWidth, h = window.innerHeight;
  return x > w * 0.25 && x < w * 0.75 && y > h * 0.25 && y < h * 0.75;
};

const st = document.createElement('style');
st.textContent = 'canvas{touch-action:none}';
document.head.appendChild(st);

function resolve(): void {
  window.clearTimeout(timer);
  const n = count, center = allCenter;
  count = 0;
  allCenter = true;
  const a = api();
  if (!a || !a.live() || n < 2) return;
  const now = performance.now();
  if (n === 2) { if (a.board) a.board(); else a.dive(); }
  else if (n === 3) { if (center && now >= until.magnet) { until.magnet = now + CD.magnet; a.magnet(); } }
  else if (now >= until.shield) { until.shield = now + CD.shield; a.bubble(); }
}

window.addEventListener('pointerdown', (e) => {
  if (pid !== -1 || !(e.target instanceof HTMLCanvasElement)) return;
  pid = e.pointerId; downT = performance.now(); x0 = e.clientX; y0 = e.clientY;
});
window.addEventListener('pointerup', (e) => {
  if (e.pointerId !== pid) return;
  pid = -1;
  const now = performance.now();
  if (now - downT > MAX_TAP_MS || Math.hypot(e.clientX - x0, e.clientY - y0) > MAX_MOVE) return;
  count = now - lastTap <= WINDOW_MS ? count + 1 : 1;
  lastTap = now;
  const c = inCenter(e.clientX, e.clientY);
  allCenter = count === 1 ? c : allCenter && c;
  window.clearTimeout(timer);
  if (count === 1) {
    const a = api();
    if (a && a.live()) a.jump();
  } else if (count >= 4) {
    resolve();
  } else {
    timer = window.setTimeout(resolve, WINDOW_MS);
  }
});
window.addEventListener('pointercancel', () => { pid = -1; });

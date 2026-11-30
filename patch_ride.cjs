const fs = require('fs');
const CP = 'src/character.ts', MP = 'src/main.ts', TP = 'src/core/TouchAbilities.ts';
const c0 = fs.readFileSync(CP, 'utf8'), m0 = fs.readFileSync(MP, 'utf8');
const t0 = fs.existsSync(TP) ? fs.readFileSync(TP, 'utf8') : '';
let c = c0, m = m0;
const fails = [];
const once = (s, k) => s.split(k).length === 2;

const HELPER = `const BOARD_LIFT = 0.26; // ارتفاع اللوح عن الأرض أثناء الركوب
type _XS = { magnet?: boolean; shield?: boolean; board?: boolean };
type _Extras = { update(dt: number, s: _XS): void };
let _extras: _Extras | null = null;
let _lift = 0;

function _buildExtras(root: THREE.Object3D, handR: THREE.Object3D, handL: THREE.Object3D): _Extras {
  // مستوى الأخمص بالنسبة لأصل المجسم (قبل إضافة أي شيء)
  root.updateMatrixWorld(true);
  const wp = new THREE.Vector3();
  root.getWorldPosition(wp);
  let foot = new THREE.Box3().setFromObject(root).min.y - wp.y;
  if (!isFinite(foot)) foot = 0;
  const groundY = foot + 0.02;

  // ===== الزلاجة =====
  const board = new THREE.Group();
  const deck = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.05, 1.05),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, emissive: 0x0b1e3a, emissiveIntensity: 0.6, roughness: 0.4, metalness: 0.5 }),
  );
  const neonM = new THREE.MeshBasicMaterial({ color: 0x22ff88 });
  const edgeL = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.055, 1.07), neonM);
  edgeL.position.x = -0.235;
  const edgeR = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.055, 1.07), neonM);
  edgeR.position.x = 0.235;
  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.055, 0.025), neonM);
  nose.position.z = -0.53;
  const under = new THREE.Mesh(
    new THREE.BoxGeometry(0.34, 0.012, 0.8),
    new THREE.MeshBasicMaterial({ color: 0x22ff88, transparent: true, opacity: 0.9 }),
  );
  under.position.y = -0.032;
  board.add(deck, edgeL, edgeR, nose, under);
  board.visible = false;
  root.add(board);

  // ===== دوائر خضراء متموجة بين الزلاجة والأرض =====
  const ringGeo = new THREE.RingGeometry(0.86, 1, 40);
  ringGeo.rotateX(-Math.PI / 2);
  const waves: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const w = new THREE.Mesh(
      ringGeo,
      new THREE.MeshBasicMaterial({
        color: 0x22ff88, transparent: true, opacity: 0.8, side: THREE.DoubleSide,
        depthWrite: false, blending: THREE.AdditiveBlending,
      }),
    );
    w.visible = false;
    root.add(w);
    waves.push(w);
  }
  const glowGeo = new THREE.CircleGeometry(0.55, 24);
  glowGeo.rotateX(-Math.PI / 2);
  const glow = new THREE.Mesh(
    glowGeo,
    new THREE.MeshBasicMaterial({ color: 0x22ff88, transparent: true, opacity: 0.22, depthWrite: false, blending: THREE.AdditiveBlending }),
  );
  glow.scale.set(0.7, 1, 1.5);
  glow.visible = false;
  root.add(glow);

  // ===== مغناطيس في اليد اليمنى =====
  const magnet = new THREE.Group();
  const magM = new THREE.MeshStandardMaterial({ color: 0xdc2626, emissive: 0x7f1d1d, emissiveIntensity: 0.9 });
  const tipM = new THREE.MeshStandardMaterial({ color: 0xe5e7eb, emissive: 0x94a3b8, emissiveIntensity: 0.6 });
  const arc = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.028, 8, 16, Math.PI), magM);
  const tipA = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.05, 0.058), tipM);
  tipA.position.set(-0.075, 0.025, 0);
  const tipB = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.05, 0.058), tipM);
  tipB.position.set(0.075, 0.025, 0);
  const mGlow = new THREE.Mesh(
    new THREE.SphereGeometry(0.13, 10, 8),
    new THREE.MeshBasicMaterial({ color: 0xff4466, transparent: true, opacity: 0.22, depthWrite: false, blending: THREE.AdditiveBlending }),
  );
  magnet.add(arc, tipA, tipB, mGlow);
  magnet.rotation.z = Math.PI;
  magnet.position.set(0, -0.34, -0.03);
  magnet.visible = false;
  handR.add(magnet);

  // ===== درع سداسي في اليد اليسرى =====
  const shield = new THREE.Group();
  const disc = new THREE.Mesh(
    new THREE.CylinderGeometry(0.2, 0.2, 0.02, 6),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }),
  );
  disc.rotation.x = Math.PI / 2;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.014, 6, 6), new THREE.MeshBasicMaterial({ color: 0xa5f3fc }));
  shield.add(disc, rim);
  shield.position.set(0, -0.32, -0.14);
  shield.visible = false;
  handL.add(shield);

  let t = 0;
  let amt = 0;
  return {
    update(dt, s) {
      t += dt;
      const target = s.board ? 1 : 0;
      amt += (target - amt) * Math.min(1, dt * 9);
      if (Math.abs(target - amt) < 0.003) amt = target;
      _lift = BOARD_LIFT * amt;
      const on = amt > 0.02;
      board.visible = on;
      glow.visible = on;
      for (let i = 0; i < waves.length; i++) waves[i].visible = on;
      if (on) {
        board.position.set(0, foot + _lift - 0.03, 0);
        board.rotation.z = Math.sin(t * 3) * 0.03;
        board.rotation.x = Math.sin(t * 2.3) * 0.02;
        glow.position.set(0, groundY, 0);
        (glow.material as THREE.MeshBasicMaterial).opacity = 0.22 * amt;
        for (let i = 0; i < waves.length; i++) {
          const w = waves[i];
          const p = (t * 0.9 + i / waves.length) % 1;
          const wob = 1 + 0.1 * Math.sin(t * 10 + i * 2.3);
          w.position.set(0, groundY + 0.004 * i, 0);
          w.scale.set((0.32 + p * 0.5) * wob, 1, (0.7 + p * 0.9) * (2 - wob));
          (w.material as THREE.MeshBasicMaterial).opacity = (1 - p) * 0.85 * amt;
        }
      }
      magnet.visible = !!s.magnet;
      shield.visible = !!s.shield;
      if (s.magnet) mGlow.scale.setScalar(1 + 0.25 * Math.sin(t * 9));
      if (s.shield) {
        shield.scale.setScalar(1 + 0.07 * Math.sin(t * 7));
        shield.rotation.z += dt * 1.4;
      }
    },
  };
}

`;

// ---------- character.ts ----------
const sIdx = c.indexOf('const BOARD_LIFT');
const eKey = 'export function createHero(scene: THREE.Scene) {';
const eIdx = c.indexOf(eKey);
if (sIdx < 0 || eIdx < sIdx) fails.push('الكتلة القديمة في character.ts');
else c = c.slice(0, sIdx) + HELPER + c.slice(eIdx);

const kH = 'HIP_Y + BOARD_LIFT + out.hipY +';
if (c.includes(kH)) { if (once(c, kH)) c = c.replace(kH, () => 'HIP_Y + _lift + out.hipY +'); else fails.push('hips'); }
else if (!c.includes('HIP_Y + _lift + out.hipY +')) fails.push('hips-line');

if (!/board\?:\s*boolean/.test(c)) {
  if (/shield\?:\s*boolean;/.test(c)) c = c.replace(/(shield\?:\s*boolean;)/, '$1\n  board?: boolean;');
  else fails.push('HeroInput');
}

// ---------- main.ts ----------
const kA = 'lean: (lane - 1) * LANE - x, magnet: magnetT > 0, shield: shieldT > 0 });';
const kB = 'lean: (lane - 1) * LANE - x });';
const kN = 'lean: (lane - 1) * LANE - x, magnet: magnetT > 0, shield: shieldT > 0, board: boardT > 0 });';
if (!m.includes('board: boardT > 0')) {
  if (once(m, kA)) m = m.replace(kA, () => kN);
  else if (once(m, kB)) m = m.replace(kB, () => kN);
  else fails.push('hero.update في main.ts');
}

if (!/let boardT\b/.test(m)) {
  const imps = [...m.matchAll(/^import[^;]*;[ \t]*$/gm)];
  if (!imps.length) fails.push('imports');
  else { const last = imps[imps.length - 1]; const at = last.index + last[0].length; m = m.slice(0, at) + '\nlet boardT = 0;' + m.slice(at); }
}

const kD = 'if (magnetT > 0) magnetT = Math.max(0, magnetT - dt);';
if (!m.includes('boardT = Math.max')) {
  if (once(m, kD)) m = m.replace(kD, () => kD + '\n  if (boardT > 0) boardT = Math.max(0, boardT - dt);');
  else fails.push('عدّاد الوقت');
}

const kR = 'shieldT = 0; magnetT = 0; boostT = 0;';
if (!m.includes('boostT = 0; boardT = 0;')) {
  if (once(m, kR)) m = m.replace(kR, () => kR + ' boardT = 0;');
  else fails.push('إعادة التعيين');
}

if (!m.includes('board: () =>')) {
  if (m.includes('__sr')) {
    const kS = '  jump, dive,';
    if (once(m, kS)) m = m.replace(kS, () => kS + '\n  board: () => { if (started) { if (!dead) { boardT = 6; dive(); } } },');
    else fails.push('__sr');
  } else {
    m += "\n;(window as any).__sr = {\n  live: () => gameState.screen === 'playing',\n  jump, dive,\n  board: () => { if (started) { if (!dead) { boardT = 6; dive(); } } },\n  magnet: () => { if (started) { if (!dead) magnetT = 8; } },\n  bubble: () => { if (started) { if (!dead) shieldT = 6; } },\n};\n";
  }
}

if (fails.length) { console.log('لم يتم أي تعديل. لم أجد:', fails.join(' | ')); process.exit(1); }

// ---------- TouchAbilities.ts ----------
const TOUCH = `// نقرة = قفز | نقرتان = زلاجة | 3 نقرات في وسط الشاشة = مغناطيس | 4 نقرات = درع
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
`;

fs.writeFileSync(CP + '.bak5', c0);
fs.writeFileSync(MP + '.bak5', m0);
if (t0) fs.writeFileSync(TP + '.bak5', t0);
fs.writeFileSync(CP, c);
fs.writeFileSync(MP, m);
fs.writeFileSync(TP, TOUCH);
console.log('تم! زلاجة بالنقرتين + مغناطيس بـ3 نقرات في الوسط + درع بـ4');

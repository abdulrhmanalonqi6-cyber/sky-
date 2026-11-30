const fs = require('fs');
const CP = 'src/character.ts', MP = 'src/main.ts', SP = 'src/core/SkyShips.ts';
let c = fs.readFileSync(CP, 'utf8'), m = fs.readFileSync(MP, 'utf8');
const c0 = c, m0 = m;
const fails = [];
const once = (s, k) => s.split(k).length === 2;

const BOARD = `// ===== الزلاجة (هوفر بورد سايبربانك) =====
  const board = new THREE.Group();
  const outline = new THREE.Shape();
  outline.moveTo(0, 0.6);
  outline.quadraticCurveTo(0.22, 0.4, 0.25, 0.08);
  outline.lineTo(0.22, -0.48);
  outline.quadraticCurveTo(0.21, -0.6, 0.1, -0.6);
  outline.lineTo(-0.1, -0.6);
  outline.quadraticCurveTo(-0.21, -0.6, -0.22, -0.48);
  outline.lineTo(-0.25, 0.08);
  outline.quadraticCurveTo(-0.22, 0.4, 0, 0.6);
  const slab = (sc: number, depth: number): THREE.BufferGeometry => {
    const g = new THREE.ExtrudeGeometry(outline, { depth, bevelEnabled: false, curveSegments: 6 });
    g.rotateX(-Math.PI / 2);
    g.scale(sc, 1, sc);
    return g;
  };
  const rimM = new THREE.MeshBasicMaterial({ color: 0x22e5ff });
  const deckM = new THREE.MeshStandardMaterial({ color: 0x0b1020, emissive: 0x16224a, emissiveIntensity: 0.6, roughness: 0.3, metalness: 0.7 });
  const rim = new THREE.Mesh(slab(1, 0.035), rimM);
  const deck = new THREE.Mesh(slab(0.86, 0.035), deckM);
  deck.position.y = 0.035;
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.008, 0.95), new THREE.MeshBasicMaterial({ color: 0xff2bd6 }));
  stripe.position.set(0, 0.073, 0.02);
  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.01, 0.025), new THREE.MeshBasicMaterial({ color: 0xff2bd6 }));
  nose.position.set(0, 0.073, -0.46);
  const under = new THREE.Mesh(slab(0.78, 0.004), new THREE.MeshBasicMaterial({ color: 0x22ff88, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending }));
  under.position.y = -0.012;
  const jetM = new THREE.MeshBasicMaterial({ color: 0x22e5ff, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending });
  const casingM = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.8, roughness: 0.3 });
  board.add(rim, deck, stripe, nose, under);
  for (const sx of [-1, 1]) {
    const casing = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.12, 8), casingM);
    casing.rotation.x = Math.PI / 2;
    casing.position.set(sx * 0.11, 0.035, 0.6);
    const jet = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), jetM);
    jet.position.set(sx * 0.11, 0.035, 0.68);
    board.add(casing, jet);
  }
  `;

const SHIPS = `import * as THREE from 'three';

type Ship = { g: THREE.Group; body: THREE.Group; flame: THREE.Mesh; vx: number; vz: number; ph: number };

const COUNT = 4;          // عدد المركبات (قليل لحماية الأداء)
const AHEAD_MIN = 130;    // أقرب مسافة أمام اللاعب عند الظهور
const AHEAD_MAX = 260;
const Y_MIN = 30, Y_MAX = 56;
const X_SPAN = 110;
const BEHIND = 60;        // تُعاد للظهور عندما تتخلف عن اللاعب

const rnd = (a: number, b: number): number => a + Math.random() * (b - a);

export class SkyShips {
  private ships: Ship[] = [];
  private t = 0;

  constructor(scene: THREE.Scene) {
    const hullGeo = new THREE.ConeGeometry(0.55, 3, 5);
    hullGeo.rotateX(-Math.PI / 2);
    const wingGeo = new THREE.BoxGeometry(3.4, 0.07, 1.1);
    const finGeo = new THREE.BoxGeometry(0.07, 0.7, 0.8);
    const tipGeo = new THREE.SphereGeometry(0.11, 6, 5);
    const flameGeo = new THREE.ConeGeometry(0.28, 1.6, 6);
    flameGeo.rotateX(Math.PI / 2);
    const hullMat = new THREE.MeshBasicMaterial({ color: 0x1b2a4a, fog: false });
    const wingMat = new THREE.MeshBasicMaterial({ color: 0x24365e, fog: false });
    const cyan = new THREE.MeshBasicMaterial({ color: 0x22e5ff, fog: false });
    const mag = new THREE.MeshBasicMaterial({ color: 0xff2bd6, fog: false });
    const flameMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
    for (let i = 0; i < COUNT; i++) {
      const g = new THREE.Group();
      const body = new THREE.Group();
      body.add(new THREE.Mesh(hullGeo, hullMat));
      const wing = new THREE.Mesh(wingGeo, wingMat);
      wing.position.z = 0.5;
      const fin = new THREE.Mesh(finGeo, wingMat);
      fin.position.set(0, 0.35, 1.1);
      const tL = new THREE.Mesh(tipGeo, i % 2 ? cyan : mag);
      tL.position.set(-1.7, 0, 0.5);
      const tR = new THREE.Mesh(tipGeo, i % 2 ? mag : cyan);
      tR.position.set(1.7, 0, 0.5);
      const flame = new THREE.Mesh(flameGeo, flameMat);
      flame.position.z = 2.3;
      body.add(wing, fin, tL, tR, flame);
      body.scale.setScalar(rnd(2.6, 3.8));
      g.add(body);
      scene.add(g);
      const s: Ship = { g, body, flame, vx: 0, vz: 0, ph: 0 };
      this.ships.push(s);
      this.respawn(s, 0, true);
    }
  }

  private respawn(s: Ship, pz: number, first: boolean): void {
    const dir = Math.random() < 0.5 ? -1 : 1;
    s.vx = dir * rnd(6, 12);
    s.vz = -rnd(8, 16);
    const zOff = first ? rnd(AHEAD_MIN, AHEAD_MAX + 80) : rnd(AHEAD_MIN + 60, AHEAD_MAX + 60);
    s.g.position.set(-dir * rnd(X_SPAN * 0.4, X_SPAN), rnd(Y_MIN, Y_MAX), pz - zOff);
    s.g.rotation.y = Math.atan2(-s.vx, -s.vz);
    s.ph = rnd(0, 6.28);
  }

  update(dt: number, playerZ: number): void {
    this.t += dt;
    for (const s of this.ships) {
      s.g.position.x += s.vx * dt;
      s.g.position.z += s.vz * dt;
      s.body.position.y = Math.sin(this.t * 1.3 + s.ph) * 0.6;
      s.body.rotation.z = Math.sin(this.t * 0.9 + s.ph) * 0.12 - s.vx * 0.012;
      s.flame.scale.set(1, 1, 1 + 0.25 * Math.sin(this.t * 24 + s.ph));
      const z = s.g.position.z;
      if (z > playerZ + BEHIND || z < playerZ - (AHEAD_MAX + 250) || Math.abs(s.g.position.x) > X_SPAN + 60) {
        this.respawn(s, playerZ, false);
      }
    }
  }
}
`;

// ---- character.ts: استبدال الزلاجة ----
const a = c.indexOf('// ===== الزلاجة =====');
const b = a < 0 ? -1 : c.indexOf('board.visible = false;', a);
if (a < 0 || b < 0) fails.push('كتلة الزلاجة');
else c = c.slice(0, a) + BOARD + c.slice(b);

const kP = 'board.position.set(0, foot + _lift - 0.03, 0);';
if (!once(c, kP)) fails.push('موضع الزلاجة');
else c = c.replace(kP, () => 'board.position.set(0, foot + _lift - 0.07, 0);');

// ---- main.ts: المركبات الفضائية ----
if (!m.includes('SkyShips')) {
  const k1 = 'const glbRunner = attachGlbRunner(scene);';
  const k2 = 'hero.update(dt, {';
  if (!once(m, k1)) fails.push('glbRunner');
  if (!once(m, k2)) fails.push('hero.update');
  if (!fails.length) {
    m = m.replace(k1, () => k1 + '\nconst skyShips = new SkyShips(scene);');
    m = m.replace(k2, () => 'skyShips.update(dt, z);\n  ' + k2);
    m = "import { SkyShips } from './core/SkyShips';\n" + m;
  }
}

if (fails.length) { console.log('لم يتم أي تعديل. لم أجد:', fails.join(' | ')); process.exit(1); }
fs.writeFileSync(CP + '.bak7', c0);
fs.writeFileSync(MP + '.bak7', m0);
fs.writeFileSync(CP, c);
fs.writeFileSync(MP, m);
fs.writeFileSync(SP, SHIPS);
console.log('تم! زلاجة جديدة + مركبات فضائية');

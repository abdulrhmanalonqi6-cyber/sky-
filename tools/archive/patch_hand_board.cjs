const fs = require('fs');
const CP = 'src/character.ts', MP = 'src/main.ts';
let c = fs.readFileSync(CP, 'utf8');
let m = fs.readFileSync(MP, 'utf8');
const c0 = c, m0 = m;
const fails = [];
const once = (src, key) => src.split(key).length === 2;

const HELPER = `
const BOARD_LIFT = 0.18; // ارتفاع اللوح عن الأرض (عدّله إن أردت)
type _Extras = { update(dt: number, s: { magnet?: boolean; shield?: boolean }): void };
let _extras: _Extras | null = null;

function _buildExtras(root: THREE.Object3D, handR: THREE.Object3D, handL: THREE.Object3D): _Extras {
  const wp = new THREE.Vector3();
  root.updateMatrixWorld(true);
  root.getWorldPosition(wp);
  let foot = new THREE.Box3().setFromObject(root).min.y - wp.y;
  if (!isFinite(foot) || foot < -0.5 || foot > 0.5) foot = 0;
  const boardY = foot + BOARD_LIFT - 0.04;

  // ===== اللوح العائم =====
  const board = new THREE.Group();
  const deck = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.05, 1.05),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, emissive: 0x0b1e3a, emissiveIntensity: 0.6, roughness: 0.4, metalness: 0.5 }),
  );
  const neonM = new THREE.MeshBasicMaterial({ color: 0x22d3ee });
  const edgeL = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.055, 1.07), neonM);
  edgeL.position.x = -0.235;
  const edgeR = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.055, 1.07), neonM);
  edgeR.position.x = 0.235;
  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.055, 0.025), neonM);
  nose.position.z = -0.53;
  const under = new THREE.Mesh(
    new THREE.BoxGeometry(0.34, 0.012, 0.8),
    new THREE.MeshBasicMaterial({ color: 0x22ff88, transparent: true, opacity: 0.85 }),
  );
  under.position.y = -0.03;
  board.add(deck, edgeL, edgeR, nose, under);
  board.position.set(0, boardY, 0);
  root.add(board);

  // ===== دوائر خضراء متموجة بين اللوح والأرض =====
  const ringGeo = new THREE.RingGeometry(0.82, 1, 28);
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
    root.add(w);
    waves.push(w);
  }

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
  magnet.rotation.z = Math.PI; // شكل U مفتوح للأعلى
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
  return {
    update(dt, s) {
      t += dt;
      waves.forEach((w, i) => {
        const p = (t * 1.1 + i / waves.length) % 1;
        w.position.set(0, (boardY - 0.03) * (1 - p) + 0.01, 0);
        const wob = 1 + 0.12 * Math.sin(t * 11 + i * 2.1);
        const r = 0.5 + p * 0.55;
        w.scale.set(r * 0.62 * wob, 1, r * 1.25 * (2 - wob));
        (w.material as THREE.MeshBasicMaterial).opacity = (1 - p) * 0.85;
      });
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

// ---- character.ts ----
const k1 = 'export function createHero(scene: THREE.Scene) {';
if (!once(c, k1)) fails.push('createHero'); else c = c.replace(k1, () => HELPER + k1);

const k2 = 'update(dt: number, s: HeroInput) {';
if (!once(c, k2)) fails.push('update'); else c = c.replace(k2, () => k2 + '\n    if (!_extras && _charRootRef) _extras = _buildExtras(_charRootRef, armR.el, armL.el);\n    if (_extras) _extras.update(dt, s);');

const k3 = 'hips.position.y = HIP_Y + out.hipY +';
if (!once(c, k3)) fails.push('hips'); else c = c.replace(k3, () => 'hips.position.y = HIP_Y + BOARD_LIFT + out.hipY +');

const re1 = /(interface HeroInput\s*\{)/, re2 = /(type HeroInput\s*=\s*\{)/;
if (re1.test(c)) c = c.replace(re1, (x) => x + '\n  magnet?: boolean;\n  shield?: boolean;');
else if (re2.test(c)) c = c.replace(re2, (x) => x + '\n  magnet?: boolean;\n  shield?: boolean;');
else fails.push('HeroInput');

// ---- main.ts ----
const k4 = 'lean: (lane - 1) * LANE - x });';
if (!once(m, k4)) fails.push('main hero.update'); else m = m.replace(k4, () => 'lean: (lane - 1) * LANE - x, magnet: magnetT > 0, shield: shieldT > 0 });');

if (fails.length) { console.log('لم يتم التعديل. لم أجد:', fails.join(' | ')); process.exit(1); }
fs.writeFileSync(CP + '.bak4', c0);
fs.writeFileSync(MP + '.bak4', m0);
fs.writeFileSync(CP, c);
fs.writeFileSync(MP, m);
console.log('تم! المغناطيس واليد والدرع واللوح والدوائر');

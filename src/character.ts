import { syncHero3DAccessories } from './hero3DModels';
import { getCharacter } from './core/Characters';
import * as THREE from 'three';
import { fx } from './fx';

const HIP_Y = 0.93;
const lam = (c: number, e = 0) => new THREE.MeshLambertMaterial({ color: c, emissive: e });
const M = {
  jacket: lam(0x0f172a, 0x003355), cuff: lam(0x00f0ff, 0x0088aa),
  pants: lam(0x090d1a, 0x050a18), shoe: lam(0x111827, 0x002244), sole: lam(0x00f0ff, 0x00aacc),
  skin: lam(0x1e293b, 0x003344), hair: lam(0x020617, 0x220044), scarf: lam(0xff00aa, 0x990066),
  pack: lam(0x111827, 0x003355), roll: lam(0x00f0ff, 0x0099cc), eye: lam(0x00f0ff, 0x00ccff),
  white: lam(0xffffff, 0x222222), zip: lam(0x00f0ff, 0x00aacc), mouth: lam(0x8a3a30),
};

const FIELDS = ['hipY', 'spineX', 'spineY', 'headX', 'thL', 'knL', 'thR', 'knR',
  'shLx', 'shLz', 'elL', 'shRx', 'shRz', 'elR'] as const;
type Field = (typeof FIELDS)[number];
type Pose = Record<Field, number>;
const pose = (o: Partial<Pose>): Pose => ({
  hipY: 0, spineX: 0, spineY: 0, headX: 0, thL: 0, knL: 0, thR: 0, knR: 0,
  shLx: 0, shLz: 0, elL: 0, shRx: 0, shRz: 0, elR: 0, ...o,
});

const IDLE = pose({ spineX: -0.03, shLz: -0.08, shRz: 0.08, elL: 0.12, elR: 0.12 });
const RUN = pose({});
const JUMP = pose({ spineX: -0.12, headX: 0.1, thL: 1.15, knL: -1.35, thR: -0.35, knR: -0.7,
  shLx: 1.9, elL: 0.35, shRx: 1.5, elR: 0.5, shLz: -0.15, shRz: 0.15 });
const FALL = pose({ spineX: -0.05, headX: 0.15, thL: 0.55, knL: -0.3, thR: 0.05, knR: -0.75,
  shLx: 0.5, shLz: -1.0, shRx: 0.5, shRz: 1.0, elL: 0.3, elR: 0.3 });
const LAND = pose({ hipY: -0.28, spineX: -0.5, headX: 0.35, thL: 0.95, knL: -1.55,
  thR: 0.8, knR: -1.45, shLx: 0.9, shRx: 0.9, shLz: -0.3, shRz: 0.3, elL: 0.6, elR: 0.6 });
const SLIDE = pose({ hipY: -0.68, spineX: 1.05, headX: -0.5, thL: 1.45, knL: -0.12,
  thR: 1.2, knR: -1.1, shLx: 0.5, shRx: 0.3, shLz: -0.8, shRz: 0.9, elL: 0.3, elR: 0.5 });
const poses: Pose[] = [IDLE, RUN, JUMP, FALL, LAND, SLIDE];

function runPose(o: Pose, ph: number) {
  const s = Math.sin(ph), c = Math.cos(ph);
  const s2 = Math.sin(ph + Math.PI), c2 = Math.cos(ph + Math.PI);
  o.hipY = 0.04 * Math.cos(2 * ph) - 0.03;
  o.spineX = -0.2; o.spineY = 0.14 * s; o.headX = 0.12;
  o.thL = 0.95 * s; o.knL = -(0.3 + 0.85 * Math.max(0, c));
  o.thR = 0.95 * s2; o.knR = -(0.3 + 0.85 * Math.max(0, c2));
  o.shLx = -0.85 * s; o.elL = 1.15 - 0.3 * s;
  o.shRx = -0.85 * s2; o.elR = 1.15 - 0.3 * s2;
  o.shLz = -0.08; o.shRz = 0.08;
}

function mk(geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0): THREE.Mesh {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  return m;
}
const cap = (r: number, len: number, y: number) =>
  new THREE.CapsuleGeometry(r, len, 4, 8).translate(0, y, 0);
const ball = (r: number, mat: THREE.Material, x = 0, y = 0, z = 0) =>
  mk(new THREE.SphereGeometry(r, 10, 8), mat, x, y, z);
const bx = (w: number, h: number, d: number, mat: THREE.Material, x = 0, y = 0, z = 0) =>
  mk(new THREE.BoxGeometry(w, h, d), mat, x, y, z);

function leg(side: number) {
  const hip = new THREE.Group();
  hip.position.set(side * 0.12, 0, 0);
  hip.add(mk(cap(0.095, 0.24, -0.21), M.pants));
  const knee = new THREE.Group();
  knee.position.y = -0.42;
  hip.add(knee);
  knee.add(mk(cap(0.078, 0.27, -0.21), M.pants));
  const shoe = new THREE.Group();
  shoe.position.y = -0.43;
  knee.add(shoe);
  shoe.add(bx(0.15, 0.1, 0.3, M.shoe, 0, 0, -0.05));
  shoe.add(bx(0.13, 0.035, 0.29, M.sole, 0, -0.06, -0.04));
  return { hip, knee };
}

function arm(side: number) {
  const sh = new THREE.Group();
  sh.position.set(side * 0.285, 0.47, 0);
  sh.add(mk(cap(0.068, 0.17, -0.15), M.jacket));
  const el = new THREE.Group();
  el.position.y = -0.3;
  sh.add(el);
  el.add(mk(cap(0.058, 0.17, -0.14), M.jacket));
  el.add(mk(new THREE.CylinderGeometry(0.062, 0.062, 0.05, 8), M.cuff, 0, -0.26, 0));
  el.add(ball(0.046, M.skin, 0, -0.31, 0));
  return { sh, el };
}

export interface HeroInput {
  board?: boolean;
  magnet?: boolean;
  shield?: boolean;
  x: number; y: number; z: number; vy: number;
  onGround: boolean; sliding: boolean; dead: boolean; started: boolean;
  speed: number; lean: number;
}


const BOARD_LIFT = 0.26; // ارتفاع اللوح عن الأرض أثناء الركوب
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
  const cyberBoardUpgraded = true; void cyberBoardUpgraded;
  const _cbCyan = new THREE.MeshBasicMaterial({ color: 0x00f0ff });
  const _cbMag = new THREE.MeshBasicMaterial({ color: 0xff00aa });
  for (const _s of [-1, 1]) {
    const _rail = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.03, 0.95), _cbCyan);
    _rail.position.set(_s * 0.24, 0.02, 0);
    board.add(_rail);
    const _jet = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.32, 6), _cbMag);
    _jet.rotation.x = Math.PI / 2;
    _jet.position.set(_s * 0.12, 0.0, 0.62);
    board.add(_jet);
  }
  const deck = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.05, 1.05),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, emissive: 0x0b1e3a, emissiveIntensity: 0.6, roughness: 0.4, metalness: 0.5 }),
  );
  const neonM = new THREE.MeshBasicMaterial({ color: 0x00f0ff });
  const edgeL = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.055, 1.07), neonM);
  edgeL.position.x = -0.235;
  const edgeR = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.055, 1.07), neonM);
  edgeR.position.x = 0.235;
  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.055, 0.025), neonM);
  nose.position.z = -0.53;
  const under = new THREE.Mesh(
    new THREE.BoxGeometry(0.34, 0.012, 0.8),
    new THREE.MeshBasicMaterial({ color: 0x00f0ff, transparent: true, opacity: 0.9 }),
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
        color: 0x00f0ff, transparent: true, opacity: 0.8, side: THREE.DoubleSide,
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
    new THREE.MeshBasicMaterial({ color: 0x00f0ff, transparent: true, opacity: 0.22, depthWrite: false, blending: THREE.AdditiveBlending }),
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
  const torusRim = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.014, 6, 6), new THREE.MeshBasicMaterial({ color: 0xa5f3fc }));
  shield.add(disc, torusRim);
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

export function createHero(scene: THREE.Scene) {
  const root = new THREE.Group();
  const model = new THREE.Group();
  model.scale.setScalar(0.95);
  root.add(model);

  const hips = new THREE.Group();
  hips.position.y = HIP_Y;
  model.add(hips);
  hips.add(bx(0.34, 0.16, 0.22, M.pants, 0, -0.08, 0));
  const legL = leg(-1), legR = leg(1);
  hips.add(legL.hip, legR.hip);

  const spine = new THREE.Group();
  hips.add(spine);
  const torso = mk(new THREE.CapsuleGeometry(0.2, 0.22, 4, 10), M.jacket, 0, 0.27, 0);
  torso.scale.set(1.05, 1, 0.78);
  const hem = mk(new THREE.CylinderGeometry(0.19, 0.225, 0.16, 12), M.jacket, 0, 0.02, 0);
  hem.scale.z = 0.8;
  spine.add(torso, hem, bx(0.022, 0.5, 0.012, M.zip, 0, 0.27, -0.158));
  // backpack + bedroll
  spine.add(bx(0.3, 0.34, 0.14, M.pack, 0, 0.24, 0.23));
  const roll = mk(new THREE.CylinderGeometry(0.06, 0.06, 0.34, 8), M.roll, 0, 0.46, 0.23);
  roll.rotation.z = Math.PI / 2;
  spine.add(roll);
  // scarf
  const neck = mk(new THREE.TorusGeometry(0.13, 0.06, 6, 14).rotateX(Math.PI / 2), M.scarf, 0, 0.58, 0);
  spine.add(neck);
  const tailP = new THREE.Group();
  tailP.position.set(0.08, 0.58, 0.1);
  spine.add(tailP);
  const t1 = new THREE.Group();
  tailP.add(t1);
  t1.add(bx(0.11, 0.03, 0.3, M.scarf, 0, 0, 0.15));
  const t2 = new THREE.Group();
  t2.position.z = 0.3;
  t1.add(t2);
  t2.add(bx(0.1, 0.03, 0.28, M.scarf, 0, 0, 0.14));

  // head
  const head = new THREE.Group();
  initCharacterTraits(head, hips, true);
  head.position.y = 0.6;
  spine.add(head);
  head.add(ball(0.2, M.skin, 0, 0.17, 0));
  const hair = ball(0.215, M.hair, 0, 0.21, 0.035);
  hair.scale.y = 0.85;
  head.add(hair); _hairRefs.push(hair);
  const tuft = mk(new THREE.ConeGeometry(0.07, 0.17, 5), M.hair, 0, 0.42, -0.07);
  tuft.rotation.x = -0.5;
  head.add(tuft); _hairRefs.push(tuft);
  [-1, 1].forEach((sd) => {
    head.add(ball(0.034, M.white, sd * 0.07, 0.185, -0.178));
    head.add(ball(0.02, M.eye, sd * 0.07, 0.185, -0.198));
    const brow = bx(0.075, 0.014, 0.014, M.hair, sd * 0.07, 0.255, -0.172);
    brow.rotation.z = sd * -0.15;
    head.add(brow);
    const ear = ball(0.045, M.skin, sd * 0.2, 0.17, 0);
    ear.scale.x = 0.45;
    head.add(ear);
  });
  head.add(ball(0.026, M.skin, 0, 0.155, -0.2));
  head.add(bx(0.06, 0.012, 0.01, M.mouth, 0, 0.1, -0.183));

  const armL = arm(-1), armR = arm(1);
  spine.add(armL.sh, armR.sh);

  // blob shadow
  const sc = document.createElement('canvas');
  sc.width = sc.height = 64;
  const g2 = sc.getContext('2d')!;
  const gr = g2.createRadialGradient(32, 32, 2, 32, 32, 30);
  gr.addColorStop(0, 'rgba(0,0,0,0.65)');
  gr.addColorStop(1, 'rgba(0,0,0,0)');
  g2.fillStyle = gr;
  g2.fillRect(0, 0, 64, 64);
  const shMat = new THREE.MeshBasicMaterial({
    map: new THREE.CanvasTexture(sc), transparent: true, depthWrite: false,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  });
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5).rotateX(-Math.PI / 2), shMat);

  scene.add(root, shadow);

  let phase = 0, t = 0, landT = 0, prevGround = true, dustT = 0;
  const w = [1, 0, 0, 0, 0, 0];
  const out = pose({});

  return {
    root,
    update(dt: number, s: HeroInput) {
    if (!_extras && _charRootRef) _extras = _buildExtras(_charRootRef, armR.el, armL.el);
    if (_extras) _extras.update(dt, s);
      t += dt;
      if (s.started && !s.dead) phase += dt * (11 + s.speed * 0.25);
      if (s.onGround && !prevGround && s.started && !s.dead) { landT = 0.17; fx.land(s.x, s.z); }
      prevGround = s.onGround;
      if (landT > 0) landT -= dt;

      let st = 1;
      if (!s.started) st = 0;
      else if (s.dead) st = 3;
      else if (s.sliding) st = 5;
      else if (!s.onGround) st = s.vy > 1 ? 2 : 3;
  else if (s.board) st = 0;
      else if (landT > 0) st = 4;

      runPose(RUN, phase);
      const k = 1 - Math.exp(-dt * (st === 4 || st === 2 ? 26 : 15));
      let sum = 0;
      for (let i = 0; i < 6; i++) { w[i] += ((i === st ? 1 : 0) - w[i]) * k; sum += w[i]; }
      for (const f of FIELDS) {
        let v = 0;
        for (let i = 0; i < 6; i++) v += w[i] * poses[i][f];
        out[f] = v / sum;
      }

      hips.position.y = HIP_Y + _lift + out.hipY + (w[0] / sum) * Math.sin(t * 2) * 0.012;
      spine.rotation.set(out.spineX, out.spineY, 0);
      head.rotation.x = out.headX;
      legL.hip.rotation.x = out.thL; legL.knee.rotation.x = out.knL;
      legR.hip.rotation.x = out.thR; legR.knee.rotation.x = out.knR;
      armL.sh.rotation.set(out.shLx, 0, out.shLz); armL.el.rotation.x = out.elL;
      armR.sh.rotation.set(out.shRx, 0, out.shRz); armR.el.rotation.x = out.elR;

      const fl = st === 1 ? 1 : 0.45;
      t1.rotation.x = -0.25 + 0.14 * fl * Math.sin(t * 16);
      t2.rotation.x = -0.1 + 0.28 * fl * Math.sin(t * 16 - 1.3);

      // slight banking into lane changes (clamped, no free rotation)
      const yawT = Math.max(-0.25, Math.min(0.25, -s.lean * 0.12));
      const rollT = Math.max(-0.18, Math.min(0.18, -s.lean * 0.07));
      const kb = Math.min(1, dt * 12);
      model.rotation.y += (yawT - model.rotation.y) * kb;
      model.rotation.z += (rollT - model.rotation.z) * kb;

      root.position.set(s.x, s.y, s.z);

      const sk = Math.max(0.35, 1 - s.y * 0.22);
      shadow.position.set(s.x, 0.03, s.z);
      shadow.scale.set(sk, 1, sk * (s.sliding ? 1.7 : 1));
      shMat.opacity = 0.9 * sk;

      if (st === 1 || st === 5) {
        dustT -= dt;
        if (dustT <= 0) { dustT = 0.085; fx.dust(s.x + (Math.random() - 0.5) * 0.3, s.z + 0.3); }
      }
    },
  };
}


const _hairRefs: THREE.Object3D[] = [];
let _traitRoot: THREE.Group | null = null;
let _charRootRef: THREE.Group | null = null;
const _traitMap: Record<string, THREE.Group> = {};

function initCharacterTraits(headOrRoot: THREE.Group, rootGroup: THREE.Group, attachedToHead: boolean) {
  if (_traitRoot) return;
  _charRootRef = rootGroup;
  _traitRoot = new THREE.Group();
  if (!attachedToHead) _traitRoot.position.y = 1.56;
  headOrRoot.add(_traitRoot);

  const darkMat = new THREE.MeshLambertMaterial({ color: 0x111827 });
  const visorBlue = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
  const visorDark = new THREE.MeshBasicMaterial({ color: 0x050811 });
  const whiteArmor = new THREE.MeshLambertMaterial({ color: 0xe2e8f0, emissive: 0x1e293b });
  const yellowCap = new THREE.MeshLambertMaterial({ color: 0xeab308 });
  const pinkHair = new THREE.MeshLambertMaterial({ color: 0xec4899 });
  const blueHair = new THREE.MeshLambertMaterial({ color: 0x2563eb });
  const darkHair = new THREE.MeshLambertMaterial({ color: 0x1c1411 });
  const purpleGlow = new THREE.MeshBasicMaterial({ color: 0x8b5cf6 });

  const reg = (name: string, g: THREE.Group) => { g.visible = false; _traitRoot!.add(g); _traitMap[name] = g; };

  // Rider: wavy top hair
  const rider = new THREE.Group();
  const rTop = new THREE.Mesh(new THREE.SphereGeometry(0.19, 10, 8), darkHair);
  rTop.scale.set(1.05, 0.65, 1.15); rTop.position.set(0, 0.14, 0.02);
  rider.add(rTop); reg('rider', rider);

  // Nova: long ponytail
  const nova = new THREE.Group();
  const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 0.42, 8), darkHair);
  tail.position.set(0, -0.02, 0.2); tail.rotation.x = 0.45;
  nova.add(tail); reg('nova', nova);

  // Zero: dark sunglasses
  const zero = new THREE.Group();
  const shades = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.075, 0.08), visorDark);
  shades.position.set(0, 0.02, -0.17);
  zero.add(shades); reg('zero', zero);

  // Luna: blue bob hair + neck headphones
  const luna = new THREE.Group();
  const lHair = new THREE.Mesh(new THREE.SphereGeometry(0.21, 10, 8), blueHair);
  lHair.scale.set(1.08, 0.9, 1.05); lHair.position.set(0, 0.06, 0.03);
  const lPhone = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.03, 6, 14), darkMat);
  lPhone.rotation.x = Math.PI / 2; lPhone.position.set(0, -0.2, 0);
  luna.add(lHair, lPhone); reg('luna', luna);

  // Shadow: dark hood + glowing violet eyes
  const shadow = new THREE.Group();
  const hood = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), darkMat);
  hood.scale.set(1.05, 1.1, 1.12); hood.position.set(0, 0.05, 0.02);
  const sEyes = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.04, 0.06), purpleGlow);
  sEyes.position.set(0, 0.02, -0.2);
  shadow.add(hood, sEyes); reg('shadow', shadow);

  // Titan: athletic sleek look (body scaled slightly wider in applyCharacterSkin)
  const titan = new THREE.Group();
  reg('titan', titan);

  // Pixel: pink double hair buns
  const pixel = new THREE.Group();
  for (const s of [-1, 1]) {
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), pinkHair);
    bun.position.set(s * 0.2, 0.16, 0.02);
    pixel.add(bun);
  }
  reg('pixel', pixel);

  // Rex: full white cyber helmet + glowing blue visor
  const rex = new THREE.Group();
  const helm = new THREE.Mesh(new THREE.SphereGeometry(0.23, 12, 10), whiteArmor);
  helm.scale.set(1.02, 1.06, 1.08); helm.position.set(0, 0.03, 0);
  const rVisor = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.1, 0.12), visorBlue);
  rVisor.position.set(0, 0.03, -0.17);
  rex.add(helm, rVisor); reg('rex', rex);

  // Ace: neck headphones + sleek dark hair
  const ace = new THREE.Group();
  const aPhone = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.032, 6, 14), darkMat);
  aPhone.rotation.x = Math.PI / 2; aPhone.position.set(0, -0.2, 0);
  ace.add(aPhone); reg('ace', ace);

  // Zara: yellow/black cap + ponytail
  const zara = new THREE.Group();
  const capTop = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), yellowCap);
  capTop.scale.set(1.04, 0.55, 1.06); capTop.position.set(0, 0.12, 0);
  const brim = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.03, 0.18), darkMat);
  brim.position.set(0, 0.09, -0.18);
  const zTail = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.07, 0.36, 8), darkHair);
  zTail.position.set(0, -0.02, 0.2); zTail.rotation.x = 0.4;
  zara.add(capTop, brim, zTail); reg('zara', zara);

  // ===== سمات الشخصيات الجديدة (SKY RUNNER) =====
  {
    const std = (c: number, em = 0x000000, ei = 0.5, rough = 0.6, metal = 0.1) =>
      new THREE.MeshStandardMaterial({ color: c, emissive: em, emissiveIntensity: ei, roughness: rough, metalness: metal });
    const mesh = (geo: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0): THREE.Mesh => {
      const o = new THREE.Mesh(geo, m);
      o.position.set(x, y, z);
      return o;
    };
    const HC = 0.17;
    const shades = (g: THREE.Group) => {
      const lens = std(0x14102a, 0x6d28d9, 0.35, 0.2, 0.4);
      for (const sd of [-1, 1]) g.add(mesh(new THREE.BoxGeometry(0.1, 0.055, 0.016), lens, sd * 0.065, 0.19, -0.22));
      g.add(mesh(new THREE.BoxGeometry(0.04, 0.012, 0.012), lens, 0, 0.2, -0.22));
    };
    const ring = (r: number, t: number, m: THREE.Material, y: number) => {
      const o = mesh(new THREE.TorusGeometry(r, t, 6, 20), m, 0, y, 0);
      o.rotation.x = Math.PI / 2;
      return o;
    };

    // Neo: شريط نيون وسماعة
    const neo = new THREE.Group();
    const cyan = std(0x22d3ee, 0x22d3ee, 1.1);
    neo.add(ring(0.205, 0.014, cyan, 0.245));
    const neoEar = mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.03, 10), cyan, 0.21, 0.15, 0);
    neoEar.rotation.z = Math.PI / 2;
    neo.add(neoEar);
    reg('neo', neo);

    // Sky Girl: ذيل حصان
    const sky = new THREE.Group();
    const dk = std(0x1c1013, 0x000000, 0, 0.8);
    const pony = mesh(new THREE.CylinderGeometry(0.055, 0.02, 0.36, 8), dk, 0, 0.04, 0.28);
    pony.rotation.x = -0.45;
    sky.add(mesh(new THREE.SphereGeometry(0.075, 8, 6), dk, 0, 0.2, 0.19), pony,
      mesh(new THREE.SphereGeometry(0.04, 8, 6), std(0xc084fc, 0xc084fc, 1.0), 0, 0.2, 0.215));
    reg('skygirl', sky);

    // Cyber Boy: سماعات رأس
    const boy = new THREE.Group();
    boy.add(mesh(new THREE.TorusGeometry(0.218, 0.016, 8, 20, Math.PI), std(0x1e293b, 0x000000, 0, 0.5, 0.3), 0, HC, 0));
    const cupM = std(0x4f46e5, 0x22d3ee, 0.6, 0.4, 0.3);
    for (const sd of [-1, 1]) {
      const cup = mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.05, 12), cupM, sd * 0.215, HC, 0);
      cup.rotation.z = Math.PI / 2;
      boy.add(cup);
    }
    reg('cyberboy', boy);

    // Cyber Queen: تاج أشواك وأقراط نيون
    const queen = new THREE.Group();
    const mag = std(0xe879f9, 0xe879f9, 1.0);
    for (const p of [{ x: -0.07, y: 0.41 }, { x: 0, y: 0.44 }, { x: 0.07, y: 0.41 }]) {
      queen.add(mesh(new THREE.ConeGeometry(0.026, 0.1, 4), mag, p.x, p.y, -0.06));
    }
    for (const sd of [-1, 1]) queen.add(mesh(new THREE.SphereGeometry(0.03, 8, 6), mag, sd * 0.205, 0.11, 0.02));
    reg('cyberqueen', queen);

    // Ninja: قناع وشريط أحمر بذيلين
    const nin = new THREE.Group();
    const maskM = std(0x0a0a0f, 0x000000, 0, 0.8);
    maskM.side = THREE.DoubleSide;
    const redM = std(0xdc2626, 0x7f1d1d, 0.5, 0.7);
    nin.add(mesh(new THREE.SphereGeometry(0.212, 14, 10, 0, Math.PI * 2, Math.PI * 0.57, Math.PI * 0.34), maskM, 0, HC, 0));
    nin.add(ring(0.205, 0.016, redM, 0.245));
    for (const sd of [-1, 1]) {
      const tl = mesh(new THREE.BoxGeometry(0.05, 0.012, 0.3), redM, sd * 0.035, 0.22, 0.34);
      tl.rotation.x = 0.35;
      tl.rotation.y = sd * 0.18;
      nin.add(tl);
    }
    reg('ninja', nin);

    // Robo: خوذة معدنية وزجاج متوهج وهوائي
    const robo = new THREE.Group();
    const glow = std(0x38bdf8, 0x38bdf8, 1.3);
    robo.add(mesh(new THREE.SphereGeometry(0.225, 16, 12), std(0xe2e8f0, 0x1e3a5f, 0.15, 0.3, 0.5), 0, HC, 0));
    robo.add(mesh(new THREE.BoxGeometry(0.2, 0.075, 0.04), std(0x06101f, 0x38bdf8, 0.9, 0.2, 0.6), 0, 0.185, -0.228));
    for (const sd of [-1, 1]) {
      const rc = mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.04, 10), glow, sd * 0.225, HC, 0);
      rc.rotation.z = Math.PI / 2;
      robo.add(rc);
    }
    robo.add(mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.1, 6), std(0x94a3b8), 0.09, 0.43, 0.02),
      mesh(new THREE.SphereGeometry(0.02, 8, 6), glow, 0.09, 0.485, 0.02));
    reg('robo', robo);

    // Cat: أذنان وشوارب ونظارة
    const cat = new THREE.Group();
    const fur = std(0xd9c3a0, 0x000000, 0, 0.9);
    const pink = std(0xf9a8d4, 0xf472b6, 0.3, 0.8);
    const wh = std(0xffffff, 0x000000, 0, 0.9);
    for (const sd of [-1, 1]) {
      const e1 = mesh(new THREE.ConeGeometry(0.075, 0.16, 4), fur, sd * 0.125, 0.4, 0);
      const e2 = mesh(new THREE.ConeGeometry(0.04, 0.1, 4), pink, sd * 0.125, 0.385, -0.03);
      e1.rotation.z = -sd * 0.3;
      e2.rotation.z = -sd * 0.3;
      cat.add(e1, e2);
      for (const k of [0, 1]) {
        const w = mesh(new THREE.BoxGeometry(0.13, 0.004, 0.004), wh, sd * 0.2, 0.125 + k * 0.025, -0.14);
        w.rotation.z = sd * (0.12 - k * 0.24);
        cat.add(w);
      }
    }
    shades(cat);
    reg('cat', cat);

    // Panda: أذنان سوداوان ونظارة وشريط أزرق
    const pan = new THREE.Group();
    const pb = std(0x0a0a0a, 0x000000, 0, 0.9);
    for (const sd of [-1, 1]) pan.add(mesh(new THREE.SphereGeometry(0.07, 10, 8), pb, sd * 0.14, 0.335, 0.015));
    pan.add(ring(0.205, 0.016, std(0x38bdf8, 0x0369a1, 0.6), 0.245));
    shades(pan);
    reg('panda', pan);

    // Astronaut: خوذة بيضاء وزجاج داكن وطوق
    const astro = new THREE.Group();
    astro.add(mesh(new THREE.SphereGeometry(0.26, 16, 12), std(0xf1f5f9, 0x1e293b, 0.1, 0.4, 0.2), 0, HC, 0));
    const vis = mesh(new THREE.SphereGeometry(1, 14, 10), std(0x0b1030, 0x1d4ed8, 0.55, 0.15, 0.8), 0, 0.18, -0.13);
    vis.scale.set(0.2, 0.16, 0.16);
    astro.add(vis, ring(0.16, 0.025, std(0x94a3b8, 0x000000, 0, 0.5, 0.4), -0.05),
      mesh(new THREE.SphereGeometry(0.025, 8, 6), glow, 0.255, 0.2, 0));
    reg('astro', astro);
  }
}

export function applyCharacterSkin(charId: string): void {
  const ch = getCharacter(charId);
  if ('color' in M.skin) M.skin.color.setHex(ch.skin);
  if (_charRootRef) {
    const sx = ch.trait === 'titan' ? 1.14 : ch.trait === 'rex' ? 1.08 : 1.0;
    _charRootRef.scale.set(sx, 1.0, sx);
  }
  Object.keys(_traitMap).forEach((k) => { _traitMap[k].visible = k === ch.trait; });
  const _hideHair = ['robo', 'astro', 'panda', 'cat'].includes(ch.trait);
  _hairRefs.forEach((h) => { h.visible = !_hideHair; });
  _hairRefs.forEach((h) => h.traverse((o) => {
    const mm = (o as THREE.Mesh).material as unknown as THREE.MeshStandardMaterial | undefined;
    if (mm && mm.color && (mm as unknown) !== (M.skin as unknown)) {
      mm.color.setHex(ch.hair);
      if (mm.emissive) mm.emissive.setHex(0x000000);
    }
  }));
  M.jacket.color.setHex(ch.jacket);
  M.jacket.emissive.setHex(ch.jacketEm);
  M.cuff.color.setHex(ch.neon);
  M.cuff.emissive.setHex(ch.neonEm);
  M.sole.color.setHex(ch.neon);
  M.sole.emissive.setHex(ch.neonEm);
  M.roll.color.setHex(ch.neon);
  M.roll.emissive.setHex(ch.neonEm);
  M.eye.color.setHex(ch.neon);
  M.eye.emissive.setHex(ch.neonEm);
  M.zip.color.setHex(ch.neon);
  M.zip.emissive.setHex(ch.neonEm);
  M.scarf.color.setHex(ch.scarf);
  M.scarf.emissive.setHex(0x1e0b3a);
  M.pants.color.setHex(ch.pants);
  const _headHost = (_hairRefs && _hairRefs[0]?.parent) || (Object.values(_traitMap)[0]?.parent) || null;
  const _prof = syncHero3DAccessories(_headHost, charId);
  if ('color' in M.skin) M.skin.color.setHex(_prof.skin);
  M.jacket.color.setHex(_prof.jacket);
  M.pants.color.setHex(_prof.pants);
  M.scarf.color.setHex(_prof.scarf);
  _hairRefs.forEach((h) => {
    h.visible = !_prof.hideDefaultHair;
    const hm = (h as any).material;
    if (hm && hm.color) hm.color.setHex(_prof.hair);
  });
  for (const nm of [M.cuff, M.sole, M.roll, M.eye, M.zip]) {
    if (nm && 'color' in nm) (nm as any).color.setHex(_prof.neon);
    if (nm && 'emissive' in nm && (nm as any).emissive) (nm as any).emissive.setHex(_prof.neon);
    if (nm) nm.needsUpdate = true;
  }
  if ('metalness' in M.jacket) (M.jacket as any).metalness = _prof.metallic ? 0.85 : 0.25;
  for (const bm of [M.skin, M.jacket, M.scarf, M.pants]) {
    if (bm) bm.needsUpdate = true;
  }
}

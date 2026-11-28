import { getWorld } from './core/Worlds';
import * as THREE from 'three';

const FAR = 125;
const HORIZON = 0x040718;
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const lam = (c: number, e = 0) =>
  new THREE.MeshLambertMaterial({ color: c, emissive: e, flatShading: true });

const M = {
  grass: lam(0x0b1530, 0x061024), rock: lam(0x161b3a, 0x0a0d22),
  wall: lam(0x101c38, 0x061026), roofRed: lam(0xff00aa, 0x770055), roofBlue: lam(0x00f0ff, 0x005577),
  trunk: lam(0x1e293b, 0x091020), leaf: lam(0x00f0ff, 0x004466), leaf2: lam(0x9d4edd, 0x3b0a66),
  cloud: new THREE.MeshLambertMaterial({ color: 0x1a1040, emissive: 0x220a55, flatShading: true }),
  glow: new THREE.MeshBasicMaterial({ color: 0x66f0ff }),
  glow2: new THREE.MeshBasicMaterial({ color: 0xb78cff }),
  disc: new THREE.MeshBasicMaterial({
    color: 0x7ff6ff, transparent: true, opacity: 0.16, side: THREE.DoubleSide,
    depthWrite: false, blending: THREE.AdditiveBlending,
  }),
  mist: new THREE.MeshBasicMaterial({ color: 0x00f0ff, transparent: true, opacity: 0.22, depthWrite: false }),
};

const G = {
  top: new THREE.CylinderGeometry(6, 5.6, 1.4, 9),
  under: new THREE.ConeGeometry(5.6, 9, 7).rotateX(Math.PI).translate(0, -5.2, 0),
  trunk: new THREE.CylinderGeometry(0.15, 0.2, 1.2, 5).translate(0, 0.6, 0),
  crown: new THREE.ConeGeometry(0.9, 2.2, 6).translate(0, 2.3, 0),
  keep: new THREE.BoxGeometry(3, 3.2, 3).translate(0, 1.6, 0),
  keepRoof: new THREE.ConeGeometry(2.4, 1.9, 4).rotateY(Math.PI / 4).translate(0, 4.15, 0),
  tower: new THREE.CylinderGeometry(0.7, 0.8, 4.4, 8).translate(0, 2.2, 0),
  towerRoof: new THREE.ConeGeometry(1.0, 1.7, 8).translate(0, 5.25, 0),
  wallX: new THREE.BoxGeometry(5.2, 1.2, 0.4).translate(0, 0.6, 0),
  wallZ: new THREE.BoxGeometry(0.4, 1.2, 4.4).translate(0, 0.6, 0),
  fall: new THREE.PlaneGeometry(2.6, 16),
  mist: new THREE.SphereGeometry(1, 8, 6),
  puff: new THREE.SphereGeometry(1, 7, 5),
  ring: new THREE.TorusGeometry(4.5, 0.3, 8, 36),
  disc: new THREE.CircleGeometry(4.3, 28),
  rune: new THREE.BoxGeometry(0.7, 0.7, 0.5),
};

function fallTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 256;
  const x = c.getContext('2d')!;
  const gr = x.createLinearGradient(0, 0, 64, 0);
  gr.addColorStop(0, '#7fd4ff'); gr.addColorStop(0.5, '#cdf2ff'); gr.addColorStop(1, '#7fd4ff');
  x.fillStyle = gr; x.fillRect(0, 0, 64, 256);
  for (let i = 0; i < 22; i++) {
    const px = Math.random() * 64, w = 1 + Math.random() * 3;
    const py = Math.random() * 256, h = 30 + Math.random() * 90;
    x.fillStyle = 'rgba(255,255,255,' + (0.35 + Math.random() * 0.5) + ')';
    x.fillRect(px, py, w, h);
    if (py + h > 256) x.fillRect(px, py - 256, w, h);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function castle(): THREE.Group {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(G.keep, M.wall), new THREE.Mesh(G.keepRoof, M.roofRed));
  const pts: number[][] = [[-2.6, -2.2], [2.6, -2.2], [-2.6, 2.2], [2.6, 2.2]];
  pts.forEach((p, i) => {
    const t = new THREE.Mesh(G.tower, M.wall);
    const r = new THREE.Mesh(G.towerRoof, i % 2 ? M.roofRed : M.roofBlue);
    t.position.set(p[0], 0, p[1]); r.position.set(p[0], 0, p[1]);
    g.add(t, r);
  });
  [-2.2, 2.2].forEach((zz) => {
    const w = new THREE.Mesh(G.wallX, M.wall); w.position.z = zz; g.add(w);
  });
  [-2.6, 2.6].forEach((xx) => {
    const w = new THREE.Mesh(G.wallZ, M.wall); w.position.x = xx; g.add(w);
  });
  return g;
}

interface Prop {
  g: THREE.Group; behind: number;
  x0: number; x1: number; y0: number; y1: number;
  yaw: number; baseY: number; phase: number;
}

let _scene: THREE.Scene | null = null;
let _sun: THREE.DirectionalLight | null = null;

export function createScenery(scene: THREE.Scene, sun: THREE.DirectionalLight) {
  _scene = scene;
  _sun = sun;
  scene.background = new THREE.Color(HORIZON);
  scene.fog = new THREE.Fog(HORIZON, 45, 135);
  sun.color.set(0xfff0d0);
  sun.intensity = 1.5;
  for (const o of scene.children) {
    if ((o as THREE.HemisphereLight).isHemisphereLight) {
      const h = o as THREE.HemisphereLight;
      h.color.set(0xcfe8ff); h.groundColor.set(0x8a7fb0); h.intensity = 1.25;
    }
  }

  // sky dome with vertex-color gradient
  const skyGeo = new THREE.SphereGeometry(135, 24, 16);
  const pos = skyGeo.attributes.position;
  const col = new Float32Array(pos.count * 3);
  const cTop = new THREE.Color(0x4a9be8), cHor = new THREE.Color(HORIZON), cBot = new THREE.Color(0xe6f6ff);
  const tmp = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i) / 135;
    if (y >= 0) tmp.lerpColors(cHor, cTop, Math.pow(y, 0.55));
    else tmp.lerpColors(cHor, cBot, Math.min(1, Math.pow(-y, 0.5)));
    col[i * 3] = tmp.r; col[i * 3 + 1] = tmp.g; col[i * 3 + 2] = tmp.b;
  }
  skyGeo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const sky = new THREE.Mesh(skyGeo, new THREE.MeshBasicMaterial({
    vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false,
  }));
  sky.frustumCulled = false; sky.renderOrder = -10;
  scene.add(sky);

  const sunDisc = new THREE.Mesh(new THREE.CircleGeometry(4.5, 32),
    new THREE.MeshBasicMaterial({ color: 0xfff4c8, fog: false, depthWrite: false }));
  const gc = document.createElement('canvas');
  gc.width = gc.height = 128;
  const gx = gc.getContext('2d')!;
  const gg = gx.createRadialGradient(64, 64, 0, 64, 64, 64);
  gg.addColorStop(0, 'rgba(255,230,170,0.9)');
  gg.addColorStop(0.35, 'rgba(255,214,150,0.35)');
  gg.addColorStop(1, 'rgba(255,214,150,0)');
  gx.fillStyle = gg;
  gx.fillRect(0, 0, 128, 128);
  const glowTex = new THREE.CanvasTexture(gc);
  const sunGlow = new THREE.Mesh(new THREE.PlaneGeometry(40, 40),
    new THREE.MeshBasicMaterial({
      map: glowTex, fog: false, transparent: true,
      depthWrite: false, blending: THREE.AdditiveBlending,
    }));
  sunDisc.frustumCulled = false; sunGlow.frustumCulled = false;
  sunDisc.renderOrder = -9; sunGlow.renderOrder = -8;
  scene.add(sunDisc, sunGlow);

  const fallTex = fallTexture();
  const fallMat = new THREE.MeshBasicMaterial({
    map: fallTex, transparent: true, opacity: 0.88, depthWrite: false,
  });

  function island(giant: boolean): THREE.Group {
    const g = new THREE.Group();
    const inner = new THREE.Group();
    g.add(inner);
    inner.add(new THREE.Mesh(G.top, M.grass), new THREE.Mesh(G.under, M.rock));
    if (giant || Math.random() < 0.4) {
      const c = castle(); c.position.y = 0.7; inner.add(c);
    } else {
      const n = 2 + Math.floor(Math.random() * 2);
      for (let i = 0; i < n; i++) {
        const x = rnd(-3.8, 3.8), z = rnd(-3.8, 3.8);
        if (Math.hypot(x, z) > 4.8) continue;
        const s = rnd(0.8, 1.4);
        const tr = new THREE.Mesh(G.trunk, M.trunk);
        const cr = new THREE.Mesh(G.crown, Math.random() < 0.5 ? M.leaf : M.leaf2);
        tr.position.set(x, 0.7, z); cr.position.set(x, 0.7, z);
        tr.scale.setScalar(s); cr.scale.setScalar(s);
        inner.add(tr, cr);
      }
    }
    if (Math.random() < 0.5) {
      const f = new THREE.Mesh(G.fall, fallMat);
      const fx = rnd(-2, 2);
      f.position.set(fx, -7.3, 6.0);
      const m = new THREE.Mesh(G.mist, M.mist);
      m.position.set(fx, -15.2, 6.3); m.scale.set(2.4, 0.9, 1.4);
      inner.add(f, m);
    }
    inner.scale.setScalar(giant ? rnd(3.2, 4) : rnd(0.9, 1.8));
    return g;
  }

  function cloud(): THREE.Group {
    const g = new THREE.Group();
    for (let i = 0; i < 3; i++) {
      const p = new THREE.Mesh(G.puff, M.cloud);
      p.scale.set(rnd(2, 4), rnd(0.9, 1.5), rnd(1.6, 3));
      p.position.set(rnd(-3, 3), rnd(-0.4, 0.6), rnd(-1.5, 1.5));
      g.add(p);
    }
    return g;
  }

  const props: Prop[] = [];
  const add = (g: THREE.Group, behind: number, x0: number, x1: number, y0: number, y1: number, yaw: number) => {
    const p: Prop = { g, behind, x0, x1, y0, y1, yaw, baseY: 0, phase: rnd(0, 6.28) };
    place(p, 0, true);
    scene.add(g); props.push(p);
  };
  function place(p: Prop, z: number, scatter: boolean) {
    const side = Math.random() < 0.5 ? -1 : 1;
    p.baseY = rnd(p.y0, p.y1);
    p.g.position.set(side * rnd(p.x0, p.x1), p.baseY, scatter ? z - rnd(0, FAR) : z - FAR - rnd(0, 15));
    p.g.rotation.y = rnd(-p.yaw, p.yaw);
  }
  for (let i = 0; i < 9; i++) add(island(false), 40, 16, 60, -10, 14, 0.5);
  for (let i = 0; i < 3; i++) add(island(true), 80, 42, 72, -6, 10, 0.4);
  for (let i = 0; i < 14; i++) add(cloud(), 30, 8, 60, -14, 8, 3);

  interface Portal { g: THREE.Group; runes: THREE.Group }
  const portals: Portal[] = [];
  for (let i = 0; i < 2; i++) {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(G.ring, M.glow), new THREE.Mesh(G.disc, M.disc));
    const runes = new THREE.Group();
    for (let k = 0; k < 10; k++) {
      const a = (k / 10) * Math.PI * 2;
      const r = new THREE.Mesh(G.rune, M.glow2);
      r.position.set(Math.cos(a) * 4.5, Math.sin(a) * 4.5, 0);
      r.rotation.z = a;
      runes.add(r);
    }
    g.add(runes);
    g.position.set(0, 4.4, -110 - i * 90);
    scene.add(g); portals.push({ g, runes });
  }

  let t = 0;
  return {
    update(dt: number, z: number) {
      t += dt;
      fallTex.offset.y += dt * 0.9;
      sky.position.z = z;
      sunDisc.position.set(22, 28, z - 118);
      sunGlow.position.set(22, 28, z - 119);
      for (const p of props) {
        const dz = p.g.position.z - z;
        if (dz > p.behind) place(p, z, false);
        else if (dz < -(FAR + 260)) place(p, z, true);
        p.g.position.y = p.baseY + Math.sin(t * 0.6 + p.phase) * 0.7;
      }
      for (const p of portals) {
        const dz = p.g.position.z - z;
        if (dz > 14) {
          let minZ = Infinity;
          for (const q of portals) if (q !== p) minZ = Math.min(minZ, q.g.position.z);
          p.g.position.z = Math.min(minZ, z - FAR) - rnd(90, 130);
        } else if (dz < -(FAR + 300)) {
          p.g.position.z = z - rnd(60, 150);
        }
        p.runes.rotation.z -= dt * 0.8;
      }
    },
  };
}

export function applyWorldTheme(worldId: string): void {
  const w = getWorld(worldId);
  if (_scene) {
    _scene.background = new THREE.Color(w.horizon);
    if (_scene.fog instanceof THREE.Fog) _scene.fog.color.setHex(w.horizon);
  }
  if (_sun) _sun.color.setHex(w.sun);
  M.grass.color.setHex(w.grass);
  M.grass.emissive.setHex(w.grassEm);
  M.wall.color.setHex(w.wall);
  M.roofRed.color.setHex(w.roofA);
  M.roofBlue.color.setHex(w.roofB);
  M.leaf.color.setHex(w.leafA);
  M.leaf2.color.setHex(w.leafB);
  M.cloud.color.setHex(w.cloud);
  M.cloud.emissive.setHex(w.cloudEm);
}

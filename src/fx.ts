import * as THREE from 'three';

interface Part {
  m: THREE.Mesh; mat: THREE.MeshBasicMaterial;
  life: number; max: number; vx: number; vy: number; vz: number;
  g: number; s0: number; s1: number; a0: number;
}

const geo = new THREE.SphereGeometry(1, 6, 4);
const pool: Part[] = [];
let ready = false;

function emit(x: number, y: number, z: number, color: number, n: number, speed: number,
  up: number, size: number, life: number, grav: number, a0: number) {
  let made = 0;
  for (const p of pool) {
    if (made >= n) break;
    if (p.life > 0) continue;
    const a = Math.random() * Math.PI * 2;
    const sp = speed * (0.4 + Math.random() * 0.6);
    p.life = p.max = life * (0.7 + Math.random() * 0.6);
    p.vx = Math.cos(a) * sp; p.vz = Math.sin(a) * sp;
    p.vy = up * (0.5 + Math.random());
    p.g = grav; p.s0 = size * 0.5; p.s1 = size * 1.6; p.a0 = a0;
    p.mat.color.set(color);
    p.m.position.set(x + (Math.random() - 0.5) * 0.15, y, z + (Math.random() - 0.5) * 0.15);
    p.m.visible = true;
    made++;
  }
}

export const fx = {
  init(scene: THREE.Scene) {
    if (ready) return;
    ready = true;
    for (let i = 0; i < 64; i++) {
      const mat = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false });
      const m = new THREE.Mesh(geo, mat);
      m.visible = false;
      scene.add(m);
      pool.push({ m, mat, life: 0, max: 1, vx: 0, vy: 0, vz: 0, g: 0, s0: 0.1, s1: 0.1, a0: 1 });
    }
  },
  dust(x: number, z: number) { emit(x, 0.08, z, 0x00f0ff, 1, 0.6, 0.7, 0.14, 0.45, -0.5, 0.5); },
  land(x: number, z: number) { emit(x, 0.08, z, 0x00f0ff, 7, 2.0, 1.2, 0.2, 0.5, -1.0, 0.6); },
  sparkle(x: number, y: number, z: number) { emit(x, y, z, 0xffd45c, 9, 2.6, 2.4, 0.1, 0.5, -6, 0.95); },
  hit(x: number, y: number, z: number) { emit(x, y, z, 0xff6a3c, 16, 4.0, 3.5, 0.14, 0.7, -8, 0.9); },
  update(dt: number) {
    for (const p of pool) {
      if (p.life <= 0) continue;
      p.life -= dt;
      if (p.life <= 0) { p.m.visible = false; continue; }
      const t = 1 - p.life / p.max;
      p.vy += p.g * dt;
      p.m.position.x += p.vx * dt;
      p.m.position.y = Math.max(0.03, p.m.position.y + p.vy * dt);
      p.m.position.z += p.vz * dt;
      p.m.scale.setScalar(p.s0 + (p.s1 - p.s0) * t);
      p.mat.opacity = p.a0 * (1 - t);
    }
  },
};

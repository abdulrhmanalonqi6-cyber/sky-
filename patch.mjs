import fs from 'node:fs';
const f = 'src/main.ts';
let s = fs.readFileSync(f, 'utf8');
const reps = [
  ["import * as THREE from 'three';",
   "import * as THREE from 'three';\nimport { createHero } from './character';\nimport { fx } from './fx';\nimport * as P from './props';", 'imports'],
  ["const lowGeo = new THREE.BoxGeometry(1.8, 1, 1.2);", "const lowGeo = P.lowGeo;", 'lowGeo'],
  ["const barGeo = new THREE.BoxGeometry(1.9, 0.5, 0.6);", "const barGeo = P.barGeo;", 'barGeo'],
  ["const coinGeo = new THREE.CylinderGeometry(0.35, 0.35, 0.12, 14);\ncoinGeo.rotateX(Math.PI / 2);", "const coinGeo = P.coinGeo;", 'coinGeo'],
  ["lowMat = mat(0xd9534f)", "lowMat = P.lowMat", 'lowMat'],
  ["barMat = mat(0x7a4de0)", "barMat = P.barMat", 'barMat'],
  ["goldMat = mat(0xffc531, 0x553300)", "goldMat = P.goldMat", 'goldMat'],
  ["const player = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1, 0.9), mat(0xff8a1f));\nscene.add(player);",
   "const hero = createHero(scene);\nfx.init(scene);", 'player'],
  ["{ it.visible = false; coins++; }",
   "{ it.visible = false; coins++; fx.sparkle(it.position.x, 1, sz + it.position.z); }", 'coin fx'],
  ["  dead = true; deadAt = performance.now();",
   "  dead = true; deadAt = performance.now();\n  fx.hit(x, y + 1, z);", 'hit fx'],
  ["  const h = height();\n  player.scale.y = h;\n  player.position.set(x, y + h / 2, z);",
   "  hero.update(dt, { x, y, z, vy, onGround, sliding: slide > 0, dead, started, speed: Math.min(30, 14 + -z * 0.01), lean: (lane - 1) * LANE - x });",
   'hero update'],
  ["  cam.position.x += (x * 0.6 - cam.position.x) * Math.min(1, dt * 6);\n  cam.position.y = 4.2; cam.position.z = z + 7.5;\n  cam.lookAt(x * 0.5, 1.2, z - 8);",
   "  const spd = Math.min(30, 14 + -z * 0.01);\n  const camK = Math.min(1, dt * 5);\n  cam.position.x += (x * 0.7 - cam.position.x) * Math.min(1, dt * 6);\n  cam.position.y += (3.3 + y * 0.3 - cam.position.y) * camK;\n  cam.position.z = z + 6.0;\n  cam.up.set(0, 1, 0);\n  cam.lookAt(x * 0.45, 1.5 + y * 0.35, z - 7);\n  const fovT = 64 + (spd - 14) * 0.3;\n  if (Math.abs(cam.fov - fovT) > 0.05) { cam.fov += (fovT - cam.fov) * camK; cam.updateProjectionMatrix(); }",
   'camera'],
  ["  scenery.update(dt, z);", "  fx.update(dt);\n  scenery.update(dt, z);", 'fx update'],
];
let bad = 0;
for (const [a, b, n] of reps) {
  const c = s.split(a).length - 1;
  if (c !== 1) { console.log('FAIL ' + n + ' (found ' + c + ')'); bad++; continue; }
  s = s.replace(a, () => b);
  console.log('OK   ' + n);
}
if (bad === 0) { fs.writeFileSync(f, s); console.log('SAVED'); }
else console.log('NOTHING SAVED - send me this screen');

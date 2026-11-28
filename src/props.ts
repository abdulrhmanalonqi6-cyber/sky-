import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

function tint(g: THREE.BufferGeometry, hex: number): THREE.BufferGeometry {
  const c = new THREE.Color(hex);
  const n = g.attributes.position.count;
  const a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
}
const box = (w: number, h: number, d: number, x: number, y: number, z: number, c: number) =>
  tint(new THREE.BoxGeometry(w, h, d).translate(x, y, z), c);

// حاجز حجري (للقفز): نفس الأبعاد القديمة 1.8 x 1.0 x 1.2
export const lowGeo = mergeGeometries([
  box(1.8, 0.62, 1.1, 0, -0.19, 0, 0x8d94a0),
  box(1.84, 0.1, 1.14, 0, -0.04, 0, 0xd9534f),
  box(0.42, 0.4, 0.9, -0.66, 0.32, 0, 0xb3b9c4),
  box(0.42, 0.4, 0.9, 0, 0.32, 0, 0xb3b9c4),
  box(0.42, 0.4, 0.9, 0.66, 0.32, 0, 0xb3b9c4),
  tint(new THREE.ConeGeometry(0.1, 0.36, 5).translate(-0.33, 0.3, 0), 0xff6a5c),
  tint(new THREE.ConeGeometry(0.1, 0.36, 5).translate(0.33, 0.3, 0), 0xff6a5c),
])!;

// بوابة قوس (للانزلاق): العارضة بين ارتفاع 1.2 و1.7
export const barGeo = mergeGeometries([
  box(1.9, 0.32, 0.45, 0, 0, 0, 0x7a4de0),
  tint(new THREE.SphereGeometry(0.24, 8, 6).translate(-0.95, 0, 0), 0x9a74ff),
  tint(new THREE.SphereGeometry(0.24, 8, 6).translate(0.95, 0, 0), 0x9a74ff),
  tint(new THREE.CylinderGeometry(0.12, 0.15, 1.65, 8).translate(-0.9, -0.625, 0), 0x8f8aa5),
  tint(new THREE.CylinderGeometry(0.12, 0.15, 1.65, 8).translate(0.9, -0.625, 0), 0x8f8aa5),
  tint(new THREE.SphereGeometry(0.17, 6, 4).translate(0, 0.3, 0), 0x66f0ff),
])!;

const vcMat = (e: number) =>
  new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, emissive: e });
export const lowMat = vcMat(0x1a0808);
export const barMat = vcMat(0x1a1035);

// عملة ذهبية بحافة بارزة
const prof: THREE.Vector2[] = [
  [0, -0.045], [0.16, -0.045], [0.2, -0.075], [0.36, -0.075], [0.39, -0.04],
  [0.39, 0.04], [0.36, 0.075], [0.2, 0.075], [0.16, 0.045], [0, 0.045],
].map((p) => new THREE.Vector2(p[0], p[1]));
export const coinGeo = new THREE.LatheGeometry(prof, 24).rotateX(Math.PI / 2);
{
  const pos = coinGeo.attributes.position;
  const uv = coinGeo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i, pos.getX(i) / 0.78 + 0.5, pos.getY(i) / 0.78 + 0.5);
  }
  uv.needsUpdate = true;
}

function createEnergyCoinTex(): THREE.CanvasTexture {
  const cv = document.createElement('canvas');
  cv.width = 128; cv.height = 128;
  const g = cv.getContext('2d')!;
  const grad = g.createRadialGradient(64, 64, 8, 64, 64, 62);
  grad.addColorStop(0, '#e0f2fe');
  grad.addColorStop(0.55, '#00e5ff');
  grad.addColorStop(1, '#0284c7');
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  g.strokeStyle = '#ffffff';
  g.lineWidth = 8;
  g.beginPath(); g.arc(64, 64, 52, 0, Math.PI * 2); g.stroke();
  // علامة الطاقة / الشحن ⚡
  g.fillStyle = '#ffffff';
  g.beginPath();
  g.moveTo(72, 22); g.lineTo(38, 68); g.lineTo(62, 68);
  g.lineTo(54, 106); g.lineTo(90, 58); g.lineTo(66, 58);
  g.closePath(); g.fill();
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export const goldMat = new THREE.MeshLambertMaterial({
  map: createEnergyCoinTex(),
  color: 0xffffff,
  emissive: 0x004d66,
  side: THREE.DoubleSide,
});

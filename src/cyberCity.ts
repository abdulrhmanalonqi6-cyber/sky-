import * as THREE from 'three';
import { getWorld } from './core/Worlds';

function makeBuildingTex(accent: string, secondary: string): THREE.CanvasTexture {
  const cv = document.createElement('canvas');
  cv.width = 128;
  cv.height = 256;
  const g = cv.getContext('2d')!;
  g.fillStyle = '#070b18';
  g.fillRect(0, 0, 128, 256);

  // Vertical glass ribs
  g.fillStyle = '#0d152c';
  for (let x = 0; x < 128; x += 16) g.fillRect(x, 0, 2, 256);

  // Glowing cyberpunk windows
  for (let y = 10; y < 246; y += 12) {
    for (let x = 6; x < 120; x += 14) {
      const r = Math.random();
      if (r > 0.38) {
        g.fillStyle = r > 0.86 ? secondary : r > 0.62 ? accent : 'rgba(180,235,255,0.55)';
        g.fillRect(x, y, 8, 5);
      }
    }
  }

  // Top neon trim
  g.fillStyle = accent;
  g.fillRect(0, 0, 128, 5);

  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function makeBillboardTex(label: string, color: string): THREE.CanvasTexture {
  const cv = document.createElement('canvas');
  cv.width = 256;
  cv.height = 128;
  const g = cv.getContext('2d')!;
  g.fillStyle = 'rgba(5, 10, 28, 0.92)';
  g.fillRect(0, 0, 256, 128);
  g.strokeStyle = color;
  g.lineWidth = 8;
  g.strokeRect(6, 6, 244, 116);
  g.fillStyle = color;
  g.font = '900 40px sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(label, 128, 66);
  return new THREE.CanvasTexture(cv);
}

export interface CyberCityController {
  update: (dt: number, playerZ: number) => void;
  applyTheme: (worldId: string) => void;
}

export function createCyberCity(scene: THREE.Scene): CyberCityController {
  const root = new THREE.Group();
  scene.add(root);

  // Cinematic cyberpunk lighting
  const cyanRim = new THREE.DirectionalLight(0x00f0ff, 1.1);
  cyanRim.position.set(-18, 22, 10);
  scene.add(cyanRim);

  const magRim = new THREE.DirectionalLight(0xff00aa, 0.9);
  magRim.position.set(18, 16, -15);
  scene.add(magRim);

  const bTexA = makeBuildingTex('#00f0ff', '#ff00aa');
  const bTexB = makeBuildingTex('#ff00aa', '#fde047');
  const bMatA = new THREE.MeshLambertMaterial({ map: bTexA, emissive: 0x061a2e });
  const bMatB = new THREE.MeshLambertMaterial({ map: bTexB, emissive: 0x1e0624 });
  const bridgeMat = new THREE.MeshLambertMaterial({ color: 0x0b1228, emissive: 0x07142b });
  const neonStripA = new THREE.MeshBasicMaterial({ color: 0x00f0ff });
  const neonStripB = new THREE.MeshBasicMaterial({ color: 0xff00aa });
  const holoMat = new THREE.MeshBasicMaterial({
    color: 0x00f0ff,
    transparent: true,
    opacity: 0.28,
    side: THREE.DoubleSide,
  });

  const signLabels = ['SKY RUN', 'CYBER VR', 'NEON 2099', 'HYPER GRID', 'AIVORA'];
  const signColors = ['#00f0ff', '#ff00aa', '#fde047', '#00ff88', '#c77dff'];
  const signMats = signLabels.map(
    (lbl, i) =>
      new THREE.MeshBasicMaterial({
        map: makeBillboardTex(lbl, signColors[i]),
        transparent: true,
        opacity: 0.92,
      })
  );

  // Reusable pooled geometries (Android 60 FPS friendly)
  const boxGeo = new THREE.BoxGeometry(1, 1, 1);
  const signGeo = new THREE.PlaneGeometry(5.5, 2.75);
  const beamGeo = new THREE.CylinderGeometry(0.18, 0.18, 55, 6);

  const BLOCKS = 14;
  const SPACING = 18;
  const blocks: THREE.Group[] = [];

  for (let i = 0; i < BLOCKS; i++) {
    const g = new THREE.Group();
    g.position.z = 15 - i * SPACING;

    // Left & right foreground skyscrapers + distant skyline towers
    for (const side of [-1, 1]) {
      const h1 = 22 + ((i * 13 + (side > 0 ? 7 : 3)) % 28);
      const w1 = 6 + (i % 4) * 1.4;
      const d1 = 8 + (i % 3) * 2;
      const b1 = new THREE.Mesh(boxGeo, (i + (side > 0 ? 1 : 0)) % 2 === 0 ? bMatA : bMatB);
      b1.scale.set(w1, h1, d1);
      b1.position.set(side * (10.5 + w1 * 0.5), h1 * 0.5 - 6, 0);
      g.add(b1);

      // Vertical neon edge strip on inner face
      const strip = new THREE.Mesh(boxGeo, side < 0 ? neonStripA : neonStripB);
      strip.scale.set(0.22, h1 * 0.9, 0.22);
      strip.position.set(side * 10.3, h1 * 0.45 - 6, d1 * 0.45);
      g.add(strip);

      // Distant megacity tower for deep skyline
      const h2 = 45 + ((i * 19 + (side > 0 ? 11 : 5)) % 40);
      const b2 = new THREE.Mesh(boxGeo, side < 0 ? bMatB : bMatA);
      b2.scale.set(11, h2, 12);
      b2.position.set(side * (26 + (i % 3) * 5), h2 * 0.5 - 10, -4);
      g.add(b2);

      // Neon billboard on every 2nd block
      if (i % 2 === 0) {
        const sign = new THREE.Mesh(signGeo, signMats[(i + (side > 0 ? 2 : 0)) % signMats.length]);
        sign.position.set(side * 9.4, 7.5 + (i % 3) * 2.2, 0);
        sign.rotation.y = side < 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
        g.add(sign);
      }
    }

    // Overhead illuminated cyber bridge / energy tunnel every 3rd block
    if (i % 3 === 1) {
      const topBeam = new THREE.Mesh(boxGeo, bridgeMat);
      topBeam.scale.set(22, 1.3, 2.2);
      topBeam.position.set(0, 9.6, 0);
      g.add(topBeam);

      const underGlow = new THREE.Mesh(boxGeo, i % 2 === 0 ? neonStripA : neonStripB);
      underGlow.scale.set(20, 0.22, 0.45);
      underGlow.position.set(0, 8.85, 0);
      g.add(underGlow);

      for (const s of [-1, 1]) {
        const pillar = new THREE.Mesh(boxGeo, bridgeMat);
        pillar.scale.set(1.1, 14, 1.4);
        pillar.position.set(s * 8.2, 3, 0);
        g.add(pillar);
      }
    }

    // Occasional sky hologram light beam
    if (i % 4 === 0) {
      const beam = new THREE.Mesh(beamGeo, holoMat);
      beam.position.set(i % 8 === 0 ? -19 : 19, 24, -2);
      g.add(beam);
    }

    root.add(g);
    blocks.push(g);
  }

  let farthestZ = 15 - (BLOCKS - 1) * SPACING;

  function applyTheme(worldId: string): void {
    const w = getWorld(worldId);
    scene.background = new THREE.Color(w.horizon);
    scene.fog = new THREE.Fog(w.horizon, 28, 125);
    const accentHex = parseInt(w.accent.replace('#', ''), 16);
    neonStripA.color.setHex(accentHex);
    holoMat.color.setHex(accentHex);
    cyanRim.color.setHex(accentHex);
  }

  function update(dt: number, playerZ: number): void {
    for (const b of blocks) {
      if (b.position.z > playerZ + 22) {
        farthestZ -= SPACING;
        b.position.z = farthestZ;
      }
    }
    holoMat.opacity = 0.2 + Math.sin(performance.now() * 0.003) * 0.08;
    void dt;
  }

  return { update, applyTheme };
}

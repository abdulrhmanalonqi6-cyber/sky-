import * as THREE from 'three';

export type PowerupKind = 'magnet' | 'shield' | 'board';

export interface PowerupsHandle {
  update: (dt: number, px: number, py: number, pz: number, active: boolean) => PowerupKind | null;
  reset: () => void;
}

function makeIconTex(emoji: string, bg1: string, bg2: string, border: string): THREE.CanvasTexture {
  const cv = document.createElement('canvas');
  cv.width = 128;
  cv.height = 128;
  const g = cv.getContext('2d')!;
  const grad = g.createRadialGradient(64, 64, 10, 64, 64, 60);
  grad.addColorStop(0, bg1);
  grad.addColorStop(1, bg2);
  g.fillStyle = grad;
  g.beginPath();
  g.arc(64, 64, 58, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = border;
  g.lineWidth = 7;
  g.stroke();
  g.font = '64px sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(emoji, 64, 68);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createPowerups(scene: THREE.Scene, laneW: number): PowerupsHandle {
  const root = new THREE.Group();
  scene.add(root);

  const specs: Record<PowerupKind, { emoji: string; c1: string; c2: string; b: string; ring: number }> = {
    magnet: { emoji: '🧲', c1: '#ff4d6d', c2: '#7f1d1d', b: '#fda4af', ring: 0xff2a55 },
    shield: { emoji: '🛡️', c1: '#34d399', c2: '#064e3b', b: '#a7f3d0', ring: 0x00ffaa },
    board:  { emoji: '🛹', c1: '#e879f9', c2: '#581c87', b: '#f5d0fe', ring: 0x00f0ff },
  };

  const kinds: PowerupKind[] = ['magnet', 'shield', 'board'];

  interface Item {
    kind: PowerupKind;
    group: THREE.Group;
    ring: THREE.Mesh;
    lane: number;
    z: number;
    active: boolean;
  }

  const items: Item[] = kinds.map((kind, idx) => {
    const sp = specs[kind];
    const group = new THREE.Group();

    const badgeGeo = new THREE.CircleGeometry(0.58, 24);
    const badgeMat = new THREE.MeshBasicMaterial({
      map: makeIconTex(sp.emoji, sp.c1, sp.c2, sp.b),
      transparent: true,
      side: THREE.DoubleSide,
    });
    const badge = new THREE.Mesh(badgeGeo, badgeMat);
    group.add(badge);

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.68, 0.055, 8, 24),
      new THREE.MeshBasicMaterial({ color: sp.ring })
    );
    group.add(ring);

    const zStart = -180 - idx * 170;
    const lane = idx % 3;
    group.position.set((lane - 1) * laneW, 1.15, zStart);
    root.add(group);

    return { kind, group, ring, lane, z: zStart, active: true };
  });

  let t = 0;

  function respawn(it: Item, pz: number) {
    it.lane = Math.floor(Math.random() * 3);
    it.z = pz - 340 - Math.random() * 220;
    it.active = true;
    it.group.visible = true;
    it.group.position.set((it.lane - 1) * laneW, 1.15, it.z);
  }

  return {
    update(dt: number, px: number, py: number, pz: number, active: boolean): PowerupKind | null {
      t += dt;
      let picked: PowerupKind | null = null;

      for (const it of items) {
        it.group.position.y = 1.15 + Math.sin(t * 3.5 + it.lane) * 0.16;
        it.group.rotation.y = Math.sin(t * 2.2) * 0.45;
        it.ring.rotation.z += dt * 2.6;

        if (!active) continue;

        if (it.z > pz + 6) {
          respawn(it, pz);
          continue;
        }

        if (
          it.active &&
          Math.abs(it.group.position.x - px) < 1.15 &&
          Math.abs(it.z - pz) < 1.35 &&
          Math.abs(it.group.position.y - (py + 0.9)) < 1.35
        ) {
          picked = it.kind;
          respawn(it, pz - 200);
        }
      }
      return picked;
    },
    reset() {
      items.forEach((it, idx) => {
        it.lane = Math.floor(Math.random() * 3);
        it.z = -180 - idx * 170;
        it.active = true;
        it.group.visible = true;
        it.group.position.set((it.lane - 1) * laneW, 1.15, it.z);
      });
    },
  };
}

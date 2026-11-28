import * as THREE from 'three';

export interface SkyShipsHandle {
  update: (dt: number, playerZ: number) => void;
}

export function createSkyShips(scene: THREE.Scene): SkyShipsHandle {
  const root = new THREE.Group();
  scene.add(root);

  const hullMat = new THREE.MeshLambertMaterial({ color: 0x0f172a, emissive: 0x081226 });
  const cockpitMat = new THREE.MeshBasicMaterial({ color: 0x00f0ff });
  const trailCyan = new THREE.MeshBasicMaterial({ color: 0x00f0ff, transparent: true, opacity: 0.75 });
  const trailMag = new THREE.MeshBasicMaterial({ color: 0xff00aa, transparent: true, opacity: 0.75 });

  interface Ship {
    g: THREE.Group;
    speed: number;
    dir: number;
    baseY: number;
    zOffset: number;
    phase: number;
  }

  const ships: Ship[] = [];
  const COUNT = 4; // عدد متوسط ومتوازن في السماء

  for (let i = 0; i < COUNT; i++) {
    const g = new THREE.Group();
    const isCyan = i % 2 === 0;

    // جسم الطائرة الفضائية الانسيابي
    const body = new THREE.Mesh(new THREE.ConeGeometry(0.45, 2.4, 6), hullMat);
    body.rotation.x = Math.PI / 2;
    g.add(body);

    // أجنحة جانبية مائلة
    const wings = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.08, 0.75), hullMat);
    wings.position.set(0, 0, 0.25);
    g.add(wings);

    // قمرة مضيئة
    const cockpit = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, 0.7), cockpitMat);
    cockpit.position.set(0, 0.2, -0.2);
    g.add(cockpit);

    // أثر الدفع الخلفي
    const trail = new THREE.Mesh(new THREE.ConeGeometry(0.18, 1.8, 6), isCyan ? trailCyan : trailMag);
    trail.rotation.x = -Math.PI / 2;
    trail.position.set(0, 0, 1.85);
    g.add(trail);

    const dir = i % 2 === 0 ? 1 : -1;
    g.rotation.y = dir > 0 ? Math.PI / 2 : -Math.PI / 2;

    const baseY = 15 + i * 2.8;
    const zOffset = -28 - i * 18;
    g.position.set(dir > 0 ? -36 : 36, baseY, zOffset);

    root.add(g);
    ships.push({ g, speed: 7 + (i % 3) * 2.2, dir, baseY, zOffset, phase: i * 1.7 });
  }

  let t = 0;
  return {
    update(dt: number, playerZ: number) {
      t += dt;
      for (const s of ships) {
        s.g.position.x += s.dir * s.speed * dt;
        s.g.position.y = s.baseY + Math.sin(t * 2 + s.phase) * 0.45;
        s.g.position.z = playerZ + s.zOffset;

        if (s.dir > 0 && s.g.position.x > 42) s.g.position.x = -42;
        if (s.dir < 0 && s.g.position.x < -42) s.g.position.x = 42;
      }
    },
  };
}

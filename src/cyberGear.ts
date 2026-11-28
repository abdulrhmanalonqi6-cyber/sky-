import * as THREE from 'three';
import { CHARACTERS } from './core/Characters';

export interface CyberGearHandle {
  setCharacter: (charId: string) => void;
  update: (dt: number, jumping: boolean, boost: boolean) => void;
}

export function attachCyberGear(parent: THREE.Object3D, initialCharId: string): CyberGearHandle {
  const gear = new THREE.Group();
  parent.add(gear);

  const packMat = new THREE.MeshLambertMaterial({ color: 0x0f172a, emissive: 0x081226 });
  const accentMat = new THREE.MeshBasicMaterial({ color: 0x00f0ff });
  const wingMat = new THREE.MeshBasicMaterial({
    color: 0x00f0ff,
    transparent: true,
    opacity: 0.42,
    side: THREE.DoubleSide,
  });
  const jetMat = new THREE.MeshBasicMaterial({ color: 0xff00aa, transparent: true, opacity: 0.88 });

  // حقيبة نفاثة مستقبلية على الظهر
  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.52, 0.24), packMat);
  pack.position.set(0, 1.15, 0.24);
  gear.add(pack);

  const core = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.3, 0.27), accentMat);
  core.position.set(0, 1.15, 0.24);
  gear.add(core);

  const jets: THREE.Mesh[] = [];
  const wings: THREE.Mesh[] = [];

  for (const s of [-1, 1]) {
    // فوهات الدفع واللهب
    const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.22, 8), packMat);
    nozzle.position.set(s * 0.16, 0.88, 0.26);
    gear.add(nozzle);

    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.55, 8), jetMat);
    flame.rotation.x = Math.PI;
    flame.position.set(s * 0.16, 0.56, 0.26);
    gear.add(flame);
    jets.push(flame);

    // أجنحة طاقة هولوغرافية خفيفة
    const wing = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.22), wingMat);
    wing.position.set(s * 0.48, 1.24, 0.28);
    wing.rotation.z = s * 0.25;
    wing.rotation.y = s * -0.25;
    gear.add(wing);
    wings.push(wing);
  }

  // حلقة هالة سايبربانك حول قاعدة الشخصية
  const baseRing = new THREE.Mesh(
    new THREE.RingGeometry(0.42, 0.54, 20),
    new THREE.MeshBasicMaterial({ color: 0x00f0ff, transparent: true, opacity: 0.5, side: THREE.DoubleSide })
  );
  baseRing.rotation.x = -Math.PI / 2;
  baseRing.position.y = 0.04;
  gear.add(baseRing);

  function setCharacter(charId: string) {
    const ch = CHARACTERS.find((c) => c.id === charId) || CHARACTERS[0];
    accentMat.color.setHex(ch.neon);
    wingMat.color.setHex(ch.neon);
    jetMat.color.setHex(ch.scarf);
    (baseRing.material as THREE.MeshBasicMaterial).color.setHex(ch.neon);
  }

  setCharacter(initialCharId);

  let t = 0;
  return {
    setCharacter,
    update(dt: number, jumping: boolean, boost: boolean) {
      t += dt;
      const thrust = boost ? 2.1 : jumping ? 1.55 : 0.75 + Math.sin(t * 25) * 0.2;
      jets.forEach((j) => j.scale.set(1, thrust, 1));
      wings.forEach((w, idx) => {
        const s = idx === 0 ? -1 : 1;
        w.rotation.z = s * (0.22 + Math.sin(t * 8) * 0.08);
      });
      baseRing.rotation.z += dt * 2.5;
    },
  };
}

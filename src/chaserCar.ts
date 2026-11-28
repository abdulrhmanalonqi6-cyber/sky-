import * as THREE from 'three';

export interface ChaserCarHandle {
  update: (dt: number, playerX: number, playerZ: number, boost: boolean, dead: boolean) => void;
}

export function createChaserCar(scene: THREE.Scene): ChaserCarHandle {
  const g = new THREE.Group();
  g.scale.setScalar(0.46);
  scene.add(g);

  const bodyMat = new THREE.MeshLambertMaterial({ color: 0x0b1022, emissive: 0x050a18 });
  const trimMat = new THREE.MeshBasicMaterial({ color: 0x00f0ff });
  const glassMat = new THREE.MeshBasicMaterial({ color: 0x1e3a8a, transparent: true, opacity: 0.85 });
  const sirenRedMat = new THREE.MeshBasicMaterial({ color: 0xff0044 });
  const sirenBlueMat = new THREE.MeshBasicMaterial({ color: 0x00d9ff });
  const flameMat = new THREE.MeshBasicMaterial({ color: 0x00f0ff, transparent: true, opacity: 0.85 });
  const beamMat = new THREE.MeshBasicMaterial({ color: 0x00f0ff, transparent: true, opacity: 0.16, side: THREE.DoubleSide });

  // الهيكل الرئيسي الانسيابي للسيارة الطائرة
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.55, 3.6), bodyMat);
  g.add(chassis);

  // قمرة القيادة الزجاجية
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.45, 1.8), glassMat);
  cabin.position.set(0, 0.42, -0.1);
  g.add(cabin);

  // أجنحة جانبية حاملة لمحركات الطفو
  for (const s of [-1, 1]) {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.22, 2.4), bodyMat);
    wing.position.set(s * 1.25, -0.05, 0.2);
    g.add(wing);

    const neonRail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 2.5), trimMat);
    neonRail.position.set(s * 1.54, -0.05, 0.2);
    g.add(neonRail);

    // محركات الدفع الخلفية
    const thruster = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 0.5, 8), bodyMat);
    thruster.rotation.x = Math.PI / 2;
    thruster.position.set(s * 0.72, -0.05, 1.9);
    g.add(thruster);

    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.22, 1.1, 8), flameMat);
    flame.rotation.x = Math.PI / 2;
    flame.position.set(s * 0.72, -0.05, 2.55);
    flame.name = 'flame';
    g.add(flame);

    // كشافات أمامية مسلّطة نحو الهارب
    const beam = new THREE.Mesh(new THREE.ConeGeometry(0.75, 4.2, 8, 1, true), beamMat);
    beam.rotation.x = -Math.PI / 2;
    beam.position.set(s * 0.65, -0.05, -3.7);
    g.add(beam);
  }

  // شريط أضواء الشرطة الوامضة أعلى السقف
  const sirenRed = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.16, 0.25), sirenRedMat);
  sirenRed.position.set(-0.32, 0.72, -0.1);
  g.add(sirenRed);

  const sirenBlue = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.16, 0.25), sirenBlueMat);
  sirenBlue.position.set(0.32, 0.72, -0.1);
  g.add(sirenBlue);

  // توهج الطفو أسفل السيارة
  const hoverGlow = new THREE.Mesh(
    new THREE.RingGeometry(0.7, 1.35, 16),
    new THREE.MeshBasicMaterial({ color: 0xff00aa, transparent: true, opacity: 0.45, side: THREE.DoubleSide })
  );
  hoverGlow.rotation.x = -Math.PI / 2;
  hoverGlow.position.y = -0.35;
  g.add(hoverGlow);

  let carX = 0;
  let distZ = 4.6;
  let t = 0;

  return {
    update(dt: number, playerX: number, playerZ: number, boost: boolean, dead: boolean) {
      t += dt;
      // تتبع سلس لمسار اللاعب مع إمالة واقعية
      const prevX = carX;
      carX += (playerX - carX) * Math.min(1, dt * 4.5);
      const targetDist = dead ? 1.7 : boost ? 5.2 : 3.2 + Math.sin(t * 1.4) * 0.35;
      distZ += (targetDist - distZ) * Math.min(1, dt * 3.5);

      g.position.set(carX, 0.48 + Math.sin(t * 5.2) * 0.08, playerZ + distZ);
      g.rotation.z = -(carX - prevX) * 1.8;
      g.rotation.x = boost ? -0.08 : 0.04;

      // وميض أضواء الشرطة بالتناوب
      const flash = Math.floor(t * 10) % 2 === 0;
      sirenRedMat.color.setHex(flash ? 0xff0044 : 0x330011);
      sirenBlueMat.color.setHex(flash ? 0x001a33 : 0x00e5ff);

      // نبض لهب المحركات
      const pulse = 0.85 + Math.sin(t * 28) * 0.35;
      g.children.forEach((c) => {
        if (c.name === 'flame') c.scale.set(1, pulse, 1);
      });
    },
  };
}

import * as THREE from 'three';

export interface HeroVisualProfile {
  key: string;
  skin: number;
  hair: number;
  jacket: number;
  pants: number;
  scarf: number;
  neon: number;
  hideDefaultHair: boolean;
  metallic?: boolean;
}

const PROFILES: Record<string, HeroVisualProfile> = {
  neo: {
    key: 'neo',
    skin: 0xf1c29b,
    hair: 0x3b2314,
    jacket: 0x0b3b7a,
    pants: 0x0f172a,
    scarf: 0x00f0ff,
    neon: 0x00f0ff,
    hideDefaultHair: true,
  },
  sky: {
    key: 'sky',
    skin: 0xf5cba7,
    hair: 0x160d24,
    jacket: 0x6d28d9,
    pants: 0x1e1033,
    scarf: 0xff2a85,
    neon: 0xf472b6,
    hideDefaultHair: true,
  },
  shadow: {
    key: 'shadow',
    skin: 0x0b0f19,
    hair: 0x090d16,
    jacket: 0x111827,
    pants: 0x050811,
    scarf: 0x00f0ff,
    neon: 0x00f0ff,
    hideDefaultHair: true,
  },
  cyberboy: {
    key: 'cyberboy',
    skin: 0xf2c6a0,
    hair: 0x1c1917,
    jacket: 0xeab308,
    pants: 0x18181b,
    scarf: 0xfacc15,
    neon: 0x38bdf8,
    hideDefaultHair: true,
  },
  cyberqueen: {
    key: 'cyberqueen',
    skin: 0xf6d0b1,
    hair: 0x00d8ff,
    jacket: 0x1e1b4b,
    pants: 0x0f172a,
    scarf: 0x38bdf8,
    neon: 0x00f0ff,
    hideDefaultHair: true,
  },
  panda: {
    key: 'panda',
    skin: 0xf8fafc,
    hair: 0x0f172a,
    jacket: 0x7c3aed,
    pants: 0x111827,
    scarf: 0x00f0ff,
    neon: 0xec4899,
    hideDefaultHair: true,
  },
  cat: {
    key: 'cat',
    skin: 0xfde68a,
    hair: 0xd97706,
    jacket: 0xfacc15,
    pants: 0x111827,
    scarf: 0x111827,
    neon: 0xfde047,
    hideDefaultHair: true,
  },
  robo: {
    key: 'robo',
    skin: 0xe2e8f0,
    hair: 0xcbd5e1,
    jacket: 0xf1f5f9,
    pants: 0x94a3b8,
    scarf: 0x00f0ff,
    neon: 0x00f0ff,
    hideDefaultHair: true,
    metallic: true,
  },
  ninja: {
    key: 'ninja',
    skin: 0xefc3a4,
    hair: 0x0b0b10,
    jacket: 0x14141c,
    pants: 0x0a0a10,
    scarf: 0xdc2626,
    neon: 0xef4444,
    hideDefaultHair: true,
  },
  astronaut: {
    key: 'astronaut',
    skin: 0xf8fafc,
    hair: 0xf8fafc,
    jacket: 0xf1f5f9,
    pants: 0xe2e8f0,
    scarf: 0x38bdf8,
    neon: 0x38bdf8,
    hideDefaultHair: true,
  },
};

export function resolveHeroProfile(charId: string): HeroVisualProfile {
  const id = (charId || 'neo').toLowerCase();
  if (id.includes('sky') || id.includes('girl')) return PROFILES.sky;
  if (id.includes('shadow') || id.includes('ghost')) return PROFILES.shadow;
  if (id.includes('boy') || id.includes('headphone')) return PROFILES.cyberboy;
  if (id.includes('queen') || id.includes('grid')) return PROFILES.cyberqueen;
  if (id.includes('panda')) return PROFILES.panda;
  if (id.includes('cat')) return PROFILES.cat;
  if (id.includes('robo') || id.includes('android')) return PROFILES.robo;
  if (id.includes('ninja')) return PROFILES.ninja;
  if (id.includes('astro') || id.includes('star')) return PROFILES.astronaut;
  return PROFILES.neo;
}

function mat(
  color: number,
  opts: { emissive?: number; emissiveIntensity?: number; metalness?: number; roughness?: number; transparent?: boolean; opacity?: number } = {}
) {
  return new THREE.MeshStandardMaterial({
    color,
    emissive: opts.emissive ?? 0x000000,
    emissiveIntensity: opts.emissiveIntensity ?? 0,
    metalness: opts.metalness ?? 0.25,
    roughness: opts.roughness ?? 0.42,
    transparent: opts.transparent ?? false,
    opacity: opts.opacity ?? 1,
  });
}

function addSpikyHair(g: THREE.Group, color: number) {
  const hairMat = mat(color, { roughness: 0.32, metalness: 0.12 });
  // تغطية كاملة للرأس من الأعلى والخلف لمنع ظهور أي بروز أو فراغ
  const crown = new THREE.Mesh(new THREE.SphereGeometry(0.295, 22, 18), hairMat);
  crown.scale.set(1.02, 1.04, 1.06);
  crown.position.set(0, 0.06, 0.03);
  g.add(crown);

  // خصلات شعر بشري متدرجة للخلف والجانبين تطابق صورة النينجا
  const spikes: [number, number, number, number, number, number, number][] = [
    [0, 0.32, 0.02, 0.11, 0.24, 0.2, 0],
    [-0.16, 0.26, 0.06, 0.095, 0.24, 0.45, 0.48],
    [0.16, 0.26, 0.06, 0.095, 0.24, 0.45, -0.48],
    [-0.22, 0.14, 0.12, 0.085, 0.24, 0.8, 0.65],
    [0.22, 0.14, 0.12, 0.085, 0.24, 0.8, -0.65],
    [0, 0.18, 0.24, 0.1, 0.26, 1.1, 0],
    [-0.12, 0.08, 0.24, 0.085, 0.24, 1.35, 0.3],
    [0.12, 0.08, 0.24, 0.085, 0.24, 1.35, -0.3],
    [0, -0.02, 0.24, 0.09, 0.22, 1.55, 0],
  ];
  for (const [x, y, z, r, h, rx, rz] of spikes) {
    const sp = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), hairMat);
    sp.position.set(x, y, z);
    sp.rotation.set(rx, 0, rz);
    g.add(sp);
  }
}

function buildAccessoryGroup(key: string): THREE.Group {
  const g = new THREE.Group();
  g.name = 'hero3d_' + key;

  if (key === 'ninja') {
    // 1) شعر أنمي أسود شائك مطابق للصورة
    addSpikyHair(g, 0x0b0b12);

    // 2) قناع نينجا أسود يغطي نصف الوجه
    const mask = new THREE.Mesh(new THREE.CylinderGeometry(0.242, 0.238, 0.16, 16), mat(0x0b0d14, { roughness: 0.75 }));
    mask.position.set(0, -0.06, -0.01);
    g.add(mask);

    // 3) وشاح أحمر قرمزي عريض ملفوف حول الرقبة والكتفين + ذيلان متطايران للخلف
    const scarfMat = mat(0xdc2626, { emissive: 0x7f1d1d, emissiveIntensity: 0.35, roughness: 0.55 });
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.075, 12, 24), scarfMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, -0.22, 0);
    g.add(collar);

    const drape = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.31, 0.14, 16), scarfMat);
    drape.position.set(0, -0.31, 0.02);
    g.add(drape);

    const tail1 = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.035, 0.68), scarfMat);
    tail1.position.set(-0.06, -0.3, 0.42);
    tail1.rotation.set(-0.32, -0.14, 0.08);
    g.add(tail1);

    const tail2 = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.03, 0.52), scarfMat);
    tail2.position.set(0.08, -0.34, 0.36);
    tail2.rotation.set(-0.42, 0.18, -0.1);
    g.add(tail2);

    // سترة ظهر تكتيكية سوداء ناعمة لتغطية الحقيبة وإظهار مظهر النينجا الحقيقي
    const backArmor = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.24, 0.34, 8, 16),
      mat(0x11131b, { roughness: 0.48, metalness: 0.25 })
    );
    backArmor.scale.set(1.15, 1.0, 0.65);
    backArmor.position.set(0, -0.56, 0.1);
    g.add(backArmor);

    // 4) سيف كاتانا ياباني مائل على الظهر (غمد أسود + واقي ذهبي + مقبض يبرز فوق الكتف)
    const katana = new THREE.Group();
    const sheath = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.026, 0.98, 10), mat(0x11131a, { metalness: 0.6, roughness: 0.3 }));
    sheath.position.set(0, -0.08, 0);
    katana.add(sheath);

    const tsuba = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.02, 12), mat(0xf59e0b, { metalness: 0.85, roughness: 0.2 }));
    tsuba.position.set(0, 0.42, 0);
    katana.add(tsuba);

    const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.24, 10), mat(0x991b1b, { roughness: 0.6 }));
    hilt.position.set(0, 0.55, 0);
    katana.add(hilt);

    const pommel = new THREE.Mesh(new THREE.SphereGeometry(0.034, 10, 10), mat(0xf59e0b, { metalness: 0.85 }));
    pommel.position.set(0, 0.68, 0);
    katana.add(pommel);

    katana.position.set(0.02, -0.58, 0.27);
    katana.rotation.set(0.1, 0, -0.58);
    g.add(katana);
  } else if (key === 'neo') {
    addSpikyHair(g, 0x3b2314);
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.04, 10, 24), mat(0x00f0ff, { emissive: 0x00f0ff, emissiveIntensity: 1.3 }));
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, -0.22, 0);
    g.add(collar);
  } else if (key === 'sky') {
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.255, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.65), mat(0x160d24, { roughness: 0.35 }));
    cap.position.set(0, 0.04, 0);
    g.add(cap);
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.026, 8, 16), mat(0xff2a85, { emissive: 0xff2a85, emissiveIntensity: 1.4 }));
    band.position.set(0, 0.06, 0.25);
    g.add(band);
    const pony = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.48, 8, 14), mat(0x160d24, { roughness: 0.35 }));
    pony.position.set(0, -0.16, 0.34);
    pony.rotation.x = 0.45;
    g.add(pony);
  } else if (key === 'shadow') {
    const hood = new THREE.Mesh(new THREE.SphereGeometry(0.31, 18, 16), mat(0x0b1020, { roughness: 0.7 }));
    hood.scale.set(1.06, 1.08, 1.15);
    hood.position.set(0, 0.03, 0.02);
    g.add(hood);
    const cloak = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.65, 0.05), mat(0x090d18, { roughness: 0.75 }));
    cloak.position.set(0, -0.58, 0.26);
    cloak.rotation.x = 0.16;
    g.add(cloak);
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.08), mat(0x00f0ff, { emissive: 0x00f0ff, emissiveIntensity: 1.8 }));
    visor.position.set(0, 0.02, -0.26);
    g.add(visor);
  } else if (key === 'cyberboy') {
    addSpikyHair(g, 0x1c1917);
    const arc = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.034, 10, 24, Math.PI), mat(0x18181b, { metalness: 0.6 }));
    arc.position.set(0, 0.06, 0);
    g.add(arc);
    for (const side of [-1, 1]) {
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.08, 16), mat(0x18181b, { metalness: 0.6 }));
      cup.rotation.z = Math.PI / 2;
      cup.position.set(side * 0.28, 0.02, 0);
      g.add(cup);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.098, 0.02, 8, 18), mat(0x38bdf8, { emissive: 0x38bdf8, emissiveIntensity: 1.6 }));
      ring.rotation.y = Math.PI / 2;
      ring.position.set(side * 0.32, 0.02, 0);
      g.add(ring);
    }
  } else if (key === 'cyberqueen') {
    const bob = new THREE.Mesh(new THREE.SphereGeometry(0.28, 18, 16, 0, Math.PI * 2, 0, Math.PI * 0.72), mat(0x00d8ff, { emissive: 0x0284c7, emissiveIntensity: 0.5, roughness: 0.25 }));
    bob.position.set(0, 0.04, 0.01);
    g.add(bob);
    const crown = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.024, 8, 6), mat(0x38bdf8, { emissive: 0x00f0ff, emissiveIntensity: 1.6, metalness: 0.8 }));
    crown.rotation.x = Math.PI / 2;
    crown.position.set(0, 0.25, 0);
    g.add(crown);
  } else if (key === 'panda') {
    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 14), mat(0x09090b, { roughness: 0.6 }));
      ear.position.set(side * 0.21, 0.24, 0);
      g.add(ear);
    }
    const shades = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.1, 0.09), mat(0x09090b, { metalness: 0.85, roughness: 0.15 }));
    shades.position.set(0, 0.04, -0.22);
    g.add(shades);
  } else if (key === 'cat') {
    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.22, 4), mat(0xf59e0b, { roughness: 0.45 }));
      ear.position.set(side * 0.17, 0.28, 0);
      ear.rotation.z = -side * 0.22;
      g.add(ear);
    }
    const shades = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.1, 0.09), mat(0x111827, { metalness: 0.9, roughness: 0.1 }));
    shades.position.set(0, 0.04, -0.22);
    g.add(shades);
  } else if (key === 'robo') {
    const helm = new THREE.Mesh(new THREE.SphereGeometry(0.27, 20, 18), mat(0xf1f5f9, { metalness: 0.85, roughness: 0.18 }));
    helm.position.set(0, 0.02, 0);
    g.add(helm);
    const spine = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.54, 0.06), mat(0x00f0ff, { emissive: 0x00f0ff, emissiveIntensity: 1.7 }));
    spine.position.set(0, -0.54, 0.24);
    g.add(spine);
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.15, 0.36), mat(0x00f0ff, { emissive: 0x00f0ff, emissiveIntensity: 1.3 }));
    fin.position.set(0, 0.24, 0.02);
    g.add(fin);
  } else if (key === 'astronaut') {
    const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.32, 22, 18), mat(0xf8fafc, { metalness: 0.3, roughness: 0.2 }));
    helmet.position.set(0, 0.03, 0);
    g.add(helmet);
    const glass = new THREE.Mesh(new THREE.SphereGeometry(0.26, 18, 16), mat(0x0ea5e9, { emissive: 0x0369a1, emissiveIntensity: 0.5, metalness: 0.95, roughness: 0.05 }));
    glass.position.set(0, 0.03, -0.11);
    g.add(glass);
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.54, 0.25), mat(0xf1f5f9, { metalness: 0.25, roughness: 0.3 }));
    pack.position.set(0, -0.52, 0.26);
    g.add(pack);
    const thruster = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.09, 0.06), mat(0x38bdf8, { emissive: 0x00f0ff, emissiveIntensity: 1.6 }));
    thruster.position.set(0, -0.75, 0.37);
    g.add(thruster);
  }

  return g;
}

let activeAccessory: THREE.Group | null = null;

export function syncHero3DAccessories(headParent: THREE.Object3D | null | undefined, charId: string): HeroVisualProfile {
  const profile = resolveHeroProfile(charId);
  if (activeAccessory && activeAccessory.parent) {
    activeAccessory.parent.remove(activeAccessory);
    activeAccessory = null;
  }
  if (headParent) {
    activeAccessory = buildAccessoryGroup(profile.key);
    headParent.add(activeAccessory);
  }
  return profile;
}

const fs = require('fs');
const P = 'src/character.ts';
let s = fs.readFileSync(P, 'utf8');
const orig = s;
const CODE = String.raw`

  // ===== سمات الشخصيات الجديدة (SKY RUNNER) =====
  {
    const std = (c: number, em = 0x000000, ei = 0.5, rough = 0.6, metal = 0.1) =>
      new THREE.MeshStandardMaterial({ color: c, emissive: em, emissiveIntensity: ei, roughness: rough, metalness: metal });
    const mesh = (geo: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0): THREE.Mesh => {
      const o = new THREE.Mesh(geo, m);
      o.position.set(x, y, z);
      return o;
    };
    const HC = 0.17;
    const shades = (g: THREE.Group) => {
      const lens = std(0x14102a, 0x6d28d9, 0.35, 0.2, 0.4);
      for (const sd of [-1, 1]) g.add(mesh(new THREE.BoxGeometry(0.1, 0.055, 0.016), lens, sd * 0.065, 0.19, -0.22));
      g.add(mesh(new THREE.BoxGeometry(0.04, 0.012, 0.012), lens, 0, 0.2, -0.22));
    };
    const ring = (r: number, t: number, m: THREE.Material, y: number) => {
      const o = mesh(new THREE.TorusGeometry(r, t, 6, 20), m, 0, y, 0);
      o.rotation.x = Math.PI / 2;
      return o;
    };

    // Neo: شريط نيون وسماعة
    const neo = new THREE.Group();
    const cyan = std(0x22d3ee, 0x22d3ee, 1.1);
    neo.add(ring(0.205, 0.014, cyan, 0.245));
    const neoEar = mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.03, 10), cyan, 0.21, 0.15, 0);
    neoEar.rotation.z = Math.PI / 2;
    neo.add(neoEar);
    reg('neo', neo);

    // Sky Girl: ذيل حصان
    const sky = new THREE.Group();
    const dk = std(0x1c1013, 0x000000, 0, 0.8);
    const pony = mesh(new THREE.CylinderGeometry(0.055, 0.02, 0.36, 8), dk, 0, 0.04, 0.28);
    pony.rotation.x = -0.45;
    sky.add(mesh(new THREE.SphereGeometry(0.075, 8, 6), dk, 0, 0.2, 0.19), pony,
      mesh(new THREE.SphereGeometry(0.04, 8, 6), std(0xc084fc, 0xc084fc, 1.0), 0, 0.2, 0.215));
    reg('skygirl', sky);

    // Cyber Boy: سماعات رأس
    const boy = new THREE.Group();
    boy.add(mesh(new THREE.TorusGeometry(0.218, 0.016, 8, 20, Math.PI), std(0x1e293b, 0x000000, 0, 0.5, 0.3), 0, HC, 0));
    const cupM = std(0x4f46e5, 0x22d3ee, 0.6, 0.4, 0.3);
    for (const sd of [-1, 1]) {
      const cup = mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.05, 12), cupM, sd * 0.215, HC, 0);
      cup.rotation.z = Math.PI / 2;
      boy.add(cup);
    }
    reg('cyberboy', boy);

    // Cyber Queen: تاج أشواك وأقراط نيون
    const queen = new THREE.Group();
    const mag = std(0xe879f9, 0xe879f9, 1.0);
    for (const p of [{ x: -0.07, y: 0.41 }, { x: 0, y: 0.44 }, { x: 0.07, y: 0.41 }]) {
      queen.add(mesh(new THREE.ConeGeometry(0.026, 0.1, 4), mag, p.x, p.y, -0.06));
    }
    for (const sd of [-1, 1]) queen.add(mesh(new THREE.SphereGeometry(0.03, 8, 6), mag, sd * 0.205, 0.11, 0.02));
    reg('cyberqueen', queen);

    // Ninja: قناع وشريط أحمر بذيلين
    const nin = new THREE.Group();
    const maskM = std(0x0a0a0f, 0x000000, 0, 0.8);
    maskM.side = THREE.DoubleSide;
    const redM = std(0xdc2626, 0x7f1d1d, 0.5, 0.7);
    nin.add(mesh(new THREE.SphereGeometry(0.212, 14, 10, 0, Math.PI * 2, Math.PI * 0.57, Math.PI * 0.34), maskM, 0, HC, 0));
    nin.add(ring(0.205, 0.016, redM, 0.245));
    for (const sd of [-1, 1]) {
      const tl = mesh(new THREE.BoxGeometry(0.05, 0.012, 0.3), redM, sd * 0.035, 0.22, 0.34);
      tl.rotation.x = 0.35;
      tl.rotation.y = sd * 0.18;
      nin.add(tl);
    }
    reg('ninja', nin);

    // Robo: خوذة معدنية وزجاج متوهج وهوائي
    const robo = new THREE.Group();
    const glow = std(0x38bdf8, 0x38bdf8, 1.3);
    robo.add(mesh(new THREE.SphereGeometry(0.225, 16, 12), std(0xe2e8f0, 0x1e3a5f, 0.15, 0.3, 0.5), 0, HC, 0));
    robo.add(mesh(new THREE.BoxGeometry(0.2, 0.075, 0.04), std(0x06101f, 0x38bdf8, 0.9, 0.2, 0.6), 0, 0.185, -0.228));
    for (const sd of [-1, 1]) {
      const rc = mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.04, 10), glow, sd * 0.225, HC, 0);
      rc.rotation.z = Math.PI / 2;
      robo.add(rc);
    }
    robo.add(mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.1, 6), std(0x94a3b8), 0.09, 0.43, 0.02),
      mesh(new THREE.SphereGeometry(0.02, 8, 6), glow, 0.09, 0.485, 0.02));
    reg('robo', robo);

    // Cat: أذنان وشوارب ونظارة
    const cat = new THREE.Group();
    const fur = std(0xd9c3a0, 0x000000, 0, 0.9);
    const pink = std(0xf9a8d4, 0xf472b6, 0.3, 0.8);
    const wh = std(0xffffff, 0x000000, 0, 0.9);
    for (const sd of [-1, 1]) {
      const e1 = mesh(new THREE.ConeGeometry(0.075, 0.16, 4), fur, sd * 0.125, 0.4, 0);
      const e2 = mesh(new THREE.ConeGeometry(0.04, 0.1, 4), pink, sd * 0.125, 0.385, -0.03);
      e1.rotation.z = -sd * 0.3;
      e2.rotation.z = -sd * 0.3;
      cat.add(e1, e2);
      for (const k of [0, 1]) {
        const w = mesh(new THREE.BoxGeometry(0.13, 0.004, 0.004), wh, sd * 0.2, 0.125 + k * 0.025, -0.14);
        w.rotation.z = sd * (0.12 - k * 0.24);
        cat.add(w);
      }
    }
    shades(cat);
    reg('cat', cat);

    // Panda: أذنان سوداوان ونظارة وشريط أزرق
    const pan = new THREE.Group();
    const pb = std(0x0a0a0a, 0x000000, 0, 0.9);
    for (const sd of [-1, 1]) pan.add(mesh(new THREE.SphereGeometry(0.07, 10, 8), pb, sd * 0.14, 0.335, 0.015));
    pan.add(ring(0.205, 0.016, std(0x38bdf8, 0x0369a1, 0.6), 0.245));
    shades(pan);
    reg('panda', pan);

    // Astronaut: خوذة بيضاء وزجاج داكن وطوق
    const astro = new THREE.Group();
    astro.add(mesh(new THREE.SphereGeometry(0.26, 16, 12), std(0xf1f5f9, 0x1e293b, 0.1, 0.4, 0.2), 0, HC, 0));
    const vis = mesh(new THREE.SphereGeometry(1, 14, 10), std(0x0b1030, 0x1d4ed8, 0.55, 0.15, 0.8), 0, 0.18, -0.13);
    vis.scale.set(0.2, 0.16, 0.16);
    astro.add(vis, ring(0.16, 0.025, std(0x94a3b8, 0x000000, 0, 0.5, 0.4), -0.05),
      mesh(new THREE.SphereGeometry(0.025, 8, 6), glow, 0.255, 0.2, 0));
    reg('astro', astro);
  }`;

const fails = [];
const marker = "reg('zara', zara);";
if (s.split(marker).length !== 2) fails.push('zara marker');
else s = s.replace(marker, () => marker + CODE);

for (const [a, b] of [['head.add(hair);', 'hair'], ['head.add(tuft);', 'tuft']]) {
  if (s.split(a).length !== 2) fails.push(a);
  else s = s.replace(a, () => a + ' _hairRefs.push(' + b + ');');
}

const decl = 'let _traitRoot: THREE.Group | null = null;';
if (s.split(decl).length !== 2) fails.push('decl');
else s = s.replace(decl, () => 'const _hairRefs: THREE.Object3D[] = [];\n' + decl);

const re = /Object\.keys\(_traitMap\)\.forEach\(\(k\) => \{ _traitMap\[k\]\.visible = k === ch\.trait; \}\);/;
if (!re.test(s)) fails.push('applySkin');
else s = s.replace(re, (m) => m + "\n  const _hideHair = ['robo', 'astro', 'panda', 'cat'].includes(ch.trait);\n  _hairRefs.forEach((h) => { h.visible = !_hideHair; });");

if (fails.length) { console.log('لم يتم التعديل. لم أجد:', fails.join(' | ')); process.exit(1); }
fs.writeFileSync(P + '.bak', orig);
fs.writeFileSync(P, s);
console.log('تم! أضفت 9 سمات');

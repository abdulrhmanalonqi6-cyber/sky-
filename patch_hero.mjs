import fs from 'fs';

let code = fs.readFileSync('src/character.ts', 'utf8');

// 1. تعديل الذراع
const oldArm = `function arm(side: number) {
  const sh = new THREE.Group();
  sh.position.set(side * 0.285, 0.47, 0);
  sh.add(mk(cap(0.068, 0.17, -0.15), M.jacket));
  const el = new THREE.Group();
  el.position.y = -0.3;
  sh.add(el);
  el.add(mk(cap(0.058, 0.17, -0.14), M.jacket));
  el.add(mk(new THREE.CylinderGeometry(0.062, 0.062, 0.05, 8), M.cuff, 0, -0.26, 0));
  el.add(ball(0.046, M.skin, 0, -0.31, 0));
  return { sh, el };
}`;

const newArm = `function arm(side: number) {
  const sh = new THREE.Group();
  sh.position.set(side * 0.32, 0.42, 0);
  sh.add(ball(0.09, M.jacket, 0, 0.02, 0));
  sh.add(mk(new THREE.CapsuleGeometry(0.065, 0.18, 4, 8), M.jacket, 0, -0.12, 0));
  const el = new THREE.Group();
  el.position.y = -0.28;
  sh.add(el);
  el.add(mk(new THREE.CapsuleGeometry(0.05, 0.16, 4, 8), M.jacket, 0, -0.1, 0));
  const hand = ball(0.055, M.skin, 0, -0.24, 0);
  hand.scale.set(1, 1.2, 0.6);
  el.add(hand);
  return { sh, el };
}`;

if (code.includes(oldArm)) {
  code = code.replace(oldArm, newArm);
  console.log('✅ Arm patched');
} else {
  console.log('⚠️ Arm code not found exactly, skipping arm patch.');
}

// 2. تعديل الرأس والرقبة
const oldHead = `const head = new THREE.Group();
  initCharacterTraits(head, hips, true);
  head.position.y = 0.6;`;

const newHead = `const head = new THREE.Group();
  initCharacterTraits(head, hips, true);
  head.position.y = 0.65;
  const neck = mk(new THREE.CylinderGeometry(0.06, 0.07, 0.12, 8), M.skin, 0, -0.1, 0);
  head.add(neck);
  const skull = ball(0.19, M.skin, 0, 0.1, 0);
  skull.scale.set(0.9, 1.1, 0.95);
  head.add(skull);
  const jaw = ball(0.16, M.skin, 0, 0.0, 0.02);
  jaw.scale.set(0.9, 0.8, 0.9);
  head.add(jaw);`;

if (code.includes(oldHead)) {
  code = code.replace(oldHead, newHead);
  console.log('✅ Head patched');
} else {
  console.log('⚠️ Head code not found exactly, skipping head patch.');
}

// 3. تعديل العيون
const oldEyes = `[-1, 1].forEach((sd) => {
    head.add(ball(0.034, M.white, sd * 0.07, 0.185, -0.178));
    head.add(ball(0.02, M.eye, sd * 0.07, 0.185, -0.198));
    const brow = bx(0.075, 0.014, 0.014, M.hair, sd * 0.07, 0.255, -0.172);
    brow.rotation.z = sd * -0.15;
    head.add(brow);
  });`;

const newEyes = `[-1, 1].forEach((sd) => {
    const socket = ball(0.045, M.skin, sd * 0.07, 0.12, -0.15);
    socket.scale.set(1, 0.7, 0.5);
    head.add(socket);
    head.add(ball(0.035, M.white, sd * 0.07, 0.13, -0.17));
    head.add(ball(0.018, M.eye, sd * 0.07, 0.13, -0.20));
    const brow = bx(0.07, 0.015, 0.015, M.hair, sd * 0.07, 0.2, -0.16);
    brow.rotation.z = sd * -0.1;
    head.add(brow);
    if (sd === 1) {
      const nose = mk(new THREE.ConeGeometry(0.03, 0.08, 4), M.skin, 0, 0.05, -0.21);
      nose.rotation.x = Math.PI / 2;
      head.add(nose);
    }
  });`;

if (code.includes(oldEyes)) {
  code = code.replace(oldEyes, newEyes);
  console.log('✅ Eyes patched');
} else {
  console.log('⚠️ Eyes code not found exactly, skipping eyes patch.');
}

fs.writeFileSync('src/character.ts', code);
console.log('🏁 PATCH SCRIPT FINISHED');

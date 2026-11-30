import fs from 'fs';
let code = fs.readFileSync('src/character.ts', 'utf8');

// 1. إضافة الدوران ليقف الجندي بشكل مستقيم
if (!code.includes('avatar.rotation.x')) {
  code = code.replace('const avatar = gltf.scene;', 'const avatar = gltf.scene;\n    avatar.rotation.x = -Math.PI / 2;');
}

// 2. تعديل الارتفاع عن الأرض
code = code.replace('avatar.position.y = -1.0;', 'avatar.position.y = -0.9;');

// 3. إجبار اللعبة على اختيار حركة الجري (Run) بدلاً من حركة الوقوف
code = code.replace(/const action = mixer.clipAction\(gltf\.animations\[0\]\);/, "const runClip = gltf.animations.find(c => c.name.toLowerCase().includes('run')) || gltf.animations[0];\n      const action = mixer.clipAction(runClip);");

fs.writeFileSync('src/character.ts', code);
console.log('✅ FIXED ROTATION, HEIGHT, AND RUN ANIMATION');

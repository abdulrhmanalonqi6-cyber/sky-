import fs from 'fs';
let code = fs.readFileSync('src/character.ts', 'utf8');

// مسح أي كود سابق لتحميل النموذج
const startIndex = code.indexOf('// --- GLB LOADING LOGIC');
const endIndex = code.indexOf('// -------------------------');

if (startIndex !== -1 && endIndex !== -1) {
  code = code.slice(0, startIndex) + code.slice(endIndex + 25);
}

// الكود الجديد النظيف
const cleanLoader = `
  // --- GLB LOADING LOGIC (FINAL FIX) ---
  const loader = new GLTFLoader();
  loader.load('/models/hero.glb', (gltf) => {
    const avatar = gltf.scene;
    
    // 1. تصفير أي دوران سابق (يقف بشكل مستقيم)
    avatar.rotation.set(0, 0, 0); 
    
    // 2. وضعه على نقطة الأصل مباشرة
    avatar.position.set(0, 0, 0); 
    
    // 3. ضبط الحجم (1.0 يعني الحجم الطبيعي)
    avatar.scale.set(1.0, 1.0, 1.0); 
    
    // 4. إخفاء المكعبات القديمة
    model.visible = false; 
    
    root.add(avatar);
    
    // 5. تشغيل حركة الجري
    if (gltf.animations && gltf.animations.length > 0) {
      const mixer = new THREE.AnimationMixer(avatar);
      const runClip = gltf.animations.find(c => c.name.toLowerCase().includes('run')) || gltf.animations[0];
      const action = mixer.clipAction(runClip);
      action.play();
      
      const clock = new THREE.Clock();
      function animate() {
        requestAnimationFrame(animate);
        mixer.update(clock.getDelta());
      }
      animate();
    }
  });
  // -------------------------`;

// إدخال الكود في المكان الصحيح (بعد إضافة root.add(model);)
const target = 'root.add(model);';
if (code.includes(target)) {
  code = code.replace(target, target + '\n' + cleanLoader);
} else {
  console.log('⚠️ Could not find injection point.');
}

fs.writeFileSync('src/character.ts', code);
console.log('✅ FINAL GLB FIX APPLIED');

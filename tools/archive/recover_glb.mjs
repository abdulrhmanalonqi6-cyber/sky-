import fs from 'fs';
let code = fs.readFileSync('src/character.ts', 'utf8');

// إضافة استيراد مكتبة التحميل في أول الملف
if (!code.includes('GLTFLoader')) {
  code = "import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';\n" + code;
}

// الكود الآمن: نستبدل سطراً واحداً فقط موجوداً في النسخة الأصلية
const targetLine = `model.scale.setScalar(0.95);`;

const glbCode = `model.scale.setScalar(0.95);
    
    // --- GLB LOADING LOGIC (SAFE & CLEAN) ---
    const loader = new GLTFLoader();
    loader.load('/models/hero.glb', (gltf) => {
      const avatar = gltf.scene;
      
      // ضبط الوضعية: واقف، على الأرض، وحجم طبيعي
      avatar.rotation.set(0, 0, 0); 
      avatar.position.set(0, 0, 0); 
      avatar.scale.set(1.0, 1.0, 1.0);
      
      // إخفاء المكعبات القديمة
      model.visible = false; 
      
      // إضافة الجندي للعبة
      root.add(avatar);
      
      // تشغيل حركة الجري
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
    // ----------------------------------------`;

if (code.includes(targetLine)) {
  code = code.replace(targetLine, glbCode);
  fs.writeFileSync('src/character.ts', code);
  console.log('✅ RESTORED AND FIXED SUCCESSFULLY');
} else {
  console.log('⚠️ Error in backup file.');
}

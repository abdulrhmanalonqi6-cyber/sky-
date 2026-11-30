import fs from 'fs';
let code = fs.readFileSync('src/character.ts', 'utf8');

// إضافة استيراد مكتبة التحميل
if (!code.includes('GLTFLoader')) {
  code = "import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';\n" + code;
}

// الكود الذي سيتم البحث عنه واستبداله
const targetCode = `const model = new THREE.Group();
  model.scale.setScalar(0.95);
  root.add(model);`;

// الكود الجديد الذي يحمل النموذج ويشغل الحركة
const glbCode = `const model = new THREE.Group();
  model.scale.setScalar(0.95);
  root.add(model);

  // --- GLB LOADING LOGIC ---
  const loader = new GLTFLoader();
  loader.load('/models/hero.glb', (gltf) => {
    const avatar = gltf.scene;
    // ضبط حجم النموذج ليناسب اللعبة
    avatar.scale.set(1.0, 1.0, 1.0); 
    avatar.position.y = -1.0; 
    
    // إخفاء المكعبات القديمة
    model.visible = false; 
    
    // إضافة النموذج الجديد للعبة
    root.add(avatar);
    
    // تشغيل حركة الجري
    if (gltf.animations && gltf.animations.length > 0) {
      const mixer = new THREE.AnimationMixer(avatar);
      const action = mixer.clipAction(gltf.animations[0]);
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

if (code.includes(targetCode)) {
  code = code.replace(targetCode, glbCode);
  console.log('✅ GLB logic injected successfully');
} else {
  console.log('⚠️ Could not find createHero target text.');
}

fs.writeFileSync('src/character.ts', code);

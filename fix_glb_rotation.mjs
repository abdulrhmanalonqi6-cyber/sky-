import fs from 'fs';
let code = fs.readFileSync('src/character.ts', 'utf8');

const oldLoader = `
  // --- GLB LOADING LOGIC ---
  const loader = new GLTFLoader();
  loader.load('/models/hero.glb', (gltf) => {
    const avatar = gltf.scene;
    avatar.scale.set(1.0, 1.0, 1.0); 
    avatar.position.y = -1.0; 
    
    model.visible = false; 
    root.add(avatar);
    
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

const newLoader = `
  // --- GLB LOADING LOGIC (FIXED) ---
  const loader = new GLTFLoader();
  loader.load('/models/hero.glb', (gltf) => {
    const avatar = gltf.scene;
    
    // 1. تصحيح الاتجاه: تدوير النموذج ليقف بشكل مستقيم
    avatar.rotation.x = -Math.PI / 2; 
    
    // 2. تصحيح الحجم والمكان
    avatar.scale.set(1.0, 1.0, 1.0); 
    avatar.position.y = -0.9; 
    
    model.visible = false; 
    root.add(avatar);
    
    // 3. اختيار حركة الجري (Run) وليس الحركة الافتراضية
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

if (code.includes(oldLoader)) {
  code = code.replace(oldLoader, newLoader);
  fs.writeFileSync('src/character.ts', code);
  console.log('✅ GLB Rotation and Animation FIXED successfully');
} else {
  console.log('⚠️ Could not find the loader code to replace.');
}

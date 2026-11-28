import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export interface GlbRunnerHandle {
  loadHero: (charId: string) => void;
  update: (dt: number, running: boolean | number, onGround: boolean, sliding: boolean) => void;
}

export function attachGlbRunner(parent: THREE.Object3D, initialUrl = '/models/ninja.glb'): GlbRunnerHandle {
  const loader = new GLTFLoader();
  let mixer: THREE.AnimationMixer | null = null;
  let currentModel: THREE.Object3D | null = null;
  let loadedId = '';

  function loadUrl(url: string) {
    loader.load(
      url,
      (gltf) => {
        if (currentModel && currentModel.parent) currentModel.parent.remove(currentModel);
        // إخفاء المجسم المكعب القديم بالكامل عند نجاح تحميل المجسم الواقعي
        parent.children.forEach((child) => { child.visible = false; });

        const model = gltf.scene;
        model.scale.set(1.15, 1.15, 1.15);
        model.rotation.y = Math.PI; // توجيه الشخصية للأمام نحو المسار
        model.position.set(0, 0, 0);
        parent.add(model);
        currentModel = model;

        if (gltf.animations && gltf.animations.length > 0) {
          mixer = new THREE.AnimationMixer(model);
          const runClip =
            gltf.animations.find((a) => /run|sprint|walk/i.test(a.name)) || gltf.animations[0];
          mixer.clipAction(runClip).play();
        }
      },
      undefined,
      () => {
        // إذا لم يوجد ملف .glb لهذا البطل بعد، تبقى الشخصية الحالية ظاهرة
      }
    );
  }

  loadUrl(initialUrl);

  return {
    loadHero(charId: string) {
      if (!charId || charId === loadedId) return;
      loadedId = charId;
      loadUrl(`/models/${charId}.glb`);
    },
    update(dt: number, running: boolean | number, onGround: boolean, sliding: boolean) {
      if (mixer) {
        mixer.timeScale = typeof running === 'number' ? Math.max(0.8, running / 22) : (running ? 1.15 : 0);
        mixer.update(dt);
      }
      if (currentModel) {
        currentModel.scale.y = sliding ? 0.65 : 1.15;
        currentModel.position.y = onGround ? 0 : 0.12;
      }
    },
  };
}

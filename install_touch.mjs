import fs from 'fs';

const touchCode = `
// --- SKY RUNNER TOUCH ABILITIES SYSTEM ---
let tapCount = 0;
let tapTimer: any = null;

const ui = document.createElement('div');
ui.id = 'touch-abilities-ui';
ui.style.cssText = 'position:fixed; bottom:20px; left:0; width:100%; display:flex; justify-content:center; gap:8px; z-index:9999; pointer-events:none; font-family:sans-serif;';

const cardStyle = 'padding:10px 15px; border-radius:12px; background:rgba(10,20,30,0.8); color:#fff; border:2px solid rgba(0,255,255,0.2); text-align:center; transition:0.1s; box-shadow:0 4px 6px rgba(0,0,0,0.3);';

ui.innerHTML = \`
  <div id="ab-1" style="\${cardStyle}">1 Tap<br><span style="font-size:10px;color:#00ffff;">Jump</span></div>
  <div id="ab-2" style="\${cardStyle}">2 Taps<br><span style="font-size:10px;color:#00ffff;">Slide</span></div>
  <div id="ab-3" style="\${cardStyle}">3 Taps<br><span style="font-size:10px;color:#00ffff;">Magnet</span></div>
  <div id="ab-4" style="\${cardStyle}">4 Taps<br><span style="font-size:10px;color:#00ffff;">Bounce</span></div>
\`;
document.body.appendChild(ui);

const triggerAbility = (count: number) => {
  const el = document.getElementById('ab-' + count);
  if (el) {
    // تأثير بصري عند التفعيل
    el.style.background = 'rgba(0, 255, 255, 0.9)';
    el.style.borderColor = '#fff';
    el.style.transform = 'scale(1.1)';
    el.style.boxShadow = '0 0 15px #00ffff';
    
    setTimeout(() => {
      el.style.background = 'rgba(10,20,30,0.8)';
      el.style.borderColor = 'rgba(0,255,255,0.2)';
      el.style.transform = 'scale(1)';
      el.style.boxShadow = '0 4px 6px rgba(0,0,0,0.3)';
    }, 500);
  }

  // محاكاة الأزرار أو إطلاق حدث مخصص
  switch(count) {
    case 1: 
      window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space' })); 
      break;
    case 2: 
      window.dispatchEvent(new KeyboardEvent('keydown', { code: 'ArrowDown' })); 
      break;
    case 3: 
      console.log('⚡ MAGNET ACTIVATED'); 
      break;
    case 4: 
      console.log('🛡️ BOUNCE BUBBLE ACTIVATED'); 
      break;
  }
};

window.addEventListener('pointerdown', (e) => {
  const t = e.target as HTMLElement;
  // تجاهل النقر على الأزرار أو الروابط
  if (t.tagName === 'BUTTON' || t.tagName === 'A' || t.closest('button')) return;
  
  tapCount++;
  clearTimeout(tapTimer);
  
  tapTimer = setTimeout(() => {
    const activeTaps = Math.min(tapCount, 4);
    triggerAbility(activeTaps);
    tapCount = 0;
  }, 300);
});
// --- END TOUCH SYSTEM ---
`;

// 1. إنشاء ملف النظام الجديد
fs.writeFileSync('src/core/TouchAbilities.ts', touchCode);

// 2. استيراده في بداية main.ts بطريقة آمنة جداً
let mainCode = fs.readFileSync('src/main.ts', 'utf8');
if (!mainCode.includes("import './core/TouchAbilities';")) {
  mainCode = "import './core/TouchAbilities';\n" + mainCode;
  fs.writeFileSync('src/main.ts', mainCode);
  console.log('✅ Touch system injected into main.ts');
} else {
  console.log('✅ Touch system already present');
}

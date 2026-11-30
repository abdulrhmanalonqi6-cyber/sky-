import fs from 'fs';
let code = fs.readFileSync('src/main.ts', 'utf8');

// كود إضافة حقوق النشر
const copyrightCode = `
// --- COPYRIGHT WATERMARK ---
const cr = document.createElement('div');
cr.innerHTML = '© 2026 SKY RUNNER. All Rights Reserved.';
cr.style.cssText = 'position:fixed; bottom:10px; left:10px; color:rgba(255,255,255,0.4); font-family:sans-serif; font-size:12px; z-index:9999; pointer-events:none; user-select:none;';
document.body.appendChild(cr);
// ---------------------------
`;

if (!code.includes('COPYRIGHT WATERMARK')) {
  code = copyrightCode + code;
  fs.writeFileSync('src/main.ts', code);
  console.log('✅ COPYRIGHT ADDED SUCCESSFULLY');
} else {
  console.log('✅ COPYRIGHT ALREADY EXISTS');
}

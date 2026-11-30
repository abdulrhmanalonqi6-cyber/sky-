import fs from 'node:fs';
const f = 'src/scenery.ts';
let s = fs.readFileSync(f, 'utf8');
const reps = [
  ['  const sunDisc = new THREE.Mesh(new THREE.CircleGeometry(9, 24),',
   '  const sunDisc = new THREE.Mesh(new THREE.CircleGeometry(4.5, 32),', 'disc'],
  ['  const sunGlow = new THREE.Mesh(new THREE.CircleGeometry(26, 24),',
   "  const gc = document.createElement('canvas');\n  gc.width = gc.height = 128;\n  const gx = gc.getContext('2d')!;\n  const gg = gx.createRadialGradient(64, 64, 0, 64, 64, 64);\n  gg.addColorStop(0, 'rgba(255,230,170,0.9)');\n  gg.addColorStop(0.35, 'rgba(255,214,150,0.35)');\n  gg.addColorStop(1, 'rgba(255,214,150,0)');\n  gx.fillStyle = gg;\n  gx.fillRect(0, 0, 128, 128);\n  const glowTex = new THREE.CanvasTexture(gc);\n  const sunGlow = new THREE.Mesh(new THREE.PlaneGeometry(40, 40),", 'glow geo'],
  ['      color: 0xffd9a0, fog: false, transparent: true, opacity: 0.28,',
   '      map: glowTex, fog: false, transparent: true,', 'glow mat'],
  ['sunDisc.position.set(28, 30, z - 118);', 'sunDisc.position.set(22, 28, z - 118);', 'pos1'],
  ['sunGlow.position.set(28, 30, z - 119);', 'sunGlow.position.set(22, 28, z - 119);', 'pos2'],
];
let bad = 0;
for (const [a, b, n] of reps) {
  const c = s.split(a).length - 1;
  if (c !== 1) { console.log('FAIL ' + n + ' (found ' + c + ')'); bad++; continue; }
  s = s.replace(a, () => b);
  console.log('OK   ' + n);
}
if (bad === 0) { fs.writeFileSync(f, s); console.log('SAVED'); }
else console.log('NOTHING SAVED - send me this screen');

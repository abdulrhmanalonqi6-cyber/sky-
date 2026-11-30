const fs = require('fs');
const P = 'src/character.ts';
let s = fs.readFileSync(P, 'utf8');
const mk = '_hairRefs.forEach((h) => { h.visible = !_hideHair; });';
if (s.split(mk).length !== 2) { console.log('لم أجد الموضع المطلوب'); process.exit(1); }
fs.writeFileSync(P + '.bak2', s);
const add = mk + `
  _hairRefs.forEach((h) => h.traverse((o) => {
    const mm = (o as THREE.Mesh).material as unknown as THREE.MeshStandardMaterial | undefined;
    if (mm && mm.color && (mm as unknown) !== (M.skin as unknown)) {
      mm.color.setHex(ch.hair);
      if (mm.emissive) mm.emissive.setHex(0x000000);
    }
  }));`;
s = s.replace(mk, () => add);
fs.writeFileSync(P, s);
console.log('تم تلوين الشعر');

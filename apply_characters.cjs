const fs = require('fs');
const P = 'src/core/Characters.ts';
let s = fs.readFileSync(P, 'utf8');
fs.writeFileSync(P + '.bak', s);
const h = (n) => '0x' + n.toString(16).padStart(6, '0');
const D = [
['rider','نيو رانر','Neo Runner','العداء النيوني','Neon Street Runner',0,'#22d3ee',0x0b0f1a,0x06304a,0x22d3ee,0x0891b2,0x0891b2,0x063a4a,0x0a0a12,0xd9a77f,0x2b1d14,'neo'],
['skygirl','سكاي جيرل','Sky Girl','فتاة السماء','Sky Dancer',150,'#c084fc',0x1a1027,0x2e1065,0xc084fc,0x7e22ce,0xa855f7,0x6b21a8,0x120a1f,0xe8b999,0x1c1013,'skygirl'],
'shadow',
['cyberboy','سايبر بوي','Cyber Boy','فتى السماعات','Headphone Hacker',250,'#facc15',0xeab308,0x4d3a05,0x22d3ee,0x0e7490,0x111827,0x0b1220,0x111827,0xe0ac86,0x4a3222,'cyberboy'],
['cyberqueen','سايبر كوين','Cyber Queen','ملكة الشبكة','Grid Queen',350,'#e879f9',0x16102a,0x2a1060,0xe879f9,0x86198f,0x38bdf8,0x0369a1,0x0d0a1a,0xeac0a4,0x38bdf8,'cyberqueen'],
['panda','باندا رن','Panda Run','الباندا الكول','Shades Panda',1100,'#ef4444',0x1a1215,0x3b0a0a,0xdc2626,0x7f1d1d,0xdc2626,0x7f1d1d,0x111114,0xf5f5f5,0x0a0a0a,'panda'],
['cat','كات رانر','Cat Runner','القط الرشيق','Cool Cat',950,'#fbbf24',0xca8a04,0x422006,0xfbbf24,0x92400e,0x111827,0x0b1220,0x111114,0xe9d8bd,0xc08457,'cat'],
['robo','روبو رانر','Robo Runner','العداء الآلي','Chrome Android',800,'#38bdf8',0xe2e8f0,0x1e3a5f,0x38bdf8,0x0369a1,0x94a3b8,0x1e293b,0xcbd5e1,0xcfd8e3,0x94a3b8,'robo'],
['ninja','نينجا','Ninja','ظل الأسطح','Rooftop Ninja',650,'#ef4444',0x0a0a0f,0x1a0505,0xef4444,0x7f1d1d,0xdc2626,0x7f1d1d,0x0a0a0a,0xd9a77f,0x050505,'ninja'],
['astro','رائد الفضاء','Astronaut','متسلق النجوم','Star Climber',1500,'#38bdf8',0xf1f5f9,0x1e293b,0x38bdf8,0x0369a1,0xef4444,0x7f1d1d,0xe2e8f0,0xdba380,0x3b281c,'astro'],
];
const blk = (a) => `  {
    id: '${a[0]}', nameAr: '${a[1]}', nameEn: '${a[2]}',
    roleAr: '${a[3]}', roleEn: '${a[4]}',
    price: ${a[5]}, accent: '${a[6]}',
    jacket: ${h(a[7])}, jacketEm: ${h(a[8])}, neon: ${h(a[9])}, neonEm: ${h(a[10])},
    scarf: ${h(a[11])}, scarfEm: ${h(a[12])}, pants: ${h(a[13])},
    skin: ${h(a[14])}, hair: ${h(a[15])}, trait: '${a[16]}',
  }`;
const re = /trait:\s*([^;]+);/;
const m = re.exec(s);
const add = ['neo','skygirl','cyberboy','cyberqueen','ninja','robo','cat','panda','astro'].filter((t) => !m[1].includes("'" + t + "'"));
if (add.length) s = s.replace(re, (f, b) => 'trait: ' + b.trim() + ' | ' + add.map((t) => "'" + t + "'").join(' | ') + ';');
const tok = 'export const CHARACTERS: CharacterConfig[] = [';
const st = s.indexOf(tok);
if (st < 0) { console.log('لم أجد CHARACTERS'); process.exit(1); }
let i = st + tok.length, d = 0, bs = -1;
const bl = [];
for (; i < s.length; i++) {
  const c = s[i];
  if (c === '{') { if (d === 0) bs = i; d++; }
  else if (c === '}') { d--; if (d === 0) bl.push(s.slice(bs, i + 1)); }
  else if (c === ']' && d === 0) break;
}
const shadow = bl.find((b) => /id:\s*'shadow'/.test(b));
if (!shadow) { console.log('لم أجد shadow'); process.exit(1); }
const body = D.map((a) => (a === 'shadow' ? '  ' + shadow : blk(a))).join(',\n');
s = s.slice(0, st + tok.length) + '\n' + body + ',\n' + s.slice(i);
fs.writeFileSync(P, s);
console.log('تم! عدد الشخصيات:', D.length);

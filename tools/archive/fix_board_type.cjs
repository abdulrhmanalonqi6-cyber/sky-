const fs = require('fs');
const P = 'src/character.ts';
let c = fs.readFileSync(P, 'utf8');
const m = /(interface|type)\s+HeroInput\b[^{]*\{/.exec(c);
if (!m) { console.log('لم أجد تعريف HeroInput'); process.exit(1); }
const open = m.index + m[0].length;
let d = 1, i = open;
for (; i < c.length && d > 0; i++) { if (c[i] === '{') d++; else if (c[i] === '}') d--; }
const body = c.slice(open, i - 1);
if (/\bboard\?:/.test(body)) { console.log('الخاصية موجودة أصلاً'); process.exit(0); }
fs.writeFileSync(P + '.bak6', c);
c = c.slice(0, open) + '\n  board?: boolean;' + c.slice(open);
fs.writeFileSync(P, c);
console.log('تم إضافة board إلى HeroInput');

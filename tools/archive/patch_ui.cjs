const fs = require('fs');
const P = 'src/ui/UIManager.ts';
let s = fs.readFileSync(P, 'utf8');
fs.writeFileSync(P + '.bak', s);
const old = 'style="background:linear-gradient(135deg,${jHex} 40%,${ch.accent} 70%,${sHex} 100%)"';
const neu = 'style="background:url(${import.meta.env.BASE_URL}characters/${ch.id}.png) center top/cover no-repeat,linear-gradient(135deg,${jHex} 40%,${ch.accent} 70%,${sHex} 100%)"';
if (!s.includes(old)) { console.log('لم أجد السطر المطلوب'); process.exit(1); }
s = s.split(old).join(neu);
fs.writeFileSync(P, s);
console.log('تم');

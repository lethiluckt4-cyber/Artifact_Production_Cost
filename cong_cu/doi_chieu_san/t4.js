const C=JSON.parse(require('fs').readFileSync('realC.json','utf8'));
// đơn nào góp ④ ở T11 (TikTok) – trong s2 + c1 có al
const all=[...C.s2, ...C.c1]; const rows=[];
all.forEach(it=>{ if (it.san!=='TikTok') return; const g4=((it.al||{})['2026-11']||{}).g4||0; const o=Object.entries(it.al||{}).filter(([m])=>m<'2026-11').map(([m,x])=>m+':'+JSON.stringify(x)).join(' '); if (g4 || /g4/.test(o)) rows.push([it.code, it.ma, g4, it.ky, it.tt||'', o, it.ev.map(e=>e.t+':'+e.v+'@'+e.m).join(' ')]); });
rows.forEach(r=>console.log(r.join(' | ')));
console.log('sum g4 T11 from s2/c1', rows.reduce((a,r)=>a+r[2],0));

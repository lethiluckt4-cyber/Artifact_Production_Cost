const log=console.log; console.log=()=>{}; const T=require('./t1.js'); console.log=log; const {c,cfg,X,s11,r11,getAoa}=T;
const names=X.wb.SheetNames.filter(n=>n!=='_trang_thai'); const toStr=a=>a.map(r=>r.map(v=>v==null?'':v));
const Cc=c.dcsDocLuyKe(n=>toStr(getAoa(n)), names, cfg);
console.log('doc cu:', Cc.last, Object.keys(Cc.rows), Cc.s2.length, Cc.c1.length, Object.keys(Cc.led).length, Cc.nk[0].dong[0]);
Object.values(Cc.rows).forEach(r=>console.log('  ',r.san,r.m,[r.A_n,r.A_v,r.A_hd,r.A_chua_n,r.A_chua_v,r.B_n,r.B_v].join(','), r.Hg,r.Hd,r.Sb,r.Sht,[r.g1,r.g2,r.g3,r.g4,r.g5].join(',')));
const rc=c.dcsChay(Cc, s11, cfg); console.log('chay T11 tu file cu:', rc.loi, rc.kt);
const pick=C=>JSON.stringify(Object.values(C.rows).map(r=>[r.san,r.m,r.Hg,r.Hd,r.Sb,r.Sht,r.g1,r.g2,r.g3,r.g4,r.g5]).sort());
console.log('giong cuon chieu file moi:', pick(rc.C)===pick(r11.C)); if (pick(rc.C)!==pick(r11.C)) { console.log(pick(rc.C)); console.log(pick(r11.C)); }
console.log('s2 codes', rc.C.s2.map(x=>x.code+(x.tt?'(xl)':'')).join(' '), '| new', r11.C.s2.map(x=>x.code+(x.tt?'(xl)':'')).join(' '));

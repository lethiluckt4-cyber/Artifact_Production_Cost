const c=require('./load.js'); const cfg=c.dcsCfg(); const J=n=>JSON.parse(require('fs').readFileSync('real/'+n+'.json','utf8'));
const lk=J('lk'), so=J('so'), sp1=J('sp1'), sp2=J('sp2'), tt1=J('tt1'), tt2=J('tt2');
let t=Date.now();
const C0=c.dcsDocLuyKe(n=>lk.S[n], lk.names, cfg);
console.log('doc lk', Date.now()-t,'ms', C0.last, C0.nk[0].dong[0]);
const tot=(C,san)=>{ const rs=Object.values(C.rows).filter(r=>r.san===san); return [rs.reduce((a,r)=>a+r.Hg+r.Hd,0), rs.reduce((a,r)=>a+r.Sb+r.Sht,0)].map(Math.round); };
console.log('lk TikTok', tot(C0,'TikTok'), 'Shopee', tot(C0,'Shopee'));
Object.values(C0.rows).forEach(r=>console.log('  ', r.san, r.m, 'A', r.A_n, r.A_v, r.A_hd, r.A_chua_n, r.A_chua_v, 'B', r.B_n, r.B_v, r.B_huy, r.B_du, ' kt', c.dcsKT(r)));
t=Date.now();
const src=c.dcsGom([{ten:'So T11', aoa:so.S['SỔ CHI TIẾT BÁN HÀNG']}], [{ten:'Dép da PN/T11 - 26.xlsx', gh:'Dép da PN', aoa:tt1.S['Chi tiết đơn hàng']}, {ten:'Giày dép PN/T11 - 26.xlsx', gh:'Giày dép PN', aoa:tt2.S['Chi tiết đơn hàng']}],
  [{ten:'Income.xlsx', dt:sp1.S['Doanh thu'], ad:sp1.S['Adjustment']}, {ten:'Shopee.xlsx', dt:sp2.S['Doanh thu'], ad:null}], cfg);
console.log('gom', Date.now()-t, 'ms ev', src.ev.length, 'loi', src.loi.slice(0,5), src.loi.length, 'canh', src.canh.slice(0,5), src.canh.length, 'so', JSON.stringify(src.soInfo));
t=Date.now(); const R=c.dcsChay(C0, src, cfg); console.log('chay', Date.now()-t,'ms', R.thang, 'loi', R.loi, 'kt', R.kt);
if (R.C) { const r=R.C.rows; ['TikTok','Shopee'].forEach(s=>{ const x=r[s+'|2026-11']; console.log(s, 'T11', JSON.stringify({A:[x.A_n,x.A_v], chua:[x.A_chua_n,x.A_chua_v], lech:[x.A_lech_n,x.A_lech_v], B:[x.B_n,x.B_v], huy_du:[x.B_huy,x.B_du], chuaDC:[x.B_chua_n,x.B_chua_v], mot:[x.B_mot_n,x.B_mot_v], Hg:x.Hg, Hd:x.Hd, Ht:x.Hg+x.Hd, Sb:x.Sb, Sht:x.Sht, Sn:x.Sb+x.Sht, ch:x.Hg+x.Hd-x.Sb-x.Sht, g:[x.g1,x.g2,x.g3,x.g4,x.g5], kt:c.dcsKT(x)})); });
  console.log('luy ke TikTok', tot(R.C,'TikTok'), 'Shopee', tot(R.C,'Shopee'));
  console.log(R.C.nk[R.C.nk.length-1].dong.join('\n'));
  const lg={}; R.C.log.forEach(x=>{ const k=x.san+' '+x.m+' '+x.g; lg[k]=(lg[k]||0)+x.v; }); console.log('dieu chinh thang cu', JSON.stringify(lg));
  console.log('C1 moi', R.C.c1.length, 's2 chua xl', R.C.s2.filter(x=>!x.tt).length);
  const want=['587079736278877451','261117H0P491AT','587105395062572858','586295667435210251','261103BX8PABGY','587189726071064001','587416852963952054'];
  want.forEach(m=>{ const it=R.C.s2.find(x=>x.ma===m)||R.C.c1.find(x=>x.ma===m); console.log('  vd', m, it?it.code:'(khong co)', it?JSON.stringify(it.ev.map(e=>e.t+':'+e.v+'@'+e.m)):''); });
  global.R=R; require('fs').writeFileSync('/tmp/dcs/realC.json', JSON.stringify(R.C)); }

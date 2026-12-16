const c=require('./load.js'); const cfg=c.dcsCfg(); const C=JSON.parse(require('fs').readFileSync('realC.json','utf8'));
C.s3=C.s3.slice(0,25); C.s4=C.s4.slice(0,25); C.s2=C.s2.slice(-40); C.c1=C.c1.slice(0,25); const L={}; Object.keys(C.led).slice(0,20).forEach(k=>L[k]=C.led[k]); C.led=L;
(async()=>{ const X=c.dcsXuat(C, cfg); const buf=await c.XW.writeZ(X.wb); require('fs').writeFileSync('/tmp/dcs/small.xlsx', Buffer.from(buf)); })();

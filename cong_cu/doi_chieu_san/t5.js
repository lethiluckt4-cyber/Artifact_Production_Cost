const c=require('./load.js'); const cfg=c.dcsCfg(); const C=JSON.parse(require('fs').readFileSync('realC.json','utf8'));
const t=Date.now(); const X=c.dcsXuat(C, cfg); const buf=c.XW.write(X.wb); require('fs').writeFileSync('/tmp/dcs/real_out.xlsx', Buffer.from(buf));
console.log(X.ten, (buf.length/1e6).toFixed(1)+'MB', Date.now()-t,'ms', 'tt json', (JSON.stringify(C).length/1e6).toFixed(1)+'MB');
console.log('s4 T11', C.s4.filter(x=>x.m==='2026-11').length, 's7', JSON.stringify(C.s7.slice(-1)));

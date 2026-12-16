const c=require('./load.js'); const cfg=c.dcsCfg(); const C=JSON.parse(require('fs').readFileSync('realC.json','utf8'));
(async()=>{ const t=Date.now(); const X=c.dcsXuat(C, cfg); const buf=await c.XW.writeZ(X.wb); require('fs').writeFileSync('/tmp/dcs/real_z.xlsx', Buffer.from(buf)); console.log((buf.length/1e6).toFixed(1)+'MB', Date.now()-t,'ms'); })();

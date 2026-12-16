const c=require('./load.js'); const cfg=c.dcsCfg(); const J=n=>JSON.parse(require('fs').readFileSync('real/'+n+'.json','utf8'));
const lk=J('lk'), so=J('so'), sp1=J('sp1'), sp2=J('sp2'), tt1=J('tt1'), tt2=J('tt2');
// giả lập file lũy kế bố cục mới 1–7 có sheet 4 chi tiết ⑤ T07–T10
const ren={'5. HĐ T10 chờ đối chiếu T11':'3. HĐ T10 chờ đối chiếu T11','7. Shopee cộng 2 file':'5. Shopee cộng 2 file','3. Đơn người bán cá nhân':'6. Đơn người bán cá nhân','4. Trùng khấu trừ cá nhân':'7. Trùng khấu trừ cá nhân'};
const S={}; Object.entries(lk.S).forEach(([n,a])=>{ S[ren[n]||n]=a; });
S['4. Chi tiết ⑤ lệch thời điểm']=[['CHI TIẾT ⑤'],[],['STT','Tháng','Sàn','Mã đơn hàng','Số HĐ','Ngày HĐ','Tổng tiền HĐ','Ngày quyết toán','Net sàn','⑤ Lệch thời điểm','Ghi chú'],
 [1,'T10','TikTok','586000000000000001','99001',46316,178000,'',0,178000,'HĐ T10 – sàn T11'],[2,'T10','Shopee','2610XXXX',99002,46317,184000,'',0,184000,'HĐ T10 – sàn T11'],['','Cộng','','','','','','','',362000,'']];
const names=Object.keys(S); const C0=c.dcsDocLuyKe(n=>S[n], names, cfg); console.log('s5c', C0.s5c && C0.s5c.hdr, C0.s5c && C0.s5c.rows.length, Object.keys(C0.rows).length, C0.s2.length, C0.c1.length, Object.keys(C0.led).length, C0.s7.length);
const src=c.dcsGom([{ten:'So T11', aoa:so.S['SỔ CHI TIẾT BÁN HÀNG']}], [{ten:'Dép da PN/T11 - 26.xlsx', gh:'Dép da PN', aoa:tt1.S['Chi tiết đơn hàng']}, {ten:'Giày dép PN/T11 - 26.xlsx', gh:'Giày dép PN', aoa:tt2.S['Chi tiết đơn hàng']}], [{ten:'Income.xlsx', dt:sp1.S['Doanh thu'], ad:sp1.S['Adjustment']}, {ten:'Shopee.xlsx', dt:sp2.S['Doanh thu'], ad:null}], cfg);
const R=c.dcsChay(C0, src, cfg); console.log('loi', R.loi, R.kt, R.C.rows['TikTok|2026-11'].g4, R.C.rows['TikTok|2026-11'].g5);
(async()=>{ const X=c.dcsXuat(R.C, cfg); const buf=await c.XW.writeZ(X.wb); require('fs').writeFileSync('/tmp/dcs/t8.xlsx', Buffer.from(buf)); console.log('ok'); })();

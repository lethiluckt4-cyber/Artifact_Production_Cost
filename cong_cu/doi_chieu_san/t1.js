const c=require('./load.js'); const cfg=c.dcsCfg();
const SO_H=['Ngày hạch toán','Số chứng từ','Ngày hóa đơn','Số hóa đơn','Ký hiệu HĐ','Số đơn hàng','Mã khách hàng','Tên khách hàng','Doanh số bán','Chiết khấu','Thuế GTGT','Giá trị trả lại','Diễn giải chung'];
const so=rows=>[[],['SỔ CHI TIẾT BÁN HÀNG'],[],[],[],[],[],SO_H, ...rows.map(r=>[r.d,'CT',r.d,r.so,'1C26MVV',r.sd,r.kh||(r.sd&&r.sd.startsWith('tiktok')?'9000000084':'0106773786'),'',r.ds||0,0,r.th||0,r.tl||0,''])];
// HĐ gốc: ds = tổng/1.08, th = tổng - ds ; HĐ ĐC: tl, th âm
const goc=(d,so,sd,tong)=>{ const ds=Math.round(tong/1.08); return {d,so,sd,ds,th:tong-ds}; }; const dc=(d,so,sd,tong)=>{ const tl=Math.round(tong/1.08); return {d,so,sd,tl,th:-(tong-tl)}; };
const TT_H=['Loại giao dịch','ID đơn hàng/điều chỉnh','Thời gian tạo đơn hàng','Thời gian quyết toán đơn hàng','Tổng phụ sau giảm giá của người bán','Tổng phụ của khoản hoàn tiền sau giảm giá của người bán','Thuế GTGT do TikTok Shop khấu trừ','Thuế TNCN do TikTok Shop khấu trừ'];
const tt=rows=>[TT_H, ...rows.map(r=>['Đơn hàng', r.id, r.dat||'2026/10/01', r.qt, r.g||0, r.h||0, r.ar||0, r.as||0])];
const SP_H=['Đơn hàng / Sản phẩm','Mã đơn hàng','Mã Số Thuế','Ngày đặt hàng','Ngày hoàn thành thanh toán','Giá sản phẩm','Số tiền hoàn lại','Mã ưu đãi do Người Bán chịu','Mã ưu đãi Đồng Tài Trợ do Người Bán chịu','Mã hoàn xu do Người Bán chịu','Mã hoàn xu Đồng Tài Trợ do Người Bán chịu','Sản phẩm được trợ giá từ Shopee','Thuế GTGT','Thuế TNCN'];
const sp=rows=>[[],[],SP_H, ...rows.map(r=>['Order', r.id, r.mst||'0319001103', r.dat||'2026-10-01', r.qt, r.gsp, r.hl||0, r.ud||0,0,0,0,0,0,0])];
const AD_H=['Loại điều chỉnh / Mô tả','Mã đơn hàng liên quan','Ngày hoàn thành điều chỉnh đơn hàng','Số tiền điều chỉnh'];
const ad=rows=>[...Array(14).fill([]), AD_H, ...rows.map(r=>['Trả hàng/ Hoàn tiền', r.id, r.d, r.v||0])];
// ---- T10
const s10=c.dcsGom([{ten:'So T10', aoa:so([goc('2026-10-31','1001','tiktok_587000000000000001',178000), goc('2026-10-25','1002','tiktok_587000000000000002',150000), goc('2026-10-15','1003','tiktok_586295667435210251',199000), goc('2026-10-12','1004','shopee_S10A',300000), {d:'2026-10-05',so:'M1',sd:'',ds:500000,th:40000,kh:'KL01'}])}],
 [{ten:'TT T10', gh:'Giày dép PN', aoa:tt([{id:'586295667435210251', qt:'2026/10/20', g:199000}, {id:'58T10A3', qt:'2026/10/10', g:120000}])}],
 [{ten:'Income.xlsx', dt:sp([{id:'S10A', qt:'2026-10-14', gsp:300000}]), ad:ad([])}], cfg);
console.log('loi', s10.loi, 'canh', s10.canh);
const r10=c.dcsChay(null, s10, cfg); console.log('T10', r10.loi, r10.kt, r10.thang);
const show=C=>Object.values(C.rows).sort((a,b)=>a.san.localeCompare(b.san)||a.m.localeCompare(b.m)).forEach(r=>console.log(r.san, r.m, JSON.stringify({A:[r.A_n,r.A_v,r.A_hd,r.A_chua_n,r.A_chua_v,r.A_lech_n,r.A_lech_v], B:[r.B_n,r.B_v,r.B_huy,r.B_du,r.B_chua_n,r.B_chua_v,r.B_mot_n,r.B_mot_v], Hg:r.Hg, Hd:r.Hd, Sb:r.Sb, Sht:r.Sht, g:[r.g1,r.g2,r.g3,r.g4,r.g5], kt:c.dcsKT(r)})));
show(r10.C); console.log('s2', r10.C.s2.map(x=>x.code+' '+x.ma+' '+x.tt), 'c1', r10.C.c1.map(x=>x.ma));
// round trip qua file
const X=c.dcsXuat(r10.C, cfg); const names=X.wb.SheetNames; const getAoa=n=>{ if (n==='_trang_thai') { const js=JSON.stringify(r10.C); const R=[]; for (let i=0;i<js.length;i+=30000) R.push([js.slice(i,i+30000)]); return R; } return []; };
const C10=c.dcsDocLuyKe(getAoa, names); console.log('sheets', names.join(' | '));
// ---- T11
const s11=c.dcsGom([{ten:'So T11', aoa:so([
  goc('2026-11-19','2001','shopee_261117H0P491AT',189000),
  goc('2026-11-10','2002','tiktok_587105395062572858',178000), dc('2026-11-12','2003','tiktok_587105395062572858',178000),
  goc('2026-11-12','2004','shopee_261103BX8PABGY',413000), dc('2026-11-20','2005','shopee_261103BX8PABGY',230623),
  goc('2026-11-17','2006','tiktok_587189726071064001',108290), goc('2026-11-30','2007','tiktok_587416852963952054',178000),
  goc('2026-11-05','2008','tiktok_58T10A3',120000), dc('2026-11-08','2009','shopee_S10A',300000),
  goc('2026-11-06','2010','tiktok_58B1',150000), dc('2026-11-09','2011','tiktok_58B1',150000),
  goc('2026-11-07','2012','tiktok_58CANHAN2',99000), {d:'2026-11-09',so:'2014',sd:'',ds:1000,th:80,kh:'9000000084'}])}],
 [{ten:'TT T11 GD', gh:'Giày dép PN', aoa:tt([{id:'587079736278877451', qt:'2026/11/14', g:178000}, {id:'587105395062572858', qt:'2026/11/11', g:178000}, {id:'586295667435210251', qt:'2026/11/01', g:0, h:-199000},
   {id:'587000000000000001', qt:'2026/11/03', g:178000}, {id:'58B0', qt:'2026/11/05', g:200000, h:-200000}, {id:'58B1', qt:'2026/11/07', g:150000, h:-150000}, {id:'58CANHAN', qt:'2026/11/04', g:88000, ar:880, as:440, dat:'2026/07/05'}])},
  {ten:'TT T11 DD', gh:'Dép da PN', aoa:tt([{id:'58CANHAN2', qt:'2026/11/08', g:99000, ar:990, as:495}])}],
 [{ten:'Income.xlsx', dt:sp([{id:'261117H0P491AT', qt:'2026-11-20', gsp:189000, ud:-5000}, {id:'261103BX8PABGY', qt:'2026-11-11', gsp:413000}]), ad:ad([{id:'261103BX8PABGY', d:'2026-11-18'}, {id:'S10A', d:'2026-11-07'}])},
  {ten:'Shopee.xlsx', dt:sp([{id:'SP2', qt:'2026-11-15', gsp:200000, hl:-50000}]), ad:ad([])}], cfg);
console.log('loi11', s11.loi, 'canh11', s11.canh);
const r11=c.dcsChay(C10, s11, cfg); console.log('T11', r11.loi, r11.kt); show(r11.C);
console.log('s2'); r11.C.s2.forEach(x=>console.log('  ',x.code, x.san, x.ma, 'ky', x.ky, x.tt||'', x.ghi||''));
console.log('c1', r11.C.c1.map(x=>x.ma), 's3', r11.C.s3.map(x=>x.code+' '+x.ma), 's4', r11.C.s4.map(x=>x.ma+' '+x.gh), 'log'); r11.C.log.forEach(x=>console.log('  ', x.san, x.m, x.g, x.v, x.ly)); console.log(r11.C.nk.slice(-1)[0].dong.join('\n')); console.log('s7', JSON.stringify(r11.C.s7));
// chạy lại lần 2 giống hệt
const r11b=c.dcsChay(C10, s11, cfg); const strip=C=>JSON.stringify({...C, nk:C.nk.map(x=>({...x, luc:''}))}); console.log('chay lai giong:', strip(r11.C)===strip(r11b.C));
// chạy T11 với file T09 (sai thứ tự) và thiếu cột
console.log('sai thang:', c.dcsChay(r11.C, s11, cfg).loi);
const bad=c.dcsGom([], [{ten:'TT thieu cot', gh:'x', aoa:[TT_H.slice(1)]}], [], cfg); console.log('thieu cot:', bad.loi);
const fs=require('fs'); const X2=c.dcsXuat(r11.C, cfg); fs.writeFileSync('/tmp/dcs/out11.xlsx', Buffer.from(X2.wb ? c.XW.write(X2.wb) : [])); console.log(X2.ten);
// fixtures cho kiểm thử giao diện
const FX={
 'So_T11.xlsx':{SheetNames:['Sheet1'], S:{Sheet1:so([goc('2026-11-19','2001','shopee_261117H0P491AT',189000), goc('2026-11-10','2002','tiktok_587105395062572858',178000), dc('2026-11-12','2003','tiktok_587105395062572858',178000), goc('2026-11-12','2004','shopee_261103BX8PABGY',413000), dc('2026-11-20','2005','shopee_261103BX8PABGY',230623), goc('2026-11-17','2006','tiktok_587189726071064001',108290), goc('2026-11-30','2007','tiktok_587416852963952054',178000), goc('2026-11-05','2008','tiktok_58T10A3',120000), dc('2026-11-08','2009','shopee_S10A',300000)])}},
 'T11 - Giay dep PN.xlsx':{SheetNames:['Chi tiết đơn hàng'], S:{'Chi tiết đơn hàng':tt([{id:'587079736278877451', qt:'2026/11/14', g:178000}, {id:'587105395062572858', qt:'2026/11/11', g:178000}, {id:'586295667435210251', qt:'2026/11/01', g:0, h:-199000}, {id:'587000000000000001', qt:'2026/11/03', g:178000}])}},
 'Income.xlsx':{SheetNames:['Doanh thu','Adjustment'], S:{'Doanh thu':sp([{id:'261117H0P491AT', qt:'2026-11-20', gsp:189000, ud:-5000}, {id:'261103BX8PABGY', qt:'2026-11-11', gsp:413000}]), 'Adjustment':ad([{id:'261103BX8PABGY', d:'2026-11-18'}, {id:'S10A', d:'2026-11-07'}])}},
 'LuyKe_T10.xlsx':{SheetNames:X.wb.SheetNames, S:Object.fromEntries(X.wb.SheetNames.map(n=>[n, getAoa(n)]))}
};
require('fs').writeFileSync('/tmp/dcs/fx.json', JSON.stringify(FX));
const sAll={...s11, ev:[...s10.ev, ...s11.ev], meta:{...s10.meta, ...s11.meta}, soTong:{...s10.soTong, ...s11.soTong}, spFile:{'Income.xlsx':{...s10.spFile['Income.xlsx'], ...s11.spFile['Income.xlsx']}, 'Shopee.xlsx':s11.spFile['Shopee.xlsx']}};
const rA=c.dcsChay(null, sAll, cfg); const pick=C=>JSON.stringify(Object.values(C.rows).map(r=>({...r, ghiChu:''})).sort((a,b)=>(a.san+a.m).localeCompare(b.san+b.m)));
console.log('mot lan T10+T11 = cuon chieu:', pick(rA.C)===pick(r11.C), rA.loi, rA.kt);
module.exports={c, cfg, X, s11, r11, getAoa};

/* Đối chiếu hóa đơn với doanh thu bán trên sàn TMĐT (Shopee, TikTok) – theo đặc tả 03/12/2026.
   Phần lõi: đọc file (mảng ô), chuẩn hóa về từng đơn, phân loại 21 quy tắc, bảng tổng hợp A–B–C–D, cập nhật cuốn chiếu.
   Không phụ thuộc giao diện – trang js/pages/doi-chieu-san.js gọi vào đây. */
'use strict';
const DCS_CFG0 = {
  tienTo: [{p:'tiktok_', san:'TikTok'}, {p:'shopee_', san:'Shopee'}],
  khSan: {TikTok:'9000000084', Shopee:'0106773786'},
  mstCaNhan: '075198009060', mstCty: '0319001103', ngayCty: '2026-07-21',
  nguong: 10, saiSo: 1, thueSuat: 8,
  gianHang: {TikTok:['Giày dép PN', 'Dép da PN'], Shopee:['giaydeppn']},
  quyetDinh: '03/12/2026: đơn sàn đã khấu trừ thuế cá nhân nhưng Cty đã xuất HĐ → xem như nộp thuế trùng, KHÔNG điều chỉnh hóa đơn.'
};
function dcsCfg(){ const s=(typeof state!=='undefined' && state.settings) ? state.settings : {}; const c=JSON.parse(JSON.stringify(DCS_CFG0)); const u=s.dcSan||{}; Object.keys(u).forEach(k=>{ if (u[k]!=null && u[k]!=='') c[k]=u[k]; }); return c; }

/* ---------- tiện ích ---------- */
const dcsN = s => String(s==null?'':s).normalize('NFC').replace(/[\u00a0\s]+/g,' ').replace(/\s*[|\/]\s*/g,'/').trim().toLowerCase();
const dcsR = v => Math.round((+v||0)*100)/100;
/* Số dạng chữ trong báo cáo sàn / sổ: file máy xuất ghi 179,000 = 179000 (không phải số người gõ) → đọc riêng, không dùng num() */
function dcsSo(v){ if (v==null || v==='') return 0; if (typeof v==='number') return isFinite(v)?v:0; let t=String(v).replace(/\u2060/g,'').trim().replace(/\s/g,''); { const pm=t.match(/^\((.+)\)$/); if (pm) { const x=dcsSo(pm[1]); return x ? -Math.abs(x) : 0; } }
  let x; if(/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(t)) x=parseFloat(t.replace(/\./g,'').replace(',','.')); else if(/^-?\d+,(\d{1,2}|\d{4,})$/.test(t) || /^-?0,\d+$/.test(t)) x=parseFloat(t.replace(',','.')); else x=parseFloat(t.replace(/,/g,'')); return isNaN(x)?0:x; }
function dcsD(v){ if (v==null || v==='') return '';
  if (v instanceof Date && !isNaN(v)) return `${v.getFullYear()}-${String(v.getMonth()+1).padStart(2,'0')}-${String(v.getDate()).padStart(2,'0')}`;
  if (typeof v==='number') { if (v>20000 && v<90000) { const d=new Date(Math.round((v-25569)*86400000)); return `${d.getUTCFullYear()}-${String(d.getUTCMonth()+1).padStart(2,'0')}-${String(d.getUTCDate()).padStart(2,'0')}`; } return ''; }
  const s=String(v).trim(); let m;
  if ((m=s.match(/^(\d{4})[-\/.](\d{1,2})[-\/.](\d{1,2})/))) return `${m[1]}-${m[2].padStart(2,'0')}-${m[3].padStart(2,'0')}`;
  if ((m=s.match(/^(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{4})/))) return `${m[3]}-${m[2].padStart(2,'0')}-${m[1].padStart(2,'0')}`;
  return ''; }
function dcsMa(v, canh, ten){ if (v==null) return ''; if (typeof v==='number') { if (!Number.isSafeInteger(v) && canh) canh.add(`${ten}: mã đơn ${v} lưu dạng số nên có thể đã mất chữ số cuối – xuất lại file với cột mã đơn dạng chữ`); return Number.isInteger(v) ? BigInt(v).toString() : String(v); } return String(v).replace(/^'/,'').trim(); }
const dcsThang = m => m ? `T${m.slice(5,7)}/${m.slice(0,4)}` : '';
const dcsTSau = m => { let [y,mm]=m.split('-').map(Number); mm++; if (mm>12) { mm=1; y++; } return `${y}-${String(mm).padStart(2,'0')}`; };
const dcsNgayCuoi = m => { const [y,mm]=m.split('-').map(Number); return new Date(y, mm, 0).getDate(); };

/* Tìm dòng tiêu đề (ưu tiên dòng gợi ý) và vị trí các cột theo TÊN; thiếu cột bắt buộc → báo lỗi tên file + tên cột */
function dcsBang(aoa, hdr, need, ten){ const idxOf=i=>{ const o={}; (aoa[i]||[]).forEach((c,j)=>{ const k=dcsN(c); if (k && !(k in o)) o[k]=j; }); return o; };
  const coCot=(x,c)=>{ const k=dcsN(c); return (k in x) || Object.keys(x).some(t=>t.startsWith(k+' (')); };
  let hi=Math.max(0,(hdr||1)-1), ix=idxOf(hi); const thieu=x=>need.filter(c=>!coCot(x,c));
  if (thieu(ix).length) { let best=null, bt=1e9; for (let i=0; i<Math.min(60, aoa.length); i++) { const x=idxOf(i); const t=thieu(x).length; if (!t) { hi=i; ix=x; best=null; break; } if (t<bt) { bt=t; best=[i,x]; } } if (best && thieu(ix).length>bt) { hi=best[0]; ix=best[1]; } }   /* không đủ cột → báo theo dòng tiêu đề gần đúng nhất */
  const t=thieu(ix); if (t.length) throw new Error(`${ten}: thiếu cột ${t.map(c=>'“'+c+'”').join(', ')}`);
  return {rows:aoa.slice(hi+1), c:n=>{ const k=dcsN(n); let j=ix[k]; if (j==null) { const t=Object.keys(ix).find(t=>t.startsWith(k+' (')); if (t) j=ix[t]; } return j==null?-1:j; }, dong0:hi+2}; }

/* ---------- Nguồn 3: sổ chi tiết bán hàng (MISA) ---------- */
const DCS_SO_COT = ['Ngày hóa đơn','Số hóa đơn','Số đơn hàng','Mã khách hàng','Doanh số bán','Chiết khấu','Thuế GTGT','Giá trị trả lại'];   /* Ký hiệu HĐ, Ngày hạch toán, Số chứng từ, Tên khách hàng: không bắt buộc */
function dcsDocSo(aoa, ten, cfg){ const B=dcsBang(aoa, 8, DCS_SO_COT, ten); const c=B.c; const out={ev:[], loi:[], canh:[], boQua:{dong:0, ds:0}, dong:0, tong:{}};
  const kh2san={}; Object.entries(cfg.khSan||{}).forEach(([s,k])=>{ kh2san[String(k).trim()]=s; });
  B.rows.forEach((r,i)=>{ const ds=dcsSo(r[c('Doanh số bán')]), ck=dcsSo(r[c('Chiết khấu')]), th=dcsSo(r[c('Thuế GTGT')]), tl=dcsSo(r[c('Giá trị trả lại')]);
    const sd=String(r[c('Số đơn hàng')]==null?'':r[c('Số đơn hàng')]).trim(); const kh=String(r[c('Mã khách hàng')]==null?'':r[c('Mã khách hàng')]).trim(); const soHD=String(r[c('Số hóa đơn')]==null?'':r[c('Số hóa đơn')]).trim();
    if (!ds && !tl && !th && !sd) return; out.dong++;
    if (!sd) { out.boQua.dong++; out.boQua.ds+=ds; if (kh2san[kh]) out.canh.push(`${ten} dòng ${B.dong0+i}: ghi công nợ ${kh2san[kh]} (mã KH ${kh}) nhưng không có Số đơn hàng – HĐ ${soHD}`); return; }
    const tt=(cfg.tienTo||[]).find(x=>sd.toLowerCase().startsWith(String(x.p).toLowerCase()));
    if (!tt || sd.length<=tt.p.length) { out.loi.push(`${ten} dòng ${B.dong0+i}: Số đơn hàng “${sd}” sai dạng tiktok_/shopee_ – HĐ ${soHD}`); return; }
    const san=tt.san, ma=sd.slice(tt.p.length).trim(); if (kh && cfg.khSan && cfg.khSan[san] && kh!==String(cfg.khSan[san])) out.canh.push(`${ten} dòng ${B.dong0+i}: đơn ${san} ${ma} ghi mã KH ${kh} (đúng phải là ${cfg.khSan[san]}) – HĐ ${soHD}`);
    const d=dcsD(r[c('Ngày hóa đơn')]); if (!d) { out.loi.push(`${ten} dòng ${B.dong0+i}: thiếu Ngày hóa đơn – HĐ ${soHD}`); return; }
    const base={k:san+'|'+ma, san, ma, d, m:d.slice(0,7), so:soHD, kh:String(r[c('Ký hiệu HĐ')]||'').trim()};
    if (ds) { const v=dcsR(ds-ck+th); out.ev.push({...base, t:'Hg', v}); out.tong[base.m]=dcsR((out.tong[base.m]||0)+v); }
    else if (tl) { const v=dcsR(-tl+th); out.ev.push({...base, t:'Hd', v}); out.tong[base.m]=dcsR((out.tong[base.m]||0)+v); }
  });
  return out; }

/* ---------- HĐ thay thế xuất về tháng trước (hạch toán theo kỳ của HĐ bị thay thế) ---------- */
const DCS_TT_FILE_COT = ['Số đơn hàng','Số hóa đơn','Ngày hóa đơn','Doanh số bán','Chiết khấu','Thuế GTGT','Số HĐ bị thay thế','Ngày HĐ bị thay thế','Tổng tiền HĐ bị thay thế'];
function dcsDocThay(aoa, ten, cfg){ const B=dcsBang(aoa, 1, DCS_TT_FILE_COT, ten); const c=B.c; const g={}; const loi=[];
  B.rows.forEach((r,i)=>{ const sd=String(r[c('Số đơn hàng')]??'').trim(); const soMoi=String(r[c('Số hóa đơn')]??'').trim(); if (!sd && !soMoi) return;
    const tt=(cfg.tienTo||[]).find(x=>sd.toLowerCase().startsWith(String(x.p).toLowerCase())); if (!tt) { loi.push(`${ten} dòng ${B.dong0+i}: Số đơn hàng “${sd}” sai dạng tiktok_/shopee_`); return; }
    const san=tt.san, ma=sd.slice(tt.p.length).trim(); const dMoi=dcsD(r[c('Ngày hóa đơn')]), dCu=dcsD(r[c('Ngày HĐ bị thay thế')]); const soCu=String(r[c('Số HĐ bị thay thế')]??'').trim();
    if (!dCu || !soCu) { loi.push(`${ten} dòng ${B.dong0+i}: thiếu Số / Ngày HĐ bị thay thế – đơn ${san} ${ma}`); return; }
    const k=san+'|'+ma, kk=k+'|'+soMoi; const x=g[kk]||(g[kk]={k, san, ma, soMoi, dMoi, vMoi:0, soCu, dCu, P:dCu.slice(0,7), vCu:dcsSo(r[c('Tổng tiền HĐ bị thay thế')])});
    x.vMoi=dcsR(x.vMoi+dcsSo(r[c('Doanh số bán')])-dcsSo(r[c('Chiết khấu')])+dcsSo(r[c('Thuế GTGT')])); if (!x.vCu) x.vCu=dcsSo(r[c('Tổng tiền HĐ bị thay thế')]); });
  return {ds:Object.values(g), loi}; }
/* ---------- Nguồn 2: TikTok (sheet “Chi tiết đơn hàng”, mỗi gian hàng 1 file) ---------- */
const DCS_TT_COT = ['Loại giao dịch','ID đơn hàng/điều chỉnh','Thời gian tạo đơn hàng','Thời gian quyết toán đơn hàng','Tổng phụ sau giảm giá của người bán','Tổng phụ của khoản hoàn tiền sau giảm giá của người bán'];
function dcsDocTikTok(aoa, ten, gh, canhSet){ const B=dcsBang(aoa, 1, DCS_TT_COT, ten); const c=B.c; const out={ev:[], meta:{}, dong:0};
  let jAR=c('Thuế GTGT do TikTok Shop khấu trừ'), jAS=c('Thuế TNCN do TikTok Shop khấu trừ'); if (jAR<0) jAR=43; if (jAS<0) jAS=44;   /* thiếu tên cột → dùng cột AR/AS như đặc tả */
  B.rows.forEach(r=>{ if (dcsN(r[c('Loại giao dịch')])!==dcsN('Đơn hàng')) return; const ma=dcsMa(r[c('ID đơn hàng/điều chỉnh')], canhSet, ten); if (!ma) return; out.dong++;
    const k='TikTok|'+ma; const g=dcsSo(r[c('Tổng phụ sau giảm giá của người bán')]), h=dcsSo(r[c('Tổng phụ của khoản hoàn tiền sau giảm giá của người bán')]);
    const d=dcsD(r[c('Thời gian quyết toán đơn hàng')]), dat=dcsD(r[c('Thời gian tạo đơn hàng')]); const vat=dcsSo(r[jAR]), tn=dcsSo(r[jAS]);
    const mt=out.meta[k]||(out.meta[k]={san:'TikTok', ma, gh, dat:'', ca:false, vat:0, tncn:0}); if (dat && (!mt.dat || dat<mt.dat)) mt.dat=dat; mt.vat+=vat; mt.tncn+=tn; if (vat || tn) mt.ca=true;
    if (!d) return; const base={k, san:'TikTok', ma, d, m:d.slice(0,7)};
    if (g>0) { out.ev.push({...base, t:'G', v:dcsR(g)}); if (h) out.ev.push({...base, t:'Hk', v:dcsR(h)}); }
    else if (h<0) out.ev.push({...base, t:'Ts', v:dcsR(h)}); });
  return out; }

/* ---------- Nguồn 2: Shopee (Income.xlsx và Shopee.xlsx – cộng cả 2) ---------- */
const DCS_SP_COT = ['Đơn hàng / Sản phẩm','Mã đơn hàng','Mã Số Thuế','Ngày đặt hàng','Ngày hoàn thành thanh toán','Giá sản phẩm','Số tiền hoàn lại','Mã ưu đãi do Người Bán chịu','Mã ưu đãi Đồng Tài Trợ do Người Bán chịu','Mã hoàn xu do Người Bán chịu','Mã hoàn xu Đồng Tài Trợ do Người Bán chịu','Sản phẩm được trợ giá từ Shopee','Thuế GTGT','Thuế TNCN'];
const DCS_SP_UD = DCS_SP_COT.slice(7,12);
const DCS_AD_COT = ['Loại điều chỉnh / Mô tả','Mã đơn hàng liên quan','Ngày hoàn thành điều chỉnh đơn hàng','Số tiền điều chỉnh'];
function dcsDocShopee(dt, ad, ten, gh, cfg, canhSet){ const B=dcsBang(dt, 3, DCS_SP_COT, ten+' – sheet Doanh thu'); const c=B.c; const out={ev:[], meta:{}, dong:0, tk:{}, keys:new Set()};
  const ag={}; B.rows.forEach(r=>{ if (dcsN(r[c('Đơn hàng / Sản phẩm')])!=='order') return; const ma=dcsMa(r[c('Mã đơn hàng')], canhSet, ten); if (!ma) return; out.dong++;
    const k='Shopee|'+ma; const gsp=dcsSo(r[c('Giá sản phẩm')]), hl=dcsSo(r[c('Số tiền hoàn lại')]); const G=gsp+DCS_SP_UD.reduce((s,n)=>s+dcsSo(r[c(n)]),0);
    const d=dcsD(r[c('Ngày hoàn thành thanh toán')]), dat=dcsD(r[c('Ngày đặt hàng')]); const mst=String(r[c('Mã Số Thuế')]==null?'':r[c('Mã Số Thuế')]).trim();
    const mt=out.meta[k]||(out.meta[k]={san:'Shopee', ma, gh, dat:'', ca:false, vat:0, tncn:0, file:String(ten).split('/').pop()}); if (dat && (!mt.dat || dat<mt.dat)) mt.dat=dat; if (mst && mst===String(cfg.mstCaNhan)) mt.ca=true; mt.vat+=dcsSo(r[c('Thuế GTGT')]); mt.tncn+=dcsSo(r[c('Thuế TNCN')]);
    const a=ag[k]||(ag[k]={k, d:'', G:0, gsp:0, hl:0}); a.G+=G; a.gsp+=gsp; a.hl+=hl; if (d && (!a.d || d>a.d)) a.d=d; out.keys.add(k); });
  Object.values(ag).forEach(a=>{ if (!a.d) return; const m=a.d.slice(0,7); const base={k:a.k, san:'Shopee', ma:a.k.slice(7), d:a.d, m};
    let Hk=0; if (a.hl) Hk = Math.abs(a.gsp+a.hl)<0.5 ? -a.G : Math.round(a.G*a.hl/(a.gsp||1));
    if (a.G>0) { out.ev.push({...base, t:'G', v:dcsR(a.G)}); if (Hk) out.ev.push({...base, t:'Hk', v:dcsR(Hk)}); const x=out.tk[m]||(out.tk[m]={n:0, v:0}); x.n++; x.v=dcsR(x.v+a.G); } });
  if (ad && ad.length) { let A=null; try { A=dcsBang(ad, 15, DCS_AD_COT, ten+' – sheet Adjustment'); } catch(e){ throw e; }
    const ca=A.c; const seen=new Set(); A.rows.forEach(r=>{ if (dcsN(r[ca('Loại điều chỉnh / Mô tả')])!==dcsN('Trả hàng/ Hoàn tiền')) return; const ma=dcsMa(r[ca('Mã đơn hàng liên quan')], canhSet, ten); const d=dcsD(r[ca('Ngày hoàn thành điều chỉnh đơn hàng')]); if (!ma || !d) return; const k='Shopee|'+ma; if (seen.has(k)) return; seen.add(k);
      out.ev.push({k, san:'Shopee', ma, d, m:d.slice(0,7), t:'TsS', v:0, adj:dcsSo(r[ca('Số tiền điều chỉnh')])}); if (!out.meta[k]) out.meta[k]={san:'Shopee', ma, gh, dat:'', ca:false, vat:0, tncn:0}; }); }
  return out; }

/* ---------- Phân loại và tổng hợp ---------- */
const DCS_CAN = new Set(['A3','A4','A6','B2','B3','B4','C3']);
const DCS_TEN = {A0:'Đơn người bán cá nhân – loại khỏi bảng chính', A1:'Bán thành công – HĐ khớp', A3:'Bán thành công – CHƯA XUẤT HĐ', A4:'Giá trị HĐ khác giá trị bán', A6:'HĐ đã điều chỉnh giảm nhưng sàn chưa ghi hoàn',
  B0:'Hủy/giao thất bại trước khi xuất HĐ', B1:'Hủy/trả – đã điều chỉnh đủ', B2:'Hủy/trả – CHƯA điều chỉnh', B3:'Trả sau quyết toán, HĐ mới điều chỉnh 1 phần', B4:'Trả 1 phần, số điều chỉnh lệch',
  C1:'HĐ cuối tháng chờ quyết toán tháng sau', C2:'HĐ đã điều chỉnh về 0', C3:'HĐ không thấy đơn trên sàn', R0:'Trả hàng đơn chưa có HĐ – không phải xuất', X:'Hoàn/trả của đơn thời kỳ người bán cá nhân'};
const DCS_HUONG = {A3:'Đơn của Cty đã giao thành công nhưng chưa có HĐ → lập HĐ.', A4:'Kiểm tra voucher/giá trên HĐ; nếu sai thì lập HĐ điều chỉnh.', A6:'HĐ đã điều chỉnh giảm nhưng sàn ghi bán thành công → kiểm tra trả hàng thực tế; nếu không trả thì lập HĐ điều chỉnh tăng.',
  B2:'Đơn hủy/trả đã hoàn tiền → lập HĐ điều chỉnh giảm.', B3:'Đối chiếu số lượng trả thực tế với HĐ điều chỉnh.', B4:'Đối chiếu số lượng trả thực tế với HĐ điều chỉnh.', C3:'Kiểm tra mã đơn ghi trên HĐ/sổ; đơn có thể thuộc sàn hoặc gian hàng khác.'};
const DCS_G = ['g1','g2','g3','g4','g5'];
const DCS_GT = {g1:'① Chưa xuất HĐ', g2:'② HĐ cuối tháng chờ QT', g3:'③ HĐ không thấy đơn', g4:'④ Lệch giá trị HĐ', g5:'⑤ Lệch thời điểm'};
const DCS_CT = {Hg:'HĐ gốc (HĐ thay thế)', A_hd:'Đã xuất HĐ (đơn)', A_chua_n:'CHƯA xuất HĐ (đơn)', A_chua_v:'Giá trị CHƯA xuất HĐ', A_lech_n:'HĐ lệch giá trị (đơn)', A_lech_v:'Tiền lệch', B_chua_n:'Có HĐ – CHƯA ĐC (đơn)', B_chua_v:'Giá trị CHƯA ĐC', B_mot_n:'ĐC 1 phần (đơn)', B_mot_v:'Tiền chênh ĐC 1 phần'};
const dcsNhom = code => (code==='A3'||code==='A2') ? 'g1' : code==='C1' ? 'g2' : (code==='C2'||code==='C3') ? 'g3' : 'g45';
function dcsHangMoi(san, m){ return {san, m, A_n:0, A_v:0, A_hd:0, A_chua_n:0, A_chua_v:0, A_lech_n:0, A_lech_v:0, B_n:0, B_v:0, B_huy:0, B_du:0, B_chua_n:0, B_chua_v:0, B_mot_n:0, B_mot_v:0, Hg:0, Hd:0, Sb:0, Sht:0, g1:0, g2:0, g3:0, g4:0, g5:0, ban_n:0, loai_n:0, loai_v:0, ghiChu:''}; }
function dcsTrangThaiMoi(){ return {ver:1, last:'', rows:{}, s2:[], c1:[], led:{}, s3:[], s4:[], s4k:{}, s7:[], log:[], nk:[], lan:0, s5d:[], s5c:null}; }

/* Một lần chạy: C = trạng thái cuốn chiếu (đọc từ file lũy kế, hoặc mới), src = dữ liệu 3 nguồn đã đọc. Trả về {C (đã cập nhật), thang:[…], loi, canh, kt} */
function dcsChay(C0, src, cfg){ const C=JSON.parse(JSON.stringify(C0||dcsTrangThaiMoi())); C.lan=(C.lan||0)+1; const eps=Math.max(0.0001, +cfg.saiSo||1); const loi=[...(src.loi||[])], canh=[...(src.canh||[])]; const nk=[];
  const ev=[...src.ev]; const meta=src.meta||{};
  // các tháng sẽ chạy
  let ms=[...new Set(ev.map(e=>e.m))].sort(); const bo=ms.filter(m=>C.last && m<=C.last); if (bo.length) { const n=ev.filter(e=>bo.includes(e.m)).length; canh.push(`Bỏ qua ${n} dòng thuộc tháng đã chốt (${bo.map(dcsThang).join(', ')}) – các tháng này không tính lại`); ms=ms.filter(m=>!bo.includes(m)); }
  if (!ms.length) { loi.push('Không có dữ liệu tháng mới để chạy'); return {C:C0, thang:[], loi, canh, kt:[]}; }
  if (C.last && ms[0]!==dcsTSau(C.last)) loi.push(`File lũy kế mới chốt đến ${dcsThang(C.last)} – phải chạy ${dcsThang(dcsTSau(C.last))} trước khi chạy ${dcsThang(ms[0])}`);
  for (let i=1;i<ms.length;i++) if (ms[i]!==dcsTSau(ms[i-1])) loi.push(`Dữ liệu thiếu tháng giữa ${dcsThang(ms[i-1])} và ${dcsThang(ms[i])}`);
  if (loi.length) return {C:C0, thang:ms, loi, canh, kt:[]};
  const byM={}; ev.forEach(e=>{ if (!ms.includes(e.m)) return; (byM[e.m]=byM[e.m]||[]).push(e); });
  (src.thay||[]).forEach(x=>{ const mm=(x.dMoi||'').slice(0,7); x.mXL = ms.includes(mm) ? mm : ms[0]; if (C.rows && !Object.values(C.rows).some(r=>r.m===x.P) && x.P<ms[0]) canh.push(`HĐ thay thế ${x.soMoi} (đơn ${x.san} ${x.ma}): tháng gốc T${x.P.slice(5,7)} không có trong file lũy kế`); });
  C._ttD={}; const tkChung=[]; ms.forEach(M=>{ dcsMotThang(C, M, byM[M]||[], meta, cfg, eps, nk, src, canh); C.last=M; });
  // kiểm tra sau chạy
  const kt=[]; Object.values(C.rows).forEach(r=>{ const k=dcsKT(r); if (Math.abs(k)>=0.5) kt.push(`${r.san} ${dcsThang(r.m)}: Kiểm tra = ${k.toLocaleString('vi-VN')} (phải = 0)`); });
  Object.values(C0&&C0.rows||{}).forEach(r0=>{ const r=C.rows[r0.san+'|'+r0.m]; if (!r) return; if (Math.abs((r.Hg+r.Hd)-(r0.Hg+r0.Hd)-((C._ttD||{})[r0.san+'|'+r0.m]||0))>=0.5 || Math.abs((r.Sb+r.Sht)-(r0.Sb+r0.Sht))>=0.5) kt.push(`${r.san} ${dcsThang(r.m)}: HĐ tổng / Sàn net của tháng đã chốt bị thay đổi`); });
  ms.forEach(M=>{ const t=dcsR((src.soTong||{})[M]||0); const h=dcsR(Object.values(C.rows).filter(r=>r.m===M).reduce((s,r)=>s+r.Hg+r.Hd,0)); if (Math.abs(t-h)>=0.5) kt.push(`${dcsThang(M)}: tổng sổ (dòng có số đơn sàn) ${t.toLocaleString('vi-VN')} ≠ HĐ gốc + HĐ điều chỉnh ${h.toLocaleString('vi-VN')}`); });
  C.s7.filter(x=>ms.includes(x.m)).forEach(x=>{ if (Math.abs(x.ktN)>0 || Math.abs(x.ktV)>=0.5) kt.push(`Shopee ${dcsThang(x.m)}: kiểm tra 2 file ≠ 0 (đơn ${x.ktN}, giá trị ${x.ktV.toLocaleString('vi-VN')})`); });
  kt.push(...dcsKT5(C, ms)); canh.push(...dcsCanh5(C));
  delete C._ttD;
  C.nk.push({lan:C.lan, luc:new Date().toISOString(), thang:ms, dong:nk});
  return {C, thang:ms, loi, canh, kt}; }
const dcsKT = r => dcsR((r.Hg+r.Hd)-(r.Sb+r.Sht) - DCS_G.reduce((s,g)=>s+r[g],0));

function dcsMotThang(C, M, evs, meta, cfg, eps, nk, src, canh){
  const P = C.last || ''; const nguong = `${M}-${String(Math.max(1, dcsNgayCuoi(M)-(+cfg.nguong||10))).padStart(2,'0')}`;
  const pend=new Map(); C.s2.forEach(it=>{ if (!it.tt) pend.set(it.k, it); }); const c1=new Map(); (C.c1||[]).forEach(it=>c1.set(it.k, it));
  const eM=new Map(); evs.forEach(e=>{ (eM.get(e.k)||eM.set(e.k,[]).get(e.k)).push(e); });
  const ttM=new Map(); (src.thay||[]).filter(x=>x.mXL===M).forEach(x=>{ (ttM.get(x.k)||ttM.set(x.k,[]).get(x.k)).push(x); });
  const keys=[...new Set([...eM.keys(), ...c1.keys(), ...ttM.keys()])].sort();
  const row=san=>{ const k=san+'|'+M; return C.rows[k]||(C.rows[k]=dcsHangMoi(san, M)); }; (cfg.tienTo||[]).forEach(x=>row(x.san));
  const dcCu={}; const dc=(san, m, g, v, ly)=>{ if (Math.abs(v)<0.005) return; const r=C.rows[san+'|'+m]; if (!r) return; r[g]=dcsR(r[g]+v); const k=[san,m,g,ly].join('|'); dcCu[k]=dcsR((dcCu[k]||0)+v); };
  const moi={}; const spA={}; let c1Tong=c1.size, c1QT=0, c1C3=0, c1C2=0, tonXL=0; const s5=[]; const daLoai=new Set();
  keys.forEach(k=>{ const old=c1.get(k)||pend.get(k)||null; const tuC1=c1.has(k); const E=(eM.get(k)||[]).map(e=>({...e})); const mt=meta[k]||{}; const san=k.split('|')[0], ma=k.slice(san.length+1);
    const TTk=ttM.get(k)||[]; TTk.forEach(x=>{ E.push({k, san, ma, t:'Hg', v:dcsR(-x.vCu), m:x.P, d:x.dCu, so:x.soCu, tt:1}, {k, san, ma, t:'Hg', v:dcsR(x.vMoi), m:x.P, d:x.dMoi, so:x.soMoi, tt:1}); });   /* HĐ thay thế: bỏ HĐ bị thay thế, ghi HĐ thay thế ở tháng gốc */
    // Shopee trả sau quyết toán: giá trị = −(G + Hk) của đơn (tháng này / khoản treo / sổ đơn đã bán sheet 8)
    let khongGT=false; const tsS=E.filter(e=>e.t==='TsS'); if (tsS.length) { const all=[...(old?old.ev:[]), ...E]; const g=all.filter(e=>e.t==='G'||e.t==='Hk').reduce((s,e)=>s+e.v,0); let v=null; if (all.some(e=>e.t==='G')) v=g; else if (C.led[k]) v=C.led[k][1]; if (v==null) { khongGT=true; v=0; } tsS.forEach((e,i)=>{ e.t='Ts'; e.v = i ? 0 : dcsR(-v); }); }
    const evAll=[...(old?old.ev:[]), ...E.filter(e=>e.v || e.t==='Hg' || e.t==='Hd')]; const sum=(t, mm)=>dcsR(evAll.filter(e=>e.t===t && (!mm || e.m===mm)).reduce((s,e)=>s+e.v,0)); const co=t=>evAll.some(e=>e.t===t);
    const G=sum('G'), Hk=sum('Hk'), Ts=sum('Ts'), Hg=sum('Hg'), Hd=sum('Hd'); const GM=sum('G',M), HkM=sum('Hk',M), TsM=sum('Ts',M), HgM=sum('Hg',M), HdM=sum('Hd',M);
    const N=dcsR(G+Hk+Ts), Hn=dcsR(Hg+Hd), d=dcsR(Hn-N), z=x=>Math.abs(x)<eps; const coHg=co('Hg'), coHd=co('Hd'); const cOld=old?old.code:''; const ca=!!(mt.ca||(old&&old.ca)); const dat=mt.dat||(old&&old.dat)||'';
    const coSanM=E.some(e=>e.t==='G'||e.t==='Hk'||e.t==='Ts');
    let code='', loai='';
    // 4.5 – loại đơn thời kỳ người bán cá nhân (không có HĐ nào của Cty)
    if (!coHg && !coHd) { if (GM>0 && ca) { code='A0'; loai='Đơn người bán cá nhân – Cty không có HĐ'; } else if (GM>0 && dat && dat<cfg.ngayCty && z(N)) { code='A0'; loai=`Đặt trước ${dcsD(cfg.ngayCty).split('-').reverse().join('/')} đã hủy – không có HĐ`; } else if (GM<=0 && TsM<0 && cOld!=='A3' && (ca || (dat && dat<cfg.ngayCty))) { code='X'; loai='Hoàn/trả của đơn thời kỳ người bán cá nhân'; } }
    if (!code) {
      if (GM>0) { if (!coHg) code = z(N) ? 'B0' : ca ? 'A0' : 'A3';
        else if (z(d) && !Hk && !Ts && !coHd) code='A1'; else if (z(d)) code='B1'; else if (z(N) && Hn>0 && Ts && coHd && san==='Shopee') code='B3'; else if (z(N) && Hn>0) code='B2';
        else if (d<0 && coHd && !Hk && !Ts) code='A6'; else if (!Hk && !Ts) code='A4'; else code='B4'; }
      else if (TsM<0) { const hdTon = cOld==='A6' ? dcsR(Hd-HdM) : 0; if (cOld==='A3') code='R0'; else if (khongGT) code='B4'; else if ((HdM||hdTon) && z(HdM+hdTon-TsM)) code='B1'; else if (!HdM && !hdTon) code='B2'; else code = san==='Shopee' ? 'B3' : 'B4'; }
      else if (HgM) { if (cOld==='A3') code = z(d) ? 'A1' : 'A4'; else { const ngHD=evAll.filter(e=>e.t==='Hg' && e.m===M).map(e=>e.d).sort()[0]||''; code = ngHD>=nguong ? 'C1' : (coHd && z(Hg+Hd)) ? 'C2' : 'C3'; } }
      else if (HdM) { if (['B2','B3','B4','A6'].includes(cOld)) code = z(d) ? 'B1' : cOld; else if (tuC1) code = (coHd && z(Hn)) ? 'C2' : 'C3'; else code='A6'; }
      else if (TTk.length) code = z(d) ? 'A1' : (cOld || 'A4');   // chỉ có HĐ thay thế về tháng trước
      else if (tuC1) code = (coHd && z(Hn)) ? 'C2' : 'C3';   // HĐ cuối tháng trước: tháng này vẫn không thấy trên sàn (HĐ giá trị 0 không có ĐC → C3)
      else return;
    }
    const it={k, san, ma, gh:mt.gh||(old&&old.gh)||(cfg.gianHang[san]||[])[0]||'', dat, ca, vat:dcsR((old?old.vat:0)+(mt.vat||0)), tncn:dcsR((old?old.tncn:0)+(mt.tncn||0)), ev:evAll.map(e=>({t:e.t, v:e.v, m:e.m, d:e.d, so:e.so||''})), code, ky:old ? (tuC1 && !['C3','A4','A6'].includes(code) ? M : old.ky) : M, tt:'', ghi:'', lanTao:(old&&old.lanTao)||C.lan};
    if (khongGT) it.ghi='không xác định giá trị bán'; const nHg=new Set(evAll.filter(e=>e.t==='Hg').map(e=>e.so)).size; if (nHg>1) it.ghi=(it.ghi?it.ghi+' · ':'')+`có ${nHg} HĐ gốc`;
    if (code==='A0' || code==='X') { daLoai.add(k); const G0=dcsR(GM); C.s3.push({m:M, san, gh:it.gh, ma, dat, nQT:(E.find(e=>e.t==='G')||E.find(e=>e.t==='Ts')||{}).d||'', G:G0, Hk:HkM, N:dcsR(GM+HkM+TsM), vat:dcsR(mt.vat||0), tncn:dcsR(mt.tncn||0), code, ly:loai}); if (GM>0) { const r=row(san); r.loai_n++; r.loai_v=dcsR(r.loai_v+GM); } return; }
    // phân bổ ①–⑤ theo từng tháng của các bút toán của đơn
    const S={}; evAll.forEach(e=>{ const v = (e.t==='Hg'||e.t==='Hd') ? e.v : -e.v; S[e.m]=dcsR((S[e.m]||0)+v); });
    const al={}; const nh=dcsNhom(code); const A_=(m,g,v)=>{ if (!v) return; (al[m]=al[m]||{})[g]=dcsR(((al[m]||{})[g]||0)+v); };
    if (nh!=='g45') Object.entries(S).forEach(([m,v])=>A_(m,nh,v)); else { const tong=dcsR(Object.values(S).reduce((s,v)=>s+v,0)); const mL = (tuC1 && old.ky && (code==='A4'||code==='A6')) ? old.ky : M;   /* HĐ cuối tháng trước lệch giá trị (A4/A6) → ④ ở tháng HĐ gốc; trường hợp khác → tháng phát hiện */ if (!z(tong)) A_(mL,'g4',tong); Object.entries(S).forEach(([m,v])=>A_(m,'g5', dcsR(v-(m===mL && !z(tong) ? tong : 0)))); }
    it.al=al;
    const dcs5=(mm, g5, adj, ghi)=>{ const pick=(t)=>evAll.filter(e=>e.t===t); const hgE=pick('Hg').sort((a,b)=>String(a.so).localeCompare(String(b.so),undefined,{numeric:true})), hdE=pick('Hd').sort((a,b)=>(a.d||'').localeCompare(b.d||'')); const sm=(t)=>dcsR(evAll.filter(e=>e.t===t && e.m===mm).reduce((a,e)=>a+e.v,0));
      const o={m:mm, san, ma, gh:it.gh, code, so:(hgE[0]||{}).so||'', nHD:(hgE.map(e=>e.d).filter(Boolean).sort()[0])||'', soDC:(hdE[0]||{}).so||'', nDC:(hdE[0]||{}).d||'', nQT:(pick('G').map(e=>e.d).filter(Boolean).sort()[0])||'', nTr:(pick('Ts').map(e=>e.d).filter(Boolean).sort()[0])||((pick('Hk').map(e=>e.d).filter(Boolean).sort()[0])||''),
        hg:0, hdc:0, sb:0, sht:0, g4:0, dc:0, v:dcsR(g5), adj:adj||'', ghi:ghi||'', lan:C.lan};
      if (adj) o.dc=dcsR(g5); else { o.hg=sm('Hg'); o.hdc=sm('Hd'); o.sb=sm('G'); o.sht=dcsR(sm('Hk')+sm('Ts')); o.g4=dcsR(((al[mm]||{}).g4)||0); }
      (C.s5d=C.s5d||[]).push(o); };
    { const g5=((al[M]||{}).g5)||0; if (Math.abs(g5)>=1-1e-9 || (Math.abs(g5)>=0.005 && Math.abs(g5)<1)) dcs5(M, g5, '', ''); }
    // điều chỉnh tháng cũ (chỉ chuyển giữa ①–⑤) cho khoản treo
    if (old) { const ly = tuC1 ? (code==='C3' ? 'HĐ cuối tháng trước chưa thấy đơn (C3)' : code==='C2' ? 'HĐ cuối tháng trước đã điều chỉnh về 0' : 'HĐ cuối tháng trước đã quyết toán') : cOld;
      if (!tuC1 && pend.has(k) && !DCS_CAN.has(code) && old.ky && old.ky<M) { const oe=old.ev||[]; const sm=t=>oe.filter(e=>e.t===t).reduce((a,e)=>a+e.v,0); const dO=dcsR(sm('Hg')+sm('Hd')-sm('G')-sm('Hk')-sm('Ts')); const ky=old.ky;
        if (cOld==='A3') { dc(san,ky,'A_hd',1,ly); dc(san,ky,'A_chua_n',-1,ly); dc(san,ky,'A_chua_v',-dcsR(sm('G')+sm('Hk')),ly); }
        else if (cOld==='A4'||cOld==='A6') { dc(san,ky,'A_lech_n',-1,ly); dc(san,ky,'A_lech_v',-dO,ly); }
        else if (cOld==='B2') { dc(san,ky,'B_chua_n',-1,ly); dc(san,ky,'B_chua_v',-dO,ly); }
        else if (cOld==='B3'||cOld==='B4') { dc(san,ky,'B_mot_n',-1,ly); dc(san,ky,'B_mot_v',-dO,ly); } }
      const mo=new Set([...Object.keys(old.al||{}), ...Object.keys(al)]); mo.forEach(m=>{ if (m>=M) return; DCS_G.forEach(g=>dc(san, m, g, dcsR(((al[m]||{})[g]||0)-(((old.al||{})[m]||{})[g]||0)), ly));
        const d5=dcsR(((al[m]||{}).g5||0)-(((old.al||{})[m]||{}).g5||0)); if (Math.abs(d5)>=0.005) dcs5(m, d5, TTk.length?'tt':(tuC1?'s5':'s2'), TTk.length ? `HĐ thay thế ${TTk.map(x=>x.soMoi).join(', ')} (thay HĐ ${TTk.map(x=>x.soCu).join(', ')}) – xử lý T${M.slice(5,7)}` : tuC1 ? `HĐ cuối T${m.slice(5,7)} (sheet 5) – sàn quyết toán T${M.slice(5,7)}` : `Đơn tồn ${cOld} (kỳ T${String(old.ky||m).slice(5,7)}) đã xử lý T${M.slice(5,7)}`); }); }
    TTk.forEach(x=>{ const dl=dcsR(x.vMoi-x.vCu); if (x.P<M && Math.abs(dl)>=0.005) { dc(san, x.P, 'Hg', dl, `HĐ thay thế ${x.soMoi} thay HĐ ${x.soCu}`); C._ttD[san+'|'+x.P]=dcsR((C._ttD[san+'|'+x.P]||0)+dl); } });
    if (!old && TTk.length) Object.keys(al).forEach(m=>{ if (m>=M) return; DCS_G.forEach(g=>dc(san, m, g, (al[m]||{})[g]||0, 'HĐ thay thế')); const g5=(al[m]||{}).g5||0; if (Math.abs(g5)>=0.005) dcs5(m, g5, 'tt', `HĐ thay thế ${TTk.map(x=>x.soMoi).join(', ')} (thay HĐ ${TTk.map(x=>x.soCu).join(', ')}) – xử lý T${M.slice(5,7)}`); });
    // tháng M
    const r=row(san); DCS_G.forEach(g=>{ r[g]=dcsR(r[g]+((al[M]||{})[g]||0)); }); r.Hg=dcsR(r.Hg+HgM); r.Hd=dcsR(r.Hd+HdM); r.Sb=dcsR(r.Sb+GM); r.Sht=dcsR(r.Sht+HkM+TsM); if (GM>0) r.ban_n++;
    if (GM>0 && !z(GM+HkM)) { r.A_n++; r.A_v=dcsR(r.A_v+GM+HkM); if (coHg) r.A_hd++; if (code==='A3') { r.A_chua_n++; r.A_chua_v=dcsR(r.A_chua_v+GM+HkM); } if (code==='A4'||code==='A6') { r.A_lech_n++; r.A_lech_v=dcsR(r.A_lech_v+d); } }
    if (HkM<0 || TsM<0) { r.B_n++; r.B_v=dcsR(r.B_v-(HkM+TsM)); if (!coHg && !['B1','B2','B3','B4'].includes(code)) r.B_huy++; if (code==='B1') r.B_du++; if (code==='B2') { r.B_chua_n++; r.B_chua_v=dcsR(r.B_chua_v+d); } if (code==='B3'||code==='B4') { r.B_mot_n++; r.B_mot_v=dcsR(r.B_mot_v+d); } }
    if (san==='Shopee' && GM>0 && !z(GM+HkM)) { C.led[k]=[M, dcsR(GM+HkM)]; const fn=mt.file||'?'; const x=spA[fn]||(spA[fn]={n:0, v:0}); x.n++; x.v=dcsR(x.v+GM+HkM); }
    if (ca && (coHg||coHd) && !C.s4k[k]) { C.s4k[k]=1; const hg=evAll.filter(e=>e.t==='Hg').sort((a,b)=>String(a.so).localeCompare(String(b.so),undefined,{numeric:true}))[0]||{}; C.s4.push({m:M, san, gh:it.gh, ma, dat, nQT:(evAll.find(e=>e.t==='G')||{}).d||'', G:dcsR(G+Hk), so:hg.so||'', nHD:hg.d||'', Hn, vat:it.vat, tncn:it.tncn}); }
    // sheet 5 / sheet 2
    if (tuC1) { if (code==='C3') c1C3++; else if (code==='C2') c1C2++; else c1QT++; }
    if (code==='C1') s5.push(it);
    if (pend.has(k)) { const o=pend.get(k); if (DCS_CAN.has(code)) { Object.assign(o, it, {ky:o.ky, tt:o.tt}); } else { const xE=TTk.length ? TTk.map(x=>({so:x.soMoi, d:x.dMoi, v:x.vMoi})) : E.filter(e=>(e.t==='Hg'||e.t==='Hd') && e.m===M); Object.assign(o, it, {ky:o.ky, code:cOld, codeMoi:code, ev:old.ev, evMoi:it.ev, xl: xE.length ? {so:[...new Set(xE.map(e=>e.so).filter(Boolean))].join(', '), d:xE.map(e=>e.d).filter(Boolean).sort()[0]||'', v:dcsR(xE.reduce((a,e)=>a+e.v,0))} : null});   /* HĐ dùng để xử lý (bổ sung / điều chỉnh / thay thế) lập trong tháng này */   /* đơn tồn đã xử lý: giữ mã và số liệu lúc phát hiện như file chốt, ghi tình trạng */ o.tt=`Đã xử lý T${M.slice(5,7)} – ${TTk.length ? 'xuất HĐ thay thế' : dcsCach(cOld, code)}`; tonXL++; } }
    else if (DCS_CAN.has(code)) { C.s2.push(it); if (!(tuC1 && code==='C3')) moi[code]=(moi[code]||0)+1; }   /* C3 chuyển từ HĐ cuối tháng trước đã báo ở dòng khép HĐ treo */
  });
  C.c1=s5;
  Object.entries(dcCu).forEach(([k,v])=>{ const [san,m,g,ly]=k.split('|'); C.log.push({lan:C.lan, tm:M, san, m, g, v, ly}); });
  // Shopee: chứng minh đã cộng đủ 2 file
  const fl=[...new Set([...Object.keys(src.spFile||{}).map(n=>String(n).split('/').pop()), ...Object.keys(spA)])].sort((a,b)=>(/income/i.test(b)?1:0)-(/income/i.test(a)?1:0) || a.localeCompare(b)); if (fl.length) { const r=C.rows['Shopee|'+M]; const f=fl.map(n=>[n, (spA[n]||{n:0}).n, (spA[n]||{v:0}).v]); const tN=f.reduce((s,x)=>s+x[1],0), tV=dcsR(f.reduce((s,x)=>s+x[2],0));
    C.s7=C.s7.filter(x=>x.m!==M); C.s7.push({m:M, files:f, tN, tV, s1N:r?r.A_n:0, s1V:r?r.A_v:0, ktN:tN-(r?r.A_n:0), ktV:dcsR(tV-(r?r.A_v:0))}); }
  Object.values(C.rows).filter(r=>r.m===M).forEach(r=>{ const z2=C.s2.filter(x=>x.san===r.san && !x.tt && ['B2','B3','B4'].includes(x.code) && x.ky===M).length; r.ghiChu = `${r.A_chua_n} đơn chưa xuất HĐ · ${r.A_lech_n} đơn HĐ lệch · ${z2} đơn hủy/trả chưa ĐC – xem sheet 2`; });
  const so=src.soInfo||{}; nk.push(`${dcsThang(M)} – Nguồn: sổ ${so.dong||0} dòng; bỏ qua ${so.boQua?so.boQua.dong:0} dòng không có số đơn sàn (doanh số ${(so.boQua?so.boQua.ds:0).toLocaleString('vi-VN')} đ)`);
  if (c1Tong) nk.push(`${dcsThang(M)} – Khép HĐ treo: ${c1QT}/${c1Tong} HĐ cuối ${dcsThang(P)} đã quyết toán${c1C3?` · ${c1C3} HĐ vẫn không thấy đơn → sheet 2 mã C3, kỳ ${dcsThang(P)}`:''}${c1C2?` · ${c1C2} HĐ đã điều chỉnh về 0 (C2)`:''}`);
  nk.push(`${dcsThang(M)} – Đơn tồn đã xử lý: ${tonXL}`);
  if (ttM.size) { const L=[...ttM.values()].flat(); nk.push(`${dcsThang(M)} – HĐ thay thế xuất về tháng trước: ${L.length} HĐ / ${ttM.size} đơn, chênh so với HĐ bị thay thế ${dcsR(L.reduce((a,x)=>a+x.vMoi-x.vCu,0)).toLocaleString('vi-VN')} đ`); }
  nk.push(`${dcsThang(M)} – Mới phát sinh cần xử lý: ${Object.keys(moi).length ? Object.entries(moi).sort().map(([c,n])=>c+': '+n).join(', ') : 'không có'}`);
  nk.push(`${dcsThang(M)} – HĐ cuối tháng chờ quyết toán tháng sau (C1): ${s5.length}; loại khỏi bảng chính (cá nhân/hủy trước 21/07/X): ${daLoai.size}`);
}
function dcsCach(cu, moi){ if (cu==='A3') return moi==='R0' ? 'khách trả hàng, không xuất HĐ' : 'xuất HĐ bổ sung'; if (cu==='C3' || cu==='C1') return moi==='C2' ? 'HĐ đã ĐC về 0' : 'đã thấy đơn trên sàn'; if (moi==='B1') return cu==='B2' ? 'đã lập HĐ ĐC' : 'sàn đã ghi hoàn/trả'; if (moi==='C2') return 'HĐ đã ĐC về 0'; if (moi==='A1') return 'HĐ khớp sàn'; return 'chuyển mã '+moi; }

/* ---------- Gom 3 nguồn ---------- */
function dcsGom(so, tts, sps, cfg, thays){ const src={ev:[], meta:{}, loi:[], canh:[], soTong:{}, soInfo:{dong:0, boQua:{dong:0, ds:0}}, spFile:{}, thay:[]};
  (thays||[]).forEach(f=>{ try { const x=dcsDocThay(f.aoa, f.ten, cfg); src.thay.push(...x.ds); src.loi.push(...x.loi); } catch(e){ src.loi.push(e.message); } }); const canhSet=new Set();
  so.forEach(f=>{ try { const x=dcsDocSo(f.aoa, f.ten, cfg); src.ev.push(...x.ev); src.loi.push(...x.loi); src.canh.push(...x.canh); src.soInfo.dong+=x.dong; src.soInfo.boQua.dong+=x.boQua.dong; src.soInfo.boQua.ds+=x.boQua.ds; Object.entries(x.tong).forEach(([m,v])=>{ src.soTong[m]=dcsR((src.soTong[m]||0)+v); }); } catch(e){ src.loi.push(e.message); } });
  const mg=(meta)=>Object.entries(meta).forEach(([k,m])=>{ const o=src.meta[k]; if (!o) src.meta[k]={...m}; else { if (m.dat && (!o.dat || m.dat<o.dat)) o.dat=m.dat; o.ca=o.ca||m.ca; o.vat+=m.vat; o.tncn+=m.tncn; if (!o.gh) o.gh=m.gh; if (!o.file && m.file) o.file=m.file; } });
  tts.forEach(f=>{ try { const x=dcsDocTikTok(f.aoa, f.ten, f.gh, canhSet); src.ev.push(...x.ev); mg(x.meta); } catch(e){ src.loi.push(e.message); } });
  const thay=new Map(); sps.forEach(f=>{ try { const x=dcsDocShopee(f.dt, f.ad, f.ten, f.gh||(cfg.gianHang.Shopee||[])[0]||'', cfg, canhSet); x.keys.forEach(k=>{ if (thay.has(k)) src.loi.push(`Shopee: đơn ${k.slice(7)} có ở cả 2 file ${thay.get(k)} và ${f.ten}`); else thay.set(k, f.ten); }); src.ev.push(...x.ev); mg(x.meta); src.spFile[f.ten]=x.tk; } catch(e){ src.loi.push(e.message); } });
  src.canh.push(...canhSet); return src; }

/* ---------- Đọc trạng thái từ file lũy kế do phần mềm xuất ---------- */
const DCS_SHEET_TT = '_trang_thai';
function dcsDocLuyKe(getAoa, names, cfg){ const nm=names.find(n=>n===DCS_SHEET_TT); if (!nm) return dcsDocLuyKeCu(getAoa, names, cfg||dcsCfg());
  const a=getAoa(nm); const txt=a.map(r=>(r||[]).map(v=>v==null?'':String(v)).join('')).join(''); let C; try { C=JSON.parse(txt); } catch(e){ throw new Error('Sheet “_trang_thai” bị hỏng – không đọc được'); }
  // Tình trạng xử lý người dùng nhập tay ở sheet 2
  const n2=names.find(n=>/^2\./.test(n)); if (n2) { const A=getAoa(n2); let B=null; try { B=dcsBang(A, 1, ['Sàn','Mã đơn hàng','Tình trạng xử lý'], n2); } catch(e){} if (B) { const mp=new Map(); B.rows.forEach(r=>{ const t=String(r[B.c('Tình trạng xử lý')]||'').trim(); if (t && !/^còn tồn/i.test(t)) mp.set(String(r[B.c('Sàn')]).trim()+'|'+dcsMa(r[B.c('Mã đơn hàng')]), t); }); C.s2.forEach(it=>{ if (!it.tt && mp.has(it.k)) it.tt=mp.get(it.k); }); } }
  return C; }

/* ---------- Xuất file lũy kế 9 sheet – định dạng như file chốt: Aptos 10, kẻ khung, tiêu đề tô màu + xuống dòng, dòng Cộng đậm, cột vừa số liệu ---------- */
const DCS_MAU = {xam:'404040', A:'1F4E78', B:'833C0B', C:'375623', cam:'F8CBAD', xanh:'E2EFDA', vang:'FFF2CC', cong:'F2F2F2', do:'C00000', so:'0000FF'};
function dcsStyler(){ const FONT='Aptos', SZ=10; const fonts=[], fills=['<fill><patternFill patternType="none"/></fill>','<fill><patternFill patternType="gray125"/></fill>'], xfs=[]; const fI={}, flI={}, xI={};
  const font=o=>{ const k=[o.b?1:0, o.c||'', o.sz||SZ].join('|'); if (fI[k]==null) { fI[k]=fonts.length; fonts.push(`<font>${o.b?'<b/>':''}<sz val="${o.sz||SZ}"/>${o.c?`<color rgb="FF${o.c}"/>`:''}<name val="${FONT}"/><family val="2"/></font>`); } return fI[k]; };
  const fill=c=>{ if (!c) return 0; if (flI[c]==null) { flI[c]=fills.length; fills.push(`<fill><patternFill patternType="solid"><fgColor rgb="FF${c}"/><bgColor indexed="64"/></patternFill></fill>`); } return flI[c]; };
  const xf=(o={})=>{ const k=JSON.stringify(o); if (xI[k]!=null) return xI[k]; const fo=font(o), fl=fill(o.fill), nf=o.num==='n'?164:o.num==='d'?165:0, bd=o.bd?1:0;
    const al=(o.wrap||o.h||o.v)?`<alignment${o.h?` horizontal="${o.h}"`:''}${o.v?` vertical="${o.v}"`:''}${o.wrap?' wrapText="1"':''}/>`:'';
    xI[k]=xfs.length; xfs.push(`<xf numFmtId="${nf}" fontId="${fo}" fillId="${fl}" borderId="${bd}" xfId="0"${nf?' applyNumberFormat="1"':''}${fo?' applyFont="1"':''}${fl?' applyFill="1"':''}${bd?' applyBorder="1"':''}${al?' applyAlignment="1">'+al+'</xf>':'/>'}`); return xI[k]; };
  xf({});
  const xml=()=>`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="2"><numFmt numFmtId="164" formatCode="#,##0;(#,##0);&quot;-&quot;"/><numFmt numFmtId="165" formatCode="dd/mm/yyyy"/></numFmts><fonts count="${fonts.length}">${fonts.join('')}</fonts><fills count="${fills.length}">${fills.join('')}</fills><borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left style="thin"><color rgb="FFA6A6A6"/></left><right style="thin"><color rgb="FFA6A6A6"/></right><top style="thin"><color rgb="FFA6A6A6"/></top><bottom style="thin"><color rgb="FFA6A6A6"/></bottom><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="${xfs.length}">${xfs.join('')}</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
  return {xf, xml}; }
const dcsCot = j => { let s='', c=j+1; while (c>0) { const m=(c-1)%26; s=String.fromCharCode(65+m)+s; c=Math.floor((c-1)/26); } return s; };
const dcsXE = s => String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'');
/* Một sheet: rows = mảng dòng; ô = giá trị thô hoặc {v, f, s:{kiểu}, d:true (ngày 'YYYY-MM-DD')}. Độ rộng cột tự tính theo các ô có khung (bảng), tiêu đề cột xuống dòng. */
function dcsSheetXml(S, sh){ const st=S.xf; const W=[]; const len=x=>{ if (x==null || x==='') return 0; if (typeof x==='object') { if (x.d) return 10; x=x.v; } if (typeof x==='number') { const t=Math.round(Math.abs(x)).toLocaleString('en-US'); return t.length+(x<0?2:0); } return String(x).length; };
  const hdr=new Set(sh.hdr||[]); const maxW=sh.maxW||{};
  sh.rows.forEach((r,i)=>(r||[]).forEach((x,j)=>{ if (sh.fit && (i<sh.fit[0] || i>sh.fit[1])) return; const s=x&&typeof x==='object'&&!(x instanceof Date)?(x.s||{}):(sh.def||{}); if (!s.bd) return;   /* sh.fit: chỉ canh độ rộng theo bảng chính */ if (hdr.has(i)) { if ((sh.mg||[]).some(m=>m[0]===i && m[1]===j && m[3]>m[1])) return; const t=String(x&&typeof x==='object'?x.v??'':x); const w=Math.max(...t.split(/\s+/).map(q=>q.length)); W[j]=Math.max(W[j]||0, Math.min(Math.max(w+2, Math.ceil(t.length/2)+2), 20)); return; }   /* tiêu đề cột: rộng đủ để xuống tối đa 2–3 dòng */ W[j]=Math.max(W[j]||0, len(x)+2); }));
  const wd=j=>Math.max(6, Math.min(maxW[j]||60, (sh.w&&sh.w[j]) || Math.ceil((W[j]||8)*1.1)));
  const ht={...(sh.ht||{})}; sh.rows.forEach((r,i)=>{ if (ht[i] || hdr.has(i) || !(r||[]).length) return; const c0=(r||[])[0]; const st0=c0&&typeof c0==='object'&&!(c0 instanceof Date)?(c0.s||{}):{}; if (!st0.bd && (r||[]).some(x=>x!=null&&x!=='')) ht[i]=17; });   /* dòng tiêu đề / ghi chú ngoài bảng: đặt cao 17 để không bị che chữ */ hdr.forEach(i=>{ let n=1; (sh.rows[i]||[]).forEach((x,j)=>{ const t=String(x&&typeof x==='object'?x.v??'':x??''); if (!t) return; const span=(sh.mg||[]).find(m=>m[0]===i && m[1]===j); const w=span? [...Array(span[3]-span[1]+1)].reduce((a,_,k)=>a+wd(j+k),0) : wd(j); n=Math.max(n, Math.ceil(t.length*1.05/Math.max(4,w-1))); }); ht[i]=Math.max(ht[i]||0, 14*n+2); });
  const ser=d=>{ const [y,m,dd]=d.split('-').map(Number); return Math.round((Date.UTC(y,m-1,dd)-Date.UTC(1899,11,30))/86400000); };
  const rows=sh.rows.map((r,i)=>{ const cs=(r||[]).map((x,j)=>{ if (x==null || x==='') return ''; const ref=dcsCot(j)+(i+1); let o=(typeof x==='object' && !(x instanceof Date)) ? x : {v:x}; const s=st(o.s||sh.def||{});
      if (o.f) return `<c r="${ref}" s="${s}"><f>${dcsXE(o.f)}</f>${isFinite(+o.v)&&o.v!==''&&o.v!=null?`<v>${+o.v}</v>`:''}</c>`;
      if (o.d) return o.v ? `<c r="${ref}" s="${s}"><v>${ser(o.v)}</v></c>` : `<c r="${ref}" s="${s}"/>`;
      if (o.v==null || o.v==='') return `<c r="${ref}" s="${s}"/>`;
      if (typeof o.v==='number') return isFinite(o.v) ? `<c r="${ref}" s="${s}"><v>${o.v}</v></c>` : '';
      return `<c r="${ref}" s="${s}" t="inlineStr"><is><t xml:space="preserve">${dcsXE(o.v)}</t></is></c>`; }).join('');
    return `<row r="${i+1}"${ht[i]?` ht="${ht[i]}" customHeight="1"`:''}>${cs}</row>`; }).join('');
  const nC=Math.max(1,...sh.rows.map(r=>(r||[]).length)); const cols=`<cols>${[...Array(nC)].map((_,j)=>`<col min="${j+1}" max="${j+1}" width="${wd(j)}" customWidth="1"/>`).join('')}</cols>`;
  const fz=sh.fz?`<sheetViews><sheetView workbookViewId="0"><pane${sh.fz.x?` xSplit="${sh.fz.x}"`:''}${sh.fz.y?` ySplit="${sh.fz.y}"`:''} topLeftCell="${dcsCot(sh.fz.x||0)}${(sh.fz.y||0)+1}" activePane="${sh.fz.x&&sh.fz.y?'bottomRight':sh.fz.y?'bottomLeft':'topRight'}" state="frozen"/></sheetView></sheetViews>`:'<sheetViews><sheetView workbookViewId="0"/></sheetViews>';
  const af=sh.af?`<autoFilter ref="${dcsCot(sh.af[1])}${sh.af[0]+1}:${dcsCot(sh.af[3])}${sh.af[2]+1}"/>`:'';
  const mg=(sh.mg||[]).length?`<mergeCells count="${sh.mg.length}">${sh.mg.map(m=>`<mergeCell ref="${dcsCot(m[1])}${m[0]+1}:${dcsCot(m[3])}${m[2]+1}"/>`).join('')}</mergeCells>`:'';
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">${fz}<sheetFormatPr defaultRowHeight="15"/>${cols}<sheetData>${rows}</sheetData>${af}${mg}</worksheet>`; }

const dcsTongCot=(R,r0,r1,j)=>{ let t=0; for (let i=r0-1;i<r1;i++) { const x=(R[i]||[])[j]; const n=x&&typeof x==='object'?x.v:x; if (typeof n==='number') t+=n; } return dcsR(t); };
function dcsXuat(C, cfg){ const dcsThang = m => m ? 'T'+String(m).slice(5,7) : ''; const bt=t=>String(t??'').replace(/T(\d{2})\/20\d{2}/g,'T$1');   /* file đối chiếu cả năm: tháng chỉ ghi Txx (năm ở tiêu đề) */
  const S=dcsStyler(); const wb=XW.book_new(); const DS=[]; const add=(name, sh, ord)=>DS.push({name, sh, ord});
  const ms=[...new Set(Object.values(C.rows).map(r=>r.m))].sort(); const T0=ms[0]||'', T1=ms[ms.length-1]||''; const sans=(cfg.tienTo||[]).map(x=>x.san);
  const TD={b:true, c:DCS_MAU.A}, GHI={}, DO={c:DCS_MAU.do};
  const H=f=>({b:true, c:'FFFFFF', fill:f||DCS_MAU.A, bd:true, wrap:true, h:'center', v:'center'});
  const SO={num:'n', bd:true, c:DCS_MAU.so}, CT={num:'n', bd:true}, CTb={num:'n', bd:true, b:true, fill:DCS_MAU.cong}, TX={bd:true}, TXb={bd:true, b:true, fill:DCS_MAU.cong}, NG={num:'d', bd:true};
  const v=(x,s)=>({v:x, s}), f=(fm,x,s)=>({f:fm, v:dcsR(x), s:s||CT}), d=x=>({v:x||'', d:true, s:NG});
  const sum=(it,t)=>dcsR((it.ev||[]).filter(e=>e.t===t).reduce((s,e)=>s+e.v,0)); const dt=(it,t)=>((it.ev||[]).filter(e=>e.t===t).map(e=>e.d).sort()[0])||''; const soHD=it=>((it.ev||[]).filter(e=>e.t==='Hg').map(e=>e.so).sort((a,b)=>String(a).localeCompare(String(b),undefined,{numeric:true}))[0])||'';
  // ===== Sheet 1
  { const R=[[v(`ĐỐI CHIẾU HÓA ĐƠN VỚI BÁO CÁO SÀN SHOPEE & TIKTOK – LŨY KẾ ${dcsThang(T0)}–${dcsThang(T1)}/${T1.slice(0,4)}`, TD)], [v(`Số tiền là giá thanh toán GỒM thuế GTGT ${cfg.thueSuat}% (= Tổng tiền trên HĐ). Tháng của sàn = tháng quyết toán (TikTok) / tháng hoàn thành thanh toán (Shopee). Chữ xanh = số liệu nguồn; chữ đen = công thức.`, GHI)],
      [v(`Bảng chỉ gồm đơn của Việt Phước. Đã loại ${C.s3.length.toLocaleString('vi-VN')} đơn thời kỳ người bán cá nhân (sheet 3).`, DO)]];
    const g=['Sàn / Tháng','','A. ĐƠN BÁN THÀNH CÔNG – ĐÃ XUẤT HĐ ĐỦ CHƯA?','','','','','','','B. ĐƠN HỦY / TRẢ – ĐÃ XUẤT HĐ ĐIỀU CHỈNH ĐỦ CHƯA?','','','','','','','','C. DOANH THU THÁNG: HÓA ĐƠN (tháng lập) vs SÀN (tháng quyết toán)','','','','','','','','','','','','','Ghi chú'];
    const L=['Sàn','Tháng','Đơn bán thành công','Giá trị bán (gồm thuế)','Đã xuất HĐ (đơn)','CHƯA xuất HĐ (đơn)','Giá trị CHƯA xuất HĐ','HĐ lệch giá trị (đơn)','Tiền lệch (HĐ − sàn)','Đơn hủy/trả trên sàn','Giá trị hoàn/trả (gồm thuế)','Hủy/giao thất bại trước khi xuất HĐ (không cần ĐC)','Có HĐ – đã ĐC đủ','Có HĐ – CHƯA ĐC (đơn)','Giá trị CHƯA ĐC','ĐC 1 phần – cần đối chiếu SL (đơn)','Tiền chênh ĐC 1 phần','HĐ gốc','HĐ điều chỉnh (giảm)','HĐ – Tổng (gốc + ĐC)','Sàn – Doanh thu bán','Sàn – Hoàn/trả hàng','Sàn – Doanh thu net','Chênh lệch (HĐ − sàn)','① Cty chưa xuất HĐ','② HĐ cuối tháng chờ quyết toán tháng sau','③ HĐ không thấy đơn trên sàn','④ Lệch giá trị HĐ','⑤ Lệch thời điểm (HĐ trước, sàn quyết toán sau)','Kiểm tra (phải = 0)','Ghi chú'];
    const mau=j=> j<2||j===30 ? DCS_MAU.xam : j<9 ? DCS_MAU.A : j<17 ? DCS_MAU.B : DCS_MAU.C;
    R.push(g.map((x,j)=>v(x, H(mau(j))))); R.push(L.map((x,j)=>v(x, H(mau(j))))); const hdr=[3,4];
    const canXL=new Set([5,7,13,15]); const K=['A_n','A_v','A_hd',null,'A_chua_v','A_lech_n','A_lech_v','B_n','B_v','B_huy','B_du','B_chua_n','B_chua_v','B_mot_n','B_mot_v'];
    sans.forEach(san=>{ const rs=ms.map(m=>C.rows[san+'|'+m]).filter(Boolean); if (!rs.length) return; const r0=R.length+1;
      rs.forEach(r=>{ const i=R.length+1; const moi=r.m===T1; const A=x=>x?{...TX, fill:DCS_MAU.vang}:TX; const row=[v(san, A(moi)), v(dcsThang(r.m), A(moi))];
        K.forEach((k,j)=>{ const col=j+2; if (!k) { const x=r.A_n-r.A_hd; row.push(f(`C${i}-E${i}`, x, {...CT, fill:x>0?DCS_MAU.cam:DCS_MAU.xanh})); return; } const x=r[k]; row.push(v(dcsR(x), canXL.has(col) ? {...SO, fill:x>0?DCS_MAU.cam:DCS_MAU.xanh} : SO)); });
        row.push(v(r.Hg,SO), v(r.Hd,SO), f(`R${i}+S${i}`, r.Hg+r.Hd), v(r.Sb,SO), v(r.Sht,SO), f(`U${i}+V${i}`, r.Sb+r.Sht), f(`T${i}-W${i}`, r.Hg+r.Hd-r.Sb-r.Sht), ...DCS_G.map(gg=>v(r[gg],SO)));
        const kt=dcsKT(r); row.push(f(`X${i}-SUM(Y${i}:AC${i})`, kt, {...CT, fill:Math.abs(kt)<0.5?DCS_MAU.xanh:DCS_MAU.cam}), v(r.ghiChu||'', {bd:true, wrap:true, v:'top'})); R.push(row); });
      const r1=R.length; const tot=[v(san, TXb), v('Cộng', TXb)]; for (let j=2;j<30;j++) tot.push({f:`SUM(${dcsCot(j)}${r0}:${dcsCot(j)}${r1})`, v:dcsTongCot(R,r0,r1,j), s:CTb}); tot.push(v('', TXb)); R.push(tot); });
    const fitEnd=R.length-1;
    R.push([]); R.push([v('D. ĐƠN VỪA ĐƯỢC SÀN KHẤU TRỪ THUẾ CHO NGƯỜI BÁN CÁ NHÂN, VỪA ĐƯỢC CTY XUẤT HĐ – '+cfg.quyetDinh, {b:true, c:DCS_MAU.do})]);
    R.push(['Sàn','Tháng','Số đơn','Tổng tiền HĐ Cty (net, gồm thuế)','Thuế GTGT sàn đã khấu trừ (cá nhân)','Thuế TNCN sàn đã khấu trừ (cá nhân)','Trong đó: gian hàng Dép da PN (đơn)'].map(x=>v(x,H()))); hdr.push(R.length-1);
    const gD={}; C.s4.forEach(x=>{ const k=x.san+'|'+x.m; const o=gD[k]||(gD[k]={san:x.san, m:x.m, n:0, hn:0, vat:0, tn:0, dd:0}); o.n++; o.hn+=x.Hn; o.vat+=x.vat; o.tn+=x.tncn; if (/d[eé]p da/i.test(String(x.gh).normalize('NFC'))) o.dd++; });
    sans.forEach(san=>{ const L2=Object.values(gD).filter(o=>o.san===san).sort((a,b)=>a.m.localeCompare(b.m)); if (!L2.length) return; const r0=R.length+1; L2.forEach(o=>R.push([v(o.san,TX), v(dcsThang(o.m),TX), v(o.n,SO), v(dcsR(o.hn),SO), v(dcsR(o.vat),SO), v(dcsR(o.tn),SO), v(o.dd,SO)])); const r1=R.length; R.push([v(san,TXb), v('Cộng',TXb), ...[2,3,4,5,6].map(j=>({f:`SUM(${dcsCot(j)}${r0}:${dcsCot(j)}${r1})`, v:dcsTongCot(R,r0,r1,j), s:CTb}))]); });
    add('1. Tổng hợp theo tháng', {rows:R, hdr, fit:[3, fitEnd], fz:{x:2, y:5}, mg:[[3,0,3,1],[3,2,3,8],[3,9,3,16],[3,17,3,29]], w:{30:42}, maxW:{0:10,1:10}}, 1); }
  // ===== Sheet 2
  { const R=[['STT','Mã','Tình trạng','Sàn','Gian hàng','Mã đơn hàng','Ngày đặt','Ngày quyết toán','Ngày hoàn/trả','Giá trị bán (sàn)','Hoàn/trả (sàn)','Net sàn','Số HĐ gốc','Ngày HĐ','Tổng tiền HĐ','Điều chỉnh','Net HĐ','Chênh (HĐ − sàn)','Hướng xử lý','Kỳ phát hiện','Tình trạng xử lý (cập nhật tháng sau)','Số HĐ xử lý','Ngày HĐ xử lý','Số tiền HĐ xử lý','Ghi chú'].map(x=>v(x,H()))];
    const l2=[...C.s2].sort((a,b)=>(a.ky||'').localeCompare(b.ky||'') || a.code.localeCompare(b.code) || a.san.localeCompare(b.san) || a.ma.localeCompare(b.ma));
    l2.forEach((it,k)=>{ const i=R.length+1; const G=sum(it,'G'), HT=dcsR(sum(it,'Hk')+sum(it,'Ts')), Hg=sum(it,'Hg'), Hd=sum(it,'Hd'); const tt=it.tt || (it.ky && it.ky<C.last && it.lanTao!==C.lan ? 'Còn tồn' : '');
      R.push([v(k+1,TX), v(it.code, {...TX, fill:it.tt?DCS_MAU.xanh:DCS_MAU.cam}), v(DCS_TEN[it.code]||'',TX), v(it.san,TX), v(it.gh||'',TX), v(it.ma,TX), d(it.dat), d(dt(it,'G')), d(dt(it,'Ts')||((it.ev||[]).some(e=>e.t==='Hk')?dt(it,'Hk'):'')), v(G,CT), v(HT,CT), f(`J${i}+K${i}`, G+HT), v(soHD(it),TX), d(dt(it,'Hg')), v(Hg,CT), v(Hd,CT), f(`O${i}+P${i}`, Hg+Hd), f(`Q${i}-L${i}`, Hg+Hd-G-HT), v(it.tt ? '' : (DCS_HUONG[it.code]||''),TX), v(dcsThang(it.ky),TX), v(tt, {...TX, fill:it.tt?DCS_MAU.xanh:tt?DCS_MAU.vang:undefined}), v(it.xl?it.xl.so:'',TX), d(it.xl?it.xl.d:''), it.xl?v(it.xl.v,CT):v('',TX), v(bt(it.ghi||''),TX)]); });
    add('2. Cần xử lý', {rows:R, hdr:[0], fz:{x:6, y:1}, maxW:{2:36, 18:60, 20:46, 21:24}}, 2); }
  // ===== Sheet 3
  { const R=[[v('ĐƠN BÁN CỦA NGƯỜI BÁN CÁ NHÂN (sàn đã khấu trừ thuế) / ĐƠN HỦY TRƯỚC NGÀY CHUYỂN SANG CTY – Cty không xuất HĐ – ĐÃ LOẠI KHỎI SHEET 1', TD)], ['STT','Sàn','Gian hàng','Mã đơn hàng','Ngày đặt','Ngày quyết toán','Giá trị bán (gồm thuế)','Hoàn trong kỳ','Net sàn','GTGT sàn KT','TNCN sàn KT','Lý do loại'].map(x=>v(x,H()))];
    C.s3.forEach((x,i)=>R.push([v(i+1,TX), v(x.san,TX), v(x.gh||'',TX), v(x.ma,TX), d(x.dat), d(x.nQT), v(x.G,CT), v(x.Hk,CT), v(x.N,CT), v(x.vat,CT), v(x.tncn,CT), v(bt(x.ly||''),TX)]));
    add('6. Đơn người bán cá nhân', {rows:R, hdr:[1], fz:{y:2}, maxW:{11:40}}, 6); }
  // ===== Sheet 4
  { const R=[[v('ĐƠN SÀN ĐÃ KHẤU TRỪ THUẾ CHO NGƯỜI BÁN CÁ NHÂN NHƯNG CTY CŨNG ĐÃ XUẤT HĐ – '+cfg.quyetDinh, TD)], ['STT','Sàn','Gian hàng','Mã đơn hàng','Ngày đặt','Ngày quyết toán','Giá trị bán (sàn)','Số HĐ','Ngày HĐ','Net HĐ Cty','GTGT sàn KT','TNCN sàn KT','Tình trạng'].map(x=>v(x,H()))];
    C.s4.forEach((x,i)=>R.push([v(i+1,TX), v(x.san,TX), v(x.gh||'',TX), v(x.ma,TX), d(x.dat), d(x.nQT), v(x.G,CT), v(x.so||'',TX), d(x.nHD), v(x.Hn,CT), v(x.vat,CT), v(x.tncn,CT), v('Không điều chỉnh HĐ (quyết định 03/12/2026)'+(/d[eé]p da/i.test(String(x.gh).normalize('NFC'))?' – cập nhật thông tin thuế gian hàng sang MST '+cfg.mstCty:''),TX)]));
    add('7. Trùng khấu trừ cá nhân', {rows:R, hdr:[1], fz:{y:2}, maxW:{12:50}}, 7); }
  // ===== Sheet 5
  { const T2=dcsTSau(T1||'2026-01'); const R=[[v(`HÓA ĐƠN CUỐI ${dcsThang(T1)} CHƯA CÓ TRONG BÁO CÁO QUYẾT TOÁN ${dcsThang(T1)} – đối chiếu lại khi có báo cáo sàn ${dcsThang(T2)}`, TD)], ['STT','Sàn','Mã đơn hàng','Số HĐ','Ngày HĐ','Tổng tiền HĐ','Điều chỉnh','Net HĐ','Tình trạng (cập nhật tháng sau)'].map(x=>v(x,H()))];
    (C.c1||[]).forEach((it,k)=>{ const i=R.length+1; const Hg=sum(it,'Hg'), Hd=sum(it,'Hd'); R.push([v(k+1,TX), v(it.san,TX), v(it.ma,TX), v(soHD(it),TX), d(dt(it,'Hg')), v(Hg,CT), v(Hd,CT), f(`F${i}+G${i}`, Hg+Hd), v('',TX)]); });
    add(`3. HĐ T${T1.slice(5,7)} chờ đối chiếu T${T2.slice(5,7)}`, {rows:R, hdr:[1], fz:{y:2}, w:{8:30}}, 3); }
  // ===== Sheet 4 – Chi tiết ⑤ lệch thời điểm (đặc tả mục 8.1): giữ nguyên dòng cũ của file lũy kế, thêm dòng tháng mới + dòng điều chỉnh tháng cũ
  { const c5=C.s5c; const nam=(C.last||'2026').slice(0,4); const Kc=c5?c5.hdr.map(dcsKey5):[]; const ordS=sn=>{ const i=sans.indexOf(sn); return i<0?99:i; };
    const cu=(c5?c5.rows:[]).map((r,i)=>{ const o={_cu:true, _i:i}; Kc.forEach((k,j)=>{ if (k && o[k]==null) o[k]=r[j]; }); o._m=dcsThangDoc(o.m, nam); o._v=dcsV5(r,Kc); o._san=String(o.san??'').trim(); o._ma=dcsMa(o.ma); return o; });
    const moi=(C.s5d||[]).map(x=>({...x, _m:x.m, _v:x.v, _san:x.san, _ma:x.ma}));
    const thOf={}; [...cu, ...moi].forEach(o=>{ const k=o._san+'|'+o._ma; (thOf[k]=thOf[k]||new Set()).add(o._m); }); const du=o=>[...(thOf[o._san+'|'+o._ma]||[])].filter(m=>m!==o._m).sort();
    const loai=o=>{ if (o.adj==='s5') return 'HĐ lập trước – sàn quyết toán tháng sau'; if (o.adj==='s2') return 'Đơn tồn đã xử lý – chuyển sang ⑤'; if (o.adj==='tt') return 'HĐ thay thế – điều chỉnh tháng gốc'; const hd0=Math.abs((o.hg||0)+(o.hdc||0))<1, s0=Math.abs((o.sb||0)+(o.sht||0))<1;   /* hd = cột 13 + 14; sàn = cột 15 + 16 */
      if (s0 && o.hg) return 'HĐ lập trước – sàn quyết toán tháng sau'; if (s0 && o.hdc) return 'HĐ điều chỉnh – sàn hoàn/trả tháng khác'; if (hd0 && o.sb) return du(o).some(m=>m>o._m) ? 'Sàn quyết toán trước – HĐ lập tháng sau' : 'Sàn quyết toán – HĐ đã lập tháng trước'; if (hd0 && o.sht) return 'Sàn hoàn/trả – HĐ điều chỉnh tháng khác'; return 'HĐ và sàn cùng tháng – một phần thuộc tháng khác'; };
    moi.forEach(o=>{ o.loai=loai(o); o.du=du(o).map(dcsThang).join(', '); });
    moi.sort((a,b)=>a._m.localeCompare(b._m)||ordS(a._san)-ordS(b._san)||String(a.loai).localeCompare(String(b.loai))||String(a.nHD).localeCompare(String(b.nHD))||String(a.nQT).localeCompare(String(b.nQT))); moi.forEach((o,i)=>{ o._i=1e7+i; });
    const all=[...cu, ...moi].sort((a,b)=>a._m.localeCompare(b._m)||ordS(a._san)-ordS(b._san)||a._i-b._i);
    const R=[[v('CHI TIẾT ⑤ LỆCH THỜI ĐIỂM – mỗi dòng là 1 đơn × 1 tháng có ⑤ ≠ 0; mỗi đơn cộng các tháng = 0', TD)], [v(`Tổng cột “⑤ của đơn trong tháng” theo Sàn × Tháng = cột ⑤ sheet 1. Các dòng cũ giữ nguyên từ file lũy kế; lần cập nhật này thêm ${moi.length.toLocaleString('vi-VN')} dòng.`, GHI)], DCS_C5.map(x=>v(x[1],H()))]; const h0=R.length-1;
    const NG5=new Set(['nHD','nDC','nQT','nTr']), SO5=new Set(['hg','hdc','sb','sht','g4','dc']);
    all.forEach(o=>{ const i=R.length+1; R.push(DCS_C5.map(([k])=>{ const x=o[k];
      if (k==='m') return v(o._cu && /^T\d{1,2}$/.test(String(x??'').trim()) ? String(x).trim() : dcsThang(o._m), TX);
      if (NG5.has(k)) return d(dcsD(x)); if (k==='v') return f(`M${i}+N${i}-O${i}-P${i}-Q${i}+R${i}`, o._v); if (SO5.has(k)) return v(dcsR(dcsSo(x)), CT);
      if (k==='ma' || k==='so' || k==='soDC') return v(k==='ma'?o._ma:(x==null?'':String(x)), TX); return v(x==null?'':x, TX); })); });
    const r0=h0+2, r1=R.length; const tot=DCS_C5.map(([k],j)=> j===0 ? v('Cộng (SUBTOTAL – đổi theo bộ lọc)', TXb) : (j>=12 && j<=18) ? {f:`SUBTOTAL(9,${dcsCot(j)}${r0}:${dcsCot(j)}${r1})`, v:dcsTongCot(R,r0,r1,j), s:CTb} : v('', TXb)); R.push(tot);
    add('4. Chi tiết ⑤ lệch thời điểm', {rows:R, hdr:[h0], fz:{x:4, y:h0+1}, af:[h0, 0, r1-1, DCS_C5.length-1], maxW:{5:44, 20:50}}, 4); }
  // ===== Sheet 7
  { const fl=[...new Set(C.s7.flatMap(x=>x.files.map(f=>f[0])))]; const R=[[v('SHOPEE – MỖI THÁNG 2 FILE (Income.xlsx + Shopee.xlsx) → ĐÃ CỘNG CẢ 2 FILE', TD)], [v('Đơn bán thành công (giá trị bán sau hoàn trong kỳ), đã loại đơn người bán cá nhân như sheet 1. Tháng = tháng hoàn thành thanh toán.', GHI)], [],
      ['Tháng', ...fl.flatMap(n=>[n+' – Đơn bán thành công', n+' – Giá trị bán']), 'Cộng 2 file – Đơn','Cộng 2 file – Giá trị bán','Sheet 1 – Đơn bán thành công','Sheet 1 – Giá trị bán','Kiểm tra đơn (= 0)','Kiểm tra giá trị (= 0)'].map(x=>v(x,H()))];
    const s7r=[...C.s7].sort((a,b)=>a.m.localeCompare(b.m)); const nf=fl.length; const r0=R.length+1;
    s7r.forEach(x=>{ const i=R.length+1; const cols=fl.flatMap(n=>{ const ff=x.files.find(q=>q[0]===n); return ff?[ff[1],ff[2]]:[0,0]; }); const cN=[...Array(nf)].map((_,k)=>dcsCot(1+2*k)+i).join('+'), cV=[...Array(nf)].map((_,k)=>dcsCot(2+2*k)+i).join('+'); const jT=1+2*nf;
      R.push([v(dcsThang(x.m),TX), ...cols.map(q=>v(q,SO)), f(cN||'0', x.tN), f(cV||'0', x.tV), v(x.s1N,SO), v(x.s1V,SO), f(`${dcsCot(jT)}${i}-${dcsCot(jT+2)}${i}`, x.ktN, {...CT, fill:x.ktN?DCS_MAU.cam:DCS_MAU.xanh}), f(`${dcsCot(jT+1)}${i}-${dcsCot(jT+3)}${i}`, x.ktV, {...CT, fill:Math.abs(x.ktV)>=0.5?DCS_MAU.cam:DCS_MAU.xanh})]); });
    if (s7r.length) { const r1=R.length; const n=R[R.length-1].length; R.push([v('Cộng',TXb), ...[...Array(n-1)].map((_,k)=>({f:`SUM(${dcsCot(k+1)}${r0}:${dcsCot(k+1)}${r1})`, v:dcsTongCot(R,r0,r1,k+1), s:CTb}))]); }
    add('5. Shopee cộng 2 file', {rows:R, hdr:[3]}, 5); }
  // ===== Sheet 8 (ẩn)
  { const R=[['Mã đơn hàng','Tháng quyết toán','Giá trị bán sau hoàn trong kỳ (gồm thuế)'].map(x=>v(x,{b:true}))]; Object.entries(C.led).sort().forEach(([k,x])=>R.push([k.slice(7), +String(x[0]).slice(5,7)||x[0], v(x[1],{num:'n'})])); add('Đơn Shopee đã bán (ẩn)', {rows:R, hidden:true, w:{0:20,1:14,2:20}}, 8); }
  // trạng thái cuốn chiếu (ẩn)
  { const js=JSON.stringify(C); const R=[]; for (let i=0;i<js.length;i+=30000) R.push([js.slice(i,i+30000)]); add(DCS_SHEET_TT, {rows:R, hidden:true, w:{0:20}}, 9); }
  DS.sort((a,b)=>a.ord-b.ord).forEach(x=>XW.book_append_sheet(wb, {_xml:dcsSheetXml(S, x.sh), _hidden:!!x.sh.hidden}, x.name));
  wb._styles=S.xml();
  return {wb, ten:`Đối chiếu hóa đơn với sàn Shopee TikTok T${T0.slice(5,7)}–T${T1.slice(5,7)} ${T1.slice(0,4)}.xlsx`}; }

/* ---------- Đọc file lũy kế bản cũ (file chốt do script Python tạo, không có sheet _trang_thai) ----------
   Đọc theo TÊN cột như đặc tả: sheet 1 (bảng tổng hợp), 2 (cần xử lý), 3, 4, 5 (HĐ chờ quyết toán), 8 (sổ đơn Shopee đã bán). */
function dcsThangDoc(v, nam){ if (v==null || v==='') return ''; if (typeof v==='number' && v>=1 && v<=12 && Number.isInteger(v)) return `${nam}-${String(v).padStart(2,'0')}`; const d=dcsD(v); if (d) return d.slice(0,7); const t=String(v).trim(); let m;
  if ((m=t.match(/(\d{1,2})\s*[\/.-]\s*(20\d{2})/))) return `${m[2]}-${m[1].padStart(2,'0')}`;
  if ((m=t.match(/(20\d{2})\s*[\/.-]\s*(\d{1,2})/))) return `${m[1]}-${m[2].padStart(2,'0')}`;
  if ((m=t.match(/^(?:T|th[áa]ng)\s*(\d{1,2})$/i))) return `${nam}-${m[1].padStart(2,'0')}`; return ''; }
function dcsDocLuyKeCu(getAoa, names, cfg){ const C=dcsTrangThaiMoi(); C.cu=true; const TEN={1:/tổng hợp theo tháng/i, 2:/cần xử lý/i, 3:/người bán cá nhân/i, 4:/trùng khấu trừ/i, 5:/chờ đối chiếu/i, 7:/shopee cộng/i, 8:/đơn shopee đã bán/i};
  const sh=k=>names.find(n=>TEN[k].test(String(n).normalize('NFC')));
  const n5d=names.find(n=>/lệch thời điểm/i.test(String(n).normalize('NFC'))); if (n5d) C.s5c=dcsDocKhoi(getAoa(n5d));
  const n1=sh(1); if (!n1) throw new Error('File lũy kế: không thấy sheet “1. Tổng hợp theo tháng”. Lần đầu có thể bỏ trống ô ① và nạp dữ liệu từ T07.');
  const A=getAoa(n1); let nam=''; for (let i=0;i<8 && !nam;i++) { const m=String((A[i]||[]).join(' ')).match(/20\d{2}/); if (m) nam=m[0]; } nam=nam||'2026';
  // dòng tiêu đề chính = dòng có “①”; ghép chữ của 2 dòng phía trên (ô gộp kéo sang phải) để hiểu nhóm cột
  const hi=A.findIndex(r=>(r||[]).some(c=>/^\s*①/.test(String(c)) && String(c).length<60) && (r||[]).some(c=>/^\s*②/.test(String(c)))); if (hi<0) throw new Error(`${n1}: không thấy dòng tiêu đề có cột ①`);
  const W=Math.max(...A.slice(Math.max(0,hi-1),hi+1).map(r=>(r||[]).length)); const lab=Array(W).fill(''); const L1=Array(W).fill('');
  { let last=''; for (let j=0;j<W;j++) { const v=String((A[hi-1]||[])[j]??'').trim(); if (v) last=v; lab[j]=last; } } for (let j=0;j<W;j++) { L1[j]=dcsKD0((A[hi]||[])[j]); lab[j]=dcsKD0(lab[j]+' '+((A[hi]||[])[j]??'')); }
  const L=lab; const tim=(...kw)=>{ const k=kw.map(dcsKD0); let j=L1.findIndex(x=>k.every(w=>x.includes(w))); if (j<0) j=L.findIndex(x=>k.every(w=>x.includes(w))); return j; };
  const col={san:tim('san'), m:tim('thang'), Hg:tim('hd goc'), Hd:tim('hd dieu chinh'), Sb:tim('doanh thu ban'), Sht:tim('hoan'), g1:tim('①'), g2:tim('②'), g3:tim('③'), g4:tim('④'), g5:tim('⑤')};
  if (col.Sht>=0 && L[col.Sht].includes('gia tri hoan')) { const j=L.findIndex((x,i)=>i>col.Sb && x.includes('hoan')); if (j>=0) col.Sht=j; }
  if (col.Sb<0) { col.Sb=L.findIndex(x=>x.includes('san') && x.includes('ban') && !x.includes('don')); }
  const thieu=Object.entries(col).filter(([k,v])=>v<0).map(([k])=>({san:'Sàn',m:'Tháng',Hg:'HĐ gốc',Hd:'HĐ điều chỉnh',Sb:'Sàn – doanh thu bán',Sht:'Sàn – hoàn/trả',g1:'①',g2:'②',g3:'③',g4:'④',g5:'⑤'}[k]));
  if (thieu.length) throw new Error(`${n1}: không nhận ra cột ${thieu.join(', ')} – gửi file cho Claude để chỉnh cách đọc`);
  const AB={A_n:['don ban thanh cong'], A_v:['gia tri ban'], A_hd:['da xuat hd'], A_chua_n:['chua xuat hd (don)'], A_chua_v:['gia tri chua xuat'], A_lech_n:['hd lech gia tri'], A_lech_v:['tien lech'], B_n:['don huy/tra'], B_v:['gia tri hoan'], B_huy:['truoc khi xuat hd'], B_du:['da dc du'], B_chua_n:['chua dc (don)'], B_chua_v:['gia tri chua dc'], B_mot_n:['dc 1 phan'], B_mot_v:['tien chenh']};
  Object.entries(AB).forEach(([k,kw])=>{ col[k]=tim(...kw); });
  let san='', dung=false, co=0;
  A.slice(hi+1).forEach(r=>{ r=r||[]; if (dung) return; if (!r.some(v=>v!=null && v!=='')) { if (co) dung=true; return; } const s0=String(r[col.san]??'').trim(); if (/^c[oộ]ng|^t[oổ]ng/i.test(s0) || /c[oộ]ng/i.test(String(r[0]??''))) return; if (s0) san=s0; const sn=(cfg.tienTo||[]).map(x=>x.san).find(x=>dcsKD0(x)===dcsKD0(san)); if (!sn) return;
    const m=dcsThangDoc(r[col.m], nam); if (!m) return; co++; const o=dcsHangMoi(sn, m); const sf=v=>(typeof v==='string' && v.trim().startsWith('=')) ? null : dcsSo(v); Object.keys(col).forEach(k=>{ if (k==='san'||k==='m'||col[k]<0) return; const x=sf(r[col[k]]); o[k]=dcsR(x==null?0:x); }); if (col.A_chua_n>=0 && (r[col.A_chua_n]==='' || r[col.A_chua_n]==null || sf(r[col.A_chua_n])==null)) o.A_chua_n=Math.max(0,o.A_n-o.A_hd); C.rows[sn+'|'+m]=o; });
  const ms=[...new Set(Object.values(C.rows).map(r=>r.m))].sort(); if (!ms.length) throw new Error(`${n1}: không đọc được dòng tháng nào`); C.last=ms[ms.length-1];
  const sanCua=v=>(cfg.tienTo||[]).map(x=>x.san).find(x=>dcsKD0(x)===dcsKD0(v))||String(v||'').trim();
  // sheet 2 – đơn cần xử lý (dựng lại bút toán theo ngày)
  const n2=sh(2); if (n2) { const B=dcsBang(getAoa(n2), 1, ['Mã','Sàn','Mã đơn hàng'], n2); const c=B.c; const g=n=>c(n);
    B.rows.forEach(r=>{ const code=String(r[g('Mã')]??'').trim().toUpperCase(); const ma=dcsMa(r[g('Mã đơn hàng')]); if (!code || !ma) return; const sn=sanCua(r[g('Sàn')]);
      const ky=dcsThangDoc(r[g('Kỳ phát hiện')], nam) || C.last; const nQT=dcsD(r[g('Ngày quyết toán')]), nTr=dcsD(r[g('Ngày hoàn/trả')]), nHD=dcsD(r[g('Ngày HĐ')]);
      const G=dcsSo(r[g('Giá trị bán (sàn)')]), HT=dcsSo(r[g('Hoàn/trả (sàn)')]), Hg=dcsSo(r[g('Tổng tiền HĐ')]), Hd=dcsSo(r[g('Điều chỉnh')]); const ev=[];
      const mQT=nQT?nQT.slice(0,7):ky, mHD=nHD?nHD.slice(0,7):ky;
      if (G) ev.push({t:'G', v:dcsR(G), m:mQT, d:nQT}); if (HT) { const mt=nTr?nTr.slice(0,7):mQT; ev.push({t: (nTr && mt!==mQT) || !G ? 'Ts' : 'Hk', v:dcsR(HT), m:mt, d:nTr||nQT}); }
      if (Hg) ev.push({t:'Hg', v:dcsR(Hg), m:mHD, d:nHD, so:String(r[g('Số HĐ gốc')]??'')}); if (Hd) ev.push({t:'Hd', v:dcsR(Hd), m:mHD, d:nHD});
      const it={k:sn+'|'+ma, san:sn, ma, gh:String(r[g('Gian hàng')]??'').trim(), dat:dcsD(r[g('Ngày đặt')]), ca:false, vat:0, tncn:0, ev, code, ky, tt:String(r[g('Tình trạng xử lý')]??'').trim().replace(/^còn tồn.*$/i,''), ghi:''}; it.al=dcsPhanBoCu(it); C.s2.push(it); }); }
  // sheet 5 – HĐ cuối tháng chờ quyết toán
  const n5=sh(5); if (n5) { const B=dcsBang(getAoa(n5), 1, ['Sàn','Mã đơn hàng','Ngày HĐ'], n5); const c=B.c;
    B.rows.forEach(r=>{ const ma=dcsMa(r[c('Mã đơn hàng')]); if (!ma) return; const sn=sanCua(r[c('Sàn')]); const nHD=dcsD(r[c('Ngày HĐ')]); const m=nHD?nHD.slice(0,7):C.last; const Hg=dcsSo(r[c('Tổng tiền HĐ')]), Hd=c('Điều chỉnh')>=0?dcsSo(r[c('Điều chỉnh')]):0;
      const ev=[]; const soH=String(r[c('Số HĐ')]??''); if (Hg || soH) ev.push({t:'Hg', v:dcsR(Hg), m, d:nHD, so:soH}); if (Hd) ev.push({t:'Hd', v:dcsR(Hd), m, d:nHD}); const it={k:sn+'|'+ma, san:sn, ma, gh:'', dat:'', ca:false, vat:0, tncn:0, ev, code:'C1', ky:m, tt:'', ghi:''}; it.al=dcsPhanBoCu(it); C.c1.push(it); }); }
  // sheet 8 – sổ đơn Shopee đã bán
  const n8=sh(8); if (n8) { const B=dcsBang(getAoa(n8), 1, ['Mã đơn hàng'], n8); const c=B.c; const jT=c('Tháng quyết toán'), jV=B.c('Giá trị bán sau hoàn trong kỳ')>=0?B.c('Giá trị bán sau hoàn trong kỳ'):-1;
    B.rows.forEach(r=>{ const ma=dcsMa(r[c('Mã đơn hàng')]); if (!ma) return; C.led['Shopee|'+ma]=[dcsThangDoc(r[jT], nam)||'', dcsR(jV>=0?dcsSo(r[jV]):0)]; }); }
  // sheet 7 – Shopee cộng 2 file (các tháng đã chốt)
  const n7=sh(7); if (n7) { try { const A7=getAoa(n7); const h=A7.findIndex(r=>(r||[]).some(c=>dcsN(c)==='tháng')); if (h>=0) { const H=A7[h].map(x=>String(x??'')); const fs=[]; H.forEach((x,j)=>{ const m=x.match(/^(.+?)\s*–\s*Đơn/); if (m && !/^(cộng|sheet)/i.test(m[1].trim())) fs.push({n:m[1].trim(), jn:j, jv:j+1}); }); const jT=H.findIndex(x=>/^cộng 2 file – đơn/i.test(x)), jS=H.findIndex(x=>/^sheet 1 – đơn/i.test(x));
      A7.slice(h+1).forEach(r=>{ const m=dcsThangDoc((r||[])[0], nam); if (!m) return; const f=fs.map(x=>[x.n, dcsSo(r[x.jn]), dcsSo(r[x.jv])]); const tN=f.reduce((a,x)=>a+x[1],0), tV=f.reduce((a,x)=>a+x[2],0); const s1N=jS>=0?dcsSo(r[jS]):tN, s1V=jS>=0?dcsSo(r[jS+1]):tV; C.s7.push({m, files:f, tN, tV:dcsR(tV), s1N, s1V, ktN:tN-s1N, ktV:dcsR(tV-s1V)}); }); } } catch(e){} }
  // sheet 3, 4 – giữ để file mới đủ lũy kế
  const n3=sh(3); if (n3) { try { const B=dcsBang(getAoa(n3), 1, ['Sàn','Mã đơn hàng'], n3); const c=B.c; B.rows.forEach(r=>{ const ma=dcsMa(r[c('Mã đơn hàng')]); if (!ma) return; const nQT=dcsD(r[c('Ngày quyết toán')]); C.s3.push({m:nQT?nQT.slice(0,7):'', san:sanCua(r[c('Sàn')]), gh:String(r[c('Gian hàng')]??''), ma, dat:dcsD(r[c('Ngày đặt')]), nQT, G:dcsSo(r[c('Giá trị bán')]), Hk:dcsSo(r[c('Hoàn trong kỳ')]), N:dcsSo(r[c('Net sàn')]), vat:dcsSo(r[c('GTGT sàn KT')]), tncn:dcsSo(r[c('TNCN sàn KT')]), code:'A0', ly:'Từ file chốt cũ'}); }); } catch(e){} }
  const n4=sh(4); if (n4) { try { const B=dcsBang(getAoa(n4), 1, ['Sàn','Mã đơn hàng'], n4); const c=B.c; B.rows.forEach(r=>{ const ma=dcsMa(r[c('Mã đơn hàng')]); if (!ma) return; const sn=sanCua(r[c('Sàn')]); const nQT=dcsD(r[c('Ngày quyết toán')]); C.s4k[sn+'|'+ma]=1; C.s4.push({m:nQT?nQT.slice(0,7):'', san:sn, gh:String(r[c('Gian hàng')]??''), ma, dat:dcsD(r[c('Ngày đặt')]), nQT, G:dcsSo(r[c('Giá trị bán')]), so:String(r[c('Số HĐ')]??''), nHD:dcsD(r[c('Ngày HĐ')]), Hn:dcsSo(r[c('Net HĐ Cty')]), vat:dcsSo(r[c('GTGT sàn KT')]), tncn:dcsSo(r[c('TNCN sàn KT')])}); }); } catch(e){} }
  C.nk.push({lan:0, luc:new Date().toISOString(), thang:ms, dong:[`Đọc file chốt cũ: ${ms.length} dòng tháng (${dcsThang(ms[0])}–${dcsThang(C.last)}), ${C.s2.length} đơn sheet 2 (${C.s2.filter(x=>!x.tt).length} chưa xử lý), ${C.c1.length} HĐ chờ quyết toán, ${Object.keys(C.led).length} đơn Shopee đã bán`]});
  return C; }
/* Khối bảng thô (chi tiết ⑤ các tháng đã chốt): dòng tiêu đề = dòng đầu có “Mã đơn hàng”; giữ nguyên các dòng dữ liệu (bỏ dòng trống, dòng Cộng) */
function dcsDocKhoi(A){ const h=A.findIndex(r=>(r||[]).some(c=>dcsN(c)==='mã đơn hàng')); if (h<0) return null; const hdr=A[h].map(x=>String(x??'').trim()); let n=hdr.length; while (n && !hdr[n-1]) n--;
  const rows=A.slice(h+1).filter(r=>(r||[]).some(v=>v!=null && v!=='') && !/^(c[oộ]ng|t[oổ]ng)/i.test(String((r||[])[0]??'').trim()) && !/^(c[oộ]ng|t[oổ]ng)/i.test(String((r||[])[1]??'').trim())).map(r=>hdr.slice(0,n).map((_,j)=>(r||[])[j]??''));
  return {tieuDe:A.slice(0,h).map(r=>(r||[]).map(x=>x??'')), hdr:hdr.slice(0,n), rows}; }
const DCS_C5 = [['m','Tháng'],['san','Sàn'],['gh','Gian hàng'],['ma','Mã đơn hàng'],['code','Mã phân loại'],['loai','Loại lệch thời điểm'],['so','Số HĐ gốc'],['nHD','Ngày HĐ gốc'],['soDC','Số HĐ ĐC'],['nDC','Ngày HĐ ĐC'],['nQT','Ngày quyết toán sàn'],['nTr','Ngày hoàn/trả sàn'],
  ['hg','HĐ gốc trong tháng'],['hdc','HĐ điều chỉnh trong tháng'],['sb','Sàn bán trong tháng'],['sht','Sàn hoàn/trả trong tháng'],['g4','Trừ phần đã ghi ở ④'],['dc','Điều chỉnh khi cập nhật'],['v','⑤ của đơn trong tháng'],['du','Tháng đối ứng'],['ghi','Ghi chú']];
function dcsKey5(h){ const k=dcsKD0(h); if (!k) return ''; const ex=DCS_C5.find(x=>dcsKD0(x[1])===k); if (ex) return ex[0];
  const raw=String(h).normalize('NFC'); if (k==='stt' || k==='#') return 'stt'; if (/⑤/.test(raw)) return 'v'; if (/④/.test(raw)) return 'g4'; if (k==='thang' || k==='ky') return 'm'; if (k==='san') return 'san'; if (k.includes('gian hang')) return 'gh'; if (k.includes('ma don')) return 'ma'; if (k==='ma' || k.includes('phan loai')) return 'code'; if (k.includes('loai lech')) return 'loai';
  if (k.includes('doi ung')) return 'du'; if (k.includes('dieu chinh khi')) return 'dc'; if (/ghi chu|dien giai|ly do/.test(k)) return 'ghi'; return ''; }
/* ⑤ của một dòng cũ: lấy cột ⑤; ô công thức chưa có giá trị thì tính lại từ các cột 13–18 */
function dcsV5(r, K){ const j=K.indexOf('v'); const x=j>=0?r[j]:''; if (x!=='' && x!=null && !(typeof x==='string' && x.trim().startsWith('='))) return dcsSo(x); const g=k=>{ const i=K.indexOf(k); return i>=0?dcsSo(r[i]):0; }; return dcsR(g('hg')+g('hdc')-g('sb')-g('sht')-g('g4')+g('dc')); }
/* Kiểm tra chi tiết ⑤: cộng theo Sàn × Tháng (dòng cũ của file lũy kế + dòng phần mềm thêm) phải bằng cột ⑤ sheet 1 */
function dcsKT5(C, thang){ const out=[]; const c5=C.s5c; const nam=(C.last||'2026').slice(0,4); const tg={};
  if (c5) { const K=c5.hdr.map(dcsKey5), jM=K.indexOf('m'), jS=K.indexOf('san'), jV=K.indexOf('v'); if (jM<0||jS<0||jV<0) { out.push('Chi tiết ⑤ lệch thời điểm (file lũy kế): không nhận ra cột Tháng / Sàn / ⑤ – gửi file cho Claude để chỉnh'); return out; }
    c5.rows.forEach(r=>{ const k=String(r[jS]).trim()+'|'+dcsThangDoc(r[jM], nam); tg[k]=dcsR((tg[k]||0)+dcsV5(r, K)); }); }
  (C.s5d||[]).forEach(x=>{ const k=x.san+'|'+x.m; tg[k]=dcsR((tg[k]||0)+x.v); });
  const ms=new Set(thang||[]); Object.values(C.rows).forEach(r=>{ if (!c5 && !ms.has(r.m)) return;   /* file cũ không có chi tiết ⑤: chỉ kiểm tra tháng vừa chạy */ const t=tg[r.san+'|'+r.m]||0; if (Math.abs(t-r.g5)>=0.5) out.push(`Chi tiết ⑤ ${r.san} T${r.m.slice(5,7)}: cộng chi tiết ${t.toLocaleString('vi-VN')} ≠ ⑤ sheet 1 ${r.g5.toLocaleString('vi-VN')} (lệch ${dcsR(t-r.g5).toLocaleString('vi-VN')})`); });
  return out; }
function dcsCanh5(C){ const c5=C.s5c; const t={}; if (c5) { const K=c5.hdr.map(dcsKey5), jS=K.indexOf('san'), jMa=K.indexOf('ma'); if (jS>=0 && jMa>=0) c5.rows.forEach(r=>{ const k=String(r[jS]).trim()+'|'+dcsMa(r[jMa]); t[k]=dcsR((t[k]||0)+dcsV5(r,K)); }); }
  (C.s5d||[]).forEach(x=>{ const k=x.san+'|'+x.ma; t[k]=dcsR((t[k]||0)+x.v); }); const L=Object.entries(t).filter(([k,v])=>Math.abs(v)>=0.5);
  const tre=new Set([...(C.c1||[]).map(x=>x.k), ...C.s2.filter(x=>!x.tt).map(x=>x.k)]);   /* đơn còn treo (②/①/③/④) chưa khép thì tổng ⑤ chưa về 0 là bình thường */
  return L.filter(([k])=>!tre.has(k)).slice(0,200).map(([k,v])=>`Chi tiết ⑤: đơn ${k.replace('|',' ')} cộng các tháng = ${v.toLocaleString('vi-VN')} (phải = 0)`); }
const dcsKD0 = s => String(s==null?'':s).normalize('NFC').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/đ/g,'d').replace(/\s+/g,' ').trim();
/* Phân bổ ①–⑤ đã ghi cho một khoản treo đọc từ file cũ: ①/②/③ theo mã; mã lệch → ④ ghi ở kỳ phát hiện, phần còn lại ⑤ */
function dcsPhanBoCu(it){ const S={}; it.ev.forEach(e=>{ const v=(e.t==='Hg'||e.t==='Hd')?e.v:-e.v; S[e.m]=dcsR((S[e.m]||0)+v); }); const al={}; const A_=(m,g,v)=>{ if (!v) return; (al[m]=al[m]||{})[g]=dcsR(((al[m]||{})[g]||0)+v); };
  const nh=dcsNhom(it.code); if (nh!=='g45') Object.entries(S).forEach(([m,v])=>A_(m,nh,v)); else { const t=dcsR(Object.values(S).reduce((a,b)=>a+b,0)); const mL=it.ky; if (Math.abs(t)>=0.5) A_(mL,'g4',t); Object.entries(S).forEach(([m,v])=>A_(m,'g5', dcsR(v-(m===mL && Math.abs(t)>=0.5 ? t : 0)))); }
  return al; }

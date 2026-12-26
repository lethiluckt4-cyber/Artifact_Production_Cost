//# File tải dữ liệu kế toán (mẫu ASP): XK NVL, NK TP, File tải hóa đơn chuyển ngày nhập kho (4 sheet)
// ---------- Xuất phiếu kho cho phần mềm kế toán (mẫu ASP) ----------
const XK_HDR = [['FILE MẪU PHIẾU XUẤT KHO ĐỂ NHẬP VÀO PHẦN MỀM ASP KẾ TOÁN'],['Hướng dẫn:'],['- Điền dữ liệu vào các cột tương ứng trên file này'],['- Các cột có dấu (*) là những cột bắt buộc'],['- Nếu muốn nhập nhiều thông tin hơn người dùng có thể tải mẫu đầy đủ/hoặc tự thêm cột trên mẫu cơ bản'],['- Các dòng dữ liệu phía dưới chỉ là ví dụ minh họa'],['','','','','','','','Chi tiết hàng tiền'],
  ['Loại xuất kho','Ngày hạch toán (*)','Ngày chứng từ (*)','Số chứng từ (*)','Mã đối tượng','Tên đối tượng','Lý do xuất','Mã hàng','Tên hàng','Mã kho','TK Nợ (*)','TK Có (*)','ĐVT','Số lượng','Mã đối tượng THCP','Tên đối tượng THCP']];
const NK_HDR = [['FILE MẪU PHIẾU NHẬP KHO ĐỂ NHẬP VÀO PHẦN MỀM ASP KẾ TOÁN'],['Hướng dẫn:'],['- Điền dữ liệu vào các cột tương ứng trên file này'],['- Các cột có dấu (*) là những cột bắt buộc'],['- Nếu muốn nhập nhiều thông tin hơn người dùng có thể tải mẫu đầy đủ/hoặc tự thêm cột trên mẫu cơ bản'],['- Các dòng dữ liệu phía dưới chỉ là ví dụ minh họa'],['','','','','','','','Chi tiết hàng tiền'],
  ['Loại nhập kho','Ngày hạch toán (*)','Ngày chứng từ (*)','Số chứng từ (*)','Mã đối tượng','Tên đối tượng','Diễn giải','Mã hàng','Tên hàng','Mã kho','TK Nợ (*)','TK Có (*)','ĐVT','Số lượng','Mã đối tượng THCP']];
const xlSerial = d => Math.round((new Date(d+'T00:00:00Z') - Date.UTC(1899,11,30))/86400000);
function ktSettings(){ const s=state.settings; return {maDT: s.ktMaDT||'NV_DMT', tenDT: s.ktTenDT||'Đặng Minh Thảo', tkNoXK: s.ktTkNoXK||'621', tkCoNK: s.ktTkCoNK||'154'}; }
const TK_KHO_ASP = {'155':'1551'}; // ASP: thành phẩm hạch toán TK 1551, mã kho vẫn là 155
const tkOfKho = (kho, d) => { const k=(String(kho||'').match(/^\d+/)||[d])[0]; return TK_KHO_ASP[k]||k; };
function buildXK(p){ const items=itemMap(); const k=ktSettings(); return p.lines.filter(l=>l.tong>0).slice().sort((a,b)=>(a.ngayXuatNVL+a.maLenh).localeCompare(b.ngayXuatNVL+b.maLenh)).map(l=>{ const it=items[l.maVT]||{}; const tp=items[l.maTP]||{}; return ['Xuất kho sản xuất', l.ngayXuatNVL, l.ngayXuatNVL, `XK${l.maTP}${xlSerial(l.ngayXuatNVL)}`, k.maDT, k.tenDT, `Xuất VL - ${tp.ten||l.maTP}`, l.maVT, it.ten||'', it.kho||'152', k.tkNoXK, tkOfKho(it.kho,'152'), it.dvt||'', round(l.tong,4), l.maTP, tp.ten||'']; }); }
function buildNK(p){ const items=itemMap(); const k=ktSettings(); return p.orders.filter(o=>o.slTH>0).slice().sort((a,b)=>(a.ngaySX+a.maLenh).localeCompare(b.ngaySX+b.maLenh)).map(o=>{ const tp=items[o.maTP]||{}; return ['Nhập kho thành phẩm sản xuất', o.ngaySX, o.ngaySX, `TP-${o.maTP}${xlSerial(o.ngaySX)}`, k.maDT, k.tenDT, `Nhập kho TP sản xuất - ${tp.ten||o.maTP}`, o.maTP, tp.ten||'', tp.kho||'155', tkOfKho(tp.kho,'155'), k.tkCoNK, tp.dvt||'', round(o.slTH,4), o.maTP]; }); }
// Mua hàng có chuyển ngày nhập kho về trước ngày hóa đơn → file tải mua vào ASP (Mua hàng trong nước: Không kèm hóa đơn) + Nghiệp vụ khác (thuế GTGT Nợ 1331/Có 331 theo ngày hóa đơn)
const ASP_TOP = (t, x=[]) => [[ '', t],['', 'Hướng dẫn:'],['', '- Điền dữ liệu vào các cột tương ứng trên file này'],['', '- Các cột có dấu (*) là những cột bắt buộc'],['', '- Nếu muốn nhập nhiều thông tin hơn người dùng có thể tải mẫu đầy đủ/hoặc tự thêm cột trên mẫu cơ bản'],['', '- Các dòng dữ liệu phía dưới chỉ là ví dụ minh họa', ...x]];
const MH_HDR = ASP_TOP('FILE MẪU CHỨNG TỪ MUA HÀNG TRONG NƯỚC ĐỂ NHẬP VÀO PHẦN MỀM ASP KẾ TOÁN', ['','','','','','','','','','','','','29','31','','39',41,32,33,34,35,23,'37']).concat([['','','','','','','','','','','','','','','Chi tiết hàng tiền'],
  ['STT','Hình thức mua hàng','Phương thức thanh toán','Nhận kèm hóa đơn','Ngày hạch toán (*)','Ngày chứng từ (*)','Số phiếu nhập (*)','Mẫu số HĐ','Ký hiệu HĐ','Số hóa đơn','Ngày hóa đơn','Mã nhà cung cấp','Tên nhà cung cấp','Diễn giải','Mã hàng','Tên hàng','Mã kho','TK kho/TK chi phí (*)','TK công nợ/TK tiền (*)','ĐVT','Số lượng','Đơn giá','Thành tiền','% thuế GTGT','Tiền thuế GTGT','TK thuế GTGT','Nhóm HHDV mua vào']]);
const NVK_HDR = ASP_TOP('FILE MẪU CHỨNG TỪ NGHIỆP VỤ KHÁC ĐỂ NHẬP VÀO PHẦN MỀM ASP KẾ TOÁN').concat([['','','','','','Chi tiết hạch toán','','','','','Thuế'],
  ['STT','Ngày chứng từ (*)','Ngày hạch toán (*)','Số chứng từ (*)','Diễn giải','Diễn giải (Hạch toán)','TK Nợ (*)','TK Có (*)','Số tiền','Mã đối tượng Có','Diễn giải thuế','Giá trị HHDV chưa thuế','% thuế GTGT','% thuế suất KHAC','Tiền thuế GTGT','TK thuế GTGT','Ngày hóa đơn','Số hóa đơn','Mẫu số HĐ','Ký hiệu HĐ','Nhóm HHDV mua vào','Mã đối tượng thuế','Tên đối tượng thuế']]);
// % thuế về dạng số 8: ô Excel định dạng 8% đưa vào là 0,08; gõ "8%" hay "8" đều ra 8
const tsPct = v => { const n=num(String(v==null?'':v).replace('%','')); return n>0 && n<1 ? round(n*100,2) : n; };
const hasTS = r => r.thueSuat!=='' && r.thueSuat!=null && !isNaN(num(r.thueSuat)); // thuế suất đã nhập (kể cả 0%)
const hdKey = r => `${r.ngayMua}|${r.ncc}|${r.hoaDon}`;
const hdNo = so => String(so||'').replace(/^0+(?=\d)/,'');
function aspRate(k, L){ const m=state.settings.aspVatHD||{}; if (k in m) { const v=m[k]; return v===''||v==null||isNaN(+v) ? null : tsPct(v); } const r=(L||[]).find(hasTS); if (r) return tsPct(r.thueSuat); if ((L||[]).some(r=>num(r.tienThue))) return null; const v=state.settings.aspVat; return v===''||v==null||isNaN(+v) ? null : tsPct(v); }
const isMovedHD = r => !!(r.ngayMua && r.ngayNhap && r.ngayNhap<r.ngayMua); // nhập kho trước ngày hóa đơn (do chuyển kho hoặc nhập tay)
// ---- Kiểm tra số chứng từ trước khi đưa vào ASP: tối đa 20 ký tự, 2 hóa đơn khác nhau không được trùng số phiếu (so bỏ số 0 đầu) ----
const CT_MAX=20;
function ctIssues(list, inv){ const out=[]; const cat=(L,n)=>L.slice(0,n).join(', ')+(L.length>n?'…':''); const dai=[...new Set(list.map(String))].filter(s=>s.length>CT_MAX);
  if (dai.length) out.push(`<b>${dai.length} số chứng từ quá ${CT_MAX} ký tự</b> (ASP không nhận): ${cat(dai.map(s=>`${esc(s)} (${s.length})`),8)}`);
  const g={}; (inv||[]).forEach(x=>{ const k=x.d+'|'+hdNo(x.so).toLowerCase(); (g[k]=g[k]||[]).push(x); }); const trung=Object.values(g).filter(L=>L.length>1);
  if (trung.length) out.push(`<b>${trung.length} số phiếu bị trùng</b> (các nhà cung cấp khác nhau có cùng số và cùng ngày hóa đơn): ${cat(trung.map(L=>esc(L[0].goc)),8)}`);
  return out; }
const ctOfHD = a => ctIssues([...a.mh.map(r=>r[6]), ...a.nvk.map(r=>r[3])], a.inv);
const vatOfHD = a => { const n=a.inv.filter(x=>x.thue==null).length; return n ? [`<b>${n} hóa đơn chưa có % thuế GTGT</b>: tiền thuế trong file đang để trống. Nhập ở cột % thuế (tab DS HĐ chuyển ngày) hoặc ở Mua hàng.`] : []; };
const ctBox = L => L.length ? `<div class="warnbox" style="background:#fee2e2;border-color:#fca5a5;color:var(--bad)">⚠ ${L.join('<br>⚠ ')}</div>` : '';
const ctGuard = (L, go) => L.length ? confirmBox(`${ctBox(L)}Vẫn xuất file?`, go) : go();
// ---- File tải HĐ chuyển ngày nhập kho (nghiệp vụ theo PM Thiên Hồng, chốt 26/12/2026) ----
// • 1 tờ hóa đơn = Ngày HĐ + NCC + Số HĐ (hdKey) – số HĐ trùng ở NCC khác / ngày khác không bị gộp.
// • Lấy theo THÁNG NHẬP KHO TRƯỚC: hóa đơn có dòng nhập trước ngày HĐ trong kỳ đang xem → lấy trọn bộ (phần nhập trước, phần còn lại, NVK) dù ngày HĐ ở tháng sau. Tháng chỉ có phần còn lại thì không lấy lại.
// • Dòng nhập trước (x / x - SHĐ) → "Không kèm hóa đơn": chỉ tiền hàng, để trống Mẫu số, Ký hiệu, Số HĐ, Ngày HĐ; thuế khai ở Nghiệp vụ khác. Dòng còn lại → "Nhận kèm hóa đơn", khai cả tiền hàng và thuế.
// • Số phiếu nhập NK<yymmdd ngày HĐ>-<số HĐ>, phiếu tiếp theo thêm -1, -2; NVK<yymmdd>-<số HĐ>: 1 hóa đơn 1 phiếu, mỗi thuế suất 1 dòng.
function buildASP(){ const it=itemMap(); const ymd=d=>d.slice(2,4)+d.slice(5,7)+d.slice(8,10); const g={};
  state.purchases.forEach(r=>{ if (r._new || !r.ngayMua) return; const k=hdKey(r); (g[k]=g[k]||[]).push(r); });
  const keys=Object.keys(g).filter(k=>g[k].some(r=>isMovedHD(r) && selHas(r.ngayNhap))).sort((a,b)=>(g[a][0].ngayMua+g[a][0].hoaDon).localeCompare(g[b][0].ngayMua+g[b][0].hoaDon) || a.localeCompare(b));
  const mh=[], nvk=[];
  const inv=keys.map(k=>{ const all=g[k]; const r0=all[0], d=r0.ngayMua, ncc=r0.ncc||'', so=String(r0.hoaDon||''); const pick=f=>(all.find(r=>r[f])||{})[f]||''; const maNCC=pick('maNCC'), mauSo=pick('mauSo'), kyHieu=pick('kyHieu');
    const rate=aspRate(k, all), ov=(state.settings.aspVatHD||{})[k]; const rOf=r=> ov!==undefined ? rate : hasTS(r) ? tsPct(r.thueSuat) : (ov===undefined && num(r.tienThue) && num(r.tt)) ? [5,8,10].find(x=>Math.abs(num(r.tienThue)/num(r.tt)*100-x)<0.3) ?? rate : rate; // % thuế của dòng: % sửa theo hóa đơn → % của dòng → % chung
    // thuế: dòng đã có tiền thuế thì giữ; còn lại tính tổng theo từng thuế suất trên tờ hóa đơn rồi chia về dòng, phần lẻ dồn vào dòng lớn nhất
    const tax=new Map(), byR={}; all.forEach(r=>{ if (ov===undefined && num(r.tienThue)) return tax.set(r, Math.round(num(r.tienThue))); const t=rOf(r); if (t==null) return tax.set(r, null); (byR[t]=byR[t]||[]).push(r); });
    Object.entries(byR).forEach(([t,L])=>{ const T=Math.round(sum(L,r=>num(r.tt))*num(t)/100); let a=0; L.forEach(r=>{ const v=Math.round(num(r.tt)*num(t)/100); tax.set(r,v); a+=v; }); if (a!==T) { const big=L.reduce((x,y)=>num(y.tt)>num(x.tt)?y:x); tax.set(big, tax.get(big)+T-a); } });
    const mv=all.filter(isMovedHD), kem=all.filter(r=>!isMovedHD(r)); const V=r=>Math.round(num(r.tt)); const tn=L=>L.some(r=>tax.get(r)==null)?null:sum(L,r=>tax.get(r));
    const goc=`NK${ymd(d)}-${so}`, soNVK=`NVK${ymd(d)}-${so}`; const byD={}; all.forEach(r=>{ const q=(isMovedHD(r)?'2':'1')+r.ngayNhap; (byD[q]=byD[q]||[]).push(r); });
    let seq=0, nKem=0; const pnMoi=[];
    Object.keys(byD).sort().forEach(q=>{ const isK=q[0]==='1', ngay=q.slice(1); const L=byD[q].slice().sort((a,b)=>String(a.ma).localeCompare(String(b.ma))); const sp = isK && !nKem++ ? goc : `${goc}-${++seq}`; if (!isK) pnMoi.push(sp);
      const dg=`${(it[L[0].ma]||{}).ten||L[0].ma} - Số HĐ ${so} (${fmtD(d)})`;
      L.forEach(r=>{ const t=it[r.ma]||{}; const sl=num(r.sl), tt=V(r), tx=isK?tax.get(r):null, ts=isK?rOf(r):null; const kho=String(r.kho||t.kho||'152');
        const row=[mh.length+1,'Mua hàng trong nước nhập kho','Chưa thanh toán', isK?'Nhận kèm hóa đơn':'Không kèm hóa đơn', ngay, ngay, sp, isK?mauSo:'', isK?kyHieu:'', isK?so:'', isK?d:'', maNCC, ncc, dg, r.ma, t.ten||'', kho, tkOfKho(kho,'152'), 331, t.dvt||'', sl, num(r.donGia)?round(num(r.donGia),4):(sl?round(tt/sl,4):0), tt, ts>0?ts:'', tx?tx:'', tx?1331:'', 1]; row._k=k; mh.push(row); }); });
    const byT=new Map(); mv.forEach(r=>{ const t=rOf(r); const x=byT.get(t)||{tt:0,t:0}; x.tt+=V(r); x.t = x.t==null||tax.get(r)==null ? null : x.t+tax.get(r); byT.set(t,x); });
    const dgT=`Thuế GTGT hàng nhập kho trước hóa đơn - Số HĐ ${so} (${fmtD(d)})`;
    [...byT.entries()].sort((a,b)=>num(a[0])-num(b[0])).forEach(([t,x])=>{ if (x.t===0) return; const v=x.t==null?'':x.t; const row=[nvk.length+1, d, d, soNVK, dgT, dgT, 1331, 331, v, maNCC, dgT, x.tt, t==null?'':t, '', v, 1331, d, so, mauSo, kyHieu, 1, maNCC, ncc]; row._k=k; nvk.push(row); });
    const gtMv=sum(mv,V), gtKem=sum(kem,V), txMv=tn(mv), txKem=tn(kem);
    const rs=[...new Set(all.map(rOf))]; return {k, d, ncc, so, goc, soNVK, rate: rs.length===1?rs[0]:rate, all, gtMv, gtKem, txMv, txKem, gt:gtMv+gtKem, thue:(txMv==null||txKem==null)?null:txMv+txKem, cu:[...new Set(mv.map(r=>r.nkGoc).filter(Boolean))].sort(), moi:[...new Set(mv.map(r=>r.ngayNhap))].sort(), pnMoi:pnMoi.join(', ')}; });
  const E=v=>v==null?'':v;
  const ds=inv.map(x=>[x.goc, x.so, x.gt, E(x.rate), E(x.thue), x.gt+(x.thue||0), x.d, x.ncc, x.gtMv, E(x.txMv), x.gtKem, E(x.txKem), x.cu.map(fmtD).join(', '), x.moi.map(fmtD).join(', '), x.pnMoi, x.soNVK]);
  // Đối chiếu: cộng lại từ chính các dòng của 2 sheet, so với tờ hóa đơn ở Mua hàng
  const dc=inv.map(x=>{ const M=mh.filter(r=>r._k===x.k), N=nvk.filter(r=>r._k===x.k); const gtHD=sum(state.purchases.filter(r=>!r._new && hdKey(r)===x.k),r=>Math.round(num(r.tt)));
    const dGt=gtHD-sum(M,r=>num(r[22])); const dTx=x.thue==null?'':x.thue-sum(M,r=>num(r[24]))-sum(N,r=>num(r[14]));
    return [x.so, x.d, x.ncc, x.gt, E(x.thue), x.gtMv, x.gtKem, E(x.txKem), E(x.txMv), dGt, dTx, x.thue==null ? 'Chưa có % thuế' : (Math.abs(dGt)>1||Math.abs(num(dTx))>1) ? 'Lệch' : (x.gtKem>0 ? 'Khớp – chuyển một phần' : 'Khớp – chuyển toàn bộ')]; });
  return {mh, nvk, ds, dc, inv, n:inv.length}; }
const DS_COLS = ['Phiếu nhập cũ','Số hóa đơn','Số tiền chưa thuế','% thuế','Thuế','Tổng thanh toán','Ngày hóa đơn','Nhà cung cấp','Nhập trước HĐ (không kèm HĐ)','Thuế khai NVK','Nhập theo HĐ (kèm HĐ)','Thuế kèm HĐ','Ngày nhập kho cũ','Ngày nhập kho mới','Phiếu nhập mới (không kèm HĐ)','Số chứng từ NVK'];
const DC_COLS = ['Số hóa đơn','Ngày hóa đơn','Nhà cung cấp','Giá trị HĐ','Thuế HĐ','Mua hàng – không kèm HĐ','Mua hàng – kèm HĐ','Thuế sheet Mua hàng','Thuế sheet NVK','Chênh lệch giá trị','Chênh lệch thuế','Kết quả'];
function sheetASP(hdr, rows, dateIdx, widths){ const aoa = hdr.concat(rows.map(r=>r.map((v,i)=> dateIdx.includes(i) && typeof v==='string' && /^\d{4}-\d{2}-\d{2}$/.test(v) ? new Date(v+'T00:00:00') : v))); const ws=XLSX.utils.aoa_to_sheet(aoa, {cellDates:true}); const n=hdr.length; ws['!hdr']=n;
  for (let r=0;r<rows.length;r++) for (const c of dateIdx) { const a=XLSX.utils.encode_cell({r:n+r,c}); if (ws[a] && ws[a].t==='d') ws[a].z='dd/mm/yyyy'; } ws['!cols']=widths.map(w=>({wch:w})); return ws; }
function sheetWithDates(hdr, rows){ const aoa = hdr.concat(rows.map(r=>r.map((v,i)=> (i===1||i===2) && typeof v==='string' && /^\d{4}-\d{2}-\d{2}$/.test(v) ? new Date(v+'T00:00:00') : v))); const ws=XLSX.utils.aoa_to_sheet(aoa, {cellDates:true}); const n=hdr.length; ws['!hdr']=n; for (let r=0;r<rows.length;r++) for (const c of [1,2]) { const a=XLSX.utils.encode_cell({r:n+r,c}); if (ws[a]) { ws[a].t='d'; ws[a].z='dd/mm/yyyy'; } } ws['!cols']=[20,16,16,18,12,18,34,12,34,8,8,8,8,12,16,24].map(w=>({wch:w})); return ws; }
function vXuatPhieu(m){
  const p=P(); if(!p) return noData(m); const tab=m.dataset.ptab||'xk'; const xk=buildXK(p), nk=buildNK(p); const ctKho=ctIssues([...xk,...nk].map(r=>r[3]));
  const prev = (rows, hdr) => `<div class="tw"><table><thead><tr>${hdr[hdr.length-1].map(h=>`<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.slice(0,400).map(r=>`<tr>${r.map((v,i)=>`<td class="${i===13?'n':''}">${esc((i===1||i===2)?fmtD(v):(i===13?fmtQ(v):v))}</td>`).join('')}</tr>`).join('')}</tbody></table></div>${rows.length>400?`<div class="small mut">Chỉ xem trước 400/${rows.length} dòng – tệp xuất có đủ.</div>`:''}`;
  m.innerHTML = head(`File tải dữ liệu kế toán (mẫu ASP)`, `<button class="btn p" id="exBoth">${IC('xlOut')}Xuất Excel</button>`) +
  `<div class="tabs"><button data-t="xk" class="${tab==='xk'?'act':''}">Phiếu xuất kho NVL (XK NVL)</button><button data-t="nk" class="${tab==='nk'?'act':''}">Phiếu nhập kho TP (NK TP)</button><button data-t="mh" class="${tab==='mh'?'act':''}">File tải hóa đơn chuyển ngày nhập kho</button></div>` + (tab==='xk' ? ctBox(ctKho)+prev(xk, XK_HDR) : tab==='nk' ? ctBox(ctKho)+prev(nk, NK_HDR) : (()=>{ const a0=buildASP(); let a=a0; const st=['mh','nvk','ds','dc'].includes(m.dataset.atab)?m.dataset.atab:'ds';
    // Tìm số hóa đơn: trùng đúng số (bỏ số 0 đầu) → chỉ hóa đơn đó; không thì các số có chứa phần đã gõ. Chỉ lọc phần xem, file Xuất Excel luôn đủ.
    const q=normS(search).trim(); let tim=''; if (q && a.n) { const nz=s=>normS(s).replace(/^0+(?=.)/,''); const dung=a.inv.filter(x=>nz(x.so)===nz(q)); const hit=new Set((dung.length?dung:a.inv.filter(x=>normS(x.so).includes(q))).map(x=>x.k)); const ix=a.inv.map((x,i)=>i).filter(i=>hit.has(a.inv[i].k));
      a={...a, mh:a.mh.filter(r=>hit.has(r._k)), nvk:a.nvk.filter(r=>hit.has(r._k)), inv:ix.map(i=>a0.inv[i]), ds:ix.map(i=>a0.ds[i]), dc:ix.map(i=>a0.dc[i])}; tim = hit.size ? `${hit.size} hóa đơn, ${a[st].length} dòng` : ''; }
    const sub=ctBox([...ctOfHD(a0), ...vatOfHD(a0)])+`<div class="subtabs">${[['mh','Mua hàng trong nước'],['nvk','Nghiệp vụ khác'],['ds','DS HĐ chuyển ngày'],['dc','Đối chiếu HĐ']].map(([k,t])=>`<button data-at="${k}" class="${st===k?'act':''}">${t}</button>`).join('')}${a0.n?`<input type="text" id="q" placeholder="Tìm số hóa đơn" value="${esc(search)}" style="width:180px;margin-left:8px"><span class="mut" style="align-self:center">${tim}</span>`:''}</div>`;
    if (!a.n) return sub+`<div class="box" style="text-align:center;padding:18px"><span class="pill ok" style="font-size:var(--fs);padding:6px 14px">Kỳ ${esc(fmtKy(selKy))} không có hóa đơn nhập kho trước ngày hóa đơn</span></div>`;
    if (q && !a.inv.length) return sub+`<div class="mut" style="padding:10px">Không có hóa đơn <b>${esc(search.trim())}</b> nhập kho trước ngày hóa đơn trong kỳ đang xem.</div>`;
    const T=(cols, rows, fmt, tot)=>`<div class="tw"><table><thead><tr>${cols.map(h=>`<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map((v,i)=>fmt(v,i,r)).join('')}</tr>`).join('')}${tot||''}</tbody></table></div>`;
    const td=(v,cls)=>`<td class="${cls||''}">${v}</td>`; const nN=v=>td(v===''?'':fmtN(v),'n'); const dD=v=>td(fmtD(v));
    if (st==='mh') { const H=MH_HDR[MH_HDR.length-1]; return sub+T(H, a.mh, (v,i)=> [4,5,10].includes(i)?dD(v) : i===20?td(fmtQ(v),'n') : [21,22,24].includes(i)?nN(v) : td(esc(v)), `<tr class="tot"><td>Tổng cộng</td>${H.slice(1).map((_,i)=>i===21?`<td class="n">${fmtN(sum(a.mh,r=>num(r[22])))}</td>`:i===23?`<td class="n">${fmtN(sum(a.mh,r=>num(r[24])))}</td>`:'<td></td>').join('')}</tr>`); }
    if (st==='nvk') { const H=NVK_HDR[NVK_HDR.length-1]; return sub+T(H, a.nvk, (v,i)=> [1,2,16].includes(i)?dD(v) : [8,11,14].includes(i)?nN(v) : td(esc(v)), `<tr class="tot"><td>Tổng cộng</td>${H.slice(1).map((_,i)=>i===7?`<td class="n">${fmtN(sum(a.nvk,r=>num(r[8])))}</td>`:i===10?`<td class="n">${fmtN(sum(a.nvk,r=>num(r[11])))}</td>`:i===13?`<td class="n">${fmtN(sum(a.nvk,r=>num(r[8])))}</td>`:'<td></td>').join('')}</tr>`); }
    if (st==='ds') return sub+`<div class="small" style="margin:4px 0 6px">% thuế mặc định <input id="aspVat" style="width:56px" inputmode="decimal" value="${esc(state.settings.aspVat??'')}" placeholder="trống"> <span class="mut">– sửa % thuế từng hóa đơn ở cột "% thuế"</span></div>` +
      T(DS_COLS, a.ds, (v,i,r)=> i===3 ? `<td class="n"><input class="aspR" data-k="${esc(a.inv[a.ds.indexOf(r)].k)}" title="Sửa % thuế của hóa đơn này" style="width:52px;text-align:right;border:none;background:transparent;outline:none;font:inherit" inputmode="decimal" value="${v===''?'':v}"></td>` : [2,4,5,8,9,10,11].includes(i)?nN(v) : i===6?dD(v) : td(esc(v)),
        `<tr class="tot"><td>Tổng cộng</td>${DS_COLS.slice(1).map((_,j)=>{ const i=j+1; return [2,4,5,8,9,10,11].includes(i)?`<td class="n">${fmtN(sum(a.ds,r=>num(r[i])))}</td>`:'<td></td>'; }).join('')}</tr>`);
    return sub+T(DC_COLS, a.dc, (v,i)=> [3,4,5,6,7,8,9,10].includes(i)?nN(v) : i===1?dD(v) : i===11?td(esc(v), /^Khớp/.test(v)?'':'mut') : td(esc(v)),
      `<tr class="tot"><td>Tổng cộng</td><td></td><td></td>${[3,4,5,6,7,8,9,10].map(i=>`<td class="n">${fmtN(sum(a.dc,r=>num(r[i])))}</td>`).join('')}<td></td></tr>`); })());
  bindKy(); bindSearch(); m.querySelectorAll('.tabs button').forEach(b=>b.onclick=()=>{ m.dataset.ptab=b.dataset.t; render(); });
  const mk = (which) => { if (typeof XLSX==='undefined') return toast('Thư viện Excel chưa tải được'); const wb=XLSX.utils.book_new(); if (which!=='nk') XLSX.utils.book_append_sheet(wb, sheetWithDates(XK_HDR, xk), 'XK NVL'); if (which!=='xk') XLSX.utils.book_append_sheet(wb, sheetWithDates(NK_HDR, nk), 'NK TP'); saveWb(wb, `${which==='xk'?'Misa_XK_NVL':which==='nk'?'Misa_NK_TP':'Misa_Phieu_kho'}_${selKy}.xlsx`); };
  $('#exBoth').onclick=()=>{ if (tab!=='mh') return ctGuard(ctKho, ()=>mk('both')); const a=buildASP(); if (!a.n) return toast('Kỳ này không có hóa đơn nhập kho trước ngày hóa đơn'); ctGuard([...ctOfHD(a), ...vatOfHD(a)], mkAsp); };
  const mkAsp = () => { if (typeof XLSX==='undefined') return toast('Thư viện Excel chưa tải được'); const a=buildASP(); if (!a.n) return toast('Kỳ này không có phiếu mua chuyển ngày nhập kho về trước hóa đơn');
    const wb=XLSX.utils.book_new(); const tMH=new Array(27).fill('x'); tMH[22]=sum(a.mh,r=>num(r[22])); tMH[24]=sum(a.mh,r=>num(r[24])); // dòng tổng theo mẫu ASP: các cột khác ghi x
    const wsM=sheetASP(MH_HDR, a.mh.concat([tMH]), [4,5,10], [6,16,16,18,14,14,22,10,10,12,12,14,36,40,12,34,8,10,10,8,10,12,14,8,12,8,8]); wsM['!tot']=new Set([MH_HDR.length+a.mh.length]); XLSX.utils.book_append_sheet(wb, wsM, 'Mua hang trong nuoc ');
    XLSX.utils.book_append_sheet(wb, sheetASP(NVK_HDR, a.nvk, [1,2,16], [6,14,14,20,50,30,8,8,14,12,30,16,8,8,14,8,14,14,10,10,8,12,40]), 'Nghiep vu khac');
    const tot=(n, idx)=>{ const r=new Array(n).fill(''); r[0]='Tổng cộng'; return r; };
    const dsTot=tot(DS_COLS.length); [2,4,5,8,9,10,11].forEach(i=>dsTot[i]=sum(a.ds,r=>num(r[i])));
    XLSX.utils.book_append_sheet(wb, sheetASP([DS_COLS], a.ds.concat([dsTot]), [6], [20,14,16,8,14,16,14,40,18,14,18,14,18,18,24,20]), 'DS HD chuyen ngay');
    const dcTot=tot(DC_COLS.length); [3,4,5,6,7,8,9,10].forEach(i=>dcTot[i]=sum(a.dc,r=>num(r[i])));
    XLSX.utils.book_append_sheet(wb, sheetASP([DC_COLS], a.dc.concat([dcTot]), [1], [14,14,40,16,14,18,18,16,16,14,14,22]), 'Doi chieu HD');
    saveWb(wb, `File_tai_HD_chuyen_ngay_nhap_kho_${selKy}.xlsx`); };
  m.querySelectorAll('[data-at]').forEach(b=>b.onclick=()=>{ m.dataset.atab=b.dataset.at; render(); });
  const pv=v=>{ v=String(v).trim().replace(',','.').replace('%',''); return v==='' ? '' : (isNaN(+v)||+v<0||+v>100 ? null : tsPct(v)); };
  const av=$('#aspVat'); if (av) av.onchange=()=>{ const v=pv(av.value); if (v===null) return toast('% thuế không hợp lệ'); state.settings.aspVat=v; changed(); render(); };
  m.querySelectorAll('.aspR').forEach(inp=>inp.onchange=()=>{ const v=pv(inp.value); if (v===null) return toast('% thuế không hợp lệ'); const mm={...(state.settings.aspVatHD||{})}; if (v==='') delete mm[inp.dataset.k]; else mm[inp.dataset.k]=v; state.settings.aspVatHD=mm; changed(); render(); });
}



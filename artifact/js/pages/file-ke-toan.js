/* [F] File tải dữ liệu kế toán (mẫu ASP) */
'use strict';
// ---------- Xuất phiếu kho cho phần mềm kế toán (mẫu ASP) ----------
const XK_HDR = [['FILE MẪU PHIẾU XUẤT KHO ĐỂ NHẬP VÀO PHẦN MỀM ASP KẾ TOÁN'],['Hướng dẫn:'],['- Điền dữ liệu vào các cột tương ứng trên file này'],['- Các cột có dấu (*) là những cột bắt buộc'],['- Nếu muốn nhập nhiều thông tin hơn người dùng có thể tải mẫu đầy đủ/hoặc tự thêm cột trên mẫu cơ bản'],['- Các dòng dữ liệu phía dưới chỉ là ví dụ minh họa'],['','','','','','','','Chi tiết hàng tiền'],
  ['Loại xuất kho','Ngày hạch toán (*)','Ngày chứng từ (*)','Số chứng từ (*)','Mã đối tượng','Tên đối tượng','Lý do xuất','Mã hàng','Tên hàng','Mã kho','TK Nợ (*)','TK Có (*)','ĐVT','Số lượng','Mã đối tượng THCP','Tên đối tượng THCP']];
const NK_HDR = [['FILE MẪU PHIẾU NHẬP KHO ĐỂ NHẬP VÀO PHẦN MỀM ASP KẾ TOÁN'],['Hướng dẫn:'],['- Điền dữ liệu vào các cột tương ứng trên file này'],['- Các cột có dấu (*) là những cột bắt buộc'],['- Nếu muốn nhập nhiều thông tin hơn người dùng có thể tải mẫu đầy đủ/hoặc tự thêm cột trên mẫu cơ bản'],['- Các dòng dữ liệu phía dưới chỉ là ví dụ minh họa'],['','','','','','','','Chi tiết hàng tiền'],
  ['Loại nhập kho','Ngày hạch toán (*)','Ngày chứng từ (*)','Số chứng từ (*)','Mã đối tượng','Tên đối tượng','Diễn giải','Mã hàng','Tên hàng','Mã kho','TK Nợ (*)','TK Có (*)','ĐVT','Số lượng','Mã đối tượng THCP']];
const xlSerial = d => Math.round((new Date(d+'T00:00:00Z') - Date.UTC(1899,11,30))/86400000);
function ktSettings(){ const s=state.settings; return {maDT: s.ktMaDT||'', tenDT: s.ktTenDT||'', tkNoXK: s.ktTkNoXK||'621', tkCoNK: s.ktTkCoNK||'154', tkGCNo: s.ktTkGCNo||'6277', tkGCCo: s.ktTkGCCo||'331'}; }
/* Lần cắt chuẩn bị NVL trong kỳ đang xem (pho, foam, màng…): xuất kho 152 → nhập kho 152-CB, cùng mã, cùng số lượng theo ĐVT mua – Nợ 152 / Có 152, chỉ đổi mã kho */
function ktCatCB(){ const items=itemMap(); let sim={}; try { sim=scSim()||{}; } catch(e){ console.error(e); } return Object.entries(sim).flatMap(([ma,z])=>((z&&z.cut)||[]).filter(c=>c.ngay && selHas(c.ngay) && num(c.sl)>0).map(c=>({ma, it:items[ma]||{}, ngay:c.ngay, sl:round(num(c.sl),4), ct:c.ct||`CAT-${ma}-${xlSerial(c.ngay)}`}))).sort((a,b)=>(a.ngay+a.ct).localeCompare(b.ngay+b.ct)); }
function buildXK(p){ const items=itemMap(); const k=ktSettings();
  const sx=p.lines.filter(l=>l.tong>0).map(l=>{ const it=items[l.maVT]||{}; const tp=items[l.maTP]||{}; return ['Xuất kho sản xuất', l.ngayXuatNVL, l.ngayXuatNVL, `XK${l.maTP}${xlSerial(l.ngayXuatNVL)}`, k.maDT, k.tenDT, `Xuất VL - ${tp.ten||l.maTP}`, l.maVT, it.ten||'', it.khoSC||it.kho||'152', k.tkNoXK, tkKho(it.khoSC||it.kho||'152'), it.dvt||'', round(l.tong,4), l.maTP, tp.ten||'']; });
  const cat=ktCatCB().map(c=>['Xuất kho khác', c.ngay, c.ngay, `X${c.ct}`, k.maDT, k.tenDT, `Xuất cắt chuẩn bị NVL - chuyển kho 152 sang ${c.it.khoSC||'152-CB'}`, c.ma, c.it.ten||'', '152', '152', '152', c.it.dvt||'', c.sl, '', '']);
  const dc=(p.issues||[]).filter(x=>num(x.sl)>0 && x.r && x.r.ngay).map(x=>{ const it=items[x.ma]||{}; const kho=x.r.kho||it.khoSC||it.kho||'152'; const tk=x.loai==='627'?'6272':'6412';   /* 6272 chi phí vật liệu SX chung · 6412 chi phí vật liệu, bao bì bán hàng */ return ['Xuất kho khác', x.r.ngay, x.r.ngay, (x.r.maPhieu && x.r.maPhieu!=='Tự tính') ? String(x.r.maPhieu) : `XC${tk}-${xlSerial(x.r.ngay)}`, k.maDT, k.tenDT, x.r.lyDo || (tk==='6272'?'Xuất dùng chung cho sản xuất':'Xuất bao bì bán hàng'), x.ma, it.ten||'', kho, tk, tkKho(kho), it.dvt||'', round(num(x.sl),4), '', '']; });
  return sx.concat(cat, dc).sort((a,b)=>(a[1]+a[3]).localeCompare(b[1]+b[3])); }
/* số phiếu nhập TP-<mã><ngày>; mã dài làm số phiếu quá 20 ký tự (ASP không nhận) thì bỏ dấu gạch */
const soTP = (ma,d) => { const x=`TP-${ma}${xlSerial(d)}`; return x.length>CT_MAX ? x.replace('TP-','TP') : x; };
function buildNK(p){ const items=itemMap(); const k=ktSettings();
  const sx=(p.rcv||[]).filter(r=>r.sl>0).map(r=>{ const tp=items[r.ma]||{}; return ['Nhập kho thành phẩm sản xuất', r.d, r.d, soTP(r.ma, r.d), k.maDT, k.tenDT, `Nhập kho TP sản xuất - ${tp.ten||r.ma}`, r.ma, tp.ten||'', (['1551','155'].includes(String(tp.kho||''))||!tp.kho)?'155-TP':tp.kho, tkKho(tp.kho||'155-TP'), k.tkCoNK, tp.dvt||'', round(r.sl,4), r.ma]; });
  const cat=ktCatCB().map(c=>['Nhập kho khác', c.ngay, c.ngay, `N${c.ct}`, k.maDT, k.tenDT, `Nhập kho NVL đã cắt chuẩn bị - từ kho 152`, c.ma, c.it.ten||'', c.it.khoSC||'152-CB', '152', '152', c.it.dvt||'', c.sl, '']);
  return sx.concat(cat).sort((a,b)=>(a[1]+a[3]).localeCompare(b[1]+b[3])); }
function sheetWithDates(hdr, rows){ const ws=XW.aoa_to_sheet(hdr.concat(rows)); ws._bold=new Set([0, hdr.length-1]); ws['!cols']=[20,16,16,18,12,18,34,12,34,8,8,8,8,12,16,24].map(w=>({wch:w})); return ws; }
// ---- File tải mua vào + nghiệp vụ khác (mẫu ASP) cho hóa đơn có chuyển ngày nhập kho về trước ----
const MH_HDR = [[null,'FILE MẪU CHỨNG TỪ MUA HÀNG TRONG NƯỚC ĐỂ NHẬP VÀO PHẦN MỀM ASP KẾ TOÁN'],[null,'Hướng dẫn:'],[null,'- Điền dữ liệu vào các cột tương ứng trên file này'],[null,'- Các cột có dấu (*) là những cột bắt buộc'],[null,'- Nếu muốn nhập nhiều thông tin hơn người dùng có thể tải mẫu đầy đủ/hoặc tự thêm cột trên mẫu cơ bản'],
  [null,'- Các dòng dữ liệu phía dưới chỉ là ví dụ minh họa',null,null,null,null,null,null,null,null,null,null,null,null,'29','31',null,'39',41,32,33,34,35,23,'37'],
  [null,null,null,null,null,null,null,null,null,null,null,null,null,null,'Chi tiết hàng tiền'],
  ['STT','Hình thức mua hàng','Phương thức thanh toán','Nhận kèm hóa đơn','Ngày hạch toán (*)','Ngày chứng từ (*)','Số phiếu nhập (*)','Mẫu số HĐ','Ký hiệu HĐ','Số hóa đơn','Ngày hóa đơn','Mã nhà cung cấp','Tên nhà cung cấp','Diễn giải','Mã hàng','Tên hàng','Mã kho','TK kho/TK chi phí (*)','TK công nợ/TK tiền (*)','ĐVT','Số lượng','Đơn giá','Thành tiền','% thuế GTGT','Tiền thuế GTGT','TK thuế GTGT','Nhóm HHDV mua vào']];
const NV_HDR = [[null,'FILE MẪU CHỨNG TỪ NGHIỆP VỤ KHÁC ĐỂ NHẬP VÀO PHẦN MỀM ASP KẾ TOÁN'],[null,'Hướng dẫn:'],[null,'- Điền dữ liệu vào các cột tương ứng trên file này'],[null,'- Các cột có dấu (*) là những cột bắt buộc'],[null,'- Nếu muốn nhập nhiều thông tin hơn người dùng có thể tải mẫu đầy đủ/hoặc tự thêm cột trên mẫu cơ bản'],[null,'- Các dòng dữ liệu phía dưới chỉ là ví dụ minh họa'],
  [null,null,null,null,null,'Chi tiết hạch toán'],
  ['STT','Ngày chứng từ (*)','Ngày hạch toán (*)','Số chứng từ (*)','Diễn giải','Diễn giải (Hạch toán)','TK Nợ (*)','TK Có (*)','Số tiền','Mã đối tượng Có','Diễn giải thuế','Giá trị HHDV chưa thuế','% thuế GTGT','% thuế suất KHAC','Tiền thuế GTGT','TK thuế GTGT','Ngày hóa đơn','Số hóa đơn','Mẫu số HĐ','Ký hiệu HĐ','Nhóm HHDV mua vào','Mã đối tượng thuế','Tên đối tượng thuế']];
const DS_HDR = [['DANH SÁCH HÓA ĐƠN CÓ CHUYỂN NGÀY NHẬP KHO VỀ TRƯỚC'],[],['Phiếu nhập cũ','Số hóa đơn','Số tiền chưa thuế','Thuế']];
const DC_HDR = [['ĐỐI CHIẾU HÓA ĐƠN CÓ CHUYỂN NGÀY NHẬP KHO – tổng 2 sheet = tờ hóa đơn (sheet này chỉ để kiểm tra, không nhập vào ASP)'],[],['Số HĐ','Nhà cung cấp','Ngày HĐ','Tiền hàng HĐ (gốc)','Thuế GTGT HĐ (gốc)','Mua hàng – kèm HĐ: tiền hàng','Mua hàng – không kèm HĐ: tiền hàng','Tổng tiền hàng 2 phần','Lệch tiền hàng','Mua hàng – kèm HĐ: thuế','NVK: thuế (phần không kèm HĐ)','Tổng thuế','Lệch thuế','NVK: giá trị HHDV chưa thuế','Ghi chú']];
// ---- Kiểm tra số chứng từ trước khi đưa vào ASP: tối đa 20 ký tự, 2 hóa đơn khác nhau không được trùng số phiếu ----
const CT_MAX=20;
const ctDs = l => `${l.slice(0,8).map(esc).join(', ')}${l.length>8?'…':''}`;
function ctIssues(list){ const dai=[...new Set(list.map(String))].filter(s=>s.length>CT_MAX); return dai.length ? [`<b>${dai.length} số chứng từ quá ${CT_MAX} ký tự</b> (ASP không nhận): ${ctDs(dai.map(s=>`${s} (${s.length})`))}`] : []; }
function ctOfHD(b){ const a=ctIssues([...b.mua.map(r=>r[6]), ...b.nvk.map(r=>r[3])]); const c={}; b.ds.forEach(r=>{ c[r[0]]=(c[r[0]]||0)+1; }); const trung=Object.keys(c).filter(k=>c[k]>1);
  if (trung.length) a.push(`<b>${trung.length} số phiếu bị trùng</b> (các nhà cung cấp khác nhau có cùng số và cùng ngày hóa đơn): ${ctDs(trung)}`);
  if (b.khac0.length) a.push(`<b>${b.khac0.length} số phiếu trùng, chỉ khác số 0 đầu</b>: ${ctDs(b.khac0.map(x=>x.join(' và ')))}`);
  if (b.thieu.length) a.push(`<b>${b.thieu.length} hóa đơn thiếu thuế suất GTGT</b> (không chịu thuế thì nhập 0%): ${ctDs(b.thieu)}`);
  return a; }
const ctBox = a => a.length ? `<div class="warnbox" style="background:#fee2e2;border-color:#fca5a5;color:var(--bad)">⚠ ${a.join('<br>⚠ ')}</div>` : '';
const ctGuard = (a, go) => a.length ? confirmBox(`${ctBox(a)}Vẫn xuất file?`, go) : go();
// Một hóa đơn = Số HĐ + Nhà cung cấp + Ngày HĐ. Lọc theo THÁNG NHẬP KHO TRƯỚC: hóa đơn có dòng chuyển ngày nhập kho về kỳ đang xem thì lấy trọn bộ (phần nhập trước, phần còn lại, NVK), dù ngày hóa đơn ở tháng sau.
function buildMuaNVK(){
  const items=itemMap(); const MAKHO={'152':'152','1551':'155-TP','155':'155-TP'}; const TKKHO={'152':152,'155':1551,'1551':1551,'155-TP':1551,'155-DE':1551,'153':1531,'153-BH':1531};
  const dmy = d => d ? `${d.slice(8,10)}/${d.slice(5,7)}/${d.slice(0,4)}` : ''; const pct = v => round(num(v)*100,2);   /* cột % thuế GTGT của ASP ghi số, không ký hiệu %: 8% → 8 */
  const G=new Map(); state.purchases.forEach(r=>{ if (!r.hoaDon || !r.ngayMua) return; const k=hdKey(r); let o=G.get(k); if (!o) G.set(k, o={hd:String(r.hoaDon), ncc:r.ncc||'', rows:[], diff:0}); o.rows.push(r); if (r.ngayNhap && r.ngayNhap!==r.ngayMua && selHas(r.ngayNhap)) o.diff++; });
  const inv=[...G.values()].filter(o=>o.diff).sort((a,b)=>(a.rows[0].ngayMua+'|'+a.hd).localeCompare(b.rows[0].ngayMua+'|'+b.hd));
  const mua=[], nvk=[], ds=[], dc=[]; let stt=0;
  inv.forEach(o=>{ const hd=o.hd, ngHD=o.rows[0].ngayMua, base=`NK${ngHD.replace(/-/g,'').slice(2)}-${hd}`;
    const rows=o.rows.slice().sort((a,b)=>((a.ngayNhap===a.ngayMua?1:0)-(b.ngayNhap===b.ngayMua?1:0)) || String(a.ngayNhap).localeCompare(String(b.ngayNhap)) || String(a.ma).localeCompare(String(b.ma)));
    const ph=new Map(); rows.forEach(x=>{ const kem=x.ngayNhap===x.ngayMua; const k=x.ngayNhap+'|'+(kem?1:0); if (!ph.has(k)) ph.set(k,{nn:x.ngayNhap,kem,xs:[]}); ph.get(k).xs.push(x); });
    const phs=[...ph.values()].sort((a,b)=>String(a.nn).localeCompare(String(b.nn)));
    const kp=phs.find(z=>z.kem)||phs[0]; const baseDg=`${(items[kp.xs[0].ma]||{}).ten||''}-${hd} (${dmy(ngHD)})`;
    const rc={wk:0,wn:0,yk:0,nm:0,np:0,tt:0,th:0}; let seq=0;
    phs.forEach(z=>{ const pn = z.kem ? base : `${base}-${++seq}`; const dg=`${(items[z.xs[0].ma]||{}).ten||''}-${hd} (${dmy(z.xs[0].ngayMua)})`;
      z.xs.forEach(x=>{ const it=items[x.ma]||{}; const kho=String(it.kho||'152'); const tt=Math.round(num(x.tt)), thue=Math.round(num(x.thueGTGT)); rc.tt+=tt; rc.th+=thue;
        const row=[++stt,'Mua hàng trong nước nhập kho','Chưa thanh toán', z.kem?'Nhận kèm hóa đơn':'Không kèm hóa đơn', x.ngayNhap, x.ngayNhap, pn, z.kem?x.mauSo||'':'', z.kem?x.kyHieu||'':'', z.kem?hd:'', z.kem?x.ngayMua:'', x.maNCC||'', o.ncc, dg, x.ma, it.ten||'', MAKHO[kho]||kho, TKKHO[kho]||kho, 331, it.dvt||'', num(x.sl), num(x.donGia), tt, '', '', '', 1];
        if (z.kem) { if (x.thueSuat!=='' && x.thueSuat!=null) row[23]=pct(x.thueSuat); row[24]=thue; row[25]=1331; rc.wk+=tt; rc.yk+=thue; }
        else { rc.wn+=tt; if (thue) { nvk.push([nvk.length+1, x.ngayMua, x.ngayMua, `NVK${base.slice(2)}`, baseDg, baseDg, 1331, 331, thue, x.maNCC||'', baseDg, tt, x.thueSuat!=='' && x.thueSuat!=null ? pct(x.thueSuat) : '', '', thue, 1331, x.ngayMua, hd, x.mauSo||'', x.kyHieu||'', 1, x.maNCC||'', o.ncc]); rc.nm+=tt; rc.np+=thue; } }
        row._hd=hd; /* để ô tìm theo số hóa đơn ra cả dòng không kèm hóa đơn */ mua.push(row); }); });
    ds.push([base, hd, rc.tt, rc.th]);
    dc.push([hd, o.ncc, ngHD, rc.tt, rc.th, rc.wk, rc.wn, rc.wk+rc.wn, rc.wk+rc.wn-rc.tt, rc.yk, rc.np, rc.yk+rc.np, rc.yk+rc.np-rc.th, rc.nm, rc.th ? '' : 'Hóa đơn không có thuế GTGT (hộ KD / cá nhân) – phần không kèm HĐ không cần NVK']); });
  // thiếu thuế suất: ô trống (0 = không chịu thuế thì không báo)
  const thieu=inv.filter(o=>o.rows.some(r=>r.thueSuat===''||r.thueSuat==null)).map(o=>o.hd);
  // số phiếu trùng, chỉ khác số 0 đầu (117 và 00000117 cùng ngày hóa đơn) – so với mọi hóa đơn mua đã nhập
  const b0=o=>o.rows[0].ngayMua+'|'+o.hd.trim().replace(/^0+(?=.)/,''), nh={}; [...G.values()].forEach(o=>{ (nh[b0(o)]=nh[b0(o)]||new Set()).add(o.hd.trim()); });
  const khac0=[...new Set(inv.map(b0))].filter(k=>nh[k].size>1).map(k=>[...nh[k]].map(s=>`NK${k.split('|')[0].replace(/-/g,'').slice(2)}-${s}`));
  const tot=(n, cols, rows)=>{ const r=Array(n).fill('x'); cols.forEach(c=>r[c]=sum(rows,x=>num(x[c]))); return r; };
  const s=(rows,cols)=>{ const r=['Tổng cộng']; cols.forEach(c=>r[c]=sum(rows,x=>num(x[c]))); return r; };
  return {mua, nvk, ds, dc, thieu, khac0, inv:inv.length, totMua: mua.length ? tot(27,[22,24],mua) : null, totNvk: nvk.length ? tot(23,[8,11,14],nvk) : null, totDs: s(ds,[2,3]), totDc: s(dc,[3,4,5,6,7,8,9,10,11,12,13]), lech: dc.filter(r=>Math.abs(r[8])>0.5||Math.abs(r[12])>0.5).length};
}
function exportMuaNVK(b, wb){
  const mk=(hdr, rows, tot, cols, boldRows)=>{ const ws=XW.aoa_to_sheet(hdr.concat(rows, tot?[tot]:[])); ws._bold=new Set(boldRows); ws['!cols']=cols.map(w=>({wch:w})); ws['!freeze']={x:0,y:hdr.length}; return ws; };
  XW.book_append_sheet(wb, mk(MH_HDR, b.mua, b.totMua, [6,16,16,18,12,12,22,10,10,10,12,12,36,44,12,36,8,10,10,8,10,12,14,8,12,8,8], [0,7,8+b.mua.length]), 'Mua hang trong nuoc ');
  XW.book_append_sheet(wb, mk(NV_HDR, b.nvk, b.totNvk, [6,12,12,22,44,44,8,8,12,12,44,14,8,8,12,8,12,10,10,10,8,12,40], [0,7,8+b.nvk.length]), 'Nghiep vu khac');
  XW.book_append_sheet(wb, mk(DS_HDR, b.ds, b.totDs, [20,12,18,14], [0,2]), 'DS HD chuyen ngay');
  XW.book_append_sheet(wb, mk(DC_HDR, b.dc, b.totDc, [8,40,12,15,14,16,16,16,10,14,14,14,10,16,48], [0,2]), 'Doi chieu HD');
}
function vXuatPhieu(m){
  const p=P(); if(!p) return noData(m); if (['xg','ng'].includes(m.dataset.ptab)) m.dataset.ptab='xk'; if (['mh','nv','ds','dc'].includes(m.dataset.ptab)) { m.dataset.hsh=m.dataset.ptab; m.dataset.ptab='hd'; } const tab=m.dataset.ptab||'xk'; m.dataset.ptab=tab; const xk=buildXK(p), nk=buildNK(p); const k=ktSettings();
  const prev = (rows, hdr) => `<div class="tw"><table><thead><tr>${hdr[hdr.length-1].map(h=>`<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.slice(0,400).map(r=>`<tr>${r.map((v,i)=>`<td class="${i===13?'n':''}">${esc((i===1||i===2)?fmtD(v):(i===13?fmtQ(v):v))}</td>`).join('')}</tr>`).join('')}</tbody></table></div>${rows.length>400?`<div class="small mut">Chỉ xem trước 400/${rows.length} dòng – tệp xuất có đủ.</div>`:''}`;
  const mv0=buildMuaNVK(); const gcb=buildGCHKD(); const ctKho=ctIssues([...xk,...nk].map(r=>r[3])), ctHD=ctOfHD(mv0);
  // Tìm số hóa đơn: trùng đúng số (bỏ số 0 đầu) → chỉ hóa đơn đó; không thì các số có chứa phần đã gõ. Chỉ lọc phần xem, file Xuất Excel luôn đủ.
  let mv=mv0, tim=''; const qHD=tab==='hd'?normQ(String(search||'').trim()):''; if (qHD) { const nz=s=>normQ(String(s)).replace(/^0+(?=.)/,''); const all=[...new Set(mv0.ds.map(r=>String(r[1])))], dung=all.filter(s=>nz(s)===nz(qHD)); const hit=new Set(dung.length?dung:all.filter(s=>normQ(s).includes(qHD))); const loc=(a,i)=>a.filter(r=>hit.has(String(r[i])));
    const mua=mv0.mua.filter(r=>hit.has(r._hd)), nvk=loc(mv0.nvk,17), ds=loc(mv0.ds,1), dc=loc(mv0.dc,0); const T=(t,rows,cols)=>{ if (!t) return t; const r=t.slice(); cols.forEach(c=>r[c]=sum(rows,x=>num(x[c]))); return r; };
    mv=Object.assign({}, mv0, {mua, nvk, ds, dc, totMua:mua.length?T(mv0.totMua,mua,[22,24]):null, totNvk:nvk.length?T(mv0.totNvk,nvk,[8,11,14]):null, totDs:T(mv0.totDs,ds,[2,3]), totDc:T(mv0.totDc,dc,[3,4,5,6,7,8,9,10,11,12,13])}); tim=`${hit.size} hóa đơn · ${mua.length} dòng mua hàng`; } const fc=v=>/^\d{4}-\d{2}-\d{2}$/.test(String(v))?fmtD(v):v;
  const prev2 = (hdr, rows, tot) => { const all=tot?rows.concat([tot]):rows; return `<div class="tw"><table><thead><tr>${hdr[hdr.length-1].map(h=>`<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${all.length?all.map((r,ri)=>`<tr${tot&&ri===all.length-1?' class="tot"':''}>${hdr[hdr.length-1].map((_,i)=>{ const v=r[i]; return typeof v==='number' ? `<td class="n">${fmtN(v)}</td>` : `<td>${esc(fc(v??''))}</td>`; }).join('')}</tr>`).join(''):`<tr><td colspan="${hdr[hdr.length-1].length}" class="mut">${qHD?`Không có hóa đơn <b>${esc(search)}</b> chuyển ngày nhập kho về kỳ đang xem`:'Không có hóa đơn chuyển ngày nhập kho trong kỳ'}</td></tr>`}</tbody></table></div>`; };
  const T=(k,t)=>`<button data-t="${k}" class="${tab===k?'act':''}">${t}</button>`;
  m.innerHTML = head(`File tải dữ liệu kế toán (mẫu ASP) – ${fmtKy(selKy)}`, `<button class="btn p" id="exBoth">${IC.exp}Xuất Excel</button>`) +
  `  <div class="tabs">${T('xk','Phiếu xuất kho (XK NVL)')}${T('nk','Phiếu nhập kho (NK TP)')}${T('gc','Chi phí gia công HKD'+(gcb.pm!==gcb.tong?' <span style="color:#dc2626">(chưa khớp)</span>':''))}${T('hd','File tải hóa đơn chuyển ngày nhập kho'+(mv.lech?` <span style="color:#dc2626">(${mv.lech} lệch)</span>`:''))}</div>` + (tab==='xk' ? ctBox(ctKho)+prev(xk, XK_HDR) : tab==='nk' ? ctBox(ctKho)+prev(nk, NK_HDR) : tab==='gc' ? gcPrev(gcb, prev2) : (()=>{ const sh=m.dataset.hsh||'mh'; const S=(k,t)=>`<button class="btn s${sh===k?' p':''}" data-hsh="${k}">${t}</button>`;
    return ctBox(ctHD)+`<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin:0 0 8px">${S('mh','Mua hàng trong nước')}${S('nv','Nghiệp vụ khác')}${S('ds','DS HĐ chuyển ngày')}${S('dc','Đối chiếu HĐ')}<input type="text" id="q" placeholder="Tìm số hóa đơn…" value="${esc(search)}" style="width:200px;margin-left:10px"><span class="small mut">${tim}</span></div>` + (sh==='nv' ? prev2(NV_HDR, mv.nvk, mv.totNvk) : sh==='ds' ? prev2(DS_HDR, mv.ds, mv.ds.length?mv.totDs:null) : sh==='dc' ? prev2(DC_HDR, mv.dc, mv.dc.length?mv.totDc:null) : prev2(MH_HDR, mv.mua, mv.totMua)); })());
  bindKy(); bindSearch(); m.querySelectorAll('.tabs button').forEach(b=>b.onclick=()=>{ m.dataset.ptab=b.dataset.t; render(); });
  $('#exBoth').onclick=()=>ctGuard([...ctKho, ...ctHD], ()=>{ const wb=XW.book_new(); XW.book_append_sheet(wb, sheetWithDates(XK_HDR, xk), 'XK NVL'); XW.book_append_sheet(wb, sheetWithDates(NK_HDR, nk), 'NK TP'); if (gcb.rows.length) XW.book_append_sheet(wb, gcSheet(gcb), 'GC HKD'); if (mv0.inv) exportMuaNVK(mv0, wb); saveWb(wb, `KeToan_ASP_${String(selKy).replace(/[^0-9A-Za-z_-]+/g,'_')}.xlsx`); });
  if ($('#gcMaNCC')) $('#gcMaNCC').onclick=gcMaNCCDialog;
  if ($('#gcXuat')) $('#gcXuat').onclick=()=>{ if (!gcb.rows.length) return toast('Kỳ này chưa có dữ liệu gia công HKD'); const wb=XW.book_new(); XW.book_append_sheet(wb, gcSheet(gcb), 'Mua hang trong nuoc'); saveWb(wb, `Tai_GiaCong_HKD_${String(selKy).replace(/[^0-9A-Za-z_-]+/g,'_')}.xlsx`); };
  m.querySelectorAll('[data-hsh]').forEach(b=>b.onclick=()=>{ m.dataset.hsh=b.dataset.hsh; render(); });
}
// ---- Chi phí gia công HKD theo ngày: Nợ 6277 (đối tượng THCP = mã nhập kho) / Có 331 (HKD) – lấy từ Bảng kê mua HKD ----
const GC_HDR = [['FILE MẪU CHỨNG TỪ MUA HÀNG TRONG NƯỚC ĐỂ NHẬP VÀO PHẦN MỀM ASP KẾ TOÁN'],['Hướng dẫn:'],['- Điền dữ liệu vào các cột tương ứng trên file này'],['- Các cột có dấu (*) là những cột bắt buộc'],['- Nếu muốn nhập nhiều thông tin hơn người dùng có thể tải mẫu đầy đủ/hoặc tự thêm cột trên mẫu cơ bản'],['- Các dòng dữ liệu phía dưới chỉ là ví dụ minh họa'],['','','','','','','','','','Chi tiết hàng tiền'],
  ['Hình thức mua hàng','Phương thức thanh toán','Nhận kèm hóa đơn','Ngày hạch toán (*)','Ngày chứng từ (*)','Số phiếu nhập (*)','Mã nhà cung cấp','Tên nhà cung cấp','Diễn giải','Mã hàng','Tên hàng','Mã kho','TK kho/TK chi phí (*)','TK công nợ/TK tiền (*)','ĐVT','Số lượng','Đơn giá','Thành tiền','Số Lệnh sản xuất','Mã khoản mục chi phí','Mã đối tượng THCP']];
const hkdMaNCC = h => ((state.settings.hkdInfo||{})[h]||{}).maNCC || '';
function buildGCHKD(){ const items=itemMap(); const k=ktSettings(); const dm = d => d ? `${d.slice(8,10)}/${d.slice(5,7)}/${d.slice(0,4)}` : '';
  const R=state.hkdbk.filter(r=>!r._new && r.ngay && selHas(r.ngay) && r.hkd && num(r.tt)).slice().sort((a,b)=>(a.ngay+a.hkd+a.khau+a.ma).localeCompare(b.ngay+b.hkd+b.khau+b.ma));
  const so={}; const nCT={}; const rows=R.map((r,i)=>{ const key=r.ngay+'|'+r.hkd; if (!so[key]) { const d=r.ngay.replace(/-/g,'').slice(2); nCT[d]=(nCT[d]||0)+1; so[key]=`GC${d}-${String(nCT[d]).padStart(2,'0')}`; }
    const it=items[r.ma]||{}; const dg=`Chi phí gia công ${r.hkd} ngày ${dm(r.ngay)}`;
    return ['Mua hàng trong nước không qua kho','Chưa thanh toán','Không kèm hóa đơn', r.ngay, r.ngay, so[key], hkdMaNCC(r.hkd), r.hkd, dg, '', `Gia công ${r.khau||''} - ${it.ten||r.ma}`.replace('  ',' '), '', k.tkGCNo, k.tkGCCo, it.dvt||'Đôi', round(num(r.sl),2), num(r.donGia), Math.round(num(r.tt)), '', '', r.ma]; });
  /* kiểm tra bảng kê đã lập lại sau lần tính giá thành gần nhất chưa: so tổng tiền gia công HKD của các lệnh trong kỳ (trừ Vĩnh Thuận) */
  let pm=0; try { const c=calc(); Object.values(c.periods).forEach(P=>(P.gcRows||[]).forEach(x=>{ if (x.hkd && x.hkd!==DV_VINHTHUAN && x.tt>0 && x.ngay && selHas(x.ngay)) pm+=num(x.tt); })); } catch(e){}
  const tong=sum(rows,r=>r[17]); const tot=['Tổng cộng',null,null,null,null,null,null,null,null,null,null,null,null,null,null,sum(rows,r=>r[15]),null,tong,null,null,null];
  return {rows, tot, tong, pm:Math.round(pm), soCT:Object.keys(so).length, thieuMa:[...new Set(R.filter(r=>!hkdMaNCC(r.hkd)).map(r=>r.hkd))]}; }
function gcMaNCCDialog(){ const hs=[...new Set(state.hkdbk.map(r=>r.hkd).filter(Boolean))].sort(); const I=state.settings.hkdInfo||{};
  modal(`<h3>Mã nhà cung cấp của HKD trên phần mềm kế toán</h3><div class="tw" style="max-height:60vh"><table><thead><tr><th>Hộ kinh doanh</th><th>Mã đối tượng (NCC)</th></tr></thead><tbody>${hs.map((h,i)=>`<tr><td>${esc(h)}</td><td><input type="text" data-mi="${i}" value="${esc((I[h]||{}).maNCC||'')}" style="width:180px"></td></tr>`).join('')}</tbody></table></div>
  <div style="text-align:right;margin-top:10px"><button class="btn" id="mnC">Hủy</button> <button class="btn p" id="mnS">${IC.save}Lưu</button></div>`);
  $('#mnC').onclick=closeModal; $('#mnS').onclick=()=>{ const J=Object.assign({}, state.settings.hkdInfo||{}); document.querySelectorAll('#modal input[data-mi]').forEach(inp=>{ const h=hs[+inp.dataset.mi]; J[h]=Object.assign({}, J[h]||{}, {maNCC:inp.value.trim()}); }); state.settings.hkdInfo=J; changed(); closeModal(); render(); toast('Đã lưu mã nhà cung cấp'); }; }
/* file tải: đúng mẫu "Mua hàng không qua kho, không hóa đơn" của ASP – không có dòng tổng để tải thẳng */
function gcSheet(b){ const ws=XW.aoa_to_sheet(GC_HDR.concat(b.rows)); ws._bold=new Set([0, GC_HDR.length-1]); ws['!cols']=[19,13,13,20,19,17,13,22,35,18,28,12,15,13,10,15,13,13,14,18,16].map(w=>({wch:w})); ws['!freeze']={x:0,y:GC_HDR.length}; return ws; }
function gcPrev(b, prev2){ const ok=b.pm===b.tong;
  return `<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin:0 0 8px"><span class="small">${fmtQ(b.soCT)} chứng từ · ${fmtQ(b.rows.length)} dòng · tổng <b>${fmtN(b.tong)}</b></span>${ok?'<span class="pill ok">Khớp giá thành</span>':`<span class="pill bad">Lệch giá thành ${fmtN(b.tong-b.pm)} – bấm Lập bảng kê ở Bảng kê mua HKD</span>`}${b.thieuMa.length?`<span class="pill warn">${b.thieuMa.length} HKD chưa có mã NCC</span>`:''}<span class="sp"></span><button class="btn s" id="gcMaNCC">Mã NCC của HKD</button> <button class="btn s p" id="gcXuat">${IC.exp||''}Xuất file tải gia công HKD</button></div>` + prev2(GC_HDR, b.rows, b.rows.length?b.tot:null); }

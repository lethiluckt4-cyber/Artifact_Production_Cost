/* Màn hình Đối chiếu hóa đơn với doanh thu sàn (Shopee, TikTok) – mở từ nút trong Bán hàng / Xuất kho.
   Người dùng nạp file Excel: file lũy kế tháng trước (do phần mềm xuất), sổ chi tiết bán hàng MISA, báo cáo TikTok, báo cáo Shopee → Kiểm tra → Xuất Excel lũy kế. */
'use strict';
const DCSF = {lk:null, so:[], tt:[], sp:[], thay:[]}; let DCSR = null;
async function dcsDocFile(f){ const wb=XLSX.read(await f.arrayBuffer(), {type:'array', cellDates:false});
  const fixRef=ws=>{ try { const r=ws['!ref']?XLSX.utils.decode_range(ws['!ref']):null; if (r && r.e.r>=3) return; let R=0, Cc=0; Object.keys(ws).forEach(k=>{ if (k[0]==='!') return; const a=XLSX.utils.decode_cell(k); if (a.r>R) R=a.r; if (a.c>Cc) Cc=a.c; }); ws['!ref']=XLSX.utils.encode_range({s:{r:0,c:0}, e:{r:R, c:Cc}}); } catch(e){} };   /* file sàn ghi sai vùng dữ liệu (dimension = A1) → tính lại theo ô thực có */
  const get=n=>{ fixRef(wb.Sheets[n]); return XLSX.utils.sheet_to_json(wb.Sheets[n], {header:1, raw:true, defval:''}); }; return {wb, names:wb.SheetNames, get}; }
const dcsSheet = (names, ten) => names.find(n=>dcsN(n)===dcsN(ten));
const dcsKD = s => dcsN(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').replace(/[^a-z0-9]+/g,' ').trim();
const dcsDuong = f => f.webkitRelativePath || f.name;
/* Gian hàng TikTok = tên thư mục chứa file (file sàn cùng tên “T11 - 26.xlsx” ở mỗi gian hàng). So khớp không dấu với danh sách gian hàng ở Cấu hình; không khớp thì lấy đúng tên thư mục. */
function dcsDoanGH(f, ds){ const parts=dcsDuong(f).split('/'); const dirs=parts.slice(0,-1).reverse();
  for (const d of dirs) { const k=dcsKD(d); const g=ds.find(x=>dcsKD(x)===k) || ds.find(x=>k.includes(dcsKD(x))); if (g) return g; }
  const k=dcsKD(f.name); const g=ds.find(x=>k.includes(dcsKD(x))); if (g) return g; if (/dep da/.test(k)) return ds.find(x=>/dep da/.test(dcsKD(x)))||ds[0]||'';
  return dirs[0] || ds[0] || ''; }
function vDoiChieuSan(m){ if (typeof XLSX==='undefined') { m.innerHTML=head('Đối chiếu hóa đơn với doanh thu sàn')+`<div class="card">Thư viện đọc Excel chưa tải được – kiểm tra kết nối mạng rồi tải lại trang.</div>`; return; }
  const cfg=dcsCfg(); const fd=d=>d?d.split('-').reverse().join('/'):''; const tien=v=>fmtTien?fmtTien(v):fmtN(v);
  const ghOpt=(san, v)=>{ const L=[...(cfg.gianHang[san]||[])]; if (v && !L.includes(v)) L.push(v); return L.map(g=>`<option${g===v?' selected':''}>${esc(g)}</option>`).join(''); };
  const fList=(arr, san)=>arr.map((x,i)=>`<div class="small" style="display:flex;gap:6px;align-items:center;margin-top:3px"><span>📄 ${esc(dcsDuong(x.f))}</span>${san==='TikTok'?`<select data-gh="${i}">${ghOpt('TikTok', x.gh)}</select>`:''}<button class="btn" data-xoa="${san}|${i}" title="Bỏ file">✕</button></div>`).join('');
  const R=DCSR; const C=R&&R.C;
  m.innerHTML = head('Đối chiếu hóa đơn với doanh thu sàn TMĐT', `<button class="btn" id="dcsBack">← Bán hàng / Xuất kho</button>`) + `
  <div class="card">
    <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px">${[
      ['① File lũy kế đã chốt tháng trước', `<label class="btn">📄 Chọn file<input type="file" id="dcsLK" accept=".xlsx,.xlsm,.xls" style="display:none"></label>`, DCSF.lk?`<div class="small" style="display:flex;gap:6px;align-items:center;margin-top:6px"><span>📄 ${esc(DCSF.lk.name)}</span><button class="btn" data-xoa="LK|0" title="Bỏ file">✕</button></div>`:'', !!DCSF.lk],
      ['② Sổ chi tiết bán hàng (MISA)', `<label class="btn">📄 Chọn file<input type="file" id="dcsSo" accept=".xlsx,.xlsm,.xls" multiple style="display:none"></label>`, `<div class="small mut" style="margin-top:6px">Cột bắt buộc (ghi đúng tên): ${DCS_SO_COT.map(c=>`<b>${esc(c)}</b>`).join(' · ')}</div>`+fList(DCSF.so,'SO'), DCSF.so.length>0],
      ['③ Báo cáo TikTok', `<label class="btn">📁 Chọn thư mục<input type="file" id="dcsTT" webkitdirectory directory multiple style="display:none"></label>`, fList(DCSF.tt,'TikTok'), DCSF.tt.length>0],
      ['④ Báo cáo Shopee', `<label class="btn">📁 Chọn thư mục<input type="file" id="dcsSP" webkitdirectory directory multiple style="display:none"></label>`, fList(DCSF.sp,'Shopee'), DCSF.sp.length>0],
      ['⑤ HĐ thay thế xuất về tháng trước', `<label class="btn">📄 Chọn file<input type="file" id="dcsThay" accept=".xlsx,.xlsm,.xls" multiple style="display:none"></label>`, `<div class="small mut" style="margin-top:6px">Không bắt buộc. Cột bắt buộc (ghi đúng tên): ${DCS_TT_FILE_COT.map(c=>`<b>${esc(c)}</b>`).join(' · ')}</div>`+fList(DCSF.thay,'THAY'), DCSF.thay.length>0, true]
    ].map(([t,b,l,ok,full])=>`<div style="border:1px solid #e5e7eb;border-radius:10px;padding:10px 12px;min-height:76px;${full?'grid-column:1/-1;':''}${ok?'background:#f0fdf4;border-color:#bbf7d0':''}"><div style="display:flex;align-items:center;justify-content:space-between;gap:10px"><b>${ok?'✓ ':''}${t}</b>${b}</div>${l}</div>`).join('')}</div>
    <details style="margin-top:10px"><summary><b>Cấu hình</b></summary>
      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:8px" class="small">
        <label>Tiền tố mã đơn → sàn<br><input id="cfTT" style="width:100%" value="${esc((cfg.tienTo||[]).map(x=>x.p+'='+x.san).join('; '))}"></label>
        <label>Mã KH công nợ sàn<br><input id="cfKH" style="width:100%" value="${esc(Object.entries(cfg.khSan||{}).map(([s,k])=>s+'='+k).join('; '))}"></label>
        <label>Gian hàng (Sàn: gh1, gh2; …)<br><input id="cfGH" style="width:100%" value="${esc(Object.entries(cfg.gianHang||{}).map(([s,a])=>s+': '+a.join(', ')).join('; '))}"></label>
        <label>MST người bán cá nhân<br><input id="cfMCN" value="${esc(cfg.mstCaNhan)}"></label>
        <label>MST công ty<br><input id="cfMCT" value="${esc(cfg.mstCty)}"></label>
        <label>Ngày gian hàng chuyển sang Cty<br><input type="date" id="cfNC" value="${esc(cfg.ngayCty)}"></label>
        <label>Ngưỡng HĐ cuối tháng (số ngày trước ngày cuối kỳ)<br><input type="number" id="cfNG" value="${cfg.nguong}" style="width:80px"></label>
        <label>Sai số làm tròn (&lt; đồng)<br><input type="number" id="cfSS" value="${cfg.saiSo}" style="width:80px"></label>
        <label>Thuế suất GTGT (%)<br><input type="number" id="cfTS" value="${cfg.thueSuat}" style="width:80px"></label>
        <label style="grid-column:1/-1">Quyết định nghiệp vụ đã chốt (in trên báo cáo)<br><input id="cfQD" style="width:100%" value="${esc(cfg.quyetDinh)}"></label>
      </div><div style="margin-top:6px"><button class="btn" id="cfLuu">Lưu cấu hình</button> <button class="btn" id="cfMD">Về mặc định</button></div></details>
    <div style="margin-top:12px;display:flex;gap:10px;align-items:center;flex-wrap:wrap"><button class="btn p" id="dcsChay">▶ Kiểm tra &amp; xuất Excel</button>${R && R.ok ? `<span style="color:#15803d">✓ Đã xuất file <b>${esc(R.ten)}</b></span> <button class="btn" id="dcsXuat">${IC.exp}Tải lại file</button>` : ''}</div></div>` + (R && !R.ok ? dcsLoiHtml(R) : '');
  // gắn sự kiện
  $('#dcsBack').onclick=()=>{ view='d_sales'; render(); };
  const addF=(id, arr, gh)=>{ $(id).onchange=e=>{ [...e.target.files].forEach(f=>{ const x={f}; if (gh) x.gh = dcsDoanGH(f, cfg.gianHang.TikTok||[]); arr.push(x); }); vDoiChieuSan(m); }; };
  /* ③ ④: chọn thư mục – nhận file theo nội dung (TikTok: sheet “Chi tiết đơn hàng”; Shopee: sheet “Doanh thu”), bỏ qua file khác */
  const napTM=async (e, loai)=>{ const fs=[...(e.target.files||[])].filter(f=>/\.xlsx?$/i.test(f.name) && !/^~\$/.test(f.name)); e.target.value='';
    if (!fs.length) return toast('Thư mục đã chọn không có file Excel (.xlsx) – kiểm tra lại thư mục', 7000);
    showBusy('Đang nhận dạng file…'); let n=0; const bo=[]; try { for (const f of fs) { let names=[]; try { names=XLSX.read(await f.arrayBuffer(), {type:'array', bookSheets:true}).SheetNames; } catch(er){ bo.push(dcsDuong(f)); continue; }
      const arr = loai==='TikTok' ? DCSF.tt : DCSF.sp; const ok = loai==='TikTok' ? dcsSheet(names,'Chi tiết đơn hàng') : dcsSheet(names,'Doanh thu');
      if (!ok) { bo.push(dcsDuong(f)); continue; } if (arr.some(x=>dcsDuong(x.f)===dcsDuong(f) && x.f.size===f.size)) continue;
      arr.push(loai==='TikTok' ? {f, gh:dcsDoanGH(f, cfg.gianHang.TikTok||[])} : {f}); n++; } } finally { try { hideBusy(); } catch(er){} }
    vDoiChieuSan(m); toast(n ? `Đã nhận ${n} file ${loai}${bo.length?` · bỏ qua ${bo.length} file không phải báo cáo ${loai}`:''}` : `Không thấy file báo cáo ${loai} trong thư mục (${loai==='TikTok'?'cần sheet “Chi tiết đơn hàng”':'cần sheet “Doanh thu”'})`, 7000); };
  $('#dcsTT').onchange=e=>napTM(e,'TikTok'); $('#dcsSP').onchange=e=>napTM(e,'Shopee');
  $('#dcsLK').onchange=e=>{ DCSF.lk=e.target.files[0]||null; vDoiChieuSan(m); }; addF('#dcsSo', DCSF.so); addF('#dcsThay', DCSF.thay); 
  m.querySelectorAll('[data-gh]').forEach(s=>s.onchange=()=>{ DCSF.tt[+s.dataset.gh].gh=s.value; });
  m.querySelectorAll('[data-xoa]').forEach(b=>b.onclick=()=>{ const [k,i]=b.dataset.xoa.split('|'); if (k==='LK') DCSF.lk=null; else ({SO:DCSF.so, TikTok:DCSF.tt, Shopee:DCSF.sp, THAY:DCSF.thay}[k]).splice(+i,1); vDoiChieuSan(m); });
  $('#cfLuu').onclick=()=>{ const pp=s=>String(s||'').split(';').map(x=>x.trim()).filter(Boolean); const u={};
    u.tienTo=pp($('#cfTT').value).map(x=>{ const [p,s]=x.split('='); return {p:(p||'').trim(), san:(s||'').trim()}; }).filter(x=>x.p && x.san);
    u.khSan=Object.fromEntries(pp($('#cfKH').value).map(x=>x.split('=').map(y=>y.trim())).filter(x=>x[0]&&x[1]));
    u.gianHang=Object.fromEntries(pp($('#cfGH').value).map(x=>{ const i=x.indexOf(':'); return [x.slice(0,i).trim(), x.slice(i+1).split(',').map(y=>y.trim()).filter(Boolean)]; }).filter(x=>x[0]));
    u.mstCaNhan=$('#cfMCN').value.trim(); u.mstCty=$('#cfMCT').value.trim(); u.ngayCty=$('#cfNC').value; u.nguong=+$('#cfNG').value||10; u.saiSo=+$('#cfSS').value||1; u.thueSuat=+$('#cfTS').value||8; u.quyetDinh=$('#cfQD').value.trim();
    if (!u.tienTo.length) return toast('Tiền tố mã đơn không được để trống'); state.settings.dcSan=u; changed(); toast('Đã lưu cấu hình đối chiếu'); vDoiChieuSan(m); };
  $('#cfMD').onclick=()=>{ delete state.settings.dcSan; changed(); vDoiChieuSan(m); };
  $('#dcsChay').onclick=async()=>{ if (!DCSF.so.length && !DCSF.tt.length && !DCSF.sp.length) return toast('Chưa nạp file nào');
    showBusy('Đang đọc file…'); await new Promise(r=>setTimeout(r,50));
    try { const cfg2=dcsCfg(); let C0=null; const loi0=[];
      if (DCSF.lk) { try { const x=await dcsDocFile(DCSF.lk); C0=dcsDocLuyKe(x.get, x.names, dcsCfg()); } catch(e){ loi0.push(DCSF.lk.name+': '+e.message); } }
      const so=[], tt=[], sp=[];
      for (const x of DCSF.so) { try { const r=await dcsDocFile(x.f); so.push({ten:x.f.name, aoa:r.get(r.names[0])}); } catch(e){ loi0.push(x.f.name+': không đọc được – '+e.message); } }
      for (const x of DCSF.tt) { try { const r=await dcsDocFile(x.f); const n=dcsSheet(r.names,'Chi tiết đơn hàng'); if (!n) { loi0.push(`${dcsDuong(x.f)}: không có sheet “Chi tiết đơn hàng”`); continue; } tt.push({ten:dcsDuong(x.f), gh:x.gh, aoa:r.get(n)}); } catch(e){ loi0.push(x.f.name+': không đọc được – '+e.message); } }
      for (const x of DCSF.sp) { try { const r=await dcsDocFile(x.f); const n=dcsSheet(r.names,'Doanh thu'); if (!n) { loi0.push(`${x.f.name}: không có sheet “Doanh thu”`); continue; } const na=dcsSheet(r.names,'Adjustment'); sp.push({ten:dcsDuong(x.f), dt:r.get(n), ad:na?r.get(na):null}); } catch(e){ loi0.push(x.f.name+': không đọc được – '+e.message); } }
      const thay=[]; for (const x of DCSF.thay) { try { const r=await dcsDocFile(x.f); thay.push({ten:x.f.name, aoa:r.get(r.names[0])}); } catch(e){ loi0.push(x.f.name+': không đọc được – '+e.message); } }
      showBusy('Đang đối chiếu…'); await new Promise(r=>setTimeout(r,30));
      const src=dcsGom(so, tt, sp, cfg2, thay); src.loi.unshift(...loi0);
      DCSR = src.loi.length ? {loi:src.loi, canh:src.canh, kt:[], thang:[], C:null} : dcsChay(C0, src, cfg2); DCSR.C0=C0;
    } catch(e){ console.error(e); DCSR={loi:['Lỗi khi chạy: '+(e.message||e)], canh:[], kt:[], thang:[], C:null}; }
    finally { try { hideBusy(); } catch(e){} }
    if (DCSR.C && !DCSR.loi.length && !DCSR.kt.length) { await dcsXuatFile(); DCSR.ok=!!DCSR.ten; }
    vDoiChieuSan(m); };
  if ($('#dcsXuat')) $('#dcsXuat').onclick=()=>dcsXuatFile();
}
async function dcsXuatFile(){ showBusy('Đang tạo file Excel…'); await new Promise(r=>setTimeout(r,30));
  try { const C=JSON.parse(JSON.stringify(DCSR.C)); if (DCSR.canh && DCSR.canh.length && C.nk.length) C.nk[C.nk.length-1].dong.push(...DCSR.canh.map(x=>'Cảnh báo: '+x));
    const X=dcsXuat(C, dcsCfg()); const out=await XW.writeZ(X.wb); saveFile(X.ten, new Blob([out], {type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'})); DCSR.ten=X.ten; }
  catch(e){ console.error(e); toast('Không tạo được file: '+(e.message||e), 8000); DCSR.ten=''; } finally { try { hideBusy(); } catch(e){} } }
/* Chỉ hiện khi có lỗi (không xuất file chốt); kết quả đối chiếu xem trong file Excel */
function dcsLoiHtml(R){ const L=[...R.loi, ...R.kt]; if (!L.length) return '';
  return `<div class="card" style="border-left:4px solid #dc2626"><b style="color:#b91c1c">✕ Chưa xuất được file – cần sửa (${L.length})</b><ul class="small" style="max-height:40vh;overflow:auto">${L.slice(0,500).map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div>`; }

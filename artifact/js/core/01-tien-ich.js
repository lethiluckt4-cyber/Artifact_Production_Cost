/* Sơ đồ mã nguồn, tiện ích chung, ghi tệp Excel (XW) */
'use strict';
/* =========================================================
   PHẦN MỀM GIÁ THÀNH – nhiều năm, chuyển số dư đầu kỳ
   ========================================================= */
'use strict';

/* =====================================================================
   SƠ ĐỒ MÃ NGUỒN (để tùy biến cho công ty khác)
   PHẦN DÙNG CHUNG (giữ nguyên):
     Tiện ích · Lưu trữ (store/toDocs/fromDocs) · Giao diện (NAV, head, render)
     Lưới nhập liệu (GRID/vGrid) · Nhập Excel (importDialog/importAOA/TEMPLATE)
     Bảng kiểu Excel (enhanceTables) · Khóa kỳ · Thiết lập · Hướng dẫn
   PHẦN RIÊNG THEO CÔNG TY (sửa ở đây):
     [A] Định nghĩa dữ liệu: F (thứ tự cột), GRID (cột, công thức phụ), TEMPLATE/SAMPLES (mẫu Excel), NAV (menu)
     [B] Tính toán: calc() – giá vốn, trải định mức, 621/622/627/154, NXT, chuyển kỳ
     [C] Đề xuất: buildProposal / buildAdjProposal / applyProposalCore / proposalParams
     [D] Chuỗi tự chạy: runCalcFor / showCalcResult
     [E] Báo cáo: vTongQuan, vNXT, vGiaThanh, vNam, vCanhBao
     [F] Xuất kế toán: XK_HDR/NK_HDR, buildXK/buildNK, ktSettings
     [G] Dữ liệu mẫu: <script id="seed"> (để {} nếu không có)
   ===================================================================== */
// ---------- Tiện ích ----------
const $ = (s, el=document) => el.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/* Số âm hiển thị (1.234) màu đỏ: NEGM là ký tự ẩn đánh dấu để tô đỏ (paintNeg) */
const NEGM='\u2060'; const negWrap = t => /^-0([.,]0+)?%?$/.test(t) ? t.slice(1) : (t[0]==='-' ? NEGM+'('+t.slice(1)+')' : t);
// Tô đỏ số âm: tìm các đoạn có dấu NEGM trong trang, bọc <span class="negv">; ô nhập (input) có số âm thì chữ đỏ
function paintNeg(root){ if (!root) return; const RX=/\u2060(\([^)]*\))/g;
  if (root.nodeType===3) { root=root.parentNode; if (!root) return; }
  if (root.nodeType!==1 && root.nodeType!==11) return;
  const tw=document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {acceptNode:n=>n.nodeValue.indexOf('\u2060')<0 ? NodeFilter.FILTER_SKIP : NodeFilter.FILTER_ACCEPT}); const L=[]; while (tw.nextNode()) L.push(tw.currentNode);
  if (root.nodeType===1 && root.childNodes.length===1 && root.firstChild.nodeType===3 && root.firstChild.nodeValue.indexOf('\u2060')>=0 && !L.includes(root.firstChild)) L.push(root.firstChild);
  L.forEach(t=>{ const par=t.parentNode; if (!par) return; const tag=par.nodeName; if (tag==='SCRIPT'||tag==='STYLE'||tag==='TEXTAREA'||tag==='OPTION'||par.namespaceURI!=='http://www.w3.org/1999/xhtml') { t.nodeValue=t.nodeValue.replace(/\u2060/g,''); return; }
    const v=t.nodeValue; const f=document.createDocumentFragment(); let last=0, m; RX.lastIndex=0;
    while ((m=RX.exec(v))) { if (m.index>last) f.appendChild(document.createTextNode(v.slice(last,m.index))); const sp=document.createElement('span'); sp.className='negv'; sp.textContent=m[1]; f.appendChild(sp); last=m.index+m[0].length; }
    if (last<v.length) f.appendChild(document.createTextNode(v.slice(last).replace(/\u2060/g,''))); par.replaceChild(f, t); });
  (root.querySelectorAll ? root.querySelectorAll('input') : []).forEach(i=>{ if (i.value && i.value.indexOf('\u2060')>=0) { i.value=i.value.replace(/\u2060/g,''); i.classList.add('negv'); } });
}
function startNegPaint(){ if (startNegPaint.on) return; startNegPaint.on=1; paintNeg(document.body);
  let q=[], sch=false; const run=()=>{ sch=false; const L=q; q=[]; L.forEach(n=>{ if (n.isConnected) paintNeg(n); }); };
  new MutationObserver(recs=>{ recs.forEach(r=>{ if (r.type==='characterData') { if (r.target.nodeValue && r.target.nodeValue.indexOf('\u2060')>=0) q.push(r.target); } else r.addedNodes.forEach(n=>{ if (n.nodeType===1 || (n.nodeType===3 && n.nodeValue.indexOf('\u2060')>=0)) q.push(n); }); }); if (q.length && !sch) { sch=true; Promise.resolve().then(run); } })
    .observe(document.body, {childList:true, subtree:true, characterData:true}); }
const fmtN = (v, d=0) => { if (v==null || v==='' || isNaN(v)) return ''; return negWrap(Number(v).toLocaleString('vi-VN', {minimumFractionDigits:d, maximumFractionDigits:d})); };
const fmtQ = v => (v==null || isNaN(v)) ? '' : negWrap(Number(v).toLocaleString('vi-VN', {maximumFractionDigits:2}));   /* số lượng: tối đa 2 số lẻ */
const fmtQ4 = v => (v==null || v==='' || isNaN(v)) ? '' : negWrap(Number(v).toLocaleString('vi-VN', {maximumFractionDigits:4}));   /* định mức, tỷ lệ, số khi sửa: giữ tới 4 số lẻ */
const fmtDG = v => (v==null || v==='' || isNaN(v)) ? '' : negWrap(Number(v).toLocaleString('vi-VN', {maximumFractionDigits:2}));   /* đơn giá: tối đa 2 số lẻ */
const fmtTien = v => (v==null || v==='' || isNaN(v)) ? '' : negWrap(Math.round(Number(v)).toLocaleString('vi-VN', {maximumFractionDigits:0}));   /* trị giá: làm tròn đồng */
/* Loại cột theo tiêu đề: 'dg' đơn giá (2 số lẻ), 'tien' trị giá (làm tròn), 'sl' số lượng (2 số lẻ), '' không đổi */
const colKind = t => { t=String(t||'').replace(/<[^>]*>/g,''); if (/%|tỷ lệ|tỉ lệ|hệ số|định mức|hao hụt|ngày|tháng|số dòng|số lệnh|số mã|số lần|STT/i.test(t) && !/đơn giá|giá thành ?\/|\/ ?(đv|đơn vị|đôi|cái)/i.test(t)) return '';
  if (/đơn giá|giá thành ?\/|\/ ?(đv|đơn vị|đôi|cái|kg|m)\b|giá (bq|bình quân|mua|bán|vốn) ?(bq|bình quân|\/|đv|đơn vị)|giá bán bq|^giá (mua|bán)$/i.test(t)) return 'dg';
  if (/tiền|trị giá|giá trị|doanh (thu|số)|lãi|giá vốn|giá thành|chi phí|\bCP\b|\b62[127]\b|\b154\b|\b621\b|phí|thuế|\bGT\b|\bTT\b|công nợ|thanh toán|\(đ\)|\bđồng\b/i.test(t)) return 'tien';
  if (/\bSL\b|số lượng|số đôi|tồn|nhập|xuất|\bđôi\b|\bcái\b|\bkg\b/i.test(t)) return 'sl'; return ''; };
const fmtCot = (t, v, d) => { const k=colKind(t); if (k==='tien') return fmtTien(v); if (k==='dg') return fmtDG(v); if (k==='sl') return fmtQ(v); return fmtN(v, d||0); };
const fmtPct = v => (v===''||v==null||!num(v)) ? '' : negWrap((num(v)*100).toLocaleString('vi-VN',{maximumFractionDigits:4})+'%');
const pctIn = v => { const t=String(v==null?'':v).replace('%','').trim(); if(!t) return 0; return (/^[+-]?\d+\.\d+$/.test(t) ? parseFloat(t) : num(t))/100; };   // 8,125% · 8.125% → 0.08125
const fmtP = v => (v==null || isNaN(v)) ? '' : negWrap((v*100).toLocaleString('vi-VN', {maximumFractionDigits:1}) + '%');
const fmtD = s => { if(!s) return ''; const [y,m,d]=String(s).split('-'); return d && m && y ? `${d}/${m}/${y}` : s; };
const fmtKy = ky => { if(!ky) return ''; if(ky.startsWith('R:')) { const [,a,b]=ky.split(':'); return `${fmtD(a)} – ${fmtD(b)}`; } if(ky.length===4) return `cả năm ${ky}`; const [y,m]=ky.split('-'); return `${m}/${y}`; };
const kyOf = s => (s||'').slice(0,7);
// Đọc số người dùng gõ / dán theo kiểu Việt Nam: dấu phẩy = số lẻ, dấu chấm = hàng nghìn (0,125 → 0.125 · 950,125 → 950.125 · 1.234,5 → 1234.5 · 1.234 → 1234).
// Có cả hai dấu: dấu đứng sau là số lẻ (1,234.5 → 1234.5). Nhiều nhóm phẩy (1,234,567) = hàng nghìn. Bắt đầu bằng 0 (0.125) = số lẻ. Số thật (typeof number) giữ nguyên.
const num = v => { if (v==null || v==='') return 0; if (typeof v==='number') return v; let t=String(v).replace(/\u2060/g,'').trim().replace(/\s/g,''); { const m=t.match(/^\((.+)\)$/); if (m) t='-'+m[1].replace(/^-/,''); }
  const c=t.lastIndexOf(','), d=t.lastIndexOf('.');
  if (c>=0 && d>=0) t = c>d ? t.replace(/\./g,'').replace(',','.') : t.replace(/,/g,'');
  else if (c>=0) t = /^[+-]?\d{1,3}(,\d{3}){2,}$/.test(t) ? t.replace(/,/g,'') : t.replace(',','.');
  else if (/^[+-]?[1-9]\d{0,2}(\.\d{3})+$/.test(t)) t=t.replace(/\./g,'');
  const x=parseFloat(t); return isNaN(x)?0:x; };
// Một tờ hóa đơn mua = Số HĐ + Nhà cung cấp + Ngày HĐ (nhà cung cấp có thể dùng lại số HĐ ở ký hiệu / năm khác)
const hdKey = r => [r.hoaDon||'', r.ncc||'', r.ngayMua||''].join('\u0001');
const daysInMonth = ky => { const [y,m]=ky.split('-').map(Number); return new Date(y,m,0).getDate(); };
const nextKy = ky => { let [y,m]=ky.split('-').map(Number); m++; if(m>12){m=1;y++;} return `${y}-${String(m).padStart(2,'0')}`; };
const todayKy = () => { const d=new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`; };
const todayD = () => { const d=new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; };
/* Tháng chưa trọn (tháng hiện tại): lệnh sản xuất chỉ đề xuất đến ngày hôm nay */
const cutDay = k => k===todayKy() ? todayD() : null;
const uid = () => Math.random().toString(36).slice(2,9) + Date.now().toString(36).slice(-3);
const round = (v,d) => { if (!isFinite(v) || !v) return v||0; const sg=v<0?-1:1; const x=Number(Math.abs(v).toPrecision(15)); const t=String(x); if (t.includes('e')) { const f=Math.pow(10,d); return sg*Math.round(x*f)/f; } const r=Math.round(Number(t+'e'+d)); const rs=String(r); return sg*(rs.includes('e') ? r/Math.pow(10,d) : Number(rs+'e-'+d)); }; // làm tròn như hàm ROUND của Excel (15 chữ số); an toàn với số rất nhỏ dạng 1e-12
const sum = (a, f) => a.reduce((s,x)=>s+(f?f(x):x),0);
// Nhập nhanh ngày: "15" = ngày 15 của tháng đang xem; "15/10" = 15/10 của năm đang xem
function quickDate(v){ const t=String(v||'').trim(); if(!t) return t; const k=(typeof selKy==='string' && /^\d{4}-\d{2}$/.test(selKy)) ? selKy : (typeof selKy==='string' && /^\d{4}/.test(selKy) ? selKy.slice(0,4)+'-'+String(new Date().getMonth()+1).padStart(2,'0') : null); if(!k) return t; let m=t.match(/^(\d{1,2})$/); if(m) return `${m[1].padStart(2,'0')}/${k.slice(5,7)}/${k.slice(0,4)}`; m=t.match(/^(\d{1,2})[\/.-](\d{1,2})$/); if(m) return `${m[1].padStart(2,'0')}/${m[2].padStart(2,'0')}/${k.slice(0,4)}`; return t; }
function toISODate(v){
  if (v==null || v==='') return '';
  if (v instanceof Date) { if (isNaN(v)) return ''; return `${v.getFullYear()}-${String(v.getMonth()+1).padStart(2,'0')}-${String(v.getDate()).padStart(2,'0')}`; }
  if (typeof v==='number') { if (v<20000 || v>80000) return ''; const d = new Date(Date.UTC(1899,11,30) + Math.round(v)*86400000); return `${d.getUTCFullYear()}-${String(d.getUTCMonth()+1).padStart(2,'0')}-${String(d.getUTCDate()).padStart(2,'0')}`; }
  const s=String(v).trim();
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/); if (m) return `${m[1]}-${m[2].padStart(2,'0')}-${m[3].padStart(2,'0')}`;
  m = s.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})/); if (m) return `${m[3]}-${m[2].padStart(2,'0')}-${m[1].padStart(2,'0')}`;
  m = s.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{2})$/); if (m) return `20${m[3]}-${m[2].padStart(2,'0')}-${m[1].padStart(2,'0')}`;
  return '';
}
function toKy(v){
  if (v==null || v==='') return '';
  if (v instanceof Date || typeof v==='number') return kyOf(toISODate(v));
  const s=String(v).trim();
  let m=s.match(/^(\d{4})[-\/](\d{1,2})$/); if(m) return `${m[1]}-${m[2].padStart(2,'0')}`;
  m=s.match(/^(\d{1,2})[-\/](\d{4})$/); if(m) return `${m[2]}-${m[1].padStart(2,'0')}`;
  const d=toISODate(s); return d?kyOf(d):'';
}
function toast(msg, ms=2600){ const t=document.createElement('div'); t.className='toast'; t.textContent=msg; document.body.appendChild(t); setTimeout(()=>t.remove(), ms); }

// ---------- Ghi tệp Excel (tự ghi OOXML): phông Aptos Narrow cỡ 10.5, dòng cao 20, tiêu đề canh giữa nền xanh, dòng tổng đậm, dòng dữ liệu xen kẽ, ngày dd/mm/yyyy, tháng mm/yyyy ----------
// Dùng như SheetJS: XW.book_new / aoa_to_sheet / json_to_sheet / sheet_add_aoa / book_append_sheet / write. Đọc tệp vẫn dùng SheetJS.
const XW = (()=>{
  const FONT='Aptos Narrow', SZ=10.5, HT=20;
  const book_new = () => ({SheetNames:[], Sheets:{}, _xw:true});
  const aoa_to_sheet = aoa => ({_aoa:(aoa||[]).map(r=>(r||[]).slice()), _bold:new Set([0])});
  const json_to_sheet = json => { const keys=[]; (json||[]).forEach(o=>Object.keys(o).forEach(k=>{ if(!keys.includes(k)) keys.push(k); })); const ws=aoa_to_sheet([keys, ...(json||[]).map(o=>keys.map(k=>o[k]??''))]); ws['!cols']=keys.map(k=>({wch:Math.max(10,Math.min(40,String(k).length+2))})); return ws; };
  const sheet_add_aoa = (ws, aoa, opt) => { const o=(opt&&opt.origin)||{r:ws._aoa.length,c:0}; (aoa||[]).forEach((row,i)=>{ const r=o.r+i; while (ws._aoa.length<=r) ws._aoa.push([]); row.forEach((v,j)=>{ ws._aoa[r][o.c+j]=v; }); }); return ws; };
  const book_append_sheet = (wb, ws, name) => { let n=String(name||'Sheet').replace(/[\[\]:*?\/\\]/g,' ').slice(0,31)||'Sheet'; let k=n, i=2; while (wb.SheetNames.includes(k)) k=(n.slice(0,28)+'_'+(i++)); wb.SheetNames.push(k); wb.Sheets[k]=ws; return wb; };
  const xesc = s => String(s).replace(/[&<>"]/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g,'');
  const colName = c => { let s=''; c++; while (c>0) { const m=(c-1)%26; s=String.fromCharCode(65+m)+s; c=Math.floor((c-1)/26); } return s; };
  const serial = (y,m,d) => Math.round((Date.UTC(y,m-1,d) - Date.UTC(1899,11,30))/86400000);
  // Kiểu ô = loại số liệu × vị trí. Loại: 0 chữ, 1 ngày dd/mm/yyyy, 2 tháng mm/yyyy, 3 số nguyên #,##0, 4 số lẻ #,##0.0###, 5 phần trăm (âm → (…) đỏ)
  // Vị trí: 0 ngoài bảng, 1 ngoài bảng đậm (tên báo cáo), 2 dòng dữ liệu nhạt, 3 dòng dữ liệu đậm (tô xanh xám rất nhạt F7F9FC, xen kẽ; kẻ khung D0D7E2), 4 tiêu đề cột (đậm, nền xanh, canh giữa), 5 dòng tổng / cộng (đậm, nền xanh)
  const NV=6, sid = (k, p) => k*NV + p;
  const cell = (v, ref, pos) => {
    const S = k => { const x=sid(k,pos); return x?` s="${x}"`:''; };
    if (v==null || v==='') return pos>=2 ? `<c r="${ref}"${S(0)}/>` : '';
    if (typeof v==='object' && !(v instanceof Date) && 'v' in v && !v.pct) v=+v.v;   /* ô số dạng {v} */
    if (v && typeof v==='object' && v.pct) return isFinite(v.v) ? `<c r="${ref}"${S(v.pct===2?6:5)}><v>${v.v}</v></c>` : (pos>=2?`<c r="${ref}"${S(0)}/>`:'');
    if (v instanceof Date && !isNaN(v)) return `<c r="${ref}"${S(1)}><v>${serial(v.getFullYear(), v.getMonth()+1, v.getDate())}</v></c>`;
    if (typeof v==='number') return isFinite(v) ? `<c r="${ref}"${S(Math.abs(v-Math.round(v))<1e-9?3:4)}><v>${+v.toPrecision(15)}</v></c>` : (pos>=2?`<c r="${ref}"${S(0)}/>`:'');
    if (typeof v==='boolean') return `<c r="${ref}" t="b"${S(0)}><v>${v?1:0}</v></c>`;
    const s=String(v); let m;
    if ((m=s.match(/^(\d{4})-(\d{2})-(\d{2})$/))) return `<c r="${ref}"${S(1)}><v>${serial(+m[1],+m[2],+m[3])}</v></c>`;
    if ((m=s.match(/^(\d{4})-(\d{2})$/)) && +m[2]>=1 && +m[2]<=12) return `<c r="${ref}"${S(2)}><v>${serial(+m[1],+m[2],1)}</v></c>`;
    return `<c r="${ref}" t="inlineStr"${S(0)}><is><t xml:space="preserve">${xesc(s)}</t></is></c>`;
  };
  // độ dài hiển thị của một ô (để tự đặt độ rộng cột)
  const dlen = v => { if (v==null || v==='') return 0; if (v && typeof v==='object' && v.pct) return 8; if (v instanceof Date) return 10; if (typeof v==='boolean') return 5;
    if (typeof v==='number') { if (!isFinite(v)) return 0; const a=Math.abs(v); const t = Math.abs(v-Math.round(v))<1e-9 ? Math.round(a).toLocaleString('en-US') : a.toLocaleString('en-US',{minimumFractionDigits:1, maximumFractionDigits:4}); return t.length + (v<0?2:0) + 1; } // đúng chuỗi Excel hiện: #,##0 / #,##0.0### / (âm)
    const s=String(v); if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return 10; if (/^\d{4}-\d{2}$/.test(s)) return 7; return Math.max(...s.split('\n').map(x=>x.length)); };
  // dòng tổng / cộng: dòng được đánh dấu đậm sau phần tiêu đề, hoặc ô chữ đầu tiên của dòng bắt đầu bằng "Tổng" / "Cộng"
  const TOT_RE=/^(tổng|cộng)/i;
  const isTotRow = r => { const f=(r||[]).find(v=>v!==''&&v!=null); return typeof f==='string' && TOT_RE.test(f.trim()); };
  const sheetXml = ws => {
    const A=ws._aoa; const nz=r=>(r||[]).filter(v=>v!==''&&v!=null).length;
    // vùng bảng = từ dòng đầu đến dòng cuối có ≥ 2 ô dữ liệu (bỏ các dòng tiêu đề / ghi chú một ô)
    let r0=-1, r1=-1; A.forEach((r,i)=>{ if (nz(r)>=2) { if (r0<0) r0=i; r1=i; } });
    // tiêu đề cột = dòng đậm đầu tiên (trong 3 dòng từ r0) + các dòng đậm liền sau + 1 dòng nhóm cột ngay trên (vd "Chi tiết hạch toán"); dòng trong vùng bảng nằm trên tiêu đề (mã cột ẩn của mẫu ASP) để trơn
    let hs=r0, h1=r0; if (r0>=0) { let f=-1; for (let i=r0;i<=Math.min(r1,r0+3);i++) if (ws._bold.has(i)) { f=i; break; } if (f>=0) { h1=f; while (h1+1<=r1 && ws._bold.has(h1+1)) h1++; hs=Math.max(r0, f-1); } }
    const pos=[]; let band=0; A.forEach((r,i)=>{ const inT = r0>=0 && i>=hs && i<=r1;
      if (!inT) { pos[i] = ws._bold.has(i) ? 1 : 0; return; }
      if (i<=h1) { pos[i]=4; band=0; return; }
      if (ws._bold.has(i) || isTotRow(r)) { pos[i]=5; band=0; return; }
      pos[i] = (band++ % 2) ? 3 : 2; });
    const maxC = r0<0 ? 0 : Math.max(...A.slice(r0, r1+1).map(r=>(r||[]).length));
    const W=[]; const a0=r0<0?0:r0; (r0<0 ? A : A.slice(r0, r1+1)).forEach((r,k)=>{ const bf=(pos[a0+k]===4||pos[a0+k]===5)?1.12:1; (r||[]).forEach((v,j)=>{ W[j]=Math.max(W[j]||0, Math.ceil(dlen(v)*bf)); }); });
    const given=ws['!cols']||[]; const nCol=Math.max(W.length, given.length);
    const cols = Array.from({length:nCol},(_,i)=>{ const w = W[i] ? Math.min(60, Math.max(7, W[i]+2)) : (given[i]&&given[i].wch ? given[i].wch : 0); return w?`<col min="${i+1}" max="${i+1}" width="${w+1}" customWidth="1"/>`:''; }).join('');
    const rows = A.map((r,i)=>{ const inT = r0>=0 && i>=hs && i<=r1; const n = inT ? Math.max(maxC, (r||[]).length) : (r||[]).length;
      let cs=''; for (let j=0;j<n;j++) cs += cell((r||[])[j], colName(j)+(i+1), inT && j>=maxC ? 0 : pos[i]); return cs?`<row r="${i+1}" ht="${HT}" customHeight="1">${cs}</row>`:''; }).join('');
    const fz=ws['!freeze']; const sv = fz ? `<sheetViews><sheetView workbookViewId="0"><pane${fz.x?` xSplit="${fz.x}"`:''}${fz.y?` ySplit="${fz.y}"`:''} topLeftCell="${colName(fz.x||0)}${(fz.y||0)+1}" activePane="${fz.x&&fz.y?'bottomRight':fz.x?'topRight':'bottomLeft'}" state="frozen"/></sheetView></sheetViews>` : '';
    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">${sv}<sheetFormatPr defaultRowHeight="${HT}" customHeight="1"/>${cols?`<cols>${cols}</cols>`:''}<sheetData>${rows}</sheetData></worksheet>`;
  };
  // styles.xml: 6 loại số liệu × 6 vị trí = 36 kiểu ô (xem sid)
  const STYLES = (()=>{ const FMT=[0,164,165,166,168,167,9];   /* 9 = 0% (không số lẻ) */
    // vị trí: [font (0 thường, 1 đậm), nền (0 không, 2 xanh tiêu đề, 3 dòng xen kẽ), khung, canh]
    const P=[[0,0,0,''],[1,0,0,''],[0,0,1,'<alignment vertical="center"/>'],[0,3,1,'<alignment vertical="center"/>'],[1,2,1,'<alignment horizontal="center" vertical="center"/>'],[1,2,1,'<alignment vertical="center"/>']];
    const xfs=[]; FMT.forEach(f=>P.forEach(([fo,fi,b,al])=>{ xfs.push(`<xf numFmtId="${f}" fontId="${fo}" fillId="${fi}" borderId="${b}" xfId="0"${f?' applyNumberFormat="1"':''}${fo?' applyFont="1"':''}${fi?' applyFill="1"':''}${b?' applyBorder="1"':''}${al?` applyAlignment="1">${al}</xf>`:'/>'}`); }));
    const font=b=>`<font>${b?'<b/>':''}<sz val="${SZ}"/><name val="${FONT}"/><family val="2"/></font>`;
    const fill=c=>`<fill><patternFill patternType="solid"><fgColor rgb="${c}"/><bgColor indexed="64"/></patternFill></fill>`;
    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="5"><numFmt numFmtId="164" formatCode="dd/mm/yyyy"/><numFmt numFmtId="165" formatCode="mm/yyyy"/><numFmt numFmtId="166" formatCode="#,##0;[Red]\(#,##0\)"/><numFmt numFmtId="167" formatCode="0.0%;[Red]\(0.0%\)"/><numFmt numFmtId="168" formatCode="#,##0.0###;[Red]\(#,##0.0###\)"/></numFmts><fonts count="2">${font(0)}${font(1)}</fonts><fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>${fill('FFBDD7EE')}${fill('FFF7F9FC')}</fills><borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left style="thin"><color rgb="FFD0D7E2"/></left><right style="thin"><color rgb="FFD0D7E2"/></right><top style="thin"><color rgb="FFD0D7E2"/></top><bottom style="thin"><color rgb="FFD0D7E2"/></bottom><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="${xfs.length}">${xfs.join('')}</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`; })();
  // ZIP (lưu không nén) + CRC32
  const CRC = (()=>{ const t=new Uint32Array(256); for (let n=0;n<256;n++){ let c=n; for (let k=0;k<8;k++) c = c&1 ? 0xEDB88320^(c>>>1) : c>>>1; t[n]=c>>>0; } return t; })();
  const crc32 = u => { let c=0xFFFFFFFF; for (let i=0;i<u.length;i++) c = CRC[(c^u[i])&0xFF]^(c>>>8); return (c^0xFFFFFFFF)>>>0; };
  const zip = files => { const enc=new TextEncoder(); const parts=[], central=[]; let off=0;
    files.forEach(([name, text])=>{ const nm=enc.encode(name), data=enc.encode(text), crc=crc32(data);
      const h=new DataView(new ArrayBuffer(30)); h.setUint32(0,0x04034b50,true); h.setUint16(4,20,true); h.setUint16(6,0x0800,true); h.setUint16(8,0,true); h.setUint16(10,0,true); h.setUint16(12,0x21,true); h.setUint32(14,crc,true); h.setUint32(18,data.length,true); h.setUint32(22,data.length,true); h.setUint16(26,nm.length,true); h.setUint16(28,0,true);
      parts.push(new Uint8Array(h.buffer), nm, data);
      const c=new DataView(new ArrayBuffer(46)); c.setUint32(0,0x02014b50,true); c.setUint16(4,20,true); c.setUint16(6,20,true); c.setUint16(8,0x0800,true); c.setUint16(10,0,true); c.setUint16(12,0,true); c.setUint16(14,0x21,true); c.setUint32(16,crc,true); c.setUint32(20,data.length,true); c.setUint32(24,data.length,true); c.setUint16(28,nm.length,true); c.setUint32(42,off,true);
      central.push(new Uint8Array(c.buffer), nm); off += 30+nm.length+data.length; });
    const csz=central.reduce((s,a)=>s+a.length,0); const e=new DataView(new ArrayBuffer(22)); e.setUint32(0,0x06054b50,true); e.setUint16(8,files.length,true); e.setUint16(10,files.length,true); e.setUint32(12,csz,true); e.setUint32(16,off,true);
    const all=[...parts, ...central, new Uint8Array(e.buffer)]; const out=new Uint8Array(all.reduce((s,a)=>s+a.length,0)); let p=0; all.forEach(a=>{ out.set(a,p); p+=a.length; }); return out; };
  const filesOf = wb => { const n=wb.SheetNames.length;
    return [['[Content_Types].xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${wb.SheetNames.map((_,i)=>`<Override PartName="/xl/worksheets/sheet${i+1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`],
      ['_rels/.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
      ['xl/workbook.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${wb.SheetNames.map((s,i)=>`<sheet name="${xesc(s)}" sheetId="${i+1}"${wb.Sheets[s]._hidden?' state="hidden"':''} r:id="rId${i+1}"/>`).join('')}</sheets></workbook>`],
      ['xl/_rels/workbook.xml.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${wb.SheetNames.map((_,i)=>`<Relationship Id="rId${i+1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i+1}.xml"/>`).join('')}<Relationship Id="rId${n+1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`],
      ['xl/styles.xml', wb._styles||STYLES], ...wb.SheetNames.map((s,i)=>[`xl/worksheets/sheet${i+1}.xml`, wb.Sheets[s]._xml||sheetXml(wb.Sheets[s])])]; };   /* wb._styles / ws._xml: bảng tự định dạng (vd file đối chiếu sàn) */
  const write = wb => zip(filesOf(wb));
  /* Bản nén (deflate) cho file lớn – dùng CompressionStream của trình duyệt; không có thì ghi như write() */
  const writeZ = async wb => { if (typeof CompressionStream==='undefined') return write(wb); const enc=new TextEncoder(); const parts=[], central=[]; let off=0, n=0;
    for (const [name, text] of filesOf(wb)) { const nm=enc.encode(name), data=enc.encode(text), crc=crc32(data);
      const cs=new Blob([data]).stream().pipeThrough(new CompressionStream('deflate-raw')); const cd=new Uint8Array(await new Response(cs).arrayBuffer());
      const h=new DataView(new ArrayBuffer(30)); h.setUint32(0,0x04034b50,true); h.setUint16(4,20,true); h.setUint16(6,0x0800,true); h.setUint16(8,8,true); h.setUint16(10,0,true); h.setUint16(12,0x21,true); h.setUint32(14,crc,true); h.setUint32(18,cd.length,true); h.setUint32(22,data.length,true); h.setUint16(26,nm.length,true); h.setUint16(28,0,true);
      parts.push(new Uint8Array(h.buffer), nm, cd);
      const c=new DataView(new ArrayBuffer(46)); c.setUint32(0,0x02014b50,true); c.setUint16(4,20,true); c.setUint16(6,20,true); c.setUint16(8,0x0800,true); c.setUint16(10,8,true); c.setUint16(12,0,true); c.setUint16(14,0x21,true); c.setUint32(16,crc,true); c.setUint32(20,cd.length,true); c.setUint32(24,data.length,true); c.setUint16(28,nm.length,true); c.setUint32(42,off,true);
      central.push(new Uint8Array(c.buffer), nm); off += 30+nm.length+cd.length; n++; }
    const csz=central.reduce((s,a)=>s+a.length,0); const e=new DataView(new ArrayBuffer(22)); e.setUint32(0,0x06054b50,true); e.setUint16(8,n,true); e.setUint16(10,n,true); e.setUint32(12,csz,true); e.setUint32(16,off,true);
    const all=[...parts, ...central, new Uint8Array(e.buffer)]; const out=new Uint8Array(all.reduce((s,a)=>s+a.length,0)); let p=0; all.forEach(a=>{ out.set(a,p); p+=a.length; }); return out; };
  return {book_new, aoa_to_sheet, json_to_sheet, sheet_add_aoa, book_append_sheet, write, writeZ};
})();

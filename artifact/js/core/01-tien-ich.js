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
const fmtDG = v => (v==null || v==='' || isNaN(v)) ? '' : negWrap(Number(v).toLocaleString('vi-VN', {maximumFractionDigits:2}));   /* đơn giá: tối đa 2 số lẻ */
const fmtTien = v => (v==null || v==='' || isNaN(v)) ? '' : negWrap(Math.round(Number(v)).toLocaleString('vi-VN', {maximumFractionDigits:0}));   /* trị giá: làm tròn đồng */
/* Loại cột theo tiêu đề: 'dg' đơn giá (2 số lẻ), 'tien' trị giá (làm tròn), 'sl' số lượng (2 số lẻ), '' không đổi */
const colKind = t => { t=String(t||'').replace(/<[^>]*>/g,''); if (/%|tỷ lệ|tỉ lệ|hệ số|định mức|hao hụt|ngày|tháng|số dòng|số lệnh|số mã|số lần|STT/i.test(t) && !/đơn giá|giá thành ?\/|\/ ?(đv|đơn vị|đôi|cái)/i.test(t)) return '';
  if (/đơn giá|giá thành ?\/|\/ ?(đv|đơn vị|đôi|cái|kg|m)\b|giá (bq|bình quân|mua|bán|vốn) ?(bq|bình quân|\/|đv|đơn vị)|giá bán bq|^giá (mua|bán)$/i.test(t)) return 'dg';
  if (/tiền|trị giá|giá trị|doanh (thu|số)|lãi|giá vốn|giá thành|chi phí|\bCP\b|\b62[127]\b|\b154\b|\b621\b|phí|thuế|\bGT\b|\bTT\b|công nợ|thanh toán|\(đ\)|\bđồng\b/i.test(t)) return 'tien';
  if (/\bSL\b|số lượng|số đôi|tồn|nhập|xuất|\bđôi\b|\bcái\b|\bkg\b/i.test(t)) return 'sl'; return ''; };
const fmtCot = (t, v, d) => { const k=colKind(t); if (k==='tien') return fmtTien(v); if (k==='dg') return fmtDG(v); if (k==='sl') return fmtQ(v); return fmtN(v, d||0); };
const fmtPct = v => (v===''||v==null||!num(v)) ? '' : negWrap((num(v)*100).toLocaleString('vi-VN',{maximumFractionDigits:4})+'%');
const pctIn = v => { let t=String(v==null?'':v).trim(); if(!t) return 0; t=t.replace('%','').trim(); if(t.includes(',') && !/\.\d{3}/.test(t)) t=t.replace(',','.'); return num(t)/100; };
const fmtP = v => (v==null || isNaN(v)) ? '' : negWrap((v*100).toLocaleString('vi-VN', {maximumFractionDigits:1}) + '%');
const fmtD = s => { if(!s) return ''; const [y,m,d]=String(s).split('-'); return d && m && y ? `${d}/${m}/${y}` : s; };
const fmtKy = ky => { if(!ky) return ''; if(ky.startsWith('R:')) { const [,a,b]=ky.split(':'); return `${fmtD(a)} – ${fmtD(b)}`; } if(ky.length===4) return `cả năm ${ky}`; const [y,m]=ky.split('-'); return `${m}/${y}`; };
const kyOf = s => (s||'').slice(0,7);
const num = v => { if (v==null || v==='') return 0; if (typeof v==='number') return v; let t=String(v).replace(/\u2060/g,'').trim().replace(/\s/g,''); { const pm=t.match(/^\((.+)\)$/); if (pm) { const x=num(pm[1]); return x ? -Math.abs(x) : 0; } } let x; if(/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(t)) x=parseFloat(t.replace(/\./g,'').replace(',','.')); else if(/^-?\d+,(\d{1,2}|\d{4,})$/.test(t) || /^-?0,\d+$/.test(t)) x=parseFloat(t.replace(',','.')); else x=parseFloat(t.replace(/,/g,'')); return isNaN(x)?0:x; };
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

// ---------- Ghi tệp Excel (tự ghi OOXML): phông Aptos Narrow cỡ 11, ngày dd/mm/yyyy, tháng mm/yyyy ----------
// Dùng như SheetJS: XW.book_new / aoa_to_sheet / json_to_sheet / sheet_add_aoa / book_append_sheet / write. Đọc tệp vẫn dùng SheetJS.
const XW = (()=>{
  const FONT='Aptos Narrow', SZ=11;
  const book_new = () => ({SheetNames:[], Sheets:{}, _xw:true});
  const aoa_to_sheet = aoa => ({_aoa:(aoa||[]).map(r=>(r||[]).slice()), _bold:new Set([0])});
  const json_to_sheet = json => { const keys=[]; (json||[]).forEach(o=>Object.keys(o).forEach(k=>{ if(!keys.includes(k)) keys.push(k); })); const ws=aoa_to_sheet([keys, ...(json||[]).map(o=>keys.map(k=>o[k]??''))]); ws['!cols']=keys.map(k=>({wch:Math.max(10,Math.min(40,String(k).length+2))})); return ws; };
  const sheet_add_aoa = (ws, aoa, opt) => { const o=(opt&&opt.origin)||{r:ws._aoa.length,c:0}; (aoa||[]).forEach((row,i)=>{ const r=o.r+i; while (ws._aoa.length<=r) ws._aoa.push([]); row.forEach((v,j)=>{ ws._aoa[r][o.c+j]=v; }); }); return ws; };
  const book_append_sheet = (wb, ws, name) => { let n=String(name||'Sheet').replace(/[\[\]:*?\/\\]/g,' ').slice(0,31)||'Sheet'; let k=n, i=2; while (wb.SheetNames.includes(k)) k=(n.slice(0,28)+'_'+(i++)); wb.SheetNames.push(k); wb.Sheets[k]=ws; return wb; };
  const xesc = s => String(s).replace(/[&<>"]/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g,'');
  const colName = c => { let s=''; c++; while (c>0) { const m=(c-1)%26; s=String.fromCharCode(65+m)+s; c=Math.floor((c-1)/26); } return s; };
  const serial = (y,m,d) => Math.round((Date.UTC(y,m-1,d) - Date.UTC(1899,11,30))/86400000);
  // kiểu ô: 0 thường, 1 ngày dd/mm/yyyy, 2 tháng mm/yyyy, 3 tiêu đề đậm, 4 ngày đậm (không dùng)
  const cell = (v, ref, bold, bd) => { const K=bd?6:0;   /* bd: ô nằm trong bảng → kiểu có kẻ khung (chỉ số kiểu + 6) */
    if (v==null || v==='') return bd ? `<c r="${ref}" s="6"/>` : '';
    if (typeof v==='object' && !(v instanceof Date) && ('v' in v || 'f' in v)) { const st = v.s==='b' ? 12 : v.s==='nb' ? 14 : 13; const x=+v.v; return `<c r="${ref}" s="${st}">${v.f?`<f>${xesc(v.f)}</f>`:''}${isFinite(x)?`<v>${x}</v>`:''}</c>`; }   /* ô số có kiểu: {v, f (công thức), s:'b' chữ xanh | 'n' thường | 'nb' đậm} */
    if (v instanceof Date && !isNaN(v)) return `<c r="${ref}" s="${1+K}"><v>${serial(v.getFullYear(), v.getMonth()+1, v.getDate())}</v></c>`;
    if (typeof v==='number') { if (!isFinite(v)) return bd ? `<c r="${ref}" s="6"/>` : ''; const st = bold ? 3 : v<0 ? (Number.isInteger(v)?4:5) : 0; return `<c r="${ref}"${st+K?` s="${st+K}"`:''}><v>${v}</v></c>`; }
    if (typeof v==='boolean') return `<c r="${ref}" t="b"${K?` s="6"`:''}><v>${v?1:0}</v></c>`;
    const s=String(v); let m;
    if ((m=s.match(/^(\d{4})-(\d{2})-(\d{2})$/))) return `<c r="${ref}" s="${1+K}"><v>${serial(+m[1],+m[2],+m[3])}</v></c>`;
    if ((m=s.match(/^(\d{4})-(\d{2})$/)) && +m[2]>=1 && +m[2]<=12) return `<c r="${ref}" s="${2+K}"><v>${serial(+m[1],+m[2],1)}</v></c>`;
    const st=(bold?3:0)+K; return `<c r="${ref}" t="inlineStr"${st?` s="${st}"`:''}><is><t xml:space="preserve">${xesc(s)}</t></is></c>`;
  };
  /* Vùng bảng của một sheet để kẻ khung: bắt đầu ở dòng tiêu đề cột (dòng đầu tiên có từ nửa số cột trở lên có chữ), kết thúc ở dòng trống đầu tiên; sau dòng trống nếu lại gặp dòng tiêu đề thì là bảng tiếp theo.
     Trả về mảng: với mỗi dòng, số cột được kẻ khung (0 = không kẻ). */
  const tblMap = aoa => { const n=aoa.length; const cnt=r=>(r||[]).reduce((k,v)=>k+((v==null||v==='')?0:1),0); const out=new Array(n).fill(0); let i=0;
    while (i<n) { let st=-1; for (let j=i;j<n;j++) { const c=cnt(aoa[j]); if (c>=2 && c*2>=maxW(aoa,j)) { st=j; break; } }
      if (st<0) break; let en=st; while (en+1<n && cnt(aoa[en+1])) en++; const ww=maxW(aoa,st); for (let j=st;j<=en;j++) out[j]=ww; i=en+1; }
    return out; };
  const maxW = (aoa, j) => { let w=0, k=j; while (k<aoa.length && (aoa[k]||[]).some(v=>!(v==null||v===''))) { let L=(aoa[k]||[]).length; while (L>0 && (aoa[k][L-1]==null || aoa[k][L-1]==='')) L--; w=Math.max(w,L); k++; } return w; };
  const sheetXml = ws => {
    const cols = (ws['!cols']||[]).map((c,i)=>c&&c.wch?`<col min="${i+1}" max="${i+1}" width="${Math.max(4,c.wch)+1}" customWidth="1"/>`:'').join('');
    const TB = ws._noBorder ? [] : tblMap(ws._aoa); const rows = ws._aoa.map((r,i)=>{ const b=ws._bold.has(i); const w=TB[i]||0; const R=Array.from(r||[]); while (R.length<w) R.push(''); const cs=R.map((v,j)=>cell(v, colName(j)+(i+1), b, j<w)).join(''); return cs?`<row r="${i+1}">${cs}</row>`:''; }).join('');
    const fz=ws['!freeze']; const sv = fz ? `<sheetViews><sheetView workbookViewId="0"><pane${fz.x?` xSplit="${fz.x}"`:''}${fz.y?` ySplit="${fz.y}"`:''} topLeftCell="${colName(fz.x||0)}${(fz.y||0)+1}" activePane="${fz.x&&fz.y?'bottomRight':fz.x?'topRight':'bottomLeft'}" state="frozen"/></sheetView></sheetViews>` : '';
    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">${sv}<sheetFormatPr defaultRowHeight="15"/>${cols?`<cols>${cols}</cols>`:''}<sheetData>${rows}</sheetData></worksheet>`;
  };
  const STYLES = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="4"><numFmt numFmtId="164" formatCode="dd/mm/yyyy"/><numFmt numFmtId="165" formatCode="mm/yyyy"/><numFmt numFmtId="166" formatCode="#,##0;[Red](#,##0)"/><numFmt numFmtId="167" formatCode="#,##0.00##;[Red](#,##0.00##)"/></numFmts><fonts count="3"><font><sz val="${SZ}"/><name val="${FONT}"/><family val="2"/></font><font><b/><sz val="${SZ}"/><name val="${FONT}"/><family val="2"/></font><font><sz val="${SZ}"/><color rgb="FF0000FF"/><name val="${FONT}"/><family val="2"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left style="thin"><color rgb="FF000000"/></left><right style="thin"><color rgb="FF000000"/></right><top style="thin"><color rgb="FFBFBFBF"/></top><bottom style="thin"><color rgb="FFBFBFBF"/></bottom><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="15"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="165" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="166" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="167" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1"/><xf numFmtId="164" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1"/><xf numFmtId="165" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1"/><xf numFmtId="0" fontId="1" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1"/><xf numFmtId="166" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1"/><xf numFmtId="167" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1"/><xf numFmtId="166" fontId="2" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyBorder="1"/><xf numFmtId="166" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1"/><xf numFmtId="166" fontId="1" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyBorder="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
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

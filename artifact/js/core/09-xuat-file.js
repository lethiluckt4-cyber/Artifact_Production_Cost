/* Xuất file Excel */
'use strict';
// ---- Xuất file ----
let downloadsCap = null;
async function saveFile(name, blob){
  try { if (window.claude && typeof claude.use==='function') { if (downloadsCap===null) downloadsCap = (await claude.use('downloads')) || false; if (downloadsCap) { await downloadsCap.save({filename:name, data:blob}); toast('Đã lưu '+name); return; } } } catch(e){ if (e && e.code==='declined') return; console.warn(e); }
  try { const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download=name; document.body.appendChild(a); a.click(); setTimeout(()=>{URL.revokeObjectURL(a.href); a.remove();},2000); } catch(e){ toast('Trình duyệt không cho phép tải file ở đây. Hãy mở phần mềm trong tab riêng.'); }
}
function saveWb(wb, name){ const out = XW.write(wb); saveFile(name, new Blob([out], {type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'})); }
// Xuất Excel đúng như bảng đang hiện: cột theo Thiết lập bảng (ẩn / thứ tự), các cột tính thêm, dòng đang lọc / tìm / sắp xếp
function exportDomTable(tbl, name, sheet){
  const ths=[...tbl.querySelectorAll('thead tr:last-child th')];
  const head=ths.map(th=>{ const c=th.cloneNode(true); c.querySelectorAll('button,input,select,.xf-b,.xfb').forEach(e=>e.remove()); return c.textContent.replace(/[▼▲ⓘ*]/g,'').replace(/\s+/g,' ').trim(); });
  const txtCol=head.map(h=>/^(Mã|Số HĐ|Số hóa đơn|Số chứng từ|Kho|Hóa đơn)/i.test(h));
  const keep=ths.map((th,i)=>!th.classList.contains('chk') && head[i]!=='');
  const val=(td,ci)=>{ if (!td) return ''; const f=td.querySelector('input:not([type=checkbox]),select'); let t=f ? (f.tagName==='SELECT' ? (f.options[f.selectedIndex]||{}).text||'' : f.value) : td.textContent; t=String(t||'').replace(/\u2060/g,'').replace(/\s+/g,' ').trim(); if (t==='') return '';
    let m=t.match(/^(\d{2})\/(\d{2})\/(\d{4})$/); if (m) return `${m[3]}-${m[2]}-${m[1]}`;
    if (!txtCol[ci] && (td.classList.contains('n') ? /^\(?-?[\d.]+(,\d+)?\)?%?$/.test(t) : /^\(?-?\d{1,3}(\.\d{3})*(,\d+)?\)?%?$/.test(t))) { const vi=s=>{ s=s.replace('%',''); const am=/^\(.*\)$/.test(s); s=s.replace(/[()]/g,''); const x=parseFloat(s.replace(/\./g,'').replace(',','.')); return isNaN(x)?0:(am?-Math.abs(x):x); };   // chữ trên bảng luôn theo kiểu VN: dấu chấm = nghìn, dấu phẩy = thập phân
    if (t.endsWith('%') || t.endsWith('%)')) return {pct:t.includes(',')?1:2, v:vi(t)/100}; return vi(t); } return t; };
  const rows=[...tbl.querySelectorAll('tbody tr')].filter(tr=>!tr.classList.contains('tot') && tr.style.display!=='none' && tr.children.length>=ths.length-1);
  const aoa=[head.filter((h,i)=>keep[i]), ...rows.map(tr=>ths.map((th,i)=>keep[i]?val(tr.children[i],i):null).filter((v,i)=>keep[i]))];
  const nDL=rows.length; const dong=tr=>{ const c=[]; [...tr.children].forEach(td=>{ c.push(td); for (let k=1;k<(td.colSpan||1);k++) c.push(null); }); return c; };   // dòng tổng có ô gộp cột
  const tot=[...tbl.querySelectorAll('tbody tr.tot')].filter(tr=>tr.style.display!=='none').map(tr=>{ const c=dong(tr); return ths.map((th,i)=>keep[i]?val(c[i],i):null).filter((v,i)=>keep[i]); }); if (nDL) aoa.push(...tot);
  const wb=XW.book_new(); const ws=XW.aoa_to_sheet(aoa); if (nDL) tot.forEach((_,i)=>ws._bold.add(1+nDL+i)); ws['!cols']=aoa[0].map(h=>({wch:Math.max(10,Math.min(40,String(h).length+2))})); XW.book_append_sheet(wb, ws, sheet); saveWb(wb, name);
  toast(`Đã xuất ${rows.length} dòng · ${aoa[0].length} cột`); }
function exportSheet(name, sheet, json){ const wb=XW.book_new(); XW.book_append_sheet(wb, XW.json_to_sheet(json), sheet); saveWb(wb, name); }

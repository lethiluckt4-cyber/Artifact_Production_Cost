/* Ô tìm kiếm, ô nhập kỳ, hộp thoại */
'use strict';
// Ô tìm kiếm: lọc dòng theo chữ gõ vào; chờ gõ xong (0,35 giây) mới lọc, giữ nguyên vị trí con trỏ – không bị đảo chữ khi gõ tiếng Việt
// Tìm kiếm: không phân biệt hoa/thường và dấu tiếng Việt; nhiều từ = phải có đủ các từ; ngày gõ dạng 05/10, 5/10, 05/10/2026 hoặc 2026-10-05 đều được
const normQ = v => String(v??'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d');
const dateForms = d => { if (!/^\d{4}-\d{2}-\d{2}$/.test(d||'')) return ''; const [y,m,dd]=d.split('-'); return `${d} ${dd}/${m}/${y} ${+dd}/${+m}/${y} ${dd}/${m} ${+dd}/${+m}`; };
const searchText = vals => vals.map(v=>{ const t=String(v??''); return t+' '+dateForms(t); }).join(' ');
const matchQ = (q, text) => { const words=normQ(q).trim().split(/\s+/).filter(Boolean); if(!words.length) return true; const t=normQ(text); return words.every(w=>t.includes(w)); };
function bindSearch(){ const q=$('#q'); if(!q) return; let comp=false;
  const run=()=>{ clearTimeout(bindSearch.t); bindSearch.t=setTimeout(()=>{ const cur=$('#q'); if(!cur || document.activeElement!==cur) { search=cur?cur.value:search; render(); return; } const pos=cur.selectionStart, end=cur.selectionEnd; search=cur.value; render(); const n=$('#q'); if(n){ n.focus(); try{ n.setSelectionRange(pos,end); }catch(e){} } }, 350); };
  q.addEventListener('compositionstart',()=>{ comp=true; }); q.addEventListener('compositionend',()=>{ comp=false; run(); });
  q.addEventListener('input',()=>{ if(!comp) run(); });
  q.addEventListener('keydown',e=>{ if(e.key==='Enter'){ clearTimeout(bindSearch.t); const pos=q.selectionStart; search=q.value; render(); const n=$('#q'); if(n){ n.focus(); n.setSelectionRange(pos,pos); } } });
}
const riskLbl = r => ({'RỦI RO CAO':'Rủi ro cao','CẢNH BÁO':'Cảnh báo'})[r] || (r||'');
// Ô nhập kỳ dạng mm/yyyy (không phụ thuộc ngôn ngữ trình duyệt – ô "month" mặc định hiện "January 2026")
function kyInput(id, ky){ const v = /^\d{4}-\d{2}$/.test(ky||'') ? `${ky.slice(5,7)}/${ky.slice(0,4)}` : ''; return `<input type="text" id="${id}" class="kyin" placeholder="mm/yyyy" maxlength="7" inputmode="numeric" style="width:110px" value="${v}" title="Nhập tháng/năm, ví dụ 01/2026">`; }
function parseKy(t){ t=String(t||'').trim(); let m=t.match(/^(\d{1,2})\s*[\/.\-]\s*(\d{4})$/); if (!m) { const m2=t.match(/^(\d{4})-(\d{1,2})$/); if (m2) m=[0,m2[2],m2[1]]; } if (!m) return null; const mm=+m[1]; if (mm<1||mm>12) return null; return `${m[2]}-${String(mm).padStart(2,'0')}`; }
function readKyInput(el, old){ const k=parseKy(el.value); if (!k) { toast('Kỳ phải có dạng mm/yyyy, ví dụ 01/2026'); el.value = old ? `${old.slice(5,7)}/${old.slice(0,4)}` : ''; return null; } el.value=`${k.slice(5,7)}/${k.slice(0,4)}`; return k; }
function modal(html){ $('#modal').innerHTML = `<div class="modal"><div class="in">${html}</div></div>`; try { enhanceTables($('#modal')); } catch(e){} $('#modal .modal').onclick=e=>{ if(e.target.classList.contains('modal')) { closeModal(); render(); } }; }
function closeModal(){ $('#modal').innerHTML=''; /* hộp xác nhận đóng mà hộp Thêm chưa lưu xong → hiện lại hộp Thêm với số đang nhập */ setTimeout(()=>{ if (typeof curForm!=='undefined' && curForm && editRow===curForm.id && !$('#modal .modal')) { $('#modal').innerHTML='<div class="modal"></div>'; $('#modal .modal').appendChild(curForm.el); } }, 0); }

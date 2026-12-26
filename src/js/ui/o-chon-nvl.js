// ---------- Ô chọn NVL dùng chung: bấm vào hiện danh sách Mã / Tên / ĐVT, gõ để lọc (không dấu), ↑ ↓ Enter hoặc bấm chuột để chọn, Esc đóng ----------
// o = ô nhập, L = [{ma,ten,dvt}], cur = mã đang chọn, chon(ma) = gọi khi chọn xong (nơi gọi tự vẽ lại)
function oChonNVL(o, L, cur, chon){
  const box=document.createElement('div'); box.className='xtms'; box.style.display='none'; o.after(box); let hits=[], hi=-1; const dong=()=>{ box.style.display='none'; };
  const mark=()=>box.querySelectorAll('[data-ma]').forEach((d,i)=>{ d.classList.toggle('on', i===hi); if (i===hi) d.scrollIntoView({block:'nearest'}); });
  const lay=ma=>{ o.value=ma; dong(); chon(ma); };
  const hien=all=>{ const v=all?'':normQ(o.value.trim()); const sc=n=>{ const a=normQ(n.ma), b=normQ(n.ten); return a.startsWith(v)?0 : b.startsWith(v)?1 : a.includes(v)?2 : 3; };
    hits = v ? L.filter(n=>normQ(n.ma+' '+n.ten).includes(v)).sort((x,y)=>sc(x)-sc(y)||x.ma.localeCompare(y.ma)) : L; hi = hits.length ? Math.max(0, hits.findIndex(n=>n.ma===cur)) : -1;
    box.innerHTML = hits.length ? '<div class="h"><span>Mã NVL</span><span>Tên NVL</span><span>ĐVT</span></div>'+hits.map(n=>`<div data-ma="${esc(n.ma)}"><b>${esc(n.ma)}</b><span>${esc(n.ten)}</span><span class="mut">${esc(n.dvt)}</span></div>`).join('') : '<div class="mut" style="padding:8px 10px">Không có NVL nào khớp</div>';
    const r=o.getBoundingClientRect(); box.style.left=r.left+'px'; box.style.top=(r.bottom+3)+'px'; box.style.maxHeight=Math.max(140, Math.min(320, window.innerHeight-r.bottom-14))+'px'; box.style.display='block'; mark();
    box.querySelectorAll('[data-ma]').forEach(d=>d.onclick=()=>lay(d.dataset.ma)); };
  box.onmousedown=e=>e.preventDefault(); o.addEventListener('focus', ()=>{ o.select(); hien(true); }); o.addEventListener('click', ()=>{ if (box.style.display==='none') hien(true); }); o.addEventListener('input', ()=>hien(false)); o.addEventListener('blur', dong);
  o.addEventListener('keydown', e=>{ const mo=box.style.display!=='none'; if (e.key==='ArrowDown'||e.key==='ArrowUp') { e.preventDefault(); if (!mo) return hien(true); hi=Math.max(0, Math.min(hits.length-1, hi+(e.key==='ArrowDown'?1:-1))); mark(); } else if (e.key==='Enter' && mo) { e.preventDefault(); if (hits[hi]) lay(hits[hi].ma); } else if (e.key==='Escape' && mo) { e.stopPropagation(); dong(); } });
}

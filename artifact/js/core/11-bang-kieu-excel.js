/* Bảng kiểu Excel: lọc cột, sắp xếp, cố định cột */
'use strict';
// ---------- Bảng kiểu Excel: lọc cột, sắp xếp, thanh cuộn trên, cột đầu cố định ----------
const tblState = {}; // key -> {filters:{col:Set|null, search}, sort:{col,dir}, on:boolean}
function cellVal(td){ return (td.textContent||'').trim(); }
function cellNum(s){ let x=String(s).replace(/[\s\u2060]/g,'').replace(/^\+/,''); let neg=false; { const pm=x.match(/^\((.+)\)$/); if (pm) { x=pm[1]; neg=true; } } if (!/^-?[\d.,]+%?$/.test(x)) return null; let t=x.replace('%',''); if (/^-?\d+,\d+$/.test(t)) t=t.replace(',','.'); const v=num(t); return isNaN(v)?null:(neg?-Math.abs(v):v); } // số kiểu VN: 1.234,5 · 13,9%
// Cố định cột (như Freeze Panes của Excel): n cột đầu đứng yên khi cuộn ngang
// Mặc định cố định cột đầu tiên của mọi bảng; người dùng có thể mở rộng "từ cột đầu đến cột X" qua nút ▼ của cột (ghi nhớ trên máy)
// Độ rộng cột đã kéo: ghi nhớ trên máy, lần sau mở lại giữ nguyên (nhấp đúp mép cột để trả về mặc định)
// Độ rộng cột & số cột cố định: lưu cùng dữ liệu (Thiết lập) theo từng màn hình + tên cột → mở lại, đổi máy, thêm/bớt cột khác vẫn giữ nguyên
function uiPref(name){ const S=state.settings; if (!S[name] || typeof S[name]!=='object') { let o={}; try { o=JSON.parse(localStorage.getItem('vp_'+name)||'{}'); } catch(e){} S[name]=o; } return S[name]; }
function uiPrefSet(name, k, v){ const o=uiPref(name); if (v==null || v==='' || v===1 && name==='uiFz') delete o[k]; else o[k]=v; try { localStorage.setItem('vp_'+name, JSON.stringify(o)); } catch(e){} try { if (!store.readOnly) store.schedule(); } catch(e){} }
function fzStore(){ return uiPref('uiFz'); }
function fzSave(key, n){ uiPrefSet('uiFz', key, n>1?n:null); }
function freezeCols(tbl){ const N=Math.max(1, +tbl.dataset.fzn||1); const ths=[...tbl.querySelectorAll('thead th')]; if (!ths.length) return; const rows=[...tbl.querySelectorAll('tbody tr')];
  const M=Math.max(N, +tbl.dataset.fzMax||0); tbl.dataset.fzMax=M;
  const tw=tbl.closest('.tw'); const cap=tw ? tw.clientWidth*0.86 : 1e9; // màn hình hẹp: bớt cột cố định để vẫn còn chỗ cuộn
  ths.slice(0,N).forEach(t=>{ if (t.classList.contains('nw') && t.textContent.trim().length>8) t.classList.remove('nw'); });
  const mark=(cells)=>cells.forEach((c,i)=>{ if (c && i<M) c.classList.toggle('fz', i<N); });
  mark(ths); rows.forEach(tr=>mark([...tr.children])); // gắn trước để áp độ rộng tối đa, rồi mới đo
  let n=N, left=0; const lefts=[];
  for (let i=0;i<N && i<ths.length;i++){ const w=ths[i].getBoundingClientRect().width; if (i>=1 && left+w>cap) { n=i; break; } lefts.push(left); left += w; }
  const apply=(cells)=>cells.forEach((c,i)=>{ if(!c || i>=M) return; if (i<n) { c.classList.add('fz'); c.classList.toggle('fzl', i===n-1); c.style.left=lefts[i]+'px'; } else { c.classList.remove('fz','fzl'); c.style.left=''; } });
  apply(ths); rows.forEach(tr=>apply([...tr.children])); }
function enhanceTables(root){
  root.querySelectorAll('.tw > table').forEach((tbl, idx)=>{
    if (tbl.dataset.xl) return; tbl.dataset.xl='1';
    const tw = tbl.parentElement; const ths=[...tbl.querySelectorAll('thead th')]; if (!ths.length) return;
    const key = view+'|'+ths.map(h=>h.textContent.trim()).join('|').slice(0,200);
    const st = tblState[key] = tblState[key] || {filters:{}, sort:null, on:false};
    // thanh công cụ
    const bar = document.createElement('div'); bar.className='xlbar';
    bar.innerHTML = `<span class="small mut" data-xn style="display:none"></span><button class="btn s" data-xc style="display:none">✕ Xóa lọc / sắp xếp</button>`;
    tw.parentElement.insertBefore(bar, tw);
    // thanh cuộn ngang phía trên
    const hs = document.createElement('div'); hs.className='hscroll'; hs.innerHTML='<div></div>'; tw.parentElement.insertBefore(hs, tw);
    const sync=()=>{ hs.firstChild.style.width = tbl.scrollWidth+'px'; hs.style.display = tbl.scrollWidth > tw.clientWidth+2 ? '' : 'none'; };
    sync(); setTimeout(sync, 50); hs.onscroll=()=>{ tw.scrollLeft=hs.scrollLeft; }; tw.addEventListener('scroll', ()=>{ hs.scrollLeft=tw.scrollLeft; });
    // nút lọc từng cột
    const titles = ths.map(h=>h.textContent.replace(/\s+/g,' ').trim()); const wKey = ci => view+'|'+(tbl.closest('#modal')?'modal|':'')+titles[ci]; const WS=uiPref('uiColW');
    st.widths = st.widths || {}; titles.forEach((t,ci)=>{ if (st.widths[ci]==null && WS[wKey(ci)]) st.widths[ci]=WS[wKey(ci)]; });
    const setW=(ci,w)=>{ const th=ths[ci]; if(!th) return; th.classList.remove('nw'); th.classList.add('rs'); th.style.width=w+'px'; th.style.minWidth=w+'px'; th.style.maxWidth=w+'px'; tbl.querySelectorAll('tbody tr').forEach(r=>{ const td=r.children[ci]; if(td){ td.style.width=w+'px'; td.style.minWidth=w+'px'; td.style.maxWidth=w+'px'; } }); };
    ths.forEach((th,ci)=>{ if (th.classList.contains('nofx')) return; if (!th.querySelector('br') && th.textContent.replace(/\s+/g,' ').trim().length<=22) { th.classList.add('nw'); th.dataset.nw='1'; } const b=document.createElement('button'); b.className='xfb'; b.innerHTML='▼'; b.title='Lọc / sắp xếp cột'; b.onclick=e=>{ e.stopPropagation(); openFilter(tbl, key, ci, b); }; th.appendChild(b);
      const h=document.createElement('div'); h.className='xrs'; h.title='Kéo để đổi độ rộng cột'; th.appendChild(h);
      h.onmousedown=e=>{ e.preventDefault(); e.stopPropagation(); const x0=e.clientX, w0=th.getBoundingClientRect().width; tbl.classList.add('xresizing'); h.classList.add('on'); const mv=ev=>{ const w=Math.max(40, w0+(ev.clientX-x0)); setW(ci,w); st.widths[ci]=w; }; const up=()=>{ document.removeEventListener('mousemove',mv); document.removeEventListener('mouseup',up); tbl.classList.remove('xresizing'); h.classList.remove('on'); sync(); freezeCols(tbl); if (st.widths[ci]) uiPrefSet('uiColW', wKey(ci), Math.round(st.widths[ci])); }; document.addEventListener('mousemove',mv); document.addEventListener('mouseup',up); };
      h.ondblclick=e=>{ e.stopPropagation(); delete st.widths[ci]; uiPrefSet('uiColW', wKey(ci), null); th.style.width=th.style.minWidth=th.style.maxWidth=''; th.classList.remove('rs'); if (th.dataset.nw) th.classList.add('nw'); tbl.querySelectorAll('tbody tr').forEach(r=>{ const td=r.children[ci]; if(td){ td.style.width=td.style.minWidth=td.style.maxWidth=''; } }); sync(); };
      if (st.widths[ci]) setW(ci, st.widths[ci]); });
    bar.querySelector('[data-xc]').onclick=()=>{ st.filters={}; st.sort=null; applyTable(tbl, key); };
    tbl.dataset.fzn = fzStore()[key] || 1; tbl.dataset.fzKey = key;
    applyTable(tbl, key); freezeCols(tbl); setTimeout(()=>freezeCols(tbl), 60);
  });
}
function applyTable(tbl, key){
  const st=tblState[key]; const tbody=tbl.querySelector('tbody'); if(!tbody) return; const rows=[...tbody.querySelectorAll('tr')]; const data=rows.filter(r=>!r.classList.contains('tot')); const tot=rows.filter(r=>r.classList.contains('tot'));
  const ths=[...tbl.querySelectorAll('thead th')];
  // sắp xếp
  if (st.sort) { const {col,dir}=st.sort; data.sort((a,b)=>{ const va=cellVal(a.children[col]||{}), vb=cellVal(b.children[col]||{}); const na=cellNum(va), nb=cellNum(vb); let c; if (na!=null && nb!=null) c=na-nb; else c=va.localeCompare(vb,'vi'); return dir==='desc'?-c:c; }); data.forEach(r=>tbody.appendChild(r)); tot.forEach(r=>tbody.appendChild(r)); }
  // lọc
  let shown=0; data.forEach(r=>{ let ok=true; for (const c in st.filters){ const f=st.filters[c]; if(!f) continue; const v=cellVal(r.children[+c]||{}); if (f.vals && !f.vals.has(v)) ok=false; if (f.text && !v.toLowerCase().includes(f.text.toLowerCase())) ok=false; if (f.cond) { const n=cellNum(v); const x=f.cond.val; if (n==null) ok=false; else if (f.cond.op==='ge' && !(n>=x)) ok=false; else if (f.cond.op==='le' && !(n<=x)) ok=false; else if (f.cond.op==='abs' && !(Math.abs(n)>=x)) ok=false; } if (f.cust && !xfTest(f.cust, v)) ok=false; if(!ok) break; } r.style.display = ok?'':'none'; if(ok) shown++; });
  xfTotals(data, tot, shown<data.length);
  ths.forEach((th,ci)=>{ th.classList.toggle('xf-act', !!(st.filters[ci] && (st.filters[ci].vals||st.filters[ci].text||st.filters[ci].cond||st.filters[ci].cust)) || !!(st.sort && st.sort.col===ci)); });
  const n = tbl.parentElement.previousElementSibling && tbl.parentElement.previousElementSibling.previousElementSibling; const lab = n && n.querySelector && n.querySelector('[data-xn]'); const active = Object.values(st.filters).some(f=>f) || !!st.sort; if (lab) { lab.textContent = shown<data.length ? `Đang lọc: hiện ${shown}/${data.length} dòng` : ''; lab.style.display = shown<data.length ? '' : 'none'; lab.parentElement.classList.toggle('on', shown<data.length || active); } const xc = n && n.querySelector && n.querySelector('[data-xc]'); if (xc) xc.style.display = active ? '' : 'none';
}
/* Dòng tổng khi đang lọc: cộng lại các ô số theo các dòng đang hiện (giữ nguyên giá trị gốc để trả lại khi bỏ lọc) */
function xfTotals(data, tot, loc){ tot.forEach(tr=>{ let col=0; [...tr.children].forEach(td=>{ const span=+(td.getAttribute('colspan')||1); const c0=col; col+=span;
    if (td.dataset.xo==null) { const v=cellVal(td); if (span!==1 || cellNum(v)==null) return; td.dataset.xo=td.innerHTML; td.dataset.xd=(v.split(',')[1]||'').replace(/\D/g,'').length; }
    if (!loc) { td.innerHTML=td.dataset.xo; td.classList.remove('xf-tot'); return; }
    let s=0; data.forEach(r=>{ if (r.style.display==='none') return; const x=cellNum(cellVal(r.children[c0]||{})); if (x!=null) s+=x; }); td.textContent=fmtN(s, +td.dataset.xd||0); td.classList.add('xf-tot'); td.title='Tổng theo các dòng đang lọc'; }); }); }
/* Giá trị của các dòng qua được bộ lọc ở các cột KHÁC cột ci (như Excel: danh sách lọc thu hẹp theo cột đã lọc trước) */
function xfRowsOther(tbl, st, ci){ return [...tbl.querySelectorAll('tbody tr:not(.tot)')].filter(r=>{ for (const c in st.filters){ if (+c===ci) continue; const f=st.filters[c]; if(!f) continue; const v=cellVal(r.children[+c]||{}); if (f.vals && !f.vals.has(v)) return false; if (f.text && !v.toLowerCase().includes(f.text.toLowerCase())) return false; if (f.cond) { const n=cellNum(v); const x=f.cond.val; if (n==null) return false; if (f.cond.op==='ge' && !(n>=x)) return false; if (f.cond.op==='le' && !(n<=x)) return false; if (f.cond.op==='abs' && !(Math.abs(n)>=x)) return false; } if (f.cust && !xfTest(f.cust, v)) return false; } return true; }); }
function openFilter(tbl, key, ci, anchor){
  closeFilter(); const st=tblState[key]; const tbody=tbl.querySelector('tbody'); const vals=[...new Set(xfRowsOther(tbl, st, ci).map(r=>cellVal(r.children[ci]||{})))]; const numeric = vals.length && vals.every(v=>v===''||cellNum(v)!=null); vals.sort((a,b)=> numeric ? (cellNum(a)||0)-(cellNum(b)||0) : a.localeCompare(b,'vi'));
  const cur = st.filters[ci] || {}; const sel = cur.vals ? new Set(cur.vals) : new Set(vals);
  const pop=document.createElement('div'); pop.className='xfpop'; pop.id='xfpop';
  const fzN=+tbl.dataset.fzn||1;
  pop.innerHTML = `<div class="xfrow"><button class="btn s" data-fz title="Giống Freeze Panes của Excel: các cột từ cột đầu tiên đến cột này đứng yên khi cuộn ngang">📌 Cố định từ cột đầu đến cột này</button>${fzN>1?`<button class="btn s" data-fz1>Chỉ cố định cột đầu</button>`:''}</div><div class="xfrow"><button class="btn s" data-s="asc">↑ Sắp xếp A→Z / nhỏ→lớn</button><button class="btn s" data-s="desc">↓ Z→A / lớn→nhỏ</button></div>
  <div class="xfmenu"><div class="xfmi xfsub" data-sub>${numeric?'Lọc theo số':'Lọc theo văn bản'}${cur.cust||cur.cond?' <b style="color:var(--pri)">✓</b>':''}<span style="float:right">▸</span></div>
    <div class="xfsubl">${(numeric?XF_NUM_ITEMS:XF_TXT_ITEMS).map(([op,t])=>`<div class="xfmi" data-cu="${op}">${t}</div>`).join('')}</div></div>
  <input type="text" class="xfs" placeholder="Tìm giá trị…" value="${esc(cur.text||'')}">
  <div class="xfrow small"><a href="#" data-all>Chọn tất cả</a> · <a href="#" data-none>Bỏ chọn</a> <span class="mut">(${vals.length} giá trị)</span></div>
  <div class="xflist">${vals.slice(0,500).map(v=>`<label><input type="checkbox" value="${esc(v)}" ${sel.has(v)?'checked':''}> ${v===''?'<i class="mut">(trống)</i>':esc(v)}</label>`).join('')}${vals.length>500?'<div class="mut small">… chỉ hiện 500 giá trị đầu, dùng ô tìm để thu hẹp</div>':''}</div>
  <div class="xfrow" style="justify-content:flex-end"><button class="btn s" data-clear>Xóa lọc cột</button><button class="btn s p" data-ok>OK</button></div>`;
  document.body.appendChild(pop); const r=anchor.getBoundingClientRect(); pop.style.top=(r.bottom+window.scrollY+4)+'px'; pop.style.left=Math.min(r.left+window.scrollX, window.innerWidth-300)+'px';
  const refresh=()=>{ const q=pop.querySelector('.xfs').value.toLowerCase(); pop.querySelectorAll('.xflist label').forEach(l=>{ l.style.display = l.textContent.toLowerCase().includes(q)?'':'none'; }); };
  pop.querySelector('.xfs').oninput=refresh; refresh();
  const setFz=n=>{ tbl.dataset.fzn=n; fzSave(tbl.dataset.fzKey||key, n); freezeCols(tbl); closeFilter(); toast(n>1?`Đã cố định ${n} cột đầu (từ cột đầu tiên)`:'Chỉ cố định cột đầu tiên'); };
  pop.querySelector('[data-fz]').onclick=()=>setFz(ci+1); const f1=pop.querySelector('[data-fz1]'); if (f1) f1.onclick=()=>setFz(1);
  pop.querySelector('[data-all]').onclick=e=>{e.preventDefault(); pop.querySelectorAll('.xflist label').forEach(l=>{ if(l.style.display!=='none') l.querySelector('input').checked=true; });};
  pop.querySelector('[data-none]').onclick=e=>{e.preventDefault(); pop.querySelectorAll('.xflist label').forEach(l=>{ if(l.style.display!=='none') l.querySelector('input').checked=false; });};
  pop.querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>{ st.sort={col:ci, dir:b.dataset.s}; applyTable(tbl,key); closeFilter(); });
  pop.querySelector('[data-clear]').onclick=()=>{ delete st.filters[ci]; if (st.sort && st.sort.col===ci) st.sort=null; applyTable(tbl,key); closeFilter(); };
  pop.querySelector('[data-sub]').onclick=()=>{ const l=pop.querySelector('.xfsubl'); l.style.display = l.style.display==='none' ? '' : 'none'; };
  pop.querySelectorAll('[data-cu]').forEach(it=>it.onclick=()=>{ const colT=(tbl.querySelectorAll('thead th')[ci]||{}).textContent||''; closeFilter(); xfCustomDlg(colT.replace(/[▼*]/g,'').trim(), numeric, it.dataset.cu, cur.cust, cust=>{ const f=st.filters[ci]||{}; f.cust=cust; f.cond=null; st.filters[ci]=(f.vals||f.text||f.cust)?f:null; applyTable(tbl,key); }); });
  pop.querySelector('[data-ok]').onclick=()=>{ const checked=new Set([...pop.querySelectorAll('.xflist input:checked')].map(i=>i.value)); const text=pop.querySelector('.xfs').value.trim(); const all = checked.size===vals.length; const cond = cur.cond||null; st.filters[ci] = {vals: all?null:checked, text: text && !all ? '' : text, cond, cust:cur.cust||null}; if (!st.filters[ci].vals && !st.filters[ci].text && !st.filters[ci].cond && !st.filters[ci].cust) st.filters[ci]=null; applyTable(tbl,key); closeFilter(); };
  pop.onclick=e=>e.stopPropagation(); setTimeout(()=>document.addEventListener('click', closeFilter, {once:true}),0);
}
function closeFilter(){ const p=$('#xfpop'); if(p) p.remove(); }
/* Bộ lọc tùy chỉnh kiểu Excel: 2 điều kiện, Và / Hoặc */
const XF_NUM_OPS = [['eq','Bằng'],['ne','Khác'],['gt','Lớn hơn'],['ge','Lớn hơn hoặc bằng'],['lt','Nhỏ hơn'],['le','Nhỏ hơn hoặc bằng'],['abs','Trị tuyệt đối ≥ (bỏ dấu +/-)']];
const XF_TXT_OPS = [['eq','Bằng'],['ne','Khác'],['bw','Bắt đầu bằng'],['ew','Kết thúc bằng'],['ct','Có chứa'],['nct','Không chứa']];
const XF_NUM_ITEMS = [['eq','Bằng...'],['ne','Khác...'],['gt','Lớn hơn...'],['ge','Lớn hơn hoặc bằng...'],['lt','Nhỏ hơn...'],['le','Nhỏ hơn hoặc bằng...'],['bt','Nằm giữa...'],['cu','Bộ lọc tùy chỉnh...']];
const XF_TXT_ITEMS = [['eq','Bằng...'],['ne','Khác...'],['bw','Bắt đầu bằng...'],['ew','Kết thúc bằng...'],['ct','Có chứa...'],['nct','Không chứa...'],['cu','Bộ lọc tùy chỉnh...']];
const xfNum = t => { const x=String(t).trim().replace(/%$/,''); if (/^-?\d+,\d+$/.test(x)) return parseFloat(x.replace(',','.')); return num(x); };
function xfOne(c, v){ if (!c || !c.op || c.v==null || String(c.v).trim()==='') return null;
  if (c.n) { const n=cellNum(v); if (n==null) return false; const x=xfNum(c.v); return c.op==='eq'?Math.abs(n-x)<1e-9 : c.op==='ne'?Math.abs(n-x)>=1e-9 : c.op==='gt'?n>x : c.op==='ge'?n>=x : c.op==='lt'?n<x : c.op==='le'?n<=x : c.op==='abs'?Math.abs(n)>=x : true; }
  const a=String(v).toLowerCase(), b=String(c.v).toLowerCase(); return c.op==='eq'?a===b : c.op==='ne'?a!==b : c.op==='bw'?a.startsWith(b) : c.op==='ew'?a.endsWith(b) : c.op==='ct'?a.includes(b) : c.op==='nct'?!a.includes(b) : true; }
function xfTest(cu, v){ const r1=xfOne(cu.a, v), r2=xfOne(cu.b, v); if (r1==null && r2==null) return true; if (r1==null) return r2; if (r2==null) return r1; return cu.join==='or' ? (r1||r2) : (r1&&r2); }
function xfCustomDlg(colT, numeric, op, cur, done){
  const ops = numeric ? XF_NUM_OPS : XF_TXT_OPS;
  let a = {op:op, v:''}, b = {op:'', v:''}, join='and';
  if (op==='bt') { a={op:'ge', v:''}; b={op:'le', v:''}; }
  if (op==='cu' && cur) { a=cur.a||a; b=cur.b||b; join=cur.join||'and'; if (a.op==='cu') a.op=''; }
  else if (op==='cu') a={op:'', v:''};
  const sel = (v,id) => `<select id="${id}" style="width:170px;flex:0 0 170px"><option value=""></option>${ops.map(([k,t])=>`<option value="${k}" ${k===v?'selected':''}>${t}</option>`).join('')}</select>`;
  const box=document.createElement('div'); box.className='xfdlg'; box.id='xfdlg';
  box.innerHTML = `<div class="xfdlg-in"><h3 style="margin:0 0 6px;color:var(--pri)">Bộ lọc tùy chỉnh – ${numeric?'lọc theo số':'lọc theo văn bản'}</h3><div class="small" style="margin-bottom:8px">Hiện các dòng mà cột <b>${esc(colT)}</b>:</div>
    <div class="xfrow">${sel(a.op,'xa1')}<input type="text" id="xa2" value="${esc(a.v||'')}" placeholder="${numeric?'số':'giá trị'}" style="flex:1;min-width:0;width:100%"></div>
    <div class="xfrow small" style="gap:14px"><label><input type="radio" name="xfj" value="and" ${join==='and'?'checked':''}> Và</label><label><input type="radio" name="xfj" value="or" ${join==='or'?'checked':''}> Hoặc</label></div>
    <div class="xfrow">${sel(b.op,'xb1')}<input type="text" id="xb2" value="${esc(b.v||'')}" placeholder="${numeric?'số':'giá trị'}" style="flex:1;min-width:0;width:100%"></div>
    <div class="xfrow" style="justify-content:flex-end;margin-top:6px"><button class="btn s" id="xfC">Hủy</button><button class="btn s p" id="xfO">OK</button></div></div>`;
  document.body.appendChild(box); const close=()=>box.remove();
  box.onclick=e=>{ if (e.target===box) close(); };
  box.querySelector('#xfC').onclick=close;
  box.querySelector('#xfO').onclick=()=>{ const A={op:$('#xa1').value, v:$('#xa2').value.trim(), n:numeric}, B={op:$('#xb1').value, v:$('#xb2').value.trim(), n:numeric}; const j=(box.querySelector('input[name=xfj]:checked')||{}).value||'and';
    const has=c=>c.op && c.v!==''; close(); done(has(A)||has(B) ? {a:has(A)?A:null, b:has(B)?B:null, join:j} : null); };
  box.querySelectorAll('input[type=text]').forEach(i=>i.onkeydown=e=>{ if (e.key==='Enter') box.querySelector('#xfO').click(); if (e.key==='Escape') close(); });
  setTimeout(()=>{ const x=$('#xa2'); if (x) x.focus(); }, 30);
}



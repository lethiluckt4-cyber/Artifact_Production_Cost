/* Xuất dùng chung → Xuất thêm NVL vào lệnh SX; ô chọn NVL dùng chung */
'use strict';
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
// ---------- Xuất dùng chung → tab "Xuất thêm NVL vào lệnh SX" (cân đối số dương, không đổi định mức) ----------
// Mỗi phiếu XTyyyy-mm.dd-nn = các dòng Cân đối NVL số dương có trường xt (số phiếu), ngayXT (ngày đưa ra đề xuất), chia vào các lệnh SX trong khoảng ngày có dùng NVL đó,
// theo tỷ lệ lượng NVL lệnh đang xuất. Giới hạn: mỗi lệnh tối đa x% (cộng mọi phiếu) lượng theo định mức (settings.xtMaxPct, mặc định 10%) và không làm NVL âm ở bất kỳ ngày nào về sau.
// Cách tính giá thành không đổi: các dòng này đi qua Cân đối NVL như trước. Chốt lại lệnh theo khoản trả HKD (Bước 1), Chạy lại toàn bộ, Xóa cân đối NVL xóa luôn các dòng này.
const xdTabs = act => `<div class="tabs"><button data-xdt="chung" class="${act==='chung'?'act':''}">Xuất dùng chung (627 / 641)</button><button data-xdt="xt" class="${act==='xt'?'act':''}">Xuất thêm NVL vào lệnh SX</button></div>`;
function bindXdTabs(m){ m.querySelectorAll('[data-xdt]').forEach(b=>b.onclick=()=>guardEdit(()=>{ m.dataset.xdt=b.dataset.xdt; render(); })); }
const xtMaxPct = () => { const v=num(state.settings.xtMaxPct); return v>0 ? v : 0.1; };
const xtLyDo = s => String(s||'').replace(/^Xuất thêm( \[TP [^\]]*\])? – ?/,'');
// NVL mua ngoài có trong định mức hoặc NVL thay thế
function xtNVLs(){ const it=itemMap(); const s=new Set([...state.bom.map(b=>b.maNVL), ...state.subs.map(b=>b.maThayThe)].filter(ma=>ma && it[ma] && !isProd(it[ma]))); return [...s].sort().map(ma=>({ma, ten:it[ma].ten||'', dvt:it[ma].dvt||''})); }
// Nhận mã gõ / chọn: đúng mã, đúng tên, hoặc chỉ có 1 NVL khớp (không phân biệt hoa thường, dấu). '' = chưa chọn, null = không khớp
function xtResolve(v){ v=String(v||'').trim(); if (!v) return ''; const L=xtNVLs(), q=normQ(v); const n=L.find(x=>normQ(x.ma)===q)||L.find(x=>normQ(x.ten)===q); if (n) return n.ma; const h=L.filter(x=>normQ(x.ma+' '+x.ten).includes(q)); return h.length===1 ? h[0].ma : null; }
function xtTPs(ma){ const goc=new Set([ma, ...state.subs.filter(s=>s.maThayThe===ma).map(s=>s.maNVL)]); return [...new Set(state.bom.filter(b=>goc.has(b.maNVL)).map(b=>b.maTP))].sort(); }
function xtGroups(){ const g={}; state.adjustments.filter(a=>a.xt).forEach(a=>{ (g[a.xt]=g[a.xt]||[]).push(a); }); return g; }
function xtNewNo(d){ const pre=`XT${d.slice(0,4)}-${d.slice(5,7)}.${d.slice(8,10)}-`; const used=new Set(state.adjustments.map(a=>a.xt).filter(Boolean)); let i=1; while (used.has(pre+String(i).padStart(2,'0'))) i++; return pre+String(i).padStart(2,'0'); }
const DVT_NGUYEN = /^(cái|quả|bình|thùng|túi|bao|hộp|gói|chai|lon|cuộn|tấm|chiếc|đôi|con|tờ|miếng|cặp)$/i;
const kyLast = k => `${k}-${String(daysInMonth(k)).padStart(2,'0')}`;
// Tính phần chia – chỉ tính, không ghi. f = {maVT, from, to, tps (rỗng = tất cả), sl}; old = các dòng của phiếu đang sửa (coi như chưa có)
function xtPlan(f, old){
  const c=calc(); const out={rows:[], total:num(f.sl), done:0, left:0, sumLim:0, err:''}; const cu=(old||[]).filter(a=>a.maVT===f.maVT);
  if (!f.maVT) { out.err='Chọn mã NVL'; return out; }
  if (!f.from || !f.to || f.from>f.to) { out.err='Chọn khoảng ngày hợp lệ'; return out; }
  if (!(out.total>0)) { out.err='Nhập tổng số lượng xuất thêm'; return out; }
  const ms=c.list.filter(k=>k>=kyOf(f.from) && k<=kyOf(f.to)); const lk=ms.filter(isLocked); if (lk.length) { out.err='Có tháng đã khóa trong khoảng ngày: '+lk.map(fmtKy).join(', '); return out; }
  const it=itemMap();
  const key=x=>x.ngaySX+'|'+x.maTP; const cuBy={}; cu.forEach(a=>{ cuBy[key(a)]=(cuBy[key(a)]||0)+num(a.dieuChinh); });
  const da={}, cuSet=new Set(cu); state.adjustments.forEach(a=>{ if (a.xt && a.maVT===f.maVT && !cuSet.has(a)) da[key(a)]=(da[key(a)]||0)+num(a.dieuChinh); }); // các phiếu khác đã xuất thêm → trừ vào hạn mức của lệnh
  // gom theo Ngày SX + Thành phẩm (khóa của Cân đối NVL; nhiều lệnh trùng khóa thì mỗi lệnh đều nhận dòng cân đối đó)
  const G={}; ms.forEach(k=>((c.periods[k]||{}).lines||[]).forEach(l=>{ if (l.maVT!==f.maVT || l.ngaySX<f.from || l.ngaySX>f.to || (f.tps.length && !f.tps.includes(l.maTP))) return; const g=G[key(l)]||(G[key(l)]={ngaySX:l.ngaySX, d:l.ngayXuatNVL, maTP:l.maTP, lenh:[], n:0, slDM:0, tong:0}); g.n++; g.lenh.push(l.maLenh); g.slDM+=num(l.slDM); g.tong+=num(l.tong)-(cuBy[key(l)]||0); }));
  const rows=Object.values(G).filter(g=>g.tong>0).sort((a,b)=>a.d.localeCompare(b.d)||a.maTP.localeCompare(b.maTP));
  if (!rows.length) { out.err=`Không có lệnh sản xuất nào dùng ${f.maVT} trong khoảng ngày này`; return out; }
  // ĐVT đếm (cái, đôi…) và định mức các lệnh đều là số nguyên → làm tròn xuống số nguyên; định mức số lẻ (vd 0,02 tấm / đôi) thì chia tới 3 số lẻ
  const nguyen=DVT_NGUYEN.test(String((it[f.maVT]||{}).dvt||'').trim()) && rows.every(r=>Math.abs(r.slDM-Math.round(r.slDM))<1e-6); const fl=v=>nguyen ? Math.floor(v+1e-9) : Math.floor(v*1000+1e-6)/1000;
  // tồn cuối từng ngày từ tháng đầu đến hết các tháng đã có số liệu → xuất thêm không làm âm cả các tháng sau
  const k0=[kyOf(rows[0].d), ...cu.map(a=>kyOf(a.ngaySX))].sort()[0]; const ks=c.list.filter(k=>k>=k0); const x0=((c.periods[k0]||{}).nxt||[]).find(x=>x.ma===f.maVT); let run=x0?num(x0.openSL):0; const ev={}; const add=(d,q)=>{ ev[d]=(ev[d]||0)+q; };
  ks.forEach(k=>{ const p=c.periods[k]; if (!p) return; p.lines.forEach(l=>{ if (l.maVT===f.maVT) add(l.ngayXuatNVL, -(num(l.tong)-(cuBy[key(l)]||0))); }); p.issues.forEach(x=>{ if (x.ma===f.maVT) add(x.r.ngay, -x.sl); }); p.sales.forEach(s=>{ if (s.ma===f.maVT) add(s.ngay, -s.sl); }); });
  state.purchases.forEach(r=>{ if (r.ma===f.maVT && ks.includes(kyOf(r.ngayNhap))) add(r.ngayNhap, num(r.sl)); });
  rows.forEach(r=>add(r.d,0)); const bal=Object.keys(ev).sort().map(d=>({d, b:(run=round(run+ev[d],6))}));
  const con=d=>{ let mn=Infinity; bal.forEach(x=>{ if (x.d>=d) mn=Math.min(mn,x.b); }); return Math.max(0,mn); }; const lay=(d,q)=>bal.forEach(x=>{ if (x.d>=d) x.b-=q; });
  const U=sum(rows,r=>r.tong), pct=xtMaxPct();
  rows.forEach(r=>{ r.ty=r.tong/U; r.lim=Math.max(0, fl(pct*r.slDM-(da[key(r)]||0)*r.n)); r.ton=con(r.d); r.q=fl(Math.min(out.total*r.ty, r.lim, r.ton)); lay(r.d, r.q); });
  let left=round(out.total-sum(rows,r=>r.q),3); // phần lẻ / chưa chia được → dồn cho lệnh dùng nhiều còn hạn mức và còn tồn
  rows.slice().sort((a,b)=>b.tong-a.tong).forEach(r=>{ if (left<=0) return; const q=fl(Math.min(left, r.lim-r.q, con(r.d))); if (q>0) { r.q=round(r.q+q,3); lay(r.d,q); left=round(left-q,3); } });
  out.rows=rows; out.sumLim=round(sum(rows,r=>r.lim),3); out.done=round(sum(rows,r=>r.q),3); out.left=round(out.total-out.done,3); return out;
}
function xuatThemDialog(edit){
  const old = edit ? state.adjustments.filter(a=>a.xt===edit) : []; const ds=old.map(a=>a.ngaySX).sort(); const it=itemMap(), L=xtNVLs();
  const coLenh=calc().list.filter(k=>((calc().periods[k]||{}).orders||[]).length); const k0 = selKy.length===7 ? selKy : (coLenh[coLenh.length-1]||kyOf(todayISO()));
  const f = old.length ? {maVT:old[0].maVT, go:old[0].maVT, from:kyOf(ds[0])+'-01', to:kyLast(kyOf(ds[ds.length-1])), tps:((String(old[0].lyDo).match(/^Xuất thêm \[TP ([^\]]*)\]/)||[])[1]||'').split(',').map(s=>s.trim()).filter(Boolean), sl:round(sum(old,a=>num(a.dieuChinh)*(ordersOn(a.ngaySX,a.maTP).length||1)),3), lyDo:xtLyDo(old[0].lyDo), ngayXT:old[0].ngayXT||ds[ds.length-1]}
    : {maVT:'', go:'', from:k0+'-01', to:kyLast(k0), tps:[], sl:'', lyDo:'', ngayXT:kyLast(k0)};
  const draw=()=>{ const pl=xtPlan(f, old), dv=(it[f.maVT]||{}).dvt||'', tps=f.maVT?xtTPs(f.maVT):[]; const mx=pl.err?0:xtPlan({...f, sl:pl.sumLim||0.001}, old).done;
    modal(`<div style="display:flex;align-items:center;margin-bottom:10px"><h3 style="margin:0">Xuất thêm NVL vào lệnh sản xuất${edit?' – sửa '+esc(edit):''}</h3><span style="flex:1"></span><button class="btn ib" id="xtX" title="Đóng" aria-label="Đóng">${IC.x}</button></div>
    <div style="display:grid;grid-template-columns:150px 1fr;gap:8px 12px;align-items:center">
      <label for="xtM">Mã NVL</label><div style="display:flex;gap:10px;align-items:center"><input type="text" id="xtM" autocomplete="off" style="width:170px" placeholder="Gõ mã / tên…" value="${esc(f.go)}"><span>${f.maVT?esc((it[f.maVT]||{}).ten||''):(f.go?'<span style="color:var(--bad)">Chọn một mã trong danh sách</span>':'')}</span></div>
      <label for="xtD">Ngày đưa ra đề xuất</label><div><input type="date" id="xtD" value="${f.ngayXT}" style="width:170px"></div>
      <label for="xtF">Lệnh SX từ ngày</label><div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><input type="date" id="xtF" value="${f.from}" style="width:170px"> đến ngày <input type="date" id="xtT" value="${f.to}" style="width:170px"></div>
      <label>Sản phẩm</label><div style="display:flex;gap:4px 14px;flex-wrap:wrap;max-height:104px;overflow:auto">${f.maVT?`<label><input type="checkbox" id="xtAll" ${f.tps.length?'':'checked'}> Tất cả</label>${tps.map(t=>`<label title="${esc((it[t]||{}).ten||'')}"><input type="checkbox" class="xtTP" value="${esc(t)}" ${f.tps.includes(t)?'checked':''}> ${esc(t)}</label>`).join('')}`:'<span class="mut">Chọn mã NVL trước</span>'}</div>
      <label for="xtS">Tổng SL xuất thêm</label><div><input type="text" id="xtS" style="width:170px;text-align:right" value="${f.sl===''?'':fmtQ4(num(f.sl))}"> ${esc(dv)}</div>
      <label for="xtL">Lý do</label><div><input type="text" id="xtL" style="width:360px;max-width:100%" value="${esc(f.lyDo)}" placeholder="vd: hao hụt thực tế"></div>
    </div>
    ${pl.err?`<div class="mut" style="margin-top:10px">${esc(pl.err)}</div>`:`<div class="${pl.left>0.0005?'warnbox':''}" style="margin-top:10px">Xuất được <b>${fmtQ(pl.done)||0} ${esc(dv)}</b> vào ${pl.rows.filter(r=>r.q>0).length} lệnh. Tối đa trong khoảng ngày này: <b>${fmtQ(mx)||0} ${esc(dv)}</b>.${pl.left>0.0005?` Còn ${fmtQ(pl.left)} ${esc(dv)} không xuất được.`:''}</div>
    <div class="tw" style="max-height:38vh;margin-top:6px"><table><thead><tr><th>Ngày xuất NVL</th><th>Lệnh SX</th><th>Sản phẩm</th><th class="n">Xuất thêm</th><th class="n">SL theo định mức</th><th class="n">SL đang xuất</th><th class="n">Tỷ lệ chia</th><th class="n">Hạn mức còn lại (${fmtP(xtMaxPct())})</th><th class="n">Tồn còn xuất được</th></tr></thead><tbody>${pl.rows.map(r=>`<tr><td>${fmtD(r.d)}</td><td>${esc(r.lenh.join(', '))}</td><td>${esc(r.maTP)}</td><td class="n"><b>${fmtQ(r.q)}</b></td><td class="n">${fmtQ(r.slDM)}</td><td class="n">${fmtQ(r.tong)}</td><td class="n">${fmtP(r.ty)}</td><td class="n">${fmtQ(r.lim)}</td><td class="n">${fmtQ(r.ton)}</td></tr>`).join('')}
    <tr class="tot"><td>Tổng cộng</td><td></td><td></td><td class="n">${fmtQ(pl.done)}</td><td class="n">${fmtQ(sum(pl.rows,r=>r.slDM))}</td><td class="n">${fmtQ(sum(pl.rows,r=>r.tong))}</td><td></td><td class="n">${fmtQ(pl.sumLim)}</td><td></td></tr></tbody></table></div>`}
    <div style="text-align:right;margin-top:12px"><button class="btn" id="xtC">Hủy</button> <button class="btn p" id="xtGo" ${pl.err||!(pl.done>0)?'disabled':''}>${pl.left>0.0005&&pl.done>0?`Lưu phần xuất được (${fmtQ(pl.done)})`:'Lưu xuất thêm'}</button></div>`);
    { const mi=$('#modal .in'); mi.style.width='min(1080px,96vw)'; mi.style.maxWidth='96vw'; }
    const doc=()=>{ const go=$('#xtM').value.trim(), ma=xtResolve(go)||''; if (ma!==f.maVT) f.tps=[]; else f.tps=[...document.querySelectorAll('.xtTP:checked')].map(i=>i.value); f.maVT=ma; f.go=ma||go; f.from=$('#xtF').value; f.to=$('#xtT').value; f.ngayXT=$('#xtD').value; f.sl=num($('#xtS').value)||''; f.lyDo=$('#xtL').value.trim(); };
    const re=()=>setTimeout(()=>{ if (!$('#xtGo')) return; const a=document.activeElement&&document.activeElement.id; draw(); if (a && $('#'+a) && a!=='xtGo') $('#'+a).focus(); },0); // vẽ lại sau khi con trỏ đã sang ô kế tiếp
    oChonNVL($('#xtM'), L, f.maVT, ()=>{ doc(); $('#xtS').focus(); re(); });
    ['xtM','xtF','xtT','xtS'].forEach(id=>$('#'+id).onchange=()=>{ doc(); re(); }); ['xtD','xtL'].forEach(id=>$('#'+id).onchange=doc);
    document.querySelectorAll('.xtTP').forEach(i=>i.onchange=()=>{ doc(); re(); }); if ($('#xtAll')) $('#xtAll').onchange=()=>{ document.querySelectorAll('.xtTP').forEach(i=>i.checked=false); doc(); re(); };
    $('#xtX').onclick=$('#xtC').onclick=()=>{ closeModal(); render(); };
    $('#xtGo').onclick=()=>{ doc(); const p2=xtPlan(f, old); if (p2.err || !(p2.done>0)) return toast(p2.err||'Không có lượng nào xuất được'); if (!f.ngayXT) return toast('Chọn ngày đưa ra đề xuất'); if (old.some(a=>isLocked(kyOf(a.ngaySX)))) return toast('Phiếu thuộc tháng đã khóa');
      if (edit) state.adjustments=state.adjustments.filter(a=>a.xt!==edit); const no = edit && (old[0]||{}).ngayXT===f.ngayXT ? edit : xtNewNo(f.ngayXT); const ly=`Xuất thêm${f.tps.length?' [TP '+f.tps.join(', ')+']':''} – ${f.lyDo||'theo thực tế'}`;
      p2.rows.filter(r=>r.q>0).forEach(r=>state.adjustments.push({_id:uid(), ngaySX:r.ngaySX, maTP:r.maTP, maVT:f.maVT, dieuChinh:round(r.q/r.n,6), lyDo:ly, nguon:'Tay', xt:no, ngayXT:f.ngayXT}));
      changed(); closeModal(); render(); toast(`Đã ${edit?'sửa':'lưu'} phiếu ${no}: xuất thêm ${fmtQ(p2.done)} ${dv} ${f.maVT} – bấm ▶ Tính giá thành để cập nhật`, 6000); };
  };
  draw();
}
function vXuatThem(m){
  const it=itemMap(), grp=xtGroups();
  const rows=Object.entries(grp).map(([no,ls])=>{ const ds=ls.map(a=>a.ngaySX).sort(), x=it[ls[0].maVT]||{}; return {no, ngayXT:ls[0].ngayXT||ds[ds.length-1], tu:ds[0], den:ds[ds.length-1], ma:ls[0].maVT, ten:x.ten||'', dvt:x.dvt||'', tp:[...new Set(ls.map(a=>a.maTP))].sort().join(', '), sl:sum(ls,a=>num(a.dieuChinh)*ordersOn(a.ngaySX,a.maTP).length), lyDo:xtLyDo(ls[0].lyDo), mat:ls.filter(a=>!ordersOn(a.ngaySX,a.maTP).length).length, khoa:ls.some(a=>isLocked(kyOf(a.ngaySX)))}; })
    .filter(x=>(selHas(x.ngayXT)||selHas(x.tu)||selHas(x.den)) && (!search || matchQ(search, searchText([x.no,x.ngayXT,x.ma,x.ten,x.tp,x.lyDo])))).sort((a,b)=>(a.ngayXT+a.no).localeCompare(b.ngayXT+b.no));
  m.innerHTML = head('Xuất dùng chung', `<button class="btn p" id="xtNew">${IC.add}Thêm</button><button class="btn" id="xl">${IC.exp}Xuất Excel</button>`) + xdTabs('xt') + `<div class="bar"><input type="text" id="q" placeholder="Tìm…" value="${esc(search)}" style="width:220px"></div>` +
    (rows.length ? table([{t:'Số phiếu',f:x=>x.no},{t:'Ngày đưa ra đề xuất',f:x=>fmtD(x.ngayXT)},{t:'Lệnh SX từ – đến',f:x=>x.den===x.tu ? fmtD(x.tu) : (x.tu.slice(0,4)===x.den.slice(0,4)?fmtD(x.tu).slice(0,5):fmtD(x.tu))+' – '+fmtD(x.den)},{t:'Mã NVL',f:x=>x.ma},{t:'Tên NVL',f:x=>x.ten},{t:'ĐVT',f:x=>x.dvt},{t:'Sản phẩm',f:x=>x.tp},{t:'SL xuất thêm',n:1,d:2,f:x=>x.sl},{t:'Lý do',f:x=>x.lyDo},{t:'Kiểm tra',f:x=>x.mat?`⚠ ${x.mat} dòng không còn lệnh SX – bấm Sửa để chia lại`:''},
      {t:'',raw:1,f:x=>x.khoa?'<span title="Kỳ đã khóa – chỉ xem">🔒</span>':`<button class="btn s" data-xte="${esc(x.no)}">Sửa</button> <button class="btn s d" data-xtd="${esc(x.no)}">Xóa</button>`}], rows) : '<div class="mut" style="padding:14px 4px">Chưa có phiếu xuất thêm trong kỳ đang xem.</div>');
  bindKy(); bindSearch(); bindXdTabs(m);
  $('#xtNew').onclick=()=>guardEdit(()=>xuatThemDialog()); $('#xl').onclick=()=>rows.length ? exportDomTable(m.querySelector('.tw table'), `XuatThemNVL_${String(selKy).replace(/[:\/]/g,'-')}.xlsx`, 'Xuat them NVL') : toast('Chưa có phiếu xuất thêm trong kỳ đang xem');
  m.querySelectorAll('[data-xte]').forEach(b=>b.onclick=()=>guardEdit(()=>xuatThemDialog(b.dataset.xte)));
  m.querySelectorAll('[data-xtd]').forEach(b=>b.onclick=()=>{ const no=b.dataset.xtd; confirmBox(`Xóa phiếu xuất thêm <b>${esc(no)}</b> (${grp[no].length} dòng cân đối)?`, ()=>{ state.adjustments=state.adjustments.filter(a=>a.xt!==no); changed(); closeModal(); render(); toast(`Đã xóa phiếu ${no} – bấm ▶ Tính giá thành để cập nhật`, 5000); }); });
}

//# Xuất thêm NVL vào lệnh sản xuất (cân đối số dương, không đổi định mức) – tab trong menu Xuất dùng chung
// Mỗi phiếu xuất thêm (số XTyyyy-mm.dd-nn) = các dòng Cân đối NVL dương, đánh dấu trường xt, chia vào các lệnh trong khoảng ngày
// có dùng NVL đó, theo tỷ lệ lượng NVL xuất của từng lệnh. Không xuất thêm vào ngày mà tồn NVL không đủ (không làm NVL âm).
// "Đề xuất lại từ đầu" / "Xóa cân đối NVL" xóa luôn các dòng xuất thêm (vì chúng là dòng cân đối).
let xdTab = 'chung';
const xdTabs = () => `<div class="tabs"><button data-xdt="chung" class="${xdTab==='chung'?'act':''}">Xuất dùng chung (627 / 641)</button><button data-xdt="xt" class="${xdTab==='xt'?'act':''}">➕ Xuất thêm vào lệnh SX</button></div>`;
function bindXd(m){ m.querySelectorAll('[data-xdt]').forEach(b=>b.onclick=()=>guardEdit(()=>{ xdTab=b.dataset.xdt; render(); })); }

// NVL có trong định mức (chỉ NVL trong định mức mới được xuất thêm)
// giới hạn an toàn: mỗi lệnh xuất thêm tối đa x% lượng NVL theo định mức của lệnh (mặc định 10%, Thiết lập: settings.xtMaxPct)
const xtMaxPct = () => { const v=num(state.settings.xtMaxPct); return v>0 ? v : 0.1; };
function xtNVLs(){ const s=new Set(state.bom.map(b=>b.maNVL).filter(Boolean)); const it=itemMap(); return [...s].sort().map(ma=>({ma, ten:(it[ma]||{}).ten||'', dvt:(it[ma]||{}).dvt||''})); }
// nhận mã gõ / chọn: đúng mã, "MÃ – Tên", hoặc đúng tên (không phân biệt hoa thường, dấu); '' = chưa chọn; null = không có trong định mức
function xtResolve(v){ v=String(v||'').trim(); if (!v) return ''; const L=xtNVLs(); const u=v.toUpperCase(); let n=L.find(x=>x.ma.toUpperCase()===u) || L.find(x=>u.startsWith(x.ma.toUpperCase()+' ')) || L.find(x=>normS(x.ten)===normS(v)); if (!n) { const hits=L.filter(x=>normS(x.ma+' '+x.ten).includes(normS(v))); if (hits.length===1) n=hits[0]; } return n ? n.ma : null; }
function xtTPsOf(ma){ const it=itemMap(); return [...new Set(state.bom.filter(b=>b.maNVL===ma).map(b=>b.maTP))].sort().map(t=>({ma:t, ten:(it[t]||{}).ten||''})); }
function xtGroups(){ const g={}; state.adjustments.filter(a=>a.xt).forEach(a=>{ (g[a.xt]=g[a.xt]||[]).push(a); }); return g; }
function xtNewNo(d){ const pre=`XT${d.slice(0,4)}-${d.slice(5,7)}.${d.slice(8,10)}-`; const used=new Set(state.adjustments.filter(a=>a.xt && a.xt.startsWith(pre)).map(a=>a.xt)); let i=1; while (used.has(pre+String(i).padStart(2,'0'))) i++; return pre+String(i).padStart(2,'0'); }

// Tính phân bổ: f = {maVT, from, to, tps:[mã TP được chọn – rỗng = tất cả], sl}
// excl: các dòng xuất thêm cũ của phiếu đang sửa – coi như chưa có (cộng trả lại vào tồn, trừ khỏi lượng xuất của lệnh)
function xtPlan(f, excl){
  const c=calcLive(); const out={rows:[], total:num(f.sl), done:0, err:''}; const ex={}; (excl||[]).filter(a=>a.maVT===f.maVT).forEach(a=>{ ex[a.maLenh]=(ex[a.maLenh]||0)+num(a.dieuChinh); });
  if (!f.maVT) { out.err='Chọn mã NVL'; return out; } if (!(out.total>0)) { out.err='Nhập tổng số lượng xuất thêm (> 0)'; return out; }
  if (!f.from || !f.to || f.from>f.to) { out.err='Chọn khoảng ngày hợp lệ'; return out; }
  const months=[]; for (let k=kyOf(f.from); k<=kyOf(f.to); k=kyOf(addDaysISO(kyEnd(k),1))) months.push(k);
  const lk=months.filter(isLocked); if (lk.length) { out.err='Có tháng đã khóa trong khoảng ngày: '+lk.map(fmtKy).join(', '); return out; }
  // các lệnh nhận: trong khoảng ngày, có dùng NVL (lượng xuất > 0), lọc theo thành phẩm nếu chọn
  const lines=[]; months.forEach(k=>{ const p=c.periods[k]; if (!p) return; (p.lines||[]).forEach(l=>{ if (l.maVT===f.maVT && l.ngayXuatNVL>=f.from && l.ngayXuatNVL<=f.to && (!f.tps.length || f.tps.includes(l.maTP)) && l.tong-(ex[l.maLenh]||0)>0) lines.push(Object.assign({}, l, {tong:l.tong-(ex[l.maLenh]||0)})); }); });
  if (!lines.length) { out.err=`Không có lệnh sản xuất nào dùng ${f.maVT}${f.tps.length?' cho '+f.tps.join(', '):''} trong khoảng ngày này`; return out; }
  lines.sort((a,b)=>a.ngayXuatNVL.localeCompare(b.ngayXuatNVL) || a.maLenh.localeCompare(b.maLenh));
  // tồn cuối từng ngày của NVL trong các tháng (theo kết quả tính hiện tại)
  const bal=[]; months.forEach(k=>{ const p=c.periods[k]; if (!p) return; const x=(p.nxt||[]).find(n=>n.ma===f.maVT); let run=x?num(x.openSL):0; const byDay={};
    const exD={}; (excl||[]).filter(a=>a.maVT===f.maVT).forEach(a=>{ const l=(p.lines||[]).find(z=>z.maLenh===a.maLenh && z.maVT===f.maVT); if (l) exD[l.ngayXuatNVL]=(exD[l.ngayXuatNVL]||0)+num(a.dieuChinh); }); const evs=cdEvents(p, f.maVT); Object.keys(exD).forEach(d=>evs.push({d, q:exD[d]})); evs.sort((a,b)=>a.d.localeCompare(b.d) || (b.q-a.q)); evs.forEach(e=>{ run=round(run+e.q,6); byDay[e.d]=run; }); let last=x?num(x.openSL):0;
    for (let d=k+'-01'; d<=kyEnd(k); d=addDaysISO(d,1)) { if (byDay[d]!=null) last=byDay[d]; bal.push({d, b:last}); } });
  const used=[]; const cap = d => { let mn=Infinity; bal.forEach((x,i)=>{ if (x.d>=d) mn=Math.min(mn, x.b - (used[i]||0)); }); return Math.max(0, mn); };
  const take = (d,q) => bal.forEach((x,i)=>{ if (x.d>=d) used[i]=(used[i]||0)+q; });
  const U=sum(lines,l=>l.tong); const fl=v=>Math.floor(v*1000+1e-9)/1000;
  const pct=xtMaxPct(); const rows=lines.map(l=>({l, ty:l.tong/U, want:out.total*l.tong/U, lim:fl(pct*num(l.slDM)), cap:0, q:0}));
  rows.forEach(r=>{ r.stock=cap(r.l.ngayXuatNVL); r.cap=Math.min(r.stock, r.lim); r.q=fl(Math.min(r.want, r.cap)); take(r.l.ngayXuatNVL, r.q); });
  // phần còn lại (do làm tròn / ngày tồn không đủ) dồn cho các lệnh còn tồn, ưu tiên lệnh dùng nhiều
  let left=round(out.total-sum(rows,r=>r.q),3);
  [...rows].sort((a,b)=>b.l.tong-a.l.tong).forEach(r=>{ if (left<=0) return; const add=fl(Math.min(left, cap(r.l.ngayXuatNVL), r.lim-r.q)); if (add>0) { r.q=round(r.q+add,3); take(r.l.ngayXuatNVL, add); left=round(left-add,3); } });
  out.limHit = rows.some(r=>r.q>=r.lim-0.0005 && r.lim<r.want); out.sumLim=round(sum(rows,r=>r.lim),3); out.rows=rows; out.done=round(sum(rows,r=>r.q),3); out.left=round(out.total-out.done,3); return out;
}

function xuatThemDialog(edit){
  const old = edit ? state.adjustments.filter(a=>a.xt===edit) : [];
  const k0 = selKy && selKy.length===7 ? selKy : (old.length ? kyOf(old[0].ngaySX) : kyOf(todayISO()));
  const tps0=[...new Set(old.map(a=>a.maTP))];
  const ds0=old.map(a=>a.ngaySX).filter(Boolean).sort();
  const f = old.length ? {maVT:old[0].maVT, from:kyOf(ds0[0]||k0+'-01')+'-01', to:kyEnd(kyOf(ds0[ds0.length-1]||k0+'-01')), tps: (((old[0].lyDo||'').match(/^Xuất thêm \[TP ([^\]]*)\]/)||[])[1]||'').split(',').map(s=>s.trim()).filter(Boolean), sl:round(sum(old,a=>num(a.dieuChinh)),3), lyDo:(old[0].lyDo||'').replace(/^Xuất thêm( \[TP [^\]]*\])? – ?/,''), ngayXT: old[0].ngayXT || ds0[ds0.length-1] || kyEnd(k0)}
                        : {maVT:'', from:k0+'-01', to:kyEnd(k0), tps:[], sl:'', lyDo:'', ngayXT:kyEnd(k0)};
  const nvls=xtNVLs(); const it=itemMap();
  const draw=()=>{
    const pl=xtPlan(f, old); const dv=(it[f.maVT]||{}).dvt||''; const tps=f.maVT?xtTPsOf(f.maVT):[];
    modal(`<h3>➕ Xuất thêm NVL vào lệnh sản xuất${edit?' – sửa '+esc(edit):''}</h3>
    <div style="display:grid;grid-template-columns:150px 1fr;gap:8px 12px;align-items:center;max-width:760px">
      <label>Mã NVL</label><div style="display:flex;gap:10px;align-items:center"><span style="position:relative;display:inline-block"><input type="text" id="xtM" autocomplete="off" style="width:132px" placeholder="Gõ mã / tên…" value="${esc(f.maVT||f.badM||'')}"><div id="xtMS" style="display:none;position:absolute;left:0;top:calc(100% + 2px);z-index:50;width:520px;max-height:280px;overflow:auto;background:#fff;border-radius:6px;box-shadow:0 6px 20px rgba(15,23,42,.18)"></div></span><span id="xtMn" class="${f.maVT?'':'mut'}">${f.maVT ? esc((it[f.maVT]||{}).ten||'')+(dv?' ('+esc(dv)+')':'') : (f.badM ? (nvls.some(n=>normS(n.ma+' '+n.ten).includes(normS(f.badM))) ? '<span style="color:#c00">Có nhiều NVL khớp “'+esc(f.badM)+'” – bấm vào ô và chọn trong danh sách</span>' : '<span style="color:#c00">Không có NVL nào trong định mức khớp “'+esc(f.badM)+'”</span>') : 'Chỉ chọn được NVL có trong định mức')}</span></div>
      <label>Ngày đưa ra đề xuất</label><div><input type="date" id="xtD" value="${f.ngayXT}"></div>
      <label>Lệnh SX từ ngày</label><div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center"><input type="date" id="xtF" value="${f.from}"> đến ngày <input type="date" id="xtT" value="${f.to}"></div>
      <label>Thành phẩm</label><div id="xtP" style="display:flex;flex-wrap:wrap;gap:4px 14px;align-items:center;max-height:110px;overflow:auto">${f.maVT ? `<label style="font-weight:600"><input type="checkbox" id="xtPall" ${f.tps.length?'':'checked'}> Tất cả thành phẩm dùng NVL này</label>${tps.map(t=>`<label title="${esc(t.ten)}"><input type="checkbox" data-tp="${esc(t.ma)}" ${f.tps.includes(t.ma)?'checked':''}> ${esc(t.ma)}</label>`).join('')}` : '<span class="mut">Chọn mã NVL trước</span>'}</div>
      <label>Tổng SL xuất thêm</label><div><input type="text" id="xtS" style="width:132px;text-align:right" value="${f.sl===''?'':esc(String(f.sl))}"> ${esc(dv)}</div>
      <label>Lý do</label><div><input type="text" id="xtL" style="width:132px" value="${esc(f.lyDo)}" placeholder="vd: hao hụt"></div>
    </div>
    ${pl.err ? `<div class="note" style="margin-top:10px">${esc(pl.err)}</div>` : (()=>{ const mx=xtPlan(Object.assign({}, f, {sl:pl.sumLim||0.001}), old).done; return `
      <div class="${pl.left>0.0005?'err':'note'}" style="margin-top:10px">Đề nghị xuất thêm <b>${fmtQ(pl.total)}</b> ${esc(dv)} → <b>xuất được ${fmtQ(pl.done)} ${esc(dv)}</b> vào ${pl.rows.filter(r=>r.q>0).length} lệnh.
        Tối đa có thể xuất thêm trong khoảng ngày này: <b>${fmtQ(mx)} ${esc(dv)}</b> (= ${fmtP(xtMaxPct())} của ${fmtQ(sum(pl.rows,r=>num(r.l.slDM)))} ${esc(dv)} dùng theo định mức, và không vượt tồn kho từng ngày).${pl.left>0.0005?` Phần còn lại ${fmtQ(pl.left)} ${esc(dv)} không xuất được.`:''}</div>
      <div class="tw" style="max-height:40vh;margin-top:6px"><table><thead><tr><th>Ngày xuất NVL</th><th>Lệnh SX</th><th>Thành phẩm</th><th class="n" title="Lượng NVL của lệnh theo định mức (số mẻ × định mức)">SL theo định mức</th><th class="n" title="Lượng NVL lệnh đang xuất = theo định mức ± cân đối">SL đang xuất</th><th class="n" title="Phần của lệnh khi chia: SL đang xuất ÷ tổng SL đang xuất">Tỷ lệ chia</th><th class="n" title="Giới hạn an toàn: ${fmtP(xtMaxPct())} × SL theo định mức">Tối đa ${fmtP(xtMaxPct())} ĐM</th><th class="n" title="Lượng tồn kho còn cho phép xuất thêm tại ngày của lệnh mà không làm NVL âm">Tồn còn xuất được</th><th class="n">Xuất thêm</th></tr></thead><tbody>
      ${pl.rows.map(r=>`<tr class="${r.q>0?'':'mut'}"><td>${fmtD(r.l.ngayXuatNVL)}</td><td>${esc(r.l.maLenh)}</td><td>${esc(r.l.maTP)}</td><td class="n">${fmtQ(num(r.l.slDM))}</td><td class="n">${fmtQ(r.l.tong)}</td><td class="n">${fmtP(r.ty)}</td><td class="n">${fmtQ(r.lim)}</td><td class="n">${fmtQ(r.stock)}</td><td class="n"><b>${fmtQ(r.q)}</b></td></tr>`).join('')}
      </tbody><tfoot><tr class="tot"><td colspan="3">Tổng</td><td class="n">${fmtQ(sum(pl.rows,r=>num(r.l.slDM)))}</td><td class="n">${fmtQ(sum(pl.rows,r=>r.l.tong))}</td><td></td><td class="n">${fmtQ(pl.sumLim)}</td><td></td><td class="n"><b>${fmtQ(pl.done)}</b></td></tr></tfoot></table></div>`; })()}
    <div style="text-align:right;margin-top:12px"><button class="btn" id="xtX">Hủy</button> <button class="btn p" id="xtGo" ${pl.err||!(pl.done>0)?'disabled':''}>${pl.left>0.0005?`Lưu phần xuất được (${fmtQ(pl.done)})`:'Lưu xuất thêm'}</button></div>`);
    $('#modal .in').classList.add('wide');
    const rd=()=>{ const mv=xtResolve($('#xtM').value); if (mv!==null) { f.maVT=mv; f.badM=''; } else { f.maVT=''; f.badM=$('#xtM').value.trim(); } const ok=new Set(xtTPsOf(f.maVT).map(t=>t.ma)); f.tps=[...document.querySelectorAll('#xtP [data-tp]:checked')].map(c=>c.dataset.tp).filter(x=>ok.has(x)); f.sl=$('#xtS').value; f.lyDo=$('#xtL').value; f.from=$('#xtF').value||f.from; f.to=$('#xtT').value||f.to; f.ngayXT=$('#xtD').value||f.ngayXT; };
    const re=()=>setTimeout(()=>{ if ($('#xtGo')) draw(); },0); /* vẽ lại sau sự kiện blur/change để không thay DOM giữa chừng */
    const pickM=ma=>{ const b=f.maVT; $('#xtM').value=ma; $('#xtMS').style.display='none'; rd(); if (f.maVT!==b) f.tps=[]; re(); };
    let hi=-1, hits=[]; const sugg=()=>{ const v=normS($('#xtM').value.trim()); const sc=n=>{ const a=normS(n.ma), b=normS(n.ten); return a.startsWith(v)?0 : b.startsWith(v)?1 : a.includes(v)?2 : 3; }; hits = v ? nvls.filter(n=>normS(n.ma+' '+n.ten).includes(v)).sort((x,y)=>sc(x)-sc(y) || x.ma.localeCompare(y.ma)).slice(0,60) : nvls.slice(0,60); hi = hits.length ? 0 : -1; const box=$('#xtMS');
      const G='display:grid;grid-template-columns:120px 1fr 56px;gap:8px;padding:6px 10px';
      box.innerHTML = hits.length ? `<div style="${G};position:sticky;top:0;background:#f3f5f9;font-weight:600;font-size:var(--fs-s)"><span>Mã NVL</span><span>Tên NVL</span><span>ĐVT</span></div>` + hits.map((n,i)=>`<div data-ma="${esc(n.ma)}" style="${G};cursor:pointer;${i===hi?'background:#eef2ff':''}"><b>${esc(n.ma)}</b><span>${esc(n.ten)}</span><span class="mut">${esc(n.dvt)}</span></div>`).join('') : '<div class="mut" style="padding:6px 10px">Không có NVL nào trong định mức khớp</div>';
      box.style.display='block'; box.querySelectorAll('[data-ma]').forEach(d=>d.onmousedown=e=>{ e.preventDefault(); pickM(d.dataset.ma); }); };
    const mark=()=>$('#xtMS').querySelectorAll('[data-ma]').forEach((d,i)=>{ d.style.background = i===hi ? '#eef2ff' : ''; if (i===hi) d.scrollIntoView({block:'nearest'}); });
    $('#xtM').addEventListener('input', sugg); $('#xtM').addEventListener('focus', sugg);
    $('#xtM').addEventListener('keydown', e=>{ if ($('#xtMS').style.display==='none') return; if (e.key==='ArrowDown') { e.preventDefault(); hi=Math.min(hits.length-1, hi+1); mark(); } else if (e.key==='ArrowUp') { e.preventDefault(); hi=Math.max(0, hi-1); mark(); } else if (e.key==='Enter') { e.preventDefault(); if (hits[hi]) pickM(hits[hi].ma); } else if (e.key==='Escape') { $('#xtMS').style.display='none'; } });
    $('#xtM').addEventListener('blur', ()=>setTimeout(()=>{ if (!$('#xtMS')) return; $('#xtMS').style.display='none'; const v=$('#xtM').value.trim(); const ma=xtResolve(v); if (ma && ma!==f.maVT) pickM(ma); else if (v && ma===null && v!==f.maVT) { rd(); re(); } }, 150)); document.querySelectorAll('#xtP [data-tp]').forEach(c=>c.onchange=()=>{ rd(); re(); }); if ($('#xtPall')) $('#xtPall').onchange=()=>{ document.querySelectorAll('#xtP [data-tp]').forEach(c=>c.checked=false); rd(); re(); };
    $('#xtS').onchange=()=>{ rd(); f.sl=num(f.sl); re(); };
    $('#xtL').oninput=()=>{ f.lyDo=$('#xtL').value; };
    $('#xtF').addEventListener('change',()=>{ rd(); re(); }); $('#xtT').addEventListener('change',()=>{ rd(); re(); }); $('#xtD').addEventListener('change',()=>{ rd(); });
    $('#xtX').onclick=()=>{ closeModal(); render(); };
    $('#xtGo').onclick=()=>{ rd(); f.sl=num(f.sl); const p2=xtPlan(f, old); if (p2.err || !(p2.done>0)) return toast(p2.err||'Không có lượng nào xuất được'); if (!f.ngayXT) return toast('Chọn ngày đưa ra đề xuất'); if (isLocked(kyOf(f.ngayXT))) return toast('Ngày đưa ra đề xuất thuộc tháng đã khóa');
      if (edit) state.adjustments=state.adjustments.filter(a=>a.xt!==edit); const no = (edit && old[0] && (old[0].ngayXT||'')===f.ngayXT) ? edit : xtNewNo(f.ngayXT); const ly = `Xuất thêm${f.tps.length?' [TP '+f.tps.join(', ')+']':''} – ${f.lyDo||'theo thực tế'}`;
      p2.rows.filter(r=>r.q>0).forEach(r=>state.adjustments.push({_id:uid(), maLenh:r.l.maLenh, maVT:f.maVT, dieuChinh:r.q, lyDo:ly, ngaySX:r.l.ngaySX, maTP:r.l.maTP, xt:no, ngayXT:f.ngayXT}));
      changed(); calcCache=null; calcLiveCache=null; closeModal(); xdTab='xt'; render();
      toast(`Đã ${edit?'sửa':'lưu'} phiếu ${no}: xuất thêm ${fmtQ(p2.done)} ${(it[f.maVT]||{}).dvt||''} ${f.maVT} vào ${p2.rows.filter(r=>r.q>0).length} lệnh – bấm ▶ Tính giá thành để cập nhật`, 7000); };
  };
  draw();
}

function vXuatThem(m){
  const g=GRID.issues; const it=itemMap(); const grp=xtGroups();
  const list=Object.entries(grp).map(([no,ls])=>{ const ds=ls.map(a=>a.ngaySX).filter(Boolean).sort(); const tps=[...new Set(ls.map(a=>a.maTP))];
    return {no, ngayXT:ls[0].ngayXT||'', ma:ls[0].maVT, ten:(it[ls[0].maVT]||{}).ten||'', dvt:(it[ls[0].maVT]||{}).dvt||'', tu:ds[0]||'', den:ds[ds.length-1]||'', tp:tps.join(', '), n:ls.length, sl:round(sum(ls,a=>num(a.dieuChinh)),3), lyDo:(ls[0].lyDo||'').replace(/^Xuất thêm( \[TP [^\]]*\])? – ?/,''), locked:ls.some(a=>isLocked(kyOf(a.ngaySX||'')))}; })
    .filter(x=>selHas(x.ngayXT||x.den)||selHas(x.tu)||selHas(x.den)).sort((a,b)=>((a.ngayXT||a.tu)+a.no).localeCompare((b.ngayXT||b.tu)+b.no));
  m.innerHTML = head(g.t, `<button class="btn p" id="xtNew">➕ Xuất thêm NVL</button>`) + xdTabs() +
    (list.length ? `<div class="tw"><table><thead><tr><th>Số phiếu</th><th>Ngày đưa ra đề xuất</th><th>Lệnh từ ngày</th><th>Lệnh đến ngày</th><th>Mã NVL</th><th>Tên NVL</th><th>ĐVT</th><th>Thành phẩm</th><th class="n">Số lệnh</th><th class="n">SL xuất thêm</th><th>Lý do</th><th></th></tr></thead><tbody>
      ${list.map(x=>`<tr><td><b>${esc(x.no)}</b></td><td>${fmtD(x.ngayXT)}</td><td>${fmtD(x.tu)}</td><td>${fmtD(x.den)}</td><td>${esc(x.ma)}</td><td>${esc(x.ten)}</td><td>${esc(x.dvt)}</td><td>${esc(x.tp)}</td><td class="n">${x.n}</td><td class="n">${fmtQ(x.sl)}</td><td>${esc(x.lyDo)}</td><td style="white-space:nowrap">${x.locked?'🔒':`<button class="btn s" data-xte="${esc(x.no)}">Sửa</button> <button class="btn s d" data-xtd="${esc(x.no)}">Xóa</button>`}</td></tr>`).join('')}
      </tbody></table></div>` : `<div class="box" style="text-align:center;padding:24px" class="mut">Chưa có phiếu xuất thêm trong kỳ đang xem. Bấm <b>➕ Xuất thêm NVL</b> để tạo.</div>`);
  bindKy(); bindXd(m);
  $('#xtNew').onclick=()=>guardEdit(()=>xuatThemDialog());
  m.querySelectorAll('[data-xte]').forEach(b=>b.onclick=()=>guardEdit(()=>xuatThemDialog(b.dataset.xte)));
  m.querySelectorAll('[data-xtd]').forEach(b=>b.onclick=()=>{ const no=b.dataset.xtd; confirmBox(`Xóa phiếu xuất thêm <b>${esc(no)}</b> (${grp[no].length} dòng cân đối dương)?`, ()=>{ state.adjustments=state.adjustments.filter(a=>a.xt!==no); changed(); calcCache=null; calcLiveCache=null; closeModal(); render(); toast(`Đã xóa phiếu ${no} – bấm ▶ Tính giá thành để cập nhật`); }); });
}

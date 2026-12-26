// Cột "Mua hàng chưa HĐ" (chốt 25/12/2026): hóa đơn có ít nhất 1 dòng chuyển ngày nhập kho (nhập kho khác ngày HĐ) → mọi dòng của hóa đơn hiện Số HĐ, dòng chuyển thêm "x - " phía trước; chuyển hết thì mọi dòng "x - Số HĐ". Không có dòng chuyển → trống. Dòng không có số HĐ → "x"
function syncChuaHD(hoaDon, ncc, ngayMua){ if (!hoaDon) return; const g=state.purchases.filter(r=>r.hoaDon===hoaDon && (r.ncc||'')===(ncc||'') && (r.ngayMua||'')===(ngayMua||'')); if (!g.length) return;
  const df=r=>!!(r.ngayNhap && r.ngayMua && r.ngayNhap!==r.ngayMua); const anyDf=g.some(df);
  g.forEach(r=>{ r.chuaHD = anyDf ? (df(r)?`x - ${hoaDon}`:String(hoaDon)) : ''; }); }
// Bỏ chuyển ngày nhập kho: xóa dòng tách → SL, thành tiền cộng trả dòng gốc; dòng chuyển cả phiếu sửa Ngày nhập kho = Ngày hóa đơn → bỏ ghi chú chuyển
const MV_NOTE=/(\s·\s)?Chuyển nhập kho [^·]*/g;
function unmoveNote(r){ if (r && r.ngayNhap && r.ngayMua && r.ngayNhap===r.ngayMua && MV_NOTE.test(r.ghiChu||'')) { MV_NOTE.lastIndex=0; r.ghiChu=String(r.ghiChu).replace(MV_NOTE,'').replace(/^\s·\s/,'').trim(); } MV_NOTE.lastIndex=0; }
// Dòng gốc của dòng tách (sau khi tải lại không còn _splitFrom → tìm dòng cùng HĐ, NCC, mã hàng chưa chuyển ngày)
function splitSrc(r){ if (!r) return null; if (r._splitFrom) return state.purchases.find(x=>x._id===r._splitFrom)||null; if (!/Tách /.test(r.ghiChu||'') || !MV_RE.test(r.ghiChu||'')) return null;
  const c=state.purchases.filter(x=>x!==r && hdKey(x)===hdKey(r) && x.ma===r.ma && !MV_RE.test(x.ghiChu||'')); return c.length===1 ? c[0] : null; }
// ---- Bỏ chuyển ngày nhập kho (↩): phiếu chuyển nguyên → trả ngày nhập gốc; phiếu tách → gộp lại dòng gốc ----
const MV_RE=/Chuyển nhập kho (\d{2})\/(\d{2})\/(\d{4}) → /;
function movedRows(inKy){ const out=[]; state.purchases.forEach(r=>{ const m=MV_RE.exec(r.ghiChu||''); if (!m) return; const goc=`${m[3]}-${m[2]}-${m[1]}`; if (!r.ngayNhap || r.ngayNhap===goc || !inKy(kyOf(r.ngayNhap))) return;
    const tach=/Tách /.test(r.ghiChu||''); const src=tach?splitSrc(r):null; if (isLocked(kyOf(r.ngayNhap)) || isLocked(kyOf(goc)) || (src && isLocked(kyOf(src.ngayNhap)))) return;
    out.push({r, id:r._id, goc, tach, src, ve: src ? src.ngayNhap : goc}); }); return out.sort((a,b)=>a.r.ngayNhap.localeCompare(b.r.ngayNhap) || String(a.r.ma).localeCompare(String(b.r.ma))); }
function applyUnmove(list){ let n=0; const gs=[]; const del=new Set(); list.forEach(x=>{ const r=state.purchases.find(z=>z._id===x.id); if (!r) return; gs.push([r.hoaDon,r.ncc,r.ngayMua]);
    if (x.src && state.purchases.includes(x.src)) { const s=x.src; gopDong(s, r); del.add(r._id); }
    else { r.ngayNhap=x.goc; r.ghiChu=String(r.ghiChu||'').replace(/Tách [^–]*–\s*/,'').replace(MV_NOTE,'').replace(/^\s·\s/,'').trim(); MV_NOTE.lastIndex=0; }
    n++; }); state.purchases=state.purchases.filter(z=>!del.has(z._id)); gs.forEach(([h,c,m])=>syncChuaHD(h,c,m)); calcCache=null; return n; }
function unmoveDialog(list, after){ const all=movedRows(()=>true); if (!all.length) return toast('Không có phiếu nào đã chuyển ngày nhập kho', 3500);
  // khoảng ngày mặc định theo kỳ đang xem (tháng / năm / khoảng ngày)
  let d1, d2; if (selKy && isRange(selKy)) { const r=rangeOf(selKy); d1=r.from; d2=r.to; } else if (selKy && selKy.length===7) { d1=`${selKy}-01`; d2=`${selKy}-${String(daysInMonth(selKy)).padStart(2,'0')}`; } else { const y=(selKy||workYear()).slice(0,4); d1=`${y}-01-01`; d2=`${y}-12-31`; }
  const pre=new Set((list||[]).map(x=>x.id)); const it=itemMap();
  modal(`<div class="tsh"><h3>↩ Bỏ chuyển kho</h3><button class="tsx" id="umX" title="Đóng" aria-label="Đóng">${icon('x')}</button></div>
    <div class="bar" style="margin-top:8px;flex-wrap:wrap;gap:10px"><label>Từ ngày <input type="date" id="umD1" value="${d1}"></label><label>Đến ngày <input type="date" id="umD2" value="${d2}"></label>
      <label>Lọc theo <select id="umF"><option value="moi">Ngày nhập kho mới (đã chuyển)</option><option value="hd">Ngày hóa đơn</option><option value="cu">Ngày nhập kho cũ (trả về)</option></select></label></div>
    <div id="umT" style="margin-top:8px"></div>
    <div class="tsf"><span class="sp"></span><button class="btn" id="umC">Hủy</button><button class="btn p" id="umOk">Bỏ chuyển kho</button></div>`);
  { const mi=$('#modal .in'); mi.classList.add('tsm'); mi.style.width='min(1280px,96vw)'; mi.style.maxWidth='96vw'; } $('#umX').onclick=closeModal; $('#umC').onclick=closeModal;
  const dOf=(x,f)=>f==='hd'?x.r.ngayMua:f==='cu'?x.ve:x.r.ngayNhap; let shown=[];
  const sel=()=>[...document.querySelectorAll('.umk:checked')].map(i=>i.value);
  const upd=()=>{ const n=sel().length; $('#umOk').disabled=!n; $('#umOk').textContent=n?`Bỏ chuyển kho ${n} dòng`:'Bỏ chuyển kho'; };
  const draw=()=>{ const a=$('#umD1').value||'0000-01-01', b=$('#umD2').value||'9999-12-31', f=$('#umF').value;
    shown=all.filter(x=>{ const d=dOf(x,f)||''; return d>=a && d<=b; }).sort((x,y)=>(x.r.ngayNhap||'').localeCompare(y.r.ngayNhap||'')||String(x.r.hoaDon||'').localeCompare(String(y.r.hoaDon||'')));
    $('#umT').innerHTML = shown.length ? `<div class="tw" style="max-height:58vh"><table><thead><tr><th class="selc"><input type="checkbox" id="umAll"></th><th>Ngày nhập kho</th><th>Ngày hóa đơn</th><th>Số hóa đơn</th><th>Nhà cung cấp</th><th>Mã hàng</th><th>Tên hàng</th><th>ĐVT</th><th class="n">Số lượng</th><th class="n">Thành tiền</th><th>Ngày nhập kho cũ</th><th>Cách làm</th></tr></thead><tbody>${shown.map(x=>`<tr><td class="selc"><input type="checkbox" class="umk" value="${esc(x.id)}" ${!pre.size||pre.has(x.id)?'checked':''}></td><td>${fmtD(x.r.ngayNhap)}</td><td>${fmtD(x.r.ngayMua)}</td><td>${esc(x.r.hoaDon||'')}</td><td>${esc(x.r.ncc||'')}</td><td>${esc(x.r.ma)}</td><td>${esc((it[x.r.ma]||{}).ten||'')}</td><td>${esc((it[x.r.ma]||{}).dvt||'')}</td><td class="n">${fmtQ(num(x.r.sl))}</td><td class="n">${fmtN(num(x.r.tt))}</td><td>${fmtD(x.ve)}</td><td>${x.src?`Gộp vào dòng gốc (${fmtQ(num(x.src.sl))} → ${fmtQ(round(num(x.src.sl)+num(x.r.sl),6))})`:x.tach?'Trả ngày nhập gốc (không tìm thấy dòng gốc)':'Trả ngày nhập gốc'}</td></tr>`).join('')}</tbody></table></div>` : `<div class="small mut" style="padding:10px 2px">Không có phiếu đã chuyển trong khoảng ngày này.</div>`;
    const al=$('#umAll'); if (al) { const ks=[...document.querySelectorAll('.umk')]; al.checked=ks.length&&ks.every(i=>i.checked); al.onchange=e=>{ document.querySelectorAll('.umk').forEach(i=>i.checked=e.target.checked); upd(); }; }
    document.querySelectorAll('.umk').forEach(i=>i.onchange=()=>{ const ks=[...document.querySelectorAll('.umk')]; if ($('#umAll')) $('#umAll').checked=ks.every(k=>k.checked); upd(); }); upd(); };
  ['umD1','umD2','umF'].forEach(id=>$('#'+id).onchange=draw); draw();
  $('#umOk').onclick=()=>{ const ids=new Set(sel()); if (!ids.size) return; closeModal(); const n=applyUnmove(shown.filter(x=>ids.has(x.id))); changed(); if (after) after(n); else { render(); toast(`Đã bỏ chuyển kho ${n} phiếu mua`, 3500); } }; }
// Thành tiền dòng tách = SL tách × Đơn giá hóa đơn (chốt 26/12/2026; trước đó chia thành tiền theo tỷ lệ số lượng). Dòng gốc nhận phần còn lại → tổng hóa đơn không đổi. Hóa đơn không có đơn giá → chia theo tỷ lệ.
function ttTach(r, slT){ const sl=num(r.sl), tt=num(r.tt), dg=num(r.donGia); if (!dg) return sl?Math.round(tt*slT/sl):0; const x=Math.round(round(slT*dg,6)); return tt>=0 ? Math.min(x,tt) : Math.max(x,tt); }
// Tiền thuế GTGT của dòng mua: tienThue trống = tự tính (Thành tiền × % thuế); có số = người dùng sửa tay
const thueTu = r => Math.round(num(r.tt)*num(r.thueGTGT)), thueTay = r => r.tienThue!=='' && r.tienThue!=null, thueCua = r => thueTay(r) ? num(r.tienThue) : thueTu(r);
// Tách: thuế sửa tay chia theo thành tiền → trả về phần thuế của dòng tách và trừ ở dòng gốc (gọi TRƯỚC khi đổi thành tiền dòng gốc). Thuế tự tính thì để trống.
function tachThue(src, ttT){ if (!thueTay(src)) return ''; const t=num(src.tt)?Math.round(num(src.tienThue)*ttT/num(src.tt)):0; src.tienThue=num(src.tienThue)-t; return t; }
// Gộp dòng tách r về dòng gốc s: cộng SL, thành tiền, thuế; cùng đơn giá hóa đơn thì giữ đơn giá đó
function gopDong(s, r){ const tay=thueTay(s)||thueTay(r), t=thueCua(s)+thueCua(r), dg=num(s.donGia); const cung=dg && Math.abs(dg-num(r.donGia))<=1e-6*Math.abs(dg); s.sl=round(num(s.sl)+num(r.sl),6); s.tt=num(s.tt)+num(r.tt); if (!cung) s.donGia=s.sl?s.tt/s.sl:0; s.tienThue = tay && t!==thueTu(s) ? t : ''; }
function delPurchases(ids){ const S=new Set(ids); const gs=[]; state.purchases.forEach(r=>{ if (!S.has(r._id)) return; gs.push([r.hoaDon,r.ncc,r.ngayMua]); const src=splitSrc(r); if (!src || S.has(src._id)) return; gopDong(src, r); });
  state.purchases=state.purchases.filter(x=>!S.has(x._id)); gs.forEach(([h,n,m])=>syncChuaHD(h,n,m)); }
// ---- Đề xuất chuyển ngày nhập kho (chạy TRƯỚC cân đối NVL) ----
// NVL âm cuối tháng → kéo phiếu mua của các tháng sau về ngày bắt đầu thiếu trong tháng (hàng về trước, hóa đơn về sau).
// Đề xuất 1 BƯỚC (chốt 26/12/2026): tự lặp – đặt phiếu về ngày bắt đầu thiếu, tính lại tồn, tìm ngày thiếu tiếp theo… – tới khi hết thiếu hoặc hết hóa đơn. Ngày hóa đơn không quá 2 tháng sau ngày nhập kho mới của chính phiếu đó. Phần còn thiếu mới cân đối NVL.
const addMonthsD = (d, k) => { const [y,m,dd]=d.split('-').map(Number); const t=new Date(y, m-1+k, 1); const last=new Date(t.getFullYear(), t.getMonth()+1, 0).getDate(); return `${t.getFullYear()}-${String(t.getMonth()+1).padStart(2,'0')}-${String(Math.min(dd,last)).padStart(2,'0')}`; };
const DVT_NGUYEN = /^(cái|quả|bình|thùng|túi|bao|hộp|gói|chai|lon|cuộn|tấm|chiếc)$/i;
function buildMoveProposal(p){
  const res={rows:[], short:[]}; if (!p || p.isRange || p.isYear || !/^\d{4}-\d{2}$/.test(p.ky||'')) return res;
  const ky=p.ky; if (isLocked(ky)) return res; const items=itemMap(); const end=`${ky}-${String(daysInMonth(ky)).padStart(2,'0')}`;
  p.nxt.filter(x=>x.closeSL<-1e-9).forEach(x=>{ const it=items[x.ma]; if (!it || isProd(it)) return;
    // ngày bắt đầu thiếu: lũy kế tồn trong tháng xuống dưới 0
    const ev=[]; state.purchases.forEach(r=>{ if (r.ma===x.ma && kyOf(r.ngayNhap)===ky) ev.push([r.ngayNhap, num(r.sl)]); });
    p.lines.forEach(l=>{ if (l.maVT===x.ma) ev.push([l.ngayXuatNVL, -l.tong]); }); p.issues.forEach(i=>{ if (i.ma===x.ma) ev.push([i.r.ngay, -i.sl]); }); p.sales.forEach(z=>{ if (z.ma===x.ma) ev.push([z.ngay, -z.sl]); });
    const ngayThieu=()=>{ ev.sort((a,b)=>a[0].localeCompare(b[0]) || b[1]-a[1]); let run=x.openSL; for (const [d,q] of ev) { run=round(run+q,9); if (run<-1e-9) return d; } return end; };
    let need=round(-x.closeSL,6); const nguyen=DVT_NGUYEN.test(String(it.dvt||'').trim()); const used=new Set();
    const cands=state.purchases.filter(r=>r.ma===x.ma && r.ngayNhap>end && num(r.sl)>0 && !isLocked(kyOf(r.ngayNhap))).sort((a,b)=>a.ngayNhap.localeCompare(b.ngayNhap) || String(a.ngayMua||'').localeCompare(String(b.ngayMua||'')));
    for (let them=true; them && need>1e-9; ) { them=false; const d0=ngayThieu(), lim=addMonthsD(d0,2);
      cands.forEach(r=>{ if (need<=1e-9 || used.has(r)) return; const hd=r.ngayMua||r.ngayNhap; if (hd>lim) return;
        const sl=num(r.sl); let mv = sl<=need+1e-9 ? sl : (nguyen ? Math.ceil(need-1e-9) : Math.ceil(need*100-1e-6)/100); mv=Math.min(sl, mv);
        res.rows.push({id:r._id, ky, ma:x.ma, ten:it.ten, dvt:it.dvt, hoaDon:r.hoaDon||'', ncc:r.ncc||'', ngayHD:hd, ngayCu:r.ngayNhap, ngayMoi:d0, slPhieu:sl, slChuyen:mv, tach:mv<sl-1e-9, thieu:round(-x.closeSL,6)});
        used.add(r); ev.push([d0, mv]); need=round(need-mv,6); them=true; }); }
    if (need>1e-9) res.short.push({ma:x.ma, ten:it.ten, dvt:it.dvt, conThieu:need});
  });
  return res;
}
function pendingMoveMonths(){ const c=calc(); return c.list.filter(k=>selKyHas(k) && !isLocked(k) && !kyDangDo(k)).map(k=>({k, n:buildMoveProposal(c.periods[k]).rows.length})).filter(x=>x.n); }
function applyMoveCore(rows, only){ let n=0; rows.forEach(m=>{ if (only && !only.has(m.ky+'|'+m.id)) return; const r=state.purchases.find(z=>z._id===m.id); if (!r || r.ngayNhap!==m.ngayCu) return;
    const note=`Chuyển nhập kho ${fmtD(m.ngayCu)} → ${fmtD(m.ngayMoi)} (HĐ ${m.hoaDon||'–'} ngày ${fmtD(m.ngayHD)})`;
    if (!m.tach) { r.ngayNhap=m.ngayMoi; if (!r.ngayMua) r.ngayMua=m.ngayHD; r.ghiChu = r.ghiChu ? `${r.ghiChu} · ${note}` : note; }
    else { const sl=num(r.sl), tt=num(r.tt); const tt2=ttTach(r, m.slChuyen); const nr={...r, _id:uid(), ngayNhap:m.ngayMoi, ngayMua:r.ngayMua||m.ngayHD, sl:m.slChuyen, tt:tt2, tienThue:tachThue(r, tt2), ghiChu:`Tách ${fmtQ(m.slChuyen)}/${fmtQ(sl)} – ${note}`, _splitFrom:r._id};
      r.sl=round(sl-m.slChuyen,6); r.tt=tt-tt2; state.purchases.splice(state.purchases.indexOf(r), 0, nr); }
    syncChuaHD(r.hoaDon, r.ncc, r.ngayMua); n++; }); return n; }
// Áp dụng lần lượt từng tháng (tháng trước chuyển xong mới tính đề xuất tháng sau); only = tập id phiếu được chọn (không truyền = tất cả)
function applyMoveMonths(ks, only){ let tot=0; ks.slice().sort().forEach(k=>{ if (isLocked(k)) return; calcCache=null; const c=calc(); tot+=applyMoveCore(buildMoveProposal(c.periods[k]).rows, only); }); calcCache=null; return tot; }
// Đề xuất cho mọi tháng đang xem trong 1 lần: thử chuyển lần lượt từng tháng trên bản sao của Mua hàng (chuyển tháng trước có thể làm tháng sau thiếu), rồi trả lại như cũ – chưa ghi gì
function previewMoves(ks){ const goc=state.purchases, all=[]; try { state.purchases=goc.map(r=>({...r})); ks.slice().sort().forEach(k=>{ calcCache=null; const p=calc().periods[k]; if (!p) return; const rows=buildMoveProposal(p).rows; all.push(...rows); applyMoveCore(rows); }); } finally { state.purchases=goc; calcCache=null; } return all; }
const moveMonths = () => calc().list.filter(k=>selKyHas(k) && !isLocked(k) && !kyDangDo(k));
function moveDialog(after){ const pm=pendingMoveMonths(); if (!pm.length) { toast('Không có phiếu mua nào cần chuyển ngày nhập kho', 3500); return; }
  const ks=moveMonths(), all=previewMoves(ks);
  modal(`<div class="tsh"><h3>Đề xuất chuyển ngày nhập kho – NVL âm cuối tháng</h3><button class="tsx" id="mvX" title="Đóng" aria-label="Đóng">${icon('x')}</button></div>
    <div class="tw" style="max-height:58vh;margin-top:6px"><table><thead><tr><th class="selc"><input type="checkbox" id="mvAll" checked></th><th>Tháng âm</th><th>Mã NVL</th><th>Tên NVL</th><th class="n">SL thiếu</th><th class="n">SL chuyển</th><th class="n">SL phiếu</th><th>→ Ngày nhập kho mới</th><th>Ngày HĐ</th><th>Ngày nhập kho</th><th>Số HĐ</th><th>Nhà cung cấp</th><th>Ghi chú</th></tr></thead><tbody>${all.map(r=>`<tr><td class="selc"><input type="checkbox" class="mvk" value="${r.ky}|${r.id}" checked></td><td>${fmtKy(r.ky)}</td><td>${esc(r.ma)}</td><td style="max-width:260px;overflow:hidden;text-overflow:ellipsis" title="${esc(r.ten||(itemMap()[r.ma]||{}).ten||'')}">${esc(r.ten||(itemMap()[r.ma]||{}).ten||'')}</td><td class="n">${fmtQ(-r.thieu)}</td><td class="n"><b>${fmtQ(r.slChuyen)}</b></td><td class="n">${fmtQ(r.slPhieu)}</td><td><b>${fmtD(r.ngayMoi)}</b></td><td>${fmtD(r.ngayHD)}</td><td>${fmtD(r.ngayCu)}</td><td>${esc(r.hoaDon)}</td><td style="max-width:200px;overflow:hidden;text-overflow:ellipsis" title="${esc(r.ncc)}">${esc(r.ncc)}</td><td>Nhập kho trước ngày hóa đơn ${Math.round((new Date(r.ngayHD+'T00:00:00Z')-new Date(r.ngayMoi+'T00:00:00Z'))/86400000)} ngày</td></tr>`).join('')}</tbody></table></div>
    <div class="tsf"><span class="sp"></span><button class="btn" id="mvC">Hủy</button><button class="btn p" id="mvOk">Áp dụng</button></div>`);
  { const mi=$('#modal .in'); mi.classList.add('tsm'); mi.style.width='min(1360px,96vw)'; mi.style.maxWidth='96vw'; } $('#mvX').onclick=closeModal; $('#mvC').onclick=closeModal;
  const sel=()=>[...document.querySelectorAll('.mvk:checked')].map(i=>i.value); const upd=()=>{ const n=sel().length; $('#mvOk').disabled=!n; $('#mvOk').textContent=n?`Áp dụng ${n} phiếu`:'Áp dụng'; };
  document.querySelectorAll('.mvk').forEach(i=>i.onchange=upd); $('#mvAll').onchange=e=>{ document.querySelectorAll('.mvk').forEach(i=>i.checked=e.target.checked); upd(); }; upd();
  $('#mvOk').onclick=()=>{ const ids=new Set(sel()); if (!ids.size) return; closeModal(); const n=applyMoveMonths(ks, ids); changed(); if (after) after(n); else { render(); toast(`Đã chuyển ngày nhập kho ${n} phiếu mua – phần còn âm xử lý bằng Cân đối NVL`, 4000); } }; }

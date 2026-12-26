/* Chuyển ngày nhập kho, tạo lệnh từ đề xuất */
'use strict';
/* ===== 📅 Chuyển ngày nhập kho: NVL thiếu / âm trong tháng mà phiếu nhập ghi ngày sau → đưa ngày nhập kho về ngày cần ===== */
const kyXong = k => k < todayKy(); // tháng đã kết thúc
const addMonthsD = (d,n) => { const [y,m,dd]=d.split('-').map(Number); const t=new Date(Date.UTC(y,m-1+n,1)); const last=new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth()+1, 0)).getUTCDate(); return `${t.getUTCFullYear()}-${String(t.getUTCMonth()+1).padStart(2,'0')}-${String(Math.min(dd,last)).padStart(2,'0')}`; };
// Chuyển ngày nhập kho – nguyên tắc: chỉ NVL có tồn cuối tháng âm (tính như xuất đủ định mức); chỉ chuyển vừa đủ phần âm,
// lấy phiếu mua của các tháng sau (sớm trước); ngày nhập mới = ngày xuất NVL bị thiếu sớm nhất mà ngày HĐ cách không quá 1 tháng;
// phiếu lớn hơn phần thiếu thì tách (thành tiền phần tách = SL tách × đơn giá hóa đơn)
// Thành tiền dòng tách = SL tách × Đơn giá hóa đơn (chốt 26/12/2026, như Thiên Hồng; trước đó chia theo tỷ lệ số lượng). Dòng gốc nhận phần còn lại → tổng hóa đơn không đổi. Hóa đơn không có đơn giá → chia theo tỷ lệ.
function ttTach(r, slT){ const sl=num(r.sl), tt=num(r.tt), dg=num(r.donGia); if (!dg) return sl?Math.round(tt*slT/sl):0; const x=Math.round(round(slT*dg,6)); return tt>=0 ? Math.min(x,tt) : Math.max(x,tt); }
const MOVE_TT_THANG=2;   // mã thay thế: ngày hóa đơn cách ngày thiếu tối đa 2 tháng
function buildMoveProposal(k){
  const c=calc(); const p=c.periods[k]; if (!p) return {k, rows:[]};
  const items=itemMap(); const kEnd=addMonthsD(k+'-01',1); const rows=[]; const daLay={};   /* daLay: phần của mỗi phiếu mua đã đề xuất chuyển (một phiếu mã thay thế có thể phục vụ nhiều mã gốc) */
  p.nxt.forEach(x=>{ const it=items[x.ma]; if (!it || isFinal(it) || isProd(it) || isHH(it) || isDV(it)) return;
    const ls=p.lines.filter(l=>l.maVT===x.ma);
    const thieu=sum(ls, l=>num(l.thieuSL)); const tonCuoi=round(num(x.closeSL)-thieu, 6); if (tonCuoi>-1e-3) return;   /* bỏ qua phần thiếu do làm tròn số lẻ (dưới 0,001) */
    let need=-tonCuoi;
    const dates=[...new Set(ls.filter(l=>l.thieuSL>1e-9 || l.tonSau<-1e-9).map(l=>l.ngayXuatNVL))].sort(); if (!dates.length) ls.forEach(l=>dates.push(l.ngayXuatNVL)); dates.sort();
    const cand=state.purchases.filter(r=>r.ma===x.ma && r.ngayNhap>=kEnd && num(r.sl)>0 && !isLocked(kyOf(r.ngayNhap))).sort((a,b)=>a.ngayNhap.localeCompare(b.ngayNhap)||num(b.sl)-num(a.sl));
    for (const r of cand) { if (need<=1e-9) break; const hd=r.ngayMua||r.ngayNhap;
      const d=dates.find(t=>t>=addMonthsD(hd,-1) && t<=addMonthsD(hd,1)); if (!d) continue; // ngày HĐ cách ngày nhập kho mới không quá 1 tháng
      const sl=num(r.sl); const q=round(Math.min(need, sl),6); if (q<=1e-9) continue; need=round(need-q,6);
      const ln=ls.find(l=>l.ngayXuatNVL===d);
      rows.push({ma:x.ma, ten:it.ten||'', dvt:it.dvt||'', d, maLenh:ln?ln.maLenh:'', thieu:q, r, q, sl, full:Math.abs(q-sl)<1e-9, hd, lech:dayDiff(d, hd), tonCuoi}); }
    // Mã gốc vẫn còn âm: xét phiếu mua các tháng sau của MÃ THAY THẾ (khai kiểu "Khi NVL gốc thiếu tồn", theo thứ tự ưu tiên) có ngày HĐ cách ngày thiếu không quá MOVE_TT_THANG tháng → đưa về ngày thiếu; tính lại thì phần mềm tự dùng mã thay thế cho mã gốc
    if (need>1e-9) { const S=[]; state.subs.forEach(s=>{ if (s.kieu===KIEU_THIEU && s.maNVL===x.ma && s.maThayThe && items[s.maThayThe] && !S.some(z=>z.maThayThe===s.maThayThe)) S.push(s); });
      for (const s of S) { if (need<=1e-9) break; const tl=num(s.tyLe)>0?num(s.tyLe):1; const it2=items[s.maThayThe];
        const cand2=state.purchases.filter(r=>r.ma===s.maThayThe && r.ngayNhap>=kEnd && num(r.sl)>0 && !isLocked(kyOf(r.ngayNhap))).sort((a,b)=>a.ngayNhap.localeCompare(b.ngayNhap)||num(b.sl)-num(a.sl));
        for (const r of cand2) { if (need<=1e-9) break; const hd=r.ngayMua||r.ngayNhap; const d=dates.find(t=>t>=addMonthsD(hd,-MOVE_TT_THANG) && t<=addMonthsD(hd,MOVE_TT_THANG)); if (!d) continue;
          const sl=num(r.sl); const con=round(sl-(daLay[r._id]||0),6); const q=round(Math.min(need*tl, con),6); if (q<=1e-9) continue; need=round(need-q/tl,6); daLay[r._id]=(daLay[r._id]||0)+q;
          const ln=ls.find(l=>l.ngayXuatNVL===d);
          rows.push({ma:s.maThayThe, ten:`${it2.ten||''} · thay thế cho ${x.ma}`, dvt:it2.dvt||'', d, maLenh:ln?ln.maLenh:'', thieu:q, r, q, sl, full:Math.abs(q-sl)<1e-9, hd, lech:dayDiff(d, hd), tonCuoi, thayCho:x.ma}); } } }
  });
  rows.sort((a,b)=>a.d.localeCompare(b.d)||a.ma.localeCompare(b.ma));
  return {k, rows};
}
function moveMonths(){ const y=workYear(); const c=calc(); return c.list.filter(k=>k.startsWith(y) && kyXong(k) && !isLocked(k)).filter(k=>{ try { return buildMoveProposal(k).rows.length>0; } catch(e){ return false; } }); }
function dcMonths(){ const y=workYear(); const c=calc(); return c.list.filter(k=>k.startsWith(y) && kyXong(k) && !isLocked(k)).filter(k=>{ try { return buildAdjProposal(c.periods[k]).rows.length>0; } catch(e){ return false; } }); }
function applyMoveCore(rows){ let mv=0, tach=0;
  rows.forEach(x=>{ const r=x.r; const cur=num(r.sl); if (!state.purchases.includes(r) || cur<=0) return; const old=r.ngayNhap; const q=Math.min(x.q, cur);
    if (q>=cur-1e-9) { if (!r.ngayGoc) r.ngayGoc=old; r.ngayNhap=x.d; mv++; }
    else { const ttT=ttTach(r,q), tt0=num(r.tt); const nw={...r, _id:uid(), sl:round(q,6), tt:ttT, ngayNhap:x.d, ngayGoc:r.ngayGoc||old, tachTu:'1'};
      if (r.thueGTGT!=='' && r.thueGTGT!=null) { nw.thueGTGT=tt0?Math.round(num(r.thueGTGT)*ttT/tt0):0; r.thueGTGT=num(r.thueGTGT)-nw.thueGTGT; }
      r.tt=num(r.tt)-nw.tt; r.sl=round(cur-q,6); state.purchases.splice(state.purchases.indexOf(r)+1, 0, nw); tach++; }
  });
  calcCache=null; return {mv, tach}; }
// ↩ Bỏ chuyển kho: trả phiếu mua đã chuyển ngày về ngày nhập kho gốc; phần đã tách thì gộp lại vào phiếu gốc
const movedRows = () => state.purchases.filter(r=>r.ngayGoc && r.ngayGoc!==r.ngayNhap && selHas(r.ngayNhap) && !isLocked(kyOf(r.ngayNhap)) && !isLocked(kyOf(r.ngayGoc)));
function undoMoveCore(rows){ let tra=0, gop=0; const key=r=>[r.ma,r.hoaDon,r.ncc,r.ngayMua,num(r.donGia)].join('|');
  rows.filter(r=>r.tachTu).forEach(c=>{ const par=state.purchases.find(p=>p!==c && !p.tachTu && key(p)===key(c) && (p.ngayGoc||p.ngayNhap)===c.ngayGoc);
    if (par) { par.sl=round(num(par.sl)+num(c.sl),6); par.tt=num(par.tt)+num(c.tt); if (c.thueGTGT!=='' && c.thueGTGT!=null) par.thueGTGT=num(par.thueGTGT)+num(c.thueGTGT); state.purchases.splice(state.purchases.indexOf(c),1); gop++; }
    else { c.ngayNhap=c.ngayGoc; c.ngayGoc=''; c.tachTu=''; tra++; } });
  rows.filter(r=>!r.tachTu && state.purchases.includes(r)).forEach(r=>{ r.ngayNhap=r.ngayGoc; r.ngayGoc=''; tra++; });
  calcCache=null; return {tra, gop}; }
function mvUndo(){ const L=movedRows(); if (!L.length) return toast('Không có phiếu nào đã chuyển ngày nhập kho trong kỳ đang xem');
  confirmBox(`Bỏ chuyển kho <b>${L.length}</b> phiếu mua ${fmtKy(selKy)}: trả về ngày nhập kho gốc, phần đã tách gộp lại vào phiếu gốc?`, ()=>{ const r=undoMoveCore(L); changed(); render(); toast(`Đã bỏ chuyển kho: ${r.tra} phiếu trả về ngày gốc, ${r.gop} phần tách đã gộp lại. Bấm ▶ Tính giá thành để cập nhật.`, 6500); }); }
function mvModal(kArg, opt){ opt=opt||{};
  const y=workYear(); const pend=moveMonths();
  const k = kArg || (pend[0]) || (selKy && selKy.length===7 ? selKy : `${y}-01`);
  const lk=isLocked(k), xong=kyXong(k); const d = (xong && !lk) ? buildMoveProposal(k) : {rows:[]};
  const opts=Array.from({length:12},(_,i)=>`${y}-${String(i+1).padStart(2,'0')}`).map(kk=>`<option value="${kk}" ${kk===k?'selected':''}>${fmtKy(kk)}${pend.includes(kk)?' – chờ chuyển ngày':''}${isLocked(kk)?' 🔒':''}</option>`).join('');
  const body = !xong ? `<div class="warnbox">Tháng ${fmtKy(k)} chưa kết thúc – không chuyển ngày nhập kho (NVL âm có thể do chưa nhập đủ phiếu mua). Cuối tháng nhập đủ chứng từ rồi làm lại.</div>`
    : lk ? `<div class="warnbox">🔒 Tháng ${fmtKy(k)} đã khóa kỳ.</div>`
    : !d.rows.length ? `<div class="note" style="background:#dcfce7;border-color:#86efac">✓ ${fmtKy(k)}: không có phiếu nhập nào cần chuyển ngày.</div>`
    : `<div class="tw" style="max-height:58vh"><table><thead><tr><th class="chk nofx"><input type="checkbox" id="mvAll" checked></th><th>Tháng âm</th><th>Mã</th><th>Tên NVL</th><th class="n">Tồn cuối</th><th>Hóa đơn</th><th>Nhà cung cấp</th><th>Ngày HĐ</th><th>Ngày nhập kho mới</th><th class="n">SL phiếu</th><th class="n">SL chuyển</th><th class="n">Giá trị chuyển</th><th>Ghi chú</th></tr></thead><tbody>
      ${(()=>{  return d.rows.map((x,i)=>{ const gt=x.full?num(x.r.tt):ttTach(x.r, x.q); const gc=x.lech===0?'Trùng ngày hóa đơn':`HĐ ${x.lech>0?'sau':'trước'} ngày nhập kho mới ${Math.abs(x.lech)} ngày`;
      return `<tr><td class="chk"><input type="checkbox" data-mv="${i}" checked></td><td>${fmtKy(k)}</td><td>${esc(x.ma)}</td><td>${esc(x.ten)}</td><td class="n">${fmtQ(x.tonCuoi)}</td><td>${esc(x.r.hoaDon||'(không số HĐ)')}</td><td>${esc(x.r.ncc||'')}</td><td>${fmtD(x.hd)}</td><td><b>${fmtD(x.d)}</b></td><td class="n">${fmtQ(x.sl)}</td><td class="n"><b>${fmtQ(x.q)}</b> ${esc(x.dvt)}</td><td class="n">${fmtN(gt)}</td><td style="color:#c2410c;white-space:nowrap">${esc(gc)}</td></tr>`; }).join(''); })()}
      </tbody></table></div>`;
  modal(`<h3>${opt.recalc?'① ':''}📅 Chuyển ngày nhập kho – tháng <select id="mvM">${opts}</select> ${d.rows.length?`<span class="pill warn nfs">${d.rows.length} dòng</span>`:''}</h3>${body}
    <div class="bar" style="margin-top:12px"><span class="sp"></span><button class="btn" id="mc">${opt.recalc?'← Quay lại kết quả':'Đóng'}</button>${d.rows.length?`<button class="btn p" id="mvOK">${opt.recalc?`📅 Áp dụng <span id="mvN">${d.rows.length}</span> dòng & tính lại`:'📅 Áp dụng các dòng đã chọn'}</button>`:''}</div>`);
  { const inn=$('#modal .in'); if (inn) { inn.style.maxWidth='min(1500px,96vw)'; inn.style.width='96vw'; } }
  $('#mc').onclick=()=>{ closeModal(); if (opt.recalc && showCalcResult.last) showCalcResult(...showCalcResult.last); else render(); };
  $('#mvM').onchange=e=>mvModal(e.target.value, opt);
  const cntMv=()=>{ const n=$('#mvN'); if (n) n.textContent=$('#modal').querySelectorAll('[data-mv]:checked').length; };
  $('#modal').querySelectorAll('[data-mv]').forEach(c=>c.addEventListener('change',cntMv));
  const all=$('#mvAll'); if (all) all.onchange=()=>{ $('#modal').querySelectorAll('[data-mv]').forEach(c=>c.checked=all.checked); cntMv(); };
  const ok=$('#mvOK'); if (ok) ok.onclick=()=>{ const sel=[...$('#modal').querySelectorAll('[data-mv]:checked')].map(c=>d.rows[+c.dataset.mv]); if (!sel.length) return toast('Chưa chọn dòng nào');
    if (opt.recalc) { const r=applyMoveCore(sel); changed(); closeModal(); toast(`Đã chuyển ngày nhập kho: ${r.mv} phiếu chuyển cả, ${r.tach} phiếu tách – đang tính lại…`, 4000); runCalcFor(); return; }
    const r=applyMoveCore(sel); changed(); const nx=moveMonths(); closeModal(); render();
    toast(`Đã chuyển ngày nhập kho: ${r.mv} phiếu chuyển cả, ${r.tach} phiếu tách – ${fmtKy(k)}.${nx.length?` Còn ${nx.length} tháng chờ (${nx.map(fmtKy).join(', ')}).`:''} Bấm ▶ Tính giá thành để cập nhật.`, 6500);
    if (nx.length) setTimeout(()=>mvModal(nx[0]), 50); };
}
// Khung "Đề xuất chưa áp dụng" ở màn hình Cân đối NVL (tính lại mỗi lần Tính giá thành, không lưu)
function adjBanner(){ let p=null; try { p=P(); } catch(e){} if (!p) return '';
  let d; try { d=buildAdjProposal(p); } catch(e){ return ''; }
  const when = lastCalc ? `tính lúc ${lastCalc.at.toLocaleTimeString('vi-VN',{hour:'2-digit',minute:'2-digit'})}` : 'theo số liệu hiện có';
  const stale = '';
  if (!d.rows.length) return `<div class="note" style="background:#dcfce7;border-color:#86efac">✔ Đề xuất cân đối NVL ${esc(fmtKy(selKy))}: không có dòng nào chưa áp dụng (${when}).${d.analysis.length?` Còn ${d.analysis.length} mã tồn âm không xử lý bằng cân đối NVL – xem phân tích tồn âm.`:''}${stale}</div>`;
  const by={}; d.rows.forEach(r=>{ const x=by[r.maVT]||(by[r.maVT]={n:0,sl:0,dvt:r.dvt}); x.n++; x.sl+=r.deXuat; });
  return `<div class="warnbox"><b>Đề xuất chưa áp dụng – ${esc(fmtKy(selKy))}:</b> ${d.rows.length} dòng, tổng ${fmtQ(sum(d.rows,r=>r.deXuat))} (${when}).${stale}<div style="margin-top:6px">${Object.entries(by).map(([ma,x])=>`<span class="pill" style="margin:2px 4px 2px 0;display:inline-block">${esc(ma)}: ${fmtQ(x.sl)} ${esc(x.dvt||'')} · ${x.n} dòng</span>`).join('')}</div></div>`; }
function planApplyDialog(mArg){
  const y=workYear(); const pl=buildPlan(y); if (!pl.ok) return toast(pl.msg, 5000);
  const monthSel = mArg || (selKy && selKy.length===7 ? selKy : null); if (!monthSel) return toast('Chọn một tháng ở ô "Xem" để tạo lệnh', 3500);
  if (isLocked(monthSel)) return toast('Tháng đã khóa – mở khóa để tạo lệnh');
  const L=pl.list.filter(x=>x.kyDX===monthSel && x.st==='CHƯA CÓ LỆNH'); if (!L.length) return toast(`Lệnh sản xuất ${fmtKy(monthSel)} đã đủ theo đề xuất – không có gì để tạo`, 3500);
  const by=t=>L.filter(x=>x.loai===t).length;
  modal(`<h3>Tạo Lệnh sản xuất từ đề xuất – ${fmtKy(monthSel)}</h3><div class="small">Tạo <b>${L.length}</b> lệnh mới: DDH ${by('DDH')} · bù tồn SX ${by('SX')} · may tồn kho ${by('MT')}. Tháng được đánh dấu "đã đề xuất" – lần Tính sau giữ nguyên lệnh (kể cả phần sửa tay). Sau khi tạo vẫn sửa tay được ở Lệnh sản xuất.</div><div style="text-align:right;margin-top:12px"><button class="btn" id="mc">Hủy</button> <button class="btn p" id="mo">Thực hiện & tính lại</button></div>`);
  $('#mc').onclick=closeModal; $('#mo').onclick=()=>{ closeModal(); const r=applyPlanCore(pl, [monthSel]); changed(); toast(`Đã tạo ${r.nNew} lệnh – đang tính lại…`); runCalcFor(); };
}

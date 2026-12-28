/* [C] Đề xuất sản xuất theo năng lực công nhân */
'use strict';
// ---------- Kế hoạch & đề xuất sản xuất ----------
// ---------- [C] Kế hoạch sản xuất & đề xuất (theo sheet Ke hoach SX, Cân đối NVL của file Excel) ----------
function bomInfo(maTP, loai='DM', date){ const rows=bomFor(maTP, loai, date); return {slTP: rows.length?num(rows[0].slTP):0, lanNgay: rows.length?num(rows[0].lanNgay):0, rows}; }
function ordersOn(ngay, maTP){ return state.orders.filter(o=>o.ngaySX===ngay && o.maTP===maTP); }
// ---- [C] Đề xuất sản xuất theo NĂNG LỰC CÔNG NHÂN (sheet Suy luan SX, May ton kho, 622+627, Ung vien) ----
// Năng lực tháng (bộ chuẩn) = số CN trực tiếp × ngày làm việc × năng suất (40 bộ chuẩn/người/ngày) × hiệu suất
// Công nhân không chỉ may (còn cắt, đóng gói…): năng lực may = 40 bộ × tỷ lệ thời gian may (trống = tỷ lệ công đoạn May ở Phân bổ 622, mặc định 75%)
function tyLeMay(){ const p=planPrm(); if (num(p.tyLeMay)>0) return Math.min(1, num(p.tyLeMay)); const c=(allocCfg().cds||[]).find(x=>/^may$/i.test(String(x.ten||'').trim())) || (allocCfg().cds||[]).find(x=>/may/i.test(String(x.ten||''))); return c && num(c.t622)>0 ? Math.min(1,num(c.t622)) : 0.75; } /* mặc định 75% thời gian cho may, còn lại cắt + đóng gói */
function capMonth(ky){ const prm=planPrm(); const cut=cutDay(ky); const wd=wdOfMonth(ky).filter(d=>!cut || d<=cut).length; const cn=num((state.costs[ky]||{}).soCN); const hv=(prm.huyDongM||{})[ky]; const huyTay = hv!==undefined && hv!=='' && hv!=null; const tc=num((state.costs[ky]||{}).tangCa); /* tăng ca: số bộ chuẩn may thêm trong tháng, chia đều các ngày làm việc */ const perDay=cn*num(prm.nangSuat)*num(prm.hieuSuat)*tyLeMay() + (wd&&tc>0 ? tc/wd : 0);
  return {ky, wd, cn, tc, perDay, nangLuc: perDay*wd, huy: 1, huyTay:false}; } // có công nhân là có sản phẩm: dùng hết năng lực, phần dư sau bán thì may tồn kho
const xlRound10 = v => Math.sign(v)*Math.round(round(Math.abs(v)/10, 9))*10; // ROUND(x;-1) của Excel
const ceil9 = v => Math.ceil(round(v,9)); const floor9 = v => Math.floor(round(v,9));
function keyQty(v){ const r=round(v,3); return Number.isInteger(r) ? `${r}` : String(r).replace('.',','); }
// Trả về: {ok, list:[{key, dx (ngày xuất NVL), d (ngày nhập kho), ma, sl, qd, loai, ref, kyDX, st, src}], months:{ky:{…năng lực, may tồn kho…}}, days:{…}}
function buildPlan(year){
  const c=calc(); c.plans=c.plans||{}; const y=String(year); if (c.plans[y]) return c.plans[y];
  const prm=planPrm(); const items=itemMap(); const IC=itemCalc(y); const TH=c.TH||{};
  const tps = state.items.filter(i=>isFinal(i));
  if (!tps.length) return (c.plans[y]={ok:false, msg:'Chưa có thành phẩm (nhóm "Thành phẩm") trong Danh mục hàng – chưa đề xuất được.'});
  const fw = firstWD(y); const clampW = d => { const x=lastWD(d); return x<fw ? fw : x; };
  const fixed = k => isProposed(k) || isLocked(k);
  const P1 = c.periods[c.list.find(k=>k.startsWith(y))]; const opn = ma => P1 ? ((P1.open[ma]||{}).sl||0) : (state.opening.ky && state.opening.ky.startsWith(y) ? ((state.opening.rows[ma]||{}).sl||0) : 0);
  const sales = state.sales.map((r,i)=>({r,i})).filter(x=>x.r.ngay && x.r.ngay.startsWith(y) && x.r.ma).sort((a,b)=>a.r.ngay.localeCompare(b.r.ngay) || a.i-b.i).map(x=>x.r);
  const qdSale = r => num(r.sl)*heSoOf(items[r.ma]);
  // 1. May tồn kho theo năng lực (sheet 622+627 cột R, sheet May ton kho)
  const months={}; let AH = sum(tps.filter(i=>dongOf(i)==='SX'), i=>opn(i.ma)*heSoOf(i));
  for (let mm=1; mm<=12; mm++){ const k=`${y}-${String(mm).padStart(2,'0')}`; const cm=capMonth(k); const ss=sales.filter(r=>r.ngay.startsWith(k) && isFinal(items[r.ma]));
    const qdDDH=sum(ss.filter(r=>dongOf(items[r.ma])==='DDH'), qdSale), qdSX=sum(ss.filter(r=>dongOf(items[r.ma])==='SX'), qdSale);
    const AI=Math.max(0, qdSX-AH); const R = cm.nangLuc>0 ? Math.max(0, cm.huy*(cm.nangLuc - num(cm.tc)) - qdDDH - AI) : 0; /* tăng ca chỉ để may kịp hàng bán, không may tồn kho */ const AJ=AH+AI+R-qdSX;
    months[k]={...cm, qdDDH, qdSX, qdBan:qdDDH+qdSX, AH, AI, R, AJ, fixed:fixed(k), locked:isLocked(k), dx:{DDH:0,SX:0,MT:0}, qdDX:0}; AH=AJ; }
  const prodBy={}; const addProd=(ma,d,q)=>{ (prodBy[ma]=prodBy[ma]||[]).push([d,q]); };
  state.orders.forEach(o=>{ if (o.ngaySX && o.ngaySX.startsWith(y)) addProd(o.maTP, o.ngaySX, (TH[o._id]||{slTH:num(o.slKH)+num(o.dieuChinhTP)}).slTH); });
  const list=[]; let src=0;
  // 2. Suy luận lệnh từ từng dòng bán (sheet Suy luan SX): DDH may đúng số đơn trừ tồn; SX bù tồn khi tồn sau bán < tồn an toàn, làm tròn lên theo lô cắt
  const inferred={}, sold={};
  sales.forEach(r=>{ const it=items[r.ma]; const ma=r.ma; const H=num(r.sl); if (!isFinal(it)) { sold[ma]=(sold[ma]||0)+H; return; }
    const D=r.ngay, k=kyOf(D), dong=dongOf(it); const K=opn(ma), L=Math.max(1, IC.lo(it)), Mn=num(it.tonAT); const N=inferred[ma]||0; const O=sum((prodBy[ma]||[]).filter(x=>x[0]<=D), x=>x[1]); const Pp=sold[ma]||0; const Q=K+N+O-Pp;
    let S=0; if (dong==='DDH') S=Math.max(0, H-Q); else if (Q-H<Mn) { S=H+Mn-Q; } /* SX: bán lấy từ kho; thiếu thì cắt thêm theo lô */
    sold[ma]=Pp+H; S=round(S,9);
    const V = S<=0 ? 0 : (dong==='DDH' ? S : ceil9(S/L)*L);
    if (!(V>0) || fixed(k)) return;
    inferred[ma]=N+V; const hs=heSoOf(it);
    const d = clampW(backWD(D, 1)); /* DDH & SX: đủ hàng (nhập kho xong) trước ngày giao / ngày bán */ const dx = sxNgayCat(d, V*hs); /* đơn càng nhiều bộ thì cắt càng sớm – đủ số ngày may theo năng lực để xong trước ngày giao */
    list.push({dx, d, ma, sl:V, qd:V*hs, loai:dong==='DDH'?'DDH':'SX', ref:`HĐ ${r.hoaDon||''} - ${String(r.khach||'').slice(0,40)}`, kyDX:k, sale:D, dau: dx<=fw}); });
  // Lùi lịch theo năng lực (lô gắn với bán hàng): lô cần hàng muộn xếp trước từ ngày cần hàng lùi dần, mỗi ngày không vượt năng lực;
  // ngày cắt (xuất NVL) = ngày đầu tiên lô được may → đơn nhiều bộ / nhiều đơn cùng lúc thì cắt sớm hơn, đủ thời gian may trước ngày giao
  { const avail={}; const capD=d=>{ if (!(d in avail)) avail[d] = isWorkDay(d) ? perDayEst(kyOf(d)) : 0; return avail[d]; };
    if (perDayEst(kyOf(list.length?list[0].d:fw))>0 || Object.keys(state.costs||{}).some(k=>num((state.costs[k]||{}).soCN)>0)) {
      list.filter(x=>x.loai!=='MT').sort((a,b)=>b.d.localeCompare(a.d) || b.qd-a.qd).forEach(x=>{ const lim0=addDays(x.d,-CAT_SOM_MAX); const lim = lim0<fw ? fw : lim0; /* cắt sớm nhất 1 tháng trước ngày cần hàng – không đủ năng lực thì chấp nhận trễ (cảnh báo) */ let rem=x.qd, day=x.d, first=x.d, g=0; while (rem>1e-9 && day>=lim && g++<400) { const c=capD(day); if (c>1e-9) { const u=Math.min(c, rem); avail[day]=c-u; rem-=u; first=day; } if (rem>1e-9) day=addDays(day,-1); } if (rem>1e-9) { let z=lim, h=0; while (!isWorkDay(z) && z<x.d && h++<40) z=addDays(z,1); first = z<first ? z : first; } x.dx = first<fw ? fw : first; x.dau = first<=fw; }); } }
  // 3. May tồn kho = năng lực còn dư sau lệnh gắn bán hàng (DDH + SX) của tháng → chia cho hàng SX theo tỷ trọng, làm tròn theo lô cắt
  const mt=[]; for (let mm=1; mm<=12; mm++){ const k=`${y}-${String(mm).padStart(2,'0')}`; const M=months[k]; if (M.fixed) continue;
    { const used = sum(list.filter(x=>kyOf(x.d)===k), x=>x.qd) + sum(state.orders.filter(o=>o.loaiLenh!=='MT' && kyOf(o.ngaySX)===k), o=>(TH[o._id]||{slTH:num(o.slKH)}).slTH*heSoOf(items[o.maTP])); M.AI = sum(list.filter(x=>kyOf(x.d)===k && x.loai==='SX'), x=>x.qd); M.R = M.nangLuc>0 ? Math.max(0, M.nangLuc - used) : 0; }
    if (!(M.R>0)) continue; const cutK=cutDay(k); const W=wdOfMonth(k).filter(d=>!cutK || d<=cutK); const J=Math.max(1, W.length); if (!W.length) continue;
    tps.forEach((it,bi)=>{ if (dongOf(it)!=='SX') return; const ty=IC.ty(it), hs=heSoOf(it); if (!(ty>0) || !(hs>0)) return; const Lc=Math.max(1, IC.lo(it)); let sl=Math.round(round(M.R*ty/hs/Lc,9))*Lc; /* cắt ra là phải may: làm tròn theo lô cắt (100) */ if (sl<num(prm.mtMin)) sl=0; if (!sl) return; const B=bi+1; const d=W[((B*7)%J)] || W[W.length-1]; if (!d) return; const dx=sxNgayCat(d, sl*hs);
      mt.push({dx, d, ma:it.ma, sl, qd:sl*hs, loai:'MT', ref:`May tồn kho theo năng lực CN tháng ${mm}/${y}`, kyDX:k}); /* may tồn kho chỉ lấp năng lực dư (làm sau cùng) → không tính vào tồn để quyết định cắt bù cho bán */ }); }
  list.push(...mt); { const cut=todayD(); for (let i=list.length-1;i>=0;i--) { const x=list[i]; if (cutDay(kyOf(x.dx))===cut ? x.dx>cut : false) list.splice(i,1); } } /* tháng chưa trọn: bỏ lệnh có ngày xuất NVL sau hôm nay */ list.forEach(x=>{ x.src=src++; });
  list.sort((a,b)=>a.dx.localeCompare(b.dx) || a.src-b.src);
  // khóa đề xuất & trạng thái
  const seen={}; const khoaSet=new Set(state.orders.map(o=>o.khoa).filter(Boolean));
  list.forEach(x=>{ const base=`${x.ma}#${x.d.replace(/-/g,'')}@${keyQty(x.sl)}~${x.loai}`; seen[base]=(seen[base]||0)+1; x.key = seen[base]>1 ? `${base}${seen[base]}` : base; x.st = isLocked(kyOf(x.d)) ? 'THÁNG ĐÃ KHÓA' : (khoaSet.has(x.key) ? 'ĐÃ CÓ LỆNH' : 'CHƯA CÓ LỆNH'); const M=months[x.kyDX]; if (M) { M.dx[x.loai]=(M.dx[x.loai]||0)+x.sl; M.qdDX+=x.qd; } });
  // tháng đã đề xuất / đã khóa: lấy theo lệnh hiện có
  const done = state.orders.filter(o=>(o.nguon||'').startsWith('PM') && fixed(o.kyDX||kyOf(o.ngaySX)) && (o.kyDX||kyOf(o.ngaySX)).startsWith(y)).map(o=>({dx:o.ngayXuatNVL||o.ngaySX, d:o.ngaySX, ma:o.maTP, sl:num(o.slKH)+num(o.dieuChinhTP), qd:(num(o.slKH)+num(o.dieuChinhTP))*heSoOf(items[o.maTP]), loai:o.loaiLenh||'', ref:o.thamChieu||o.ghiChu||'', kyDX:o.kyDX||kyOf(o.ngaySX), key:o.khoa||'', maLenh:o.maLenh, st: isLocked(kyOf(o.ngayXuatNVL||o.ngaySX)) ? 'ĐÃ KHÓA' : (o.nguon==='PM+tay' ? 'ĐÃ SỬA TAY' : 'ĐÃ CÓ LỆNH')}));
  return (c.plans[y]={ok:true, list, done, months, fw, prm});
}
function planPending(ky){ try { const k0=ky||selKy||workYear(); const y=isRange(k0) ? k0.slice(2,6) : k0.slice(0,4); const pl=buildPlan(y); if(!pl.ok) return 0; return pl.list.filter(x=>(ky&&ky.length===7 ? x.kyDX===ky : true) && x.st==='CHƯA CÓ LỆNH').length; } catch(e){ console.error(e); return 0; } }
// Tạo Lệnh SX từ đề xuất cho các tháng (kỳ đề xuất = tháng của dòng bán / tháng may tồn kho), đánh số LSXyyyy-mm.dd-nn theo ngày xuất NVL
function applyPlanCore(pl, kys){ const ks = new Set(Array.isArray(kys) ? kys : [kys]); let nNew=0, nSkip=0, nMove=0;
  pl.list.filter(x=>ks.has(x.kyDX) && x.st==='CHƯA CÓ LỆNH').forEach(x=>{ if (isLocked(kyOf(x.d))) { nSkip++; return; } let dx=x.dx, gc=x.ref; if (isLocked(kyOf(dx))) { const w=wdOfMonth(kyOf(x.d)); dx = w.find(z=>z<=x.d) || x.d; gc+=` (dời ngày xuất NVL do tháng ${fmtKy(kyOf(x.dx))} đã khóa)`; nMove++; }
    state.orders.push({_id:uid(), maLenh:genMaLenh(dx), ngayXuatNVL:dx, ngaySX:x.d, maTP:x.ma, loaiDM:'DM', slKH:x.sl, dieuChinhTP:0, ghiChu:gc, khoa:x.key, nguon:'PM', slDX:x.sl, loaiLenh:x.loai, thamChieu:x.ref, kyDX:x.kyDX}); nNew++; });
  ks.forEach(k=>markProposed(k)); calcCache=null;
  return {nNew, nSkip, nMove, nUpd:0, nDel:0};
}
// Đề xuất cân đối NVL khi tồn cuối âm (bảng DeXuatDieuChinhNVL): giảm tiêu hao tại lệnh/ngày làm tồn âm
function buildAdjProposal(p){
  const items=itemMap(); const out=[]; const byMa={}; p.lines.forEach(l=>{ (byMa[l.maVT]=byMa[l.maVT]||[]).push(l); });
  const analysis=[]; const inP = d => p.isRange ? (d>=rangeOf(p.ky).from && d<=rangeOf(p.ky).to) : (d||'').startsWith(p.ky);
  p.nxt.filter(x=>x.closeSL<-1e-9).forEach(x=>{
    const ls=(byMa[x.ma]||[]).slice().sort((a,b)=>(a.ngayXuatNVL+a.maLenh).localeCompare(b.ngayXuatNVL+b.maLenh));
    const fin = isFinal(items[x.ma]), prod=isProd(items[x.ma]); let why='', action='';
    if (fin) { why = 'Thành phẩm bán ra vượt tồn đầu + sản xuất'; action = 'Kiểm tra thiếu lệnh SX hoặc sai mã bán; xem Đề xuất sản xuất'; }
    else if (prod) { why = 'Bán thành phẩm xuất cho công đoạn sau nhiều hơn lượng sản xuất'; action = 'Kiểm tra SL thực hiện / số mẻ của lệnh bán thành phẩm'; }
    else if (!ls.length) { why = x.xuatSL>0 ? 'Xuất dùng chung / bán NVL vượt tồn' : 'Tồn đầu âm'; action = 'Kiểm tra phiếu Xuất dùng chung hoặc số dư đầu kỳ'; }
    else if (x.openSL+x.nhapSL<=0) { why = 'Không có tồn đầu và không mua trong kỳ nhưng định mức vẫn xuất'; action = 'Bổ sung chứng từ mua hàng / tồn đầu, hoặc khai NVL thay thế'; }
    else { why = 'Xuất theo định mức lớn hơn lượng thực có'; action = 'Kiểm tra chứng từ mua chưa nhập; nếu đã đủ, cân đối giảm theo đề xuất bên dưới'; }
    analysis.push({ma:x.ma, ten:x.ten, nhom:x.nhom, dvt:x.dvt, open:x.openSL, nhap:x.nhapSL, xuat:x.xuatSL, close:x.closeSL, why, action, nLines:ls.length});
    if (fin || prod || !ls.length) return;
    let remaining = -x.closeSL; let run = x.openSL; const ev=[]; const push=(d,q,l)=>ev.push({d,q,l});
    state.purchases.filter(r=>r.ma===x.ma && inP(r.ngayNhap)).forEach(r=>push(r.ngayNhap, num(r.sl), null));
    state.issues.filter(r=>r.maVT===x.ma && inP(r.ngay)).forEach(r=>push(r.ngay, -num(r.sl), null));
    state.sales.filter(r=>r.ma===x.ma && inP(r.ngay)).forEach(r=>push(r.ngay, -num(r.sl), null));
    ls.forEach(l=>push(l.ngayXuatNVL, -l.tong, l));
    ev.sort((a,b)=>a.d.localeCompare(b.d) || (a.q>0?-1:1));
    let cum=0; const tot=-x.closeSL;
    ev.forEach(e=>{ run = round(run+e.q, 9); if (e.l && run<0 && remaining>0) { const cut = round(Math.min(e.l.tong, -run, remaining), 6); if (cut>0) { cum=round(cum+cut,6); out.push({maLenh:e.l.maLenh, ngaySX:e.l.ngaySX, maTP:e.l.maTP, maVT:x.ma, ten:x.ten, dvt:x.dvt, hienXuat:e.l.tong, deXuat:-cut, tonSau: round(run+cut,6), lyDo:`Giảm tiêu hao để bù tồn âm: tồn sau các đề xuất trước = ${fmtQ(run)}; giảm ${fmtQ(cut)}; lũy kế ${fmtQ(cum)}/${fmtQ(tot)}.`}); run = round(run+cut,6); remaining = round(remaining-cut,6); } } });
  });
  return {rows:out, analysis};
}
// ② Cân đối NVL từ bảng kết quả Tính giá thành: tick dòng rồi Áp dụng & tính lại
// Tháng của dòng cân đối = tháng xuất NVL của lệnh (lệnh xuất NVL tháng này, nhập kho tháng sau vẫn cân đối được khi tháng xuất NVL đã kết thúc)
function adjKyOf(r){ const o=state.orders.find(x=>x.maLenh===r.maLenh) || state.orders.find(x=>x.ngaySX===r.ngaySX && x.maTP===r.maTP); return kyOf((o && o.ngayXuatNVL) || r.ngaySX); }
function adjPickModal(){ const p=P(); if (!p) return; const d=buildAdjProposal(p); const rows=d.rows.filter(r=>kyXong(adjKyOf(r)) && !isLocked(kyOf(r.ngaySX)));
  const back=()=>{ closeModal(); if (showCalcResult.last) showCalcResult(...showCalcResult.last); };
  const pr=r=>{ const P0=calc().periods[kyOf(r.ngaySX)]; return P0?(P0.pBQ[r.maVT]||0):0; };
  modal(`<h3>② ⚙ Cân đối NVL – ${fmtKy(selKy)} <span class="pill warn nfs">${rows.length} dòng</span></h3>
    ${rows.length?`<div class="tw" style="max-height:60vh"><table><thead><tr><th class="chk nofx"><input type="checkbox" id="apAll" checked></th><th>Lệnh SX</th><th>Ngày nhập kho TP</th><th>Mã TP</th><th>Mã VT</th><th>Tên vật tư</th><th>ĐVT</th><th class="n">SL xuất theo ĐM</th><th class="n">SL cân đối</th><th class="n">Trị giá</th></tr></thead><tbody>
    ${rows.map((r,i)=>`<tr><td class="chk"><input type="checkbox" data-ap="${i}" checked></td><td>${esc(r.maLenh)}</td><td>${fmtD(r.ngaySX)}</td><td>${esc(r.maTP)}</td><td>${esc(r.maVT)}</td><td>${esc(r.ten||'')}</td><td>${esc(r.dvt||'')}</td><td class="n">${fmtQ(r.hienXuat)}</td><td class="n neg">${fmtQ(r.deXuat)}</td><td class="n neg">${fmtN(Math.round(pr(r)*r.deXuat)||0)}</td></tr>`).join('')}
    <tr class="tot"><td></td><td>Tổng cộng</td><td></td><td></td><td></td><td></td><td></td><td class="n" id="apT1"></td><td class="n" id="apT2"></td><td class="n" id="apT3"></td></tr>
    </tbody></table></div>`:`<div class="note" style="background:#dcfce7;border-color:#86efac">✓ Không còn dòng cân đối áp dụng được.</div>`}
    <div class="bar" style="margin-top:12px"><span class="sp"></span><button class="btn" id="apBack">← Quay lại kết quả</button>${rows.length?`<button class="btn p" id="apOK">⚙ Áp dụng <span id="apN">${rows.length}</span> dòng & tính lại</button>`:''}</div>`);
  { const inn=$('#modal .in'); if (inn) { inn.style.maxWidth='min(1400px,96vw)'; inn.style.width='96vw'; } }
  const M=$('#modal'); const cnt=()=>{ const ck=[...M.querySelectorAll('[data-ap]:checked')].map(c=>rows[+c.dataset.ap]); const n=$('#apN'); if (n) n.textContent=ck.length;
    const t1=$('#apT1'), t2=$('#apT2'), t3=$('#apT3'); if (t1) { t1.textContent=fmtQ(sum(ck,r=>num(r.hienXuat))); t2.textContent=fmtQ(sum(ck,r=>num(r.deXuat))); t3.textContent=fmtN(sum(ck,r=>Math.round(pr(r)*r.deXuat)||0)); paintNeg(t2.parentNode); } };
  M.querySelectorAll('[data-ap]').forEach(c=>c.onchange=cnt); cnt();
  const all=$('#apAll'); if (all) all.onchange=()=>{ M.querySelectorAll('[data-ap]').forEach(c=>c.checked=all.checked); cnt(); };
  $('#apBack').onclick=back;
  const ok=$('#apOK'); if (ok) ok.onclick=()=>{ const sel=[...M.querySelectorAll('[data-ap]:checked')].map(c=>rows[+c.dataset.ap]); if (!sel.length) return toast('Chưa chọn dòng nào');
    const n=applyAdjCore({rows:sel}); changed(); closeModal(); toast(`Đã ghi ${n} dòng cân đối NVL – đang tính lại…`, 4000); runCalcFor(); };
}
/* Dòng cân đối lưu theo Ngày + Mã TP và trừ vào TỪNG lệnh của ngày đó. Ngày có từ 2 lệnh cùng mã (2 HKD cùng làm): gộp phần giảm của các lệnh thành 1 dòng,
   mức giảm mỗi lệnh d sao cho tổng thực giảm = tổng đề xuất (lệnh nào ít hơn d thì về 0) – nếu lưu riêng từng dòng thì mỗi lệnh bị trừ cả phần của lệnh kia. */
function gopCanDoi(rows){ const nhieu=new Set(); const dem={}; state.orders.forEach(o=>{ const k=o.ngaySX+'|'+o.maTP; dem[k]=(dem[k]||0)+1; if (dem[k]>1) nhieu.add(k); }); if (!rows.some(r=>nhieu.has(r.ngaySX+'|'+r.maTP))) return rows;
  const TL={}; const C=calc(); C.list.forEach(k=>C.periods[k].lines.forEach(l=>{ const g=l.ngaySX+'|'+l.maTP; if (!nhieu.has(g)) return; const z=g+'|'+l.maVT; (TL[z]=TL[z]||[]).push(Math.max(0,num(l.tong))); }));
  const G={}, out=[]; rows.forEach(r=>{ const g=r.ngaySX+'|'+r.maTP; if (!nhieu.has(g) || !(r.deXuat<0)) return out.push(r); const z=g+'|'+r.maVT; if (!G[z]) out.push(G[z]={...r, deXuat:0, _R:0, _z:z}); G[z]._R+=-r.deXuat; });
  Object.values(G).forEach(x=>{ const L=(TL[x._z]||[]).slice().sort((a,b)=>a-b); let R=Math.min(x._R, sum(L,v=>v)), d=0; for (let i=0;i<L.length;i++) { const n=L.length-i, b=(L[i]-d)*n; if (b>=R-1e-9) { d+=R/n; R=0; break; } R-=b; d=L[i]; }
    x.deXuat=-round(d,6); x.lyDo=`Giảm tiêu hao để bù tồn âm: tổng giảm ${fmtQ(x._R)} cho ${L.length} lệnh cùng ngày, mỗi lệnh giảm tối đa ${fmtQ(d)}.`; delete x._R; delete x._z; });
  return out; }
function applyAdjCore(d){ d.rows=gopCanDoi(d.rows.filter(r=>!isLocked(kyOf(r.ngaySX)))); d.rows.forEach(r=>state.adjustments.push({_id:uid(), ngaySX:r.ngaySX, maTP:r.maTP, maVT:r.maVT, dieuChinh:r.deXuat, lyDo:r.lyDo||'Đề xuất PM – xử lý tồn âm', nguon:'PM'})); return d.rows.length; }
function pendingProposal(){ try { const p=P(); if(!p) return {plan:0,dc:0,n:0}; const plan=planPending(selKy); const a=buildAdjProposal(p); const ok=a.rows.filter(r=>kyXong(adjKyOf(r)) && !isLocked(kyOf(r.ngaySX))); return {plan, dc:ok.length, am:a.analysis.length, n:(plan?1:0)+(ok.length?1:0)}; } catch(e){ return {plan:0,dc:0,n:0}; } }
// Tải sản xuất theo ngày (sheet Ke hoach SX): mỗi lệnh rải SL quy đổi đều trên các ngày làm việc từ ngày xuất NVL đến ngày nhập kho
function planDays(ky){ const c=calc(); const items=itemMap(); const cm=capMonth(ky); const n=daysInMonth(ky); const days=[]; const d0=`${ky}-01`, d1=`${ky}-${String(n).padStart(2,'0')}`;
  const allOrd=Object.values(c.periods).flatMap(q=>q.orders); const TH=c.TH||{};
  const wdIn=(a,b)=>{ let k=0, x=a, g=0; while (x<=b && g++<400){ if (isWorkDay(x)) k++; x=addDays(x,1); } return Math.max(1,k); };
  // Có xếp lịch theo năng lực: tải = số bộ chuẩn may xong (nhập kho) trong ngày; chưa có → chia đều SL lệnh cho các ngày từ xuất NVL đến nhập kho
  const info=allOrd.filter(o=>o.ngayXuatNVL && o.ngayXuatNVL<=d1 && (o.ngayHT||o.ngaySX)>=d0).map(o=>({o, sl:o.slTH, qd:o.qd, end:o.ngayHT||o.ngaySX, per: c.schedOn ? 0 : o.qd/wdIn(o.ngayXuatNVL, o.ngaySX)}));
  const rcvBy={}; (c.rcvAll||[]).forEach(r=>{ if (r.d>=d0 && r.d<=d1) (rcvBy[r.d]=rcvBy[r.d]||[]).push(r); });
  const salesBy={}; Object.values(c.periods).forEach(P=>P.sales.forEach(s=>{ if (s.ngay.startsWith(ky)) (salesBy[s.ngay]=salesBy[s.ngay]||[]).push(s); }));
  const thieuBy={}; Object.values(c.periods).forEach(P=>P.lines.forEach(l=>{ if (l.ngayXuatNVL.startsWith(ky) && l.thieuSL>1e-9) (thieuBy[l.ngayXuatNVL]=thieuBy[l.ngayXuatNVL]||new Set()).add(l.maVT); }));
  const {tangCa, nghi}=calSets();
  for (let i=1;i<=n;i++){ const d=`${ky}-${String(i).padStart(2,'0')}`; const lam=isWorkDay(d); const act=info.filter(x=>x.o.ngayXuatNVL<=d && x.end>=d); const rr=rcvBy[d]||[];
    const load = c.schedOn ? sum(rr,r=>r.qd) : (lam ? sum(act, x=>x.per) : 0); const st=info.filter(x=>x.o.ngayXuatNVL===d); const ss=salesBy[d]||[];
    const warn=[]; if (!lam) warn.push(nghi.has(d)?'NGHỈ LỄ / CHỜ VIỆC':'CHỦ NHẬT'); if (dow(d)===0 && tangCa.has(d)) warn.push('TĂNG CA CN');
    if (!c.schedOn && lam && cm.perDay>0 && load>cm.perDay*1.0001) warn.push(`VƯỢT NĂNG LỰC ${fmtN((load/cm.perDay-1)*100,0)}%`);
    const tre=info.filter(x=>x.o.ngaySX===d && x.o.tre); if (tre.length) warn.push('TRỄ HẠN: '+tre.map(x=>`${x.o.maLenh} (xong ${fmtD(x.end)})`).join(', '));
    const am=ss.filter(s=>isFinal(items[s.ma]) && s.tonNgay<-1e-9).map(s=>s.ma); if (am.length) warn.push('TỒN TP ÂM KHI BÁN: '+[...new Set(am)].join(', '));
    if (thieuBy[d]) warn.push('THIẾU NVL: '+[...thieuBy[d]].join(', '));
    const nkSl = c.schedOn ? sum(rr,r=>r.sl) : sum(info.filter(x=>x.o.ngaySX===d),x=>x.sl), nkQd = c.schedOn ? sum(rr,r=>r.qd) : sum(info.filter(x=>x.o.ngaySX===d),x=>x.qd);
    days.push({d, lam, nAct:act.length, nStart:st.length, slNK:nkSl, qdNK:nkQd, load, cap: lam?cm.perDay:0, ban:sum(ss.filter(s=>isFinal(items[s.ma])),s=>s.sl), warn}); }
  return {days, cm}; }
function vKeHoach(m){
  const y = workYear(); const tab = 'kh'; const items=itemMap(); const c=calc();
  const pl = buildPlan(y); let body='';
  const monthSel = selKy && selKy.length===7 ? selKy : null; const inSel = d => monthSel ? d.startsWith(monthSel) : (isRange(selKy) ? (d>=rangeOf(selKy).from && d<=rangeOf(selKy).to) : d.startsWith(y));
  const thu=['CN','T2','T3','T4','T5','T6','T7'];
  if (!pl.ok) body = `<div class="warnbox">${esc(pl.msg)}</div>`;
  else if (tab==='kh') {
    const prm=planPrm(); const ip=(k,w,pct,step)=>`<input type="number" step="${step||'any'}" data-pp="${k}" ${pct?'data-pct="1"':''} value="${pct?round(num(prm[k])*100,4):num(prm[k])}" style="width:${w||60}px">`;
    const vaiOpts = state.items.filter(i=>!isFinal(i) && !isHH(i) && !isDV(i)); const gd=gcDefaults();
    const ppEd = m.dataset.ppEd==='1'; const cnEd = m.dataset.cnEd==='1';
    const prmBox = `<div class="box ppbox"><h3>Thông số đề xuất <button class="btn s" id="tpBtn" style="margin-left:10px" title="Lô cắt riêng, tồn an toàn, tỷ trọng may tồn – chỉ nhập khi mã nào khác mặc định">⚙ Thông số riêng từng mã (hàng may sẵn)</button><button class="btn s" id="gcMapBtn" style="margin-left:6px" title="Mã gửi đi / nhận về, số ngày, hao hụt cho từng mã dịch vụ gia công">⚙ Gia công theo mã dịch vụ</button></h3>
      <div class="bar"><b class="small" style="min-width:150px">Năng lực công nhân</b><label>Năng suất may (bộ chuẩn / người / ngày) ${ip('nangSuat',60)}</label><label>Hiệu suất thực tế (%) ${ip('hieuSuat',60,1)}</label><label title="Phần thời gian công nhân dành cho may (còn lại là cắt, đóng gói…). Trống = theo tỷ lệ công đoạn May ở Thiết lập → Phân bổ 622/627">Tỷ lệ thời gian may (%) <input type="number" step="any" data-pp="tyLeMay" data-pct="1" value="${num(prm.tyLeMay)>0?round(num(prm.tyLeMay)*100,2):''}" placeholder="${round(tyLeMay()*100,2)}" style="width:60px"></label><label>May tồn kho – SL tối thiểu 1 lệnh ${ip('mtMin',55)}</label></div>
      <div class="bar"><b class="small" style="min-width:150px">Hàng may sẵn (SX)</b><label>Lô cắt chuẩn – mỗi mã 1 lần cắt (SP) ${ip('loMax',60)}</label></div>
      <div class="bar"><b class="small" style="min-width:150px">NVL & gia công ngoài</b><label>Cân đối NVL tự động <select data-pp="canDoi"><option value="2" ${num(prm.canDoi)===2?'selected':''}>Chỉ vải – vải & vải in không âm, phụ liệu được âm</option><option value="1" ${num(prm.canDoi)===1?'selected':''}>Mọi NVL – không xuất vượt tồn</option><option value="0" ${num(prm.canDoi)===0?'selected':''}>Tắt – xuất đủ định mức</option></select></label><label>Mã gửi gia công mặc định <select data-pp="gcMaGui" data-txt="1"><option value="">– chọn –</option>${vaiOpts.map(i=>`<option value="${esc(i.ma)}" ${i.ma===gd.maGui?'selected':''}>${esc(i.ma)}</option>`).join('')}</select></label><label>Mã nhận về <select data-pp="gcMaNhan" data-txt="1"><option value="">– chọn –</option>${vaiOpts.map(i=>`<option value="${esc(i.ma)}" ${i.ma===gd.maNhan?'selected':''}>${esc(i.ma)}</option>`).join('')}</select></label><label>Số ngày gia công ${ip('gcLT',45)}</label><label>Hao hụt gia công (%) ${ip('gcHaoHut',50,1)}</label><label>SL nhận / 1 đv dịch vụ ${ip('gcQuyDoi',50)}</label></div>
      <div class="bar" style="margin-top:4px"><span class="sp"></span>${ppEd?`<button class="btn" id="ppC">Hủy</button><button class="btn p" id="ppSave">${IC.save}Lưu</button>`:`<button class="btn p" id="ppE">${IC.edit}Sửa</button>`}</div></div>`;
    const NS=num(prm.nangSuat)*num(prm.hieuSuat);
    const mBox = Object.entries(pl.months).map(([k,x])=>{ const sel=monthSel===k; const P=c.periods[k]; const qdNK=P?P.qdNK:0; const hs=x.nangLuc?qdNK/x.nangLuc:null; const cnCan = (x.wd && NS) ? qdNK/(x.wd*NS) : 0; const lk=x.locked; const st = lk ? '<span class="pill">🔒 Đã khóa</span>' : x.fixed ? '<span class="pill ok">Đã đề xuất</span>' : (pl.list.some(z=>z.kyDX===k && z.st==='CHƯA CÓ LỆNH') ? '<span class="pill warn">Chưa đề xuất</span>' : '<span class="mut">–</span>');
      const dxQD = x.fixed ? sum(state.orders.filter(o=>(o.nguon||'').startsWith('PM') && kyDXof(o)===k), o=>(num(o.slKH)+num(o.dieuChinhTP))*heSoOf(items[o.maTP])) : x.qdDX;
      return `<tr${sel?' style="font-weight:600"':''}><td>${fmtKy(k)}</td><td class="n">${cnEd && !lk ? `<input class="ci n cn-in" data-cn="${k}" value="${x.cn?fmtN(x.cn,1):''}">` : (x.cn?fmtN(x.cn,1):'')}</td>${(()=>{ const tc=num((state.costs[k]||{}).tangCa); const oa=Math.round(((calc().otKy)||{})[k]||0); return `<td class="n">${cnEd && !lk ? `<input class="ci n cn-in" data-tc="${k}" value="${tc?fmtN(tc):''}">` : (tc?fmtN(tc):'')}</td><td class="n" title="Phần mềm tự tăng ca những ngày trước hạn để lệnh gắn với bán hàng may xong trước ngày cần hàng">${oa?fmtN(oa):''}</td>`; })()}<td class="n">${x.wd}</td><td class="n">${x.nangLuc?fmtN(x.nangLuc):''}</td><td class="n">${x.qdDDH?fmtN(x.qdDDH,1):''}</td><td class="n">${x.qdSX?fmtN(x.qdSX,1):''}</td><td class="n">${x.AH?fmtN(x.AH,1):''}</td><td class="n">${x.AI?fmtN(x.AI,1):''}</td><td class="n">${x.R?fmtN(x.R,1):''}</td><td class="n">${dxQD?fmtN(dxQD,1):''}</td><td class="n">${qdNK?fmtN(qdNK,1):''}</td><td class="n">${hs==null?'':fmtP(hs)}</td><td class="n">${cnCan?fmtN(cnCan,1):''}</td><td>${st}</td></tr>`; }).join('');
    const mTbl = `<div class="box"><h3>Năng lực công nhân & may tồn kho theo tháng – năm ${y}</h3><div class="tw" style="max-height:none"><table><thead><tr><th>Tháng</th><th class="n">Số CN trực tiếp SX</th><th class="n">Tăng ca nhập tay (bộ chuẩn)</th><th class="n">Tăng ca tự động (bộ chuẩn)</th><th class="n">Ngày làm việc</th><th class="n">Năng lực (bộ chuẩn)</th><th class="n">SL bán quy đổi – DDH</th><th class="n">SL bán quy đổi – SX</th><th class="n">Tồn quy đổi hàng SX đầu tháng (ước tính)</th><th class="n">SX bù tồn cần thiết</th><th class="n">May tồn kho bổ sung</th><th class="n">Đề xuất SX (bộ chuẩn)</th><th class="n">SL SX hoàn thành (bộ chuẩn)</th><th class="n">Hệ số sử dụng năng lực</th><th class="n">Số CN cần thiết (suy ra)</th><th>Đề xuất</th></tr></thead><tbody>${mBox}</tbody></table></div>
      <div class="bar" style="margin-top:8px"><span class="sp"></span>${cnEd?`<button class="btn" id="cnC">Hủy</button><button class="btn p" id="cnSave">${IC.save}Lưu</button>`:`<button class="btn p" id="cnE" title="Sửa số công nhân trực tiếp sản xuất và tăng ca từng tháng">${IC.edit}Sửa</button>`}</div>
      </div>`;
    let attn='', detail='';
    if (monthSel) { const {days, cm}=planDays(monthSel); const ROUT=new Set(['CHỦ NHẬT','NGHỈ LỄ / CHỜ VIỆC','TĂNG CA CN']); const iss=days.map(r=>({r, its:r.warn.filter(w=>!ROUT.has(w))})).filter(x=>x.its.length); const dau=pl.list.filter(x=>x.kyDX===monthSel && x.dau && x.st==='CHƯA CÓ LỆNH');
      attn = `<div class="box"><h3>Ngày cần chú ý – ${fmtKy(monthSel)} ${iss.length||dau.length?`<span class="pill bad">${iss.length} ngày</span>`:'<span class="pill ok">Đạt</span>'}</h3>${!cm.cn?`<div class="warnbox">⚠ Chưa nhập số công nhân trực tiếp tháng ${fmtKy(monthSel)} – không kiểm tra được tải so với năng lực, không đề xuất may tồn kho theo năng lực.</div>`:''}${dau.length?`<div class="warnbox">⚠ ${dau.length} lệnh đề xuất bị dồn ngày xuất NVL về ngày làm việc đầu năm (bán đầu năm nhưng không có tồn / dở dang đầu năm).</div>`:''}${iss.length?`<div class="tw" style="max-height:40vh"><table><thead><tr><th>Ngày</th><th>Thứ</th><th>Vấn đề</th></tr></thead><tbody>${iss.map(x=>`<tr><td>${fmtD(x.r.d)}</td><td>${thu[dow(x.r.d)]}</td><td style="white-space:normal">${x.its.map(w=>`<span class="pill ${/^VƯỢT|ÂM/.test(w)?'bad':'warn'}" style="margin:1px 4px 1px 0;display:inline-block">${esc(w)}</span>`).join('')}</td></tr>`).join('')}</tbody></table></div>`:'<div class="mut small">✔ Không có ngày nào vượt năng lực, tồn âm khi bán hay thiếu NVL.</div>'}</div>`;
      const open = m.dataset.khDetail==='1';
      detail = `<div class="box"><div class="bar" style="margin:0"><button class="btn" id="khDetail">${open?'▲ Ẩn chi tiết theo ngày':'▼ Xem chi tiết theo ngày'}</button></div>${open?`<div class="tw" style="max-height:62vh;margin-top:8px"><table><thead><tr><th>Ngày</th><th>Thứ</th><th class="n">Lệnh đang may</th><th class="n">Lệnh bắt đầu (xuất NVL)</th><th class="n">Nhập kho (SP)</th><th class="n">Nhập kho (bộ chuẩn)</th><th class="n">Tải SX (bộ chuẩn / ngày)</th><th class="n">Năng lực CN (bộ chuẩn / ngày)</th><th class="n">Tải / năng lực</th><th class="n">Bán TP (SP)</th><th>Cảnh báo</th></tr></thead><tbody>${days.map(r=>`<tr${r.lam?'':' style="opacity:.6"'}><td>${fmtD(r.d)}</td><td>${thu[dow(r.d)]}</td><td class="n">${r.nAct||''}</td><td class="n">${r.nStart||''}</td><td class="n">${r.slNK?fmtN(r.slNK):''}</td><td class="n">${r.qdNK?fmtN(r.qdNK,1):''}</td><td class="n">${r.load?fmtN(r.load,1):''}</td><td class="n">${r.cap?fmtN(r.cap,1):''}</td><td class="n ${r.cap&&r.load>r.cap?'neg':''}">${r.cap&&r.load?fmtP(r.load/r.cap):''}</td><td class="n">${r.ban?fmtN(r.ban):''}</td><td class="${r.warn.some(w=>/^VƯỢT|ÂM/.test(w))?'neg':'mut'}" style="max-width:420px">${esc(r.warn.join(' | '))}</td></tr>`).join('')}</tbody></table></div>`:''}</div>`; }
    else attn = `<div class="note">Chọn <b>một tháng</b> ở ô "Xem" để xem ngày cần chú ý và tải sản xuất theo ngày.</div>`;
    body = prmBox + mTbl + attn + detail;
  }
  m.innerHTML = head(`Đề xuất sản xuất – ${fmtKy(selKy)}`) + `` + body;
  bindKy();
  m.querySelectorAll('[data-go]').forEach(a=>a.onclick=e=>{ e.preventDefault(); view=a.dataset.go; render(); });
  const savePrm = mut => { const pp=Object.assign({}, planPrm()); pp.huyDongM={...pp.huyDongM}; mut(pp); state.settings.planPrm=pp; calcCache=null; changed(); render(); };
  if ($('#tpBtn')) $('#tpBtn').onclick=()=>tpModal();
  if ($('#gcMapBtn')) $('#gcMapBtn').onclick=()=>gcMapDialog();
  { const ed=m.dataset.ppEd==='1'; m.querySelectorAll('.ppbox [data-pp]').forEach(inp=>{ inp.disabled=!ed; inp.oninput=inp.onchange=()=>{ m._ppDirty=true; }; });
    if ($('#ppE')) $('#ppE').onclick=()=>{ m.dataset.ppEd='1'; m._ppDirty=false; render(); const x=m.querySelector('.ppbox [data-pp]'); if (x) x.focus(); };
    if ($('#ppC')) $('#ppC').onclick=()=>{ m.dataset.ppEd=''; m._ppDirty=false; render(); };
    if ($('#ppSave')) $('#ppSave').onclick=()=>{ const els=[...m.querySelectorAll('.ppbox [data-pp]')]; m.dataset.ppEd=''; m._ppDirty=false;
      savePrm(pp=>{ els.forEach(inp=>{ const k=inp.dataset.pp; const v=String(inp.value).trim(); if (inp.dataset.txt) pp[k]=inp.value; else if (k==='tyLeMay' && v==='') pp[k]=''; else pp[k] = inp.dataset.pct ? num(v)/100 : num(v); }); });
      toast('Đã lưu thông số đề xuất – bấm ▶ Tính giá thành (tick Đề xuất lại từ đầu nếu tháng đã đề xuất) để áp dụng', 4500); }; }
  m.querySelectorAll('[data-cn],[data-tc]').forEach(inp=>{ inp.onkeydown=e=>{ if (e.key==='Enter') { e.preventDefault(); const L=[...m.querySelectorAll('[data-cn],[data-tc]')]; const n=L[L.indexOf(inp)+1]; if (n) { n.focus(); n.select(); } else $('#cnSave').click(); } }; });
  if ($('#cnE')) $('#cnE').onclick=()=>{ m.dataset.cnEd='1'; render(); const x=m.querySelector('[data-cn]'); if (x) { x.focus(); x.select(); } };
  if ($('#cnC')) $('#cnC').onclick=()=>{ m.dataset.cnEd=''; render(); };
  if ($('#cnSave')) $('#cnSave').onclick=()=>{ let n=0; m.querySelectorAll('[data-cn]').forEach(inp=>{ const k=inp.dataset.cn; if (isLocked(k)) return; const v=String(inp.value).trim(); const c0=state.costs[k]||(state.costs[k]={}); const nv = v==='' ? 0 : num(v); if (num(c0.soCN)!==nv) { c0.soCN=nv; n++; } });
    m.querySelectorAll('[data-tc]').forEach(inp=>{ const k=inp.dataset.tc; if (isLocked(k)) return; const v=String(inp.value).trim(); const c0=state.costs[k]||(state.costs[k]={}); const nv = v==='' ? 0 : num(v); if (num(c0.tangCa)!==nv) { if (nv) c0.tangCa=nv; else delete c0.tangCa; n++; } });
    m.dataset.cnEd=''; calcCache=null; changed(); render(); toast(n ? `Đã lưu số công nhân / tăng ca (${n} thay đổi) – bấm ▶ Tính giá thành (tick Đề xuất lại từ đầu nếu tháng đã đề xuất) để cập nhật may tồn kho` : 'Không có thay đổi', 4500); };
  m.querySelectorAll('[data-hd]').forEach(inp=>inp.onchange=()=>savePrm(pp=>{ const v=String(inp.value).trim(); if (v==='') delete pp.huyDongM[inp.dataset.hd]; else pp.huyDongM[inp.dataset.hd]=num(v.replace('%',''))/100; }));
  if ($('#khDetail')) $('#khDetail').onclick=()=>{ m.dataset.khDetail = m.dataset.khDetail==='1' ? '' : '1'; render(); };
}
// Thông số riêng từng mã hàng may sẵn (chỉ nhập khi khác mặc định) – mở từ Đề xuất sản xuất
function tpModal(){ const y=workYear(); const prm=planPrm(); const IC=itemCalc(y); const L=state.items.filter(i=>isFinal(i) && dongOf(i)==='SX').sort((a,b)=>a.ma.localeCompare(b.ma));
  const fi=(it,f,pct)=>`<input class="ci" type="number" step="any" data-itf="${f}" data-ma="${esc(it.ma)}" ${pct?'data-pct="1"':''} value="${it[f]===''||it[f]==null?'':(pct?round(num(it[f])*100,4):num(it[f]))}" placeholder="${f==='lo'?fmtN(num(prm.loMax)):f==='tyTrong'?'tự tính':'0'}" style="width:90px;text-align:right;background:var(--yel)">`;
  modal(`<h3>⚙ Thông số riêng từng mã hàng may sẵn – năm ${y}</h3><div class="small mut" style="margin-bottom:6px">Ô trống = dùng mặc định; rời ô là lưu.</div>
  <div class="tw" style="max-height:60vh"><table><thead><tr><th>Mã</th><th>Tên thành phẩm</th><th class="n">SL bán trong năm</th><th class="n">Lô cắt riêng (SP)</th><th class="n">Tồn an toàn (SP)</th><th class="n">Tỷ trọng may tồn riêng (%)</th><th class="n">Tỷ trọng may tồn áp dụng</th></tr></thead><tbody>${L.map(it=>`<tr><td>${esc(it.ma)}</td><td>${esc(it.ten||'')}</td><td class="n">${IC.ban[it.ma]?fmtQ(IC.ban[it.ma]):''}</td><td class="n">${fi(it,'lo')}</td><td class="n">${fi(it,'tonAT')}</td><td class="n">${fi(it,'tyTrong',1)}</td><td class="n">${fmtP(IC.ty(it))}</td></tr>`).join('')}</tbody></table></div>
  <div style="text-align:right;margin-top:10px"><button class="btn p" id="mclose">Đóng</button></div>`);
  $('#mclose').onclick=()=>{ closeModal(); render(); };
  $('#modal').querySelectorAll('[data-itf]').forEach(inp=>inp.onchange=()=>{ const it=itemMap()[inp.dataset.ma]; if (!it) return; const f=inp.dataset.itf; const v=String(inp.value).trim(); it[f] = v==='' ? '' : (inp.dataset.pct ? num(v)/100 : num(v)); calcCache=null; changed(); toast(`Đã lưu ${f==='lo'?'lô cắt':f==='tonAT'?'tồn an toàn':'tỷ trọng may tồn'} cho ${it.ma}`); }); }
// Danh sách đề xuất lệnh của kỳ (mở từ màn hình Lệnh sản xuất)
function dxLenhModal(mArg){ const y=workYear(); const items=itemMap(); const pl=buildPlan(y); if (!pl.ok) return toast(pl.msg, 5000);
  // Luôn xem theo 1 tháng: tháng đang xem; nếu đang xem cả năm / khoảng ngày → tháng đầu tiên còn đề xuất chưa có lệnh (hoặc tháng cuối có dữ liệu)
  const months=[...new Set(pl.list.map(x=>x.kyDX).concat((pl.done||[]).map(x=>x.kyDX)))].filter(Boolean).sort();
  const monthSel = mArg || (selKy && selKy.length===7 ? selKy : (pl.list.filter(x=>x.st==='CHƯA CÓ LỆNH').map(x=>x.kyDX).sort()[0] || months[months.length-1] || `${y}-01`)); const inSel = d => d.startsWith(monthSel); let body='';
    const L = pl.list.filter(x=>monthSel ? x.kyDX===monthSel : inSel(x.d)); const D = (pl.done||[]).filter(x=>monthSel ? x.kyDX===monthSel : inSel(x.d)); const n=s=>L.filter(x=>x.st===s).length;
    const rows=[...L, ...D].sort((a,b)=>a.dx.localeCompare(b.dx)||(a.maLenh||'').localeCompare(b.maLenh||''));
    body = `<div class="bar"><span class="pill">${rows.length} dòng</span><span class="pill ok">Đã có lệnh ${D.filter(x=>x.st==='ĐÃ CÓ LỆNH').length + n('ĐÃ CÓ LỆNH')}</span><span class="pill ${D.some(x=>x.st==='ĐÃ SỬA TAY')?'warn':''}">Đã sửa tay ${D.filter(x=>x.st==='ĐÃ SỬA TAY').length}</span><span class="pill">Đã khóa ${D.filter(x=>x.st==='ĐÃ KHÓA').length + n('THÁNG ĐÃ KHÓA')}</span><span class="pill ${n('CHƯA CÓ LỆNH')?'warn':''}">Chưa có lệnh ${n('CHƯA CÓ LỆNH')}</span><span class="sp"></span><button class="btn p" id="plApply" ${n('CHƯA CÓ LỆNH')&&!(monthSel&&isLocked(monthSel))?'':'disabled'}>⚙ Tạo Lệnh sản xuất từ đề xuất</button><button class="btn" id="plCopy">📋 Sao chép khóa lệnh</button></div>
    
    ${table([{t:'Khóa đề xuất',f:x=>x.key},{t:'Mã lệnh',f:x=>x.maLenh||''},{t:'Loại lệnh',f:x=>LOAI_LENH_T[x.loai]||x.loai},{t:'Ngày xuất NVL',f:x=>fmtD(x.dx)},{t:'Ngày nhập kho',f:x=>fmtD(x.d)},{t:'Mã thành phẩm',f:x=>x.ma},{t:'Tên thành phẩm',f:x=>(items[x.ma]||{}).ten||''},{t:'Dòng SP',f:x=>dongOf(items[x.ma])},{t:'Số lượng',n:1,d:0,f:x=>x.sl,sum:1},{t:'SL quy đổi',n:1,d:1,f:x=>x.qd,sum:1},{t:'Tham chiếu',f:x=>x.ref},{t:'Trạng thái',raw:1,f:x=>`<span class="pill ${x.st==='ĐÃ CÓ LỆNH'?'ok':x.st==='CHƯA CÓ LỆNH'?'warn':x.st==='ĐÃ SỬA TAY'?'warn':''}">${esc(x.st)}</span>`}], rows, {h:'55vh', total:true})}`;
  const pend=k=>pl.list.filter(x=>x.kyDX===k && x.st==='CHƯA CÓ LỆNH').length;
  modal(`<h3>Đề xuất lệnh sản xuất – tháng <select id="dxM">${Array.from({length:12},(_,i)=>`${y}-${String(i+1).padStart(2,'0')}`).map(k=>`<option value="${k}" ${k===monthSel?'selected':''}>${fmtKy(k)}${pend(k)?` (${pend(k)} chưa có lệnh)`:''}</option>`).join('')}</select></h3>${body}<div style="text-align:right;margin-top:10px"><button class="btn" id="mclose">Đóng</button></div>`); { const inn=$('#modal .in'); if (inn) { inn.style.maxWidth='min(1400px,96vw)'; inn.style.width='96vw'; } }
  $('#mclose').onclick=()=>closeModal();
  $('#plCopy').onclick=()=>{ const t=pl.list.concat(pl.done||[]).filter(x=>monthSel ? x.kyDX===monthSel : inSel(x.d)).map(x=>x.key).filter(Boolean).join('\n'); try { navigator.clipboard.writeText(t); toast('Đã sao chép khóa lệnh'); } catch(e){ toast('Không sao chép được'); } };
  const ab=$('#plApply'); if (ab) ab.onclick=()=>planApplyDialog(monthSel); $('#dxM').onchange=e=>dxLenhModal(e.target.value); }
// Phân tích tồn âm + đề xuất cân đối NVL (mở từ màn hình Cân đối NVL / Cảnh báo)
function dcModal(){ const p=P(); if(!p) return toast('Chưa có dữ liệu kỳ này'); let body='';
    const d = buildAdjProposal(p);
    const mvP = (()=>{ try { return moveMonths().filter(k=>selKy.length===4 ? k.startsWith(selKy) : isRange(selKy) ? true : k===selKy); } catch(e){ return []; } })();
    const chuaXong = d.rows.filter(r=>!kyXong(adjKyOf(r))).length;
    body = (mvP.length ? `<div class="warnbox" style="border-color:#fb923c;background:#fff7ed"><b>📅 Nên chuyển ngày nhập kho trước</b> – còn phiếu nhập có thể chuyển ngày ở ${mvP.map(fmtKy).join(', ')}. Chuyển ngày xong, phần NVL còn âm mới cân đối. Nếu không chuyển ngày được thì tick dòng rồi bấm <i>Bỏ qua chuyển ngày – cân đối luôn</i>. <button class="btn s btn-o" id="dcMv" style="margin-left:8px">📅 Mở Chuyển ngày nhập kho</button></div>` : '')
    + (chuaXong ? `<div class="warnbox">${chuaXong} dòng đề xuất thuộc tháng chưa kết thúc – không áp dụng (NVL âm có thể do chưa nhập đủ phiếu mua).</div>` : '')
    + (d.rows.length ? `<div class="warnbox"><b>⚠ Có ${d.rows.length} dòng cân đối NVL chưa áp dụng</b> (tổng ${fmtQ(sum(d.rows,r=>r.deXuat))}). Kiểm tra rồi bấm <b>✔ Áp dụng</b>.</div>` : (d.analysis.length ? `<div class="warnbox">Còn ${d.analysis.length} mã tồn âm nhưng không xử lý được bằng cân đối NVL (xem nguyên nhân ở bảng 1).</div>` : `<div class="note" style="background:#dcfce7;border-color:#86efac">✔ Không có mã tồn âm – không cần cân đối.</div>`)) + `
    <div class="box"><h3>1 · Phân tích tồn cuối âm (${d.analysis.length} mã)</h3>${d.analysis.length?table([{t:'Mã hàng',f:x=>x.ma},{t:'Tên hàng',f:x=>x.ten},{t:'Nhóm hàng',f:x=>x.nhom},{t:'Tồn đầu kỳ',n:1,d:2,f:x=>x.open},{t:'Nhập trong kỳ',n:1,d:2,f:x=>x.nhap},{t:'Xuất trong kỳ',n:1,d:2,f:x=>x.xuat},{t:'Tồn cuối kỳ',n:1,d:2,f:x=>x.close},{t:'Nguyên nhân',f:x=>x.why},{t:'Hướng xử lý',f:x=>x.action}], d.analysis, {h:'35vh'}):'<div class="mut">Không có mã âm.</div>'}</div>
    <div class="box"><h3>2 · Đề xuất cân đối NVL theo lệnh (${d.rows.length} dòng · tổng ${fmtQ(sum(d.rows,r=>r.deXuat))})</h3><div class="bar">${d.rows.length?`<button class="btn p" id="adjApply" ${lockedSel()?'disabled':''}>${mvP.length?'Bỏ qua chuyển ngày – cân đối luôn':'✔ Chấp nhận các dòng đã chọn'}</button><label class="small"><input type="checkbox" id="adjAll" checked> Chọn tất cả</label>`:''}${lockedSel()?'<span class="pill bad">🔒 Kỳ đã khóa</span>':''}</div>${d.rows.length?table([{t:'Chấp nhận',raw:1,f:x=>`<input type="checkbox" data-adjok="${d.rows.indexOf(x)}" checked>`},{t:'Mã lệnh',f:x=>x.maLenh},{t:'Ngày nhập kho',f:x=>fmtD(x.ngaySX)},{t:'Mã SP',f:x=>x.maTP},{t:'Mã VT',f:x=>x.maVT},{t:'Tên vật tư',f:x=>x.ten},{t:'ĐVT',f:x=>x.dvt},{t:'Đang xuất',n:1,d:2,f:x=>x.hienXuat},{t:'SL cân đối',n:1,raw:1,f:x=>`<input class="ci n" type="text" inputmode="decimal" data-adj="${d.rows.indexOf(x)}" value="${fmtQ(x.deXuat)}" style="width:90px;text-align:right;background:var(--yel)">`},{t:'Trị giá',n:1,d:0,sum:1,f:x=>{ const P=calc().periods[kyOf(x.ngaySX)]; return Math.round((P?(P.pBQ[x.maVT]||0):0)*num(x.deXuat))||0; }},{t:'Tồn sau cân đối',n:1,d:2,f:x=>x.tonSau},{t:'Lý do',f:x=>x.lyDo}], d.rows.slice().sort((a,b)=>String(a.maLenh).localeCompare(String(b.maLenh))), {h:'40vh'}):'<div class="mut">Không có đề xuất.</div>'}</div>`;
  
  modal(`<h3>Đề xuất cân đối NVL (tồn âm) – ${fmtKy(selKy)}</h3>${body}<div style="text-align:right;margin-top:10px"><button class="btn" id="mclose">Đóng</button></div>`); { const inn=$('#modal .in'); if (inn) { inn.style.maxWidth='min(1400px,96vw)'; inn.style.width='96vw'; } }
  $('#mclose').onclick=()=>closeModal(); const M=$('#modal');
  if ($('#dcMv')) $('#dcMv').onclick=()=>mvModal(mvP[0]);
  const aa=$('#adjAll'); if (aa) aa.onchange=()=>M.querySelectorAll('input[data-adjok]').forEach(c=>c.checked=aa.checked);
  const ab=$('#adjApply'); if (ab) ab.onclick=()=>{ const d=buildAdjProposal(p); M.querySelectorAll('input[data-adj]').forEach(inp=>{ const r=d.rows[+inp.dataset.adj]; if (r) r.deXuat=num(inp.value); }); const ok=new Set([...M.querySelectorAll('input[data-adjok]:checked')].map(c=>+c.dataset.adjok)); d.rows=d.rows.filter((r,i)=>ok.has(i) && num(r.deXuat) && kyXong(adjKyOf(r))); if (!d.rows.length) return toast('Chưa chọn dòng nào để chấp nhận (dòng của tháng chưa kết thúc không áp dụng)'); confirmBox(`Chấp nhận ${d.rows.length} dòng cân đối NVL (tổng ${fmtQ(sum(d.rows,r=>r.deXuat))}) – ghi vào Cân đối NVL theo từng lệnh, sau đó vẫn sửa được?`, ()=>{ applyAdjCore(d); changed(); view='d_adjustments'; render(); toast('Đã ghi cân đối NVL.', 4000); }); }; }

// Tháng đã chạy đề xuất: lần Tính giá thành sau giữ nguyên Lệnh SX hiện có (kể cả phần sửa tay). Kỳ đề xuất = tháng của dòng bán / tháng may tồn kho (kyDX)
function proposedList(){ return Array.isArray(state.settings.daDeXuat) ? state.settings.daDeXuat : []; }
const kyDXof = o => o.kyDX || kyOf(o.ngaySX);
function isProposed(ky){ return proposedList().includes(ky) || state.orders.some(o=>(o.nguon||'').startsWith('PM') && kyDXof(o)===ky); }
function markProposed(ky){ const L=new Set(proposedList()); L.add(ky); state.settings.daDeXuat=[...L].sort(); const g=state.settings.dxSig||(state.settings.dxSig={}); g[ky]=dxSigOf(ky); }
const hashStr = s => { let h=5381; for (let i=0;i<s.length;i++) h=((h*33)^s.charCodeAt(i))>>>0; return h.toString(36); };
// Số liệu đầu vào của đề xuất lệnh SX một tháng: bán hàng, số công nhân, danh mục thành phẩm (nhóm, lô), tham số đề xuất
function dxSigOf(ky){ const prm=planPrm();
  return { ban: hashStr(state.sales.filter(r=>kyOf(r.ngay)===ky).map(r=>[r.ngay,r.ma,num(r.sl)].join('|')).sort().join(';')),
    cn: String(num((state.costs[ky]||{}).soCN)),
    dm: hashStr(state.items.filter(i=>isFinal(i)).map(i=>[i.ma,i.nhom,num(i.lo)].join('|')).sort().join(';')),
    prm: hashStr(JSON.stringify([prm.nangSuat,prm.hieuSuat,prm.loMax,prm.tyLeMay,prm.canDoi])) }; }
const DXSIG_T = {ban:'Bán hàng', cn:'Số công nhân', dm:'Danh mục thành phẩm (nhóm / lô cắt)', prm:'Tham số đề xuất'};
// Đề xuất lại từ đầu: xóa TOÀN BỘ lệnh sản xuất (đề xuất, sửa tay, nhập tay, nhập Excel) và cân đối NVL từ tháng đó trở về sau, rồi đề xuất lại
const resetHit = (o, ky) => kyDXof(o)>=ky || kyOf(o.ngaySX)>=ky;
function resetMonths(ky){ const s=new Set([ky]); state.orders.forEach(o=>{ if (resetHit(o,ky)) { s.add(kyDXof(o)); } }); state.adjustments.forEach(a=>{ const k=kyOf(a.ngaySX); if (k>ky) s.add(k); }); state.sales.forEach(r=>{ const k=kyOf(r.ngay); if (k>ky) s.add(k); }); proposedList().forEach(k=>{ if (k>ky) s.add(k); }); Object.keys(state.costs||{}).forEach(k=>{ if (k>ky && num((state.costs[k]||{}).soCN)>0) s.add(k); }); return [...s].filter(k=>k && k>=ky).sort(); }
function resetInfo(ky){ const ms=resetMonths(ky); const dels=state.orders.filter(o=>resetHit(o,ky)); const lk=new Set(ms.filter(k=>isLocked(k))); dels.forEach(o=>{ [kyOf(o.ngayXuatNVL), kyOf(o.ngaySX)].forEach(k=>{ if (k && isLocked(k)) lk.add(k); }); }); return {months:ms, ords:dels.length, adj:state.adjustments.filter(a=>kyOf(a.ngaySX)>=ky).length, locked:[...lk].sort()}; }
function resetProposal(ky){ const o0=state.orders.length, a0=state.adjustments.length; state.orders=state.orders.filter(o=>!resetHit(o,ky)); state.adjustments=state.adjustments.filter(a=>!(kyOf(a.ngaySX)>=ky)); state.settings.daDeXuat=proposedList().filter(k=>k<ky); calcCache=null; return {ords:o0-state.orders.length, adj:a0-state.adjustments.length}; }
// Chuyển một lần sang quy tắc lô cắt mới (DDH đúng SL đơn; SX theo nhu cầu bán, mỗi mã 1 lần cắt 100): đề xuất lại các tháng đã đề xuất từ đầu năm.
// Chỉ chạy khi mọi lệnh của năm đều do phần mềm đề xuất (chưa sửa / nhập tay) và chưa khóa kỳ nào – nếu không thì để người dùng tự làm bằng ▶ Tính giá thành → Đề xuất lại từ đầu.
function migrateLoCat(){ if (state.settings.loCat===2 || state.settings.loCat==='manual') return null; /* 2 = quy tắc 11/2026: SX cắt theo nhu cầu bán, DDH lùi ngày cắt theo năng lực */ const y=workYear(); const ms=proposedList().filter(k=>k.startsWith(y)); const ords=state.orders.filter(o=>kyDXof(o).startsWith(y) || kyOf(o.ngaySX).startsWith(y));
  state.settings.loCat=2; if (!ms.length || !ords.length) return null;
  const safe = ords.every(o=>o.nguon==='PM') && !state.adjustments.some(a=>kyOf(a.ngaySX).startsWith(y)) && !ms.some(k=>isLocked(k)) && !ords.some(o=>isLocked(kyOf(o.ngayXuatNVL||o.ngaySX)));
  if (!safe) { state.settings.loCat='manual'; return {skip:true}; }
  const n0=ords.length; resetProposal(ms[0]); calcCache=null; calc(); const pl=buildPlan(y); const r=applyPlanCore(pl, ms); calcCache=null; calcDirty=true; return {xoa:n0, moi:r.nNew, thang:ms}; }

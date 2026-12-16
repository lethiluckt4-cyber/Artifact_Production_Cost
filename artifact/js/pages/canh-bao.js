/* Màn hình Cảnh báo & kiểm tra */
'use strict';
// Chỉ tiêu đánh giá rủi ro theo tháng : [nhóm, tên, chiều, khóa ngưỡng, hàm tính(P, k), định dạng, không ngưỡng]
function kpiList(){ const c=calc(); const items=itemMap(); const y=workYear(); const pcM=purchaseChecks(), pcB=salesChecks(c);
  const per = k => c.periods[k]; const mOf = k => +k.slice(5,7); const kAt = (k, d) => { let x=k; for (let i=0;i<d;i++) x=prevKy(x); return x; };
  const isNVLv = it => it && [N_VAI,'Phụ liệu','Nhãn mác – bao bì','Bán thành phẩm','Khác'].includes(NB(it.nhom));
  const gtY = {}; Object.values(c.periods).filter(P=>P.ky.startsWith(y)).forEach(P=>P.orders.forEach(o=>{ const g=gtY[o.maTP]||(gtY[o.maTP]={tt:0,sl:0}); g.tt+=o.c154; g.sl+=o.slTH; }));
  const fP = d => v => fmtP(v), fN = d => v => fmtN(v, d||0);
  const laNVL = it => !!it && /^NVL|Bao bì|Phụ liệu|thay thế/i.test(it.nhom||''); const laBTP = it => !!it && /^BTP/.test(it.nhom||''); const laMD = it => !!it && NB(it.nhom)===N_MD;
  const slMD = P => sum(P.orders.filter(o=>laMD(items[o.maTP])), o=>o.slTH); const dien = P => num((P.cost||{}).dien);
  let lechKy={}; try { hkdTheoLanTra().rows.forEach(x=>{ if (Math.abs(x.lech)>=1) { const k=kyOf(x.t.ngay); lechKy[k]=(lechKy[k]||0)+1; } }); } catch(e){ lechKy={}; }
  return [
    ['A. Sản lượng & tồn kho thành phẩm','Tỷ lệ SL thành phẩm nhập kho / SL bán (đôi)','≥','nkBan', P=>{ const b=sum(P.sales.filter(s=>isFinal(items[s.ma])),s=>s.sl); return b?P.slNK/b:null; }, fP()],
    ['A. Sản lượng & tồn kho thành phẩm','Số lần bán khi tồn thành phẩm âm (bán trước khi có hàng nhập kho)','≥','amBan', P=>P.sales.filter(s=>isFinal(items[s.ma]) && s.tonNgay<-1e-9).length, fN()],
    ['A. Sản lượng & tồn kho thành phẩm','Số ngày tồn kho thành phẩm dép, giày, đế (tồn cuối ÷ bán BQ ngày 3 tháng)','≥','ngayTonTP', (P,k)=>{ const ton=sum(P.nxt.filter(x=>isFinal(items[x.ma])), x=>x.closeSL); const ks=[0,1,2].map(d=>kAt(k,d)).filter(z=>z.startsWith(y)); const ban=sum(ks, z=>{ const Q=per(z); return Q?sum(Q.sales.filter(s=>isFinal(items[s.ma])), s=>s.sl):0; }); const nd=sum(ks, z=>daysInMonth(z)); return ban ? ton/(ban/nd) : (ton>0?999:0); }, fN(1)],
    ['A. Sản lượng & tồn kho thành phẩm','Bán thành phẩm ứ đọng: giá trị tồn BTP cuối tháng ÷ giá vốn hàng bán trong tháng (số tháng)','≥','btpTon', P=>{ const ton=sum(P.nxt.filter(x=>laBTP(items[x.ma])), x=>x.closeTT); const gv=P.doanhSo-P.lai; return gv>0 ? ton/gv : (ton>0?99:0); }, fN(1)],
    ['B. Nhân công, điện & khuôn','CP nhân công 622 / đôi thành phẩm nhập kho – thấp (đ)','≤','ncThap', P=>{ const v=costSum(P.cost,'622'); return (P.slNK>0 && v>0) ? v/P.slNK : null; }, fN()],
    ['B. Nhân công, điện & khuôn','CP nhân công 622 / đôi thành phẩm nhập kho – cao (đ)','≥','ncCao', P=>{ const v=costSum(P.cost,'622'); return (P.slNK>0 && v>0) ? v/P.slNK : null; }, fN()],
    ['B. Nhân công, điện & khuôn','Tiền điện / đôi mặt đế đổ trong tháng – thấp (đ): sản lượng đổ đế cao hơn mức điện cho phép','≤','dienThap', P=>{ const q=slMD(P), v=dien(P); return (q>0 && v>0) ? v/q : null; }, fN()],
    ['B. Nhân công, điện & khuôn','Tiền điện / đôi mặt đế đổ trong tháng – cao (đ): điện nhiều mà đổ đế ít','≥','dienCao', P=>{ const q=slMD(P), v=dien(P); return (q>0 && v>0) ? v/q : null; }, fN()],
    ['B. Nhân công, điện & khuôn','CP 622 + 627 chưa phân bổ được (đ)','≥','chuaPB', P=>Math.round(Math.abs(P.unalloc622||0)+Math.abs(P.unalloc627||0)), fN()],
    ['C. Nguyên vật liệu & gia công HKD','Tỷ lệ NVL thiếu (phải cân đối) / nhu cầu theo định mức','≥','nvlThieu', P=>P.dmTT ? P.thieuTT/P.dmTT : null, fP()],
    ['C. Nguyên vật liệu & gia công HKD','Số tháng tồn kho NVL (giá trị tồn cuối ÷ xuất sản xuất BQ 3 tháng)','≥','thangTonNVL', (P,k)=>{ const ton=sum(P.nxt.filter(x=>laNVL(items[x.ma])), x=>x.closeTT); const m=mOf(k); const ks=[0,1,2].map(d=>kAt(k,d)).filter(z=>z.startsWith(y)); const xs=sum(ks, z=>{ const Q=per(z); return Q?sum(Q.lines.filter(l=>laNVL(items[l.maVT])),l=>l.tt):0; }); return xs ? ton/(xs/Math.min(3,m)) : (ton>0?99:0); }, fN(1)],
    ['C. Nguyên vật liệu & gia công HKD','Số dòng mua lệch đơn giá','≥','muaLech', (P,k)=>state.purchases.filter(r=>kyOf(r.ngayNhap)===k && (pcM[r._id]||{}).lvl).length, fN()],
    ['C. Nguyên vật liệu & gia công HKD','Phí gia công HKD / doanh thu','≥','gcDT', P=>P.doanhSo ? sum(P.gcRows||[], g=>g.tt)/P.doanhSo : null, fP()],
    ['C. Nguyên vật liệu & gia công HKD','Số khoản trả HKD lệch tiền so với lệnh gia công','≥','hkdLech', (P,k)=>lechKy[k]||0, fN()],
    ['D. Giá thành & lãi gộp','Tỷ lệ giá vốn / doanh thu – thấp (giá thành có thể thiếu chi phí)','≤','gvThap', P=>P.doanhSo?(P.doanhSo-P.lai)/P.doanhSo:null, fP()],
    ['D. Giá thành & lãi gộp','Tỷ lệ giá vốn / doanh thu – cao','≥','gvCao', P=>P.doanhSo?(P.doanhSo-P.lai)/P.doanhSo:null, fP()],
    ['D. Giá thành & lãi gộp','Số dòng bán dưới giá vốn','≥','duoiGV', P=>P.sales.filter(s=>s.gb&&s.gb<s.gv).length, fN()],
    ['D. Giá thành & lãi gộp','Số dòng bán lệch đơn giá','≥','banLech', (P,k)=>state.sales.filter(r=>kyOf(r.ngay)===k && (pcB[r._id]||{}).lvl).length, fN()],
    ['D. Giá thành & lãi gộp','Số lệnh sản xuất có giá thành bằng 0 (thiếu hóa đơn NVL / tồn đầu)','≥','gt0', P=>P.orders.filter(o=>o.slTH>0 && !(o.c154>0)).length, fN()],
    ['D. Giá thành & lãi gộp','Tỷ trọng nhân công (622) trong chi phí sản xuất','≤','tt622', P=>P.sum154?P.sum622/P.sum154:null, fP()],
    ['D. Giá thành & lãi gộp',`Số mã có giá thành tháng lệch BQ năm vượt ±${fmtP(kpiNg().gtLechTL[0])}`,'≥','gtLech', P=>{ const tl=kpiNg().gtLechTL[0]; const g={}; P.orders.forEach(o=>{ const x=g[o.maTP]||(g[o.maTP]={tt:0,sl:0}); x.tt+=o.c154; x.sl+=o.slTH; }); return Object.entries(g).filter(([ma,x])=>{ const a=gtY[ma]; if (!a||!a.sl||!x.sl) return false; const avg=a.tt/a.sl; return avg && Math.abs((x.tt/x.sl)/avg-1)>tl; }).length; }, fN()],
    ['E. Kiểm tra dữ liệu','Số mã hàng âm kho cuối tháng','≥','amCuoi', P=>P.nxt.filter(x=>x.closeSL<-1e-9).length, fN()],
    ['E. Kiểm tra dữ liệu','Số dòng xuất NVL làm âm kho sau xuất','≥','xuatAm', P=>P.lines.filter(l=>l.tonSau<-1e-6).length, fN()],
    ['E. Kiểm tra dữ liệu','Tháng có sản xuất nhưng chưa nhập CP nhân công 622 (1 = chưa nhập)','≥','chua622', P=>(P.orders.length && !costSum(P.cost,'622'))?1:0, v=>v?'Chưa nhập':'–'],
    ['E. Kiểm tra dữ liệu','Tháng có đổ mặt đế nhưng chưa nhập tiền điện (1 = chưa nhập)','≥','chuaDien', P=>(slMD(P)>0 && !dien(P))?1:0, v=>v?'Chưa nhập':'–'],
  ]; }
function kpiLevel(dir, v, lo, hi){ if (v==null) return ''; if (dir==='≤') return v<=hi ? 'R' : (v<=lo ? 'Y' : ''); return v>=hi ? 'R' : (v>=lo ? 'Y' : ''); }
// ---- Cảnh báo ----
// Sai sót do thao tác: nhập liệu & quy trình Tính giá thành (mỗi mục: t, n, lvl R/Y, list chi tiết, fix cách xử lý, go màn hình)
function opChecks(o){ const {c, p, items, y} = o; const out=[]; const add=(t, list, lvl, fix, go, goT)=>out.push({t, n:list.length, lvl, list, fix, go, goT});
  const sel = selKy; const endK = isRange(sel) ? rangeOf(sel).to.slice(0,7) : (sel.length===4 ? `${sel}-12` : sel);
  const ks = c.list.filter(k=>selKyHas(k));
  const isVaiIt = it => !!it && (NBit(it)===N_VAI || isGCBTP(it));
  const okD = d => /^\d{4}-\d{2}-\d{2}$/.test(d) && !isNaN(new Date(d+'T00:00:00Z').getTime()) && new Date(d+'T00:00:00Z').toISOString().slice(0,10)===d;
  const TN = ma => (items[ma]||{}).ten || '';
  // A. Quy trình Tính giá thành
  const chua = monthsWithData(y).filter(k=>k<=endK && !isProposed(k) && !isLocked(k));
  add('Tháng có phát sinh nhưng chưa bấm ▶ Tính giá thành', chua.map(k=>`Tháng ${fmtKy(k)}`), 'Y', 'Vào Giá thành, bấm ▶ Tính giá thành lần lượt từng tháng, bắt đầu từ tháng sớm nhất.', 'giathanh', 'Giá thành');
  const sg = state.settings.dxSig || (state.settings.dxSig = {}); const cu=[];
  proposedList().filter(k=>k.startsWith(y) && k<=endK && !isLocked(k)).forEach(k=>{ const now=dxSigOf(k); if (!sg[k]) { sg[k]=now; return; } const d=Object.keys(DXSIG_T).filter(f=>sg[k][f]!==now[f]); if (d.length) cu.push(`Tháng ${fmtKy(k)}: đã sửa ${d.map(f=>DXSIG_T[f]).join(', ')}`); });
  add('Sửa số liệu sau khi đã Tính giá thành – lệnh SX đề xuất chưa theo số liệu mới', cu, 'R', '▶ Tính giá thành → chọn tháng sớm nhất bị sửa → tick "Đề xuất lại từ đầu" (lệnh nhập tay, cân đối NVL từ tháng đó sẽ bị xóa – nhập lại sau khi đề xuất).', 'giathanh', 'Giá thành');
  const L=(state.settings.locked||[]).filter(k=>/^\d{4}-\d{2}$/.test(k) && k.startsWith(y)).sort();
  const gap = L.length ? monthsWithData(y).filter(k=>k<L[L.length-1] && !isLocked(k)) : [];
  add('Khóa kỳ không liên tục (tháng sau đã khóa, tháng trước chưa khóa)', gap.map(k=>`Tháng ${fmtKy(k)} chưa khóa`), 'Y', 'Kiểm tra lại số liệu các tháng chưa khóa rồi khóa theo thứ tự tháng.', 'd_orders', 'Lệnh sản xuất');
  if (p && !p.isRange && sel.length===7) { let d={rows:[]}; try { d=buildAdjProposal(p); } catch(e){} const by={}; d.rows.forEach(r=>{ const x=by[r.maVT]||(by[r.maVT]={n:0, sl:0}); x.n++; x.sl+=num(r.deXuat); });
    add('Đề xuất cân đối NVL chưa xem xét / chưa áp dụng', Object.entries(by).map(([ma,x])=>`${ma} ${TN(ma)}: ${fmtQ(x.sl)} · ${x.n} dòng`), 'Y', 'Cân đối NVL → ⚙ Cân đối theo đề xuất → chọn dòng chấp nhận → ▶ Tính giá thành lại. Phụ liệu được phép âm – không bắt buộc áp dụng.', 'd_adjustments', 'Cân đối NVL'); }
  // B. Lịch sản xuất & tồn kho
  const tre=[]; ks.forEach(k=>(c.periods[k].orders||[]).filter(o=>o.tre).forEach(o=>tre.push(`${o.maLenh} · ${o.maTP}: cần hàng ${fmtD(o.ngaySX)}, may xong ${fmtD(o.ngayHT)}`)));
  add('Lệnh sản xuất may xong sau ngày cần hàng (trễ ngày giao)', tre, 'R', 'Tăng số công nhân tháng đó (Chi phí 622/627) hoặc lùi ngày xuất NVL sớm hơn ở Lệnh sản xuất, rồi ▶ Tính giá thành lại.', 'd_orders', 'Lệnh sản xuất');
  const tp=(()=>{ if (!c.list.length) return []; const bal={}; const op=(c.periods[c.list[0]]||{}).open||{}; for (const ma in op) if (isFinal(items[ma])) bal[ma]=num(op[ma].sl);
    const inC = d => d && c.periods[kyOf(d)]; const ev=[];
    state.purchases.forEach(r=>{ if (isFinal(items[r.ma]) && inC(r.ngayNhap)) ev.push({d:r.ngayNhap, ma:r.ma, q:num(r.sl), io:1}); });
    (c.rcvAll||[]).forEach(r=>{ if (isFinal(items[r.ma])) ev.push({d:r.d, ma:r.ma, q:num(r.sl), io:1}); });
    c.list.forEach(k=>{ const Pk=c.periods[k]; Pk.gcNhan.forEach(x=>{ if (isFinal(items[x.ma])) ev.push({d:x.ngay, ma:x.ma, q:x.sl, io:1}); }); Pk.issues.forEach(x=>{ if (isFinal(items[x.ma])) ev.push({d:x.r.ngay, ma:x.ma, q:x.sl, io:-1}); }); });
    { const net={}; state.sales.forEach(r=>{ if (isFinal(items[r.ma]) && inC(r.ngay)) { const k=r.ngay+'|'+r.ma; net[k]=(net[k]||0)+num(r.sl); } });   /* bán và hàng trả lại trong cùng ngày tính theo số thuần của ngày */
      Object.entries(net).forEach(([k,q])=>{ const i=k.indexOf('|'); ev.push({d:k.slice(0,i), ma:k.slice(i+1), q, io:-1, ban:1}); }); }
    ev.sort((a,b)=>a.d.localeCompare(b.d) || b.io-a.io); const g={};
    ev.forEach(e=>{ bal[e.ma]=(bal[e.ma]||0)+e.io*e.q; if (e.io<0 && bal[e.ma]<-1e-6 && selHas(e.d)) { const x=g[e.ma]||(g[e.ma]={ma:e.ma, n:0, from:e.d, max:0}); x.n++; x.max=Math.max(x.max, -bal[e.ma]); } });
    return Object.values(g).sort((a,b)=>a.from.localeCompare(b.from)); })();
  add('Bán thành phẩm khi tồn kho chưa đủ (bán trước khi may xong / nhập kho)', tp.map(x=>`${x.ma} ${TN(x.ma)}: từ ${fmtD(x.from)}, ${x.n} lần xuất, thiếu nhiều nhất ${fmtQ(x.max)}`), 'R', 'Kiểm tra ngày bán / số lượng bán; nếu đúng thì thêm lệnh SX (hoặc ▶ Tính giá thành → Đề xuất lại từ tháng đó).', 'd_sales', 'Bán hàng');
  const vai=[]; ks.forEach(k=>(c.periods[k].nxt||[]).forEach(x=>{ if (isVaiIt(items[x.ma]) && x.closeSL<-1e-6) vai.push(`${x.ma} ${TN(x.ma)}: tồn cuối ${fmtKy(k)} = ${fmtQ(x.closeSL)}`); }));
  if (num(planPrm().canDoi)) add('Vải / vải in bị âm kho (không được phép)', vai, 'R', 'Kiểm tra HĐ mua vải (ngày nhập kho); Cân đối NVL tự động phải để "Chỉ vải" (Đề xuất sản xuất).', 'nxt', 'Nhập – Xuất – Tồn');
  const ords = state.orders.filter(o=>selHas(o.ngayXuatNVL||o.ngaySX));
  add('Lệnh SX có ngày nhập kho trước ngày xuất NVL', ords.filter(o=>o.ngayXuatNVL && o.ngaySX && o.ngaySX<o.ngayXuatNVL).map(o=>`${o.maLenh} · ${o.maTP}: xuất NVL ${fmtD(o.ngayXuatNVL)}, nhập kho ${fmtD(o.ngaySX)}`), 'R', 'Sửa lại ngày ở Lệnh sản xuất.', 'd_orders', 'Lệnh sản xuất');
  const ic = itemCalc(y);
  /* bỏ kiểm tra bội số lô cắt: lệnh nay lập theo khoản trả HKD và theo nhu cầu bán từng ngày */
  // C. Nhập liệu
  add('Dòng nhập liệu chưa đầy đủ thông tin bắt buộc', o.incomplete.map(x=>`${x.t}: ${x.n} dòng (tô đỏ trong bảng)`), 'R', 'Mở màn hình tương ứng, bổ sung các ô tô đỏ.', o.incomplete.length?'d_'+o.incomplete[0].e:'', o.incomplete.length?o.incomplete[0].t:'');
  add('Mã phát sinh nhưng chưa có trong danh mục', Object.entries(o.missing).map(([k,v])=>`${k} – ${[...v].join(', ')}`), 'R', 'Thêm mã tại Danh mục hàng (mã, tên, nhóm, ĐVT, kho) hoặc sửa mã nhập sai.', 'd_items', 'Danh mục hàng');
  add('Thành phẩm chưa chọn nhóm Thành phẩm hoàn thiện', o.noDong.map(i=>`${i.ma} – ${i.ten}`), 'Y', 'Chọn nhóm ở Danh mục hàng (đang tạm tính như Thành phẩm hoàn thiện).', 'd_items', 'Danh mục hàng');
  const badD=[]; const chkD=(arr, flds, nm)=>arr.forEach(r=>flds.forEach(([f,t])=>{ const v=r[f]; if (v && !okD(v)) badD.push(`${nm} – ${t}: "${v}"${r.ma||r.maTP?` (${r.ma||r.maTP})`:''}`); }));
  chkD(state.sales, [['ngay','Ngày hóa đơn']], 'Bán hàng'); chkD(state.purchases, [['ngayNhap','Ngày nhập kho'],['ngayMua','Ngày hóa đơn']], 'Mua hàng'); chkD(state.orders, [['ngayXuatNVL','Ngày xuất NVL'],['ngaySX','Ngày nhập kho']], 'Lệnh SX'); chkD(state.issues, [['ngay','Ngày']], 'Xuất dùng chung'); chkD(state.gc, [['ngayGui','Ngày gửi'],['ngayNhan','Ngày nhận']], 'Gia công ngoài'); chkD(state.adjustments, [['ngaySX','Ngày']], 'Cân đối NVL');
  add('Ngày sai định dạng – dòng không được tính vào tháng nào', badD, 'R', 'Nhập lại ngày dạng dd/mm/yyyy.', '', '');
  const sl=[]; state.purchases.filter(r=>selHas(r.ngayNhap)).forEach(r=>{ const q=num(r.sl), t=num(r.tt); if (q<0||t<0) sl.push(`Mua ${fmtD(r.ngayNhap)} HĐ ${r.hoaDon||''} · ${r.ma}: số âm (SL ${fmtQ(q)}, tiền ${fmtN(t)})`); else if (q>0 && !t && !isDV(items[r.ma])) sl.push(`Mua ${fmtD(r.ngayNhap)} HĐ ${r.hoaDon||''} · ${r.ma}: có SL nhưng thành tiền = 0`); else if (!q && t) sl.push(`Mua ${fmtD(r.ngayNhap)} HĐ ${r.hoaDon||''} · ${r.ma}: có tiền nhưng SL = 0`); });
  state.sales.filter(r=>selHas(r.ngay)).forEach(r=>{ const q=num(r.sl), t=num(r.doanhSo); if ((q<0&&t>0)||(q>0&&t<0)) sl.push(`${q<0?'Trả lại':'Bán'} ${fmtD(r.ngay)} · ${r.ma}: số lượng và giá trị lệch dấu (SL ${fmtQ(q)}, giá trị ${fmtN(t)})`); else if (q>0 && !t) sl.push(`Bán ${fmtD(r.ngay)} HĐ ${r.hoaDon||''} · ${r.ma}: có SL nhưng doanh số = 0`); });
  add('Số lượng / thành tiền mua – bán bất thường (âm, hoặc có SL mà tiền = 0)', sl, 'Y', 'Kiểm tra lại dòng mua / bán (hàng trả lại nhập số dương ở chứng từ phù hợp).', 'd_purchases', 'Mua hàng');
  const vat = state.purchases.filter(r=>selHas(r.ngayNhap) && r.thueSuat!=='' && r.thueSuat!=null && r.thueGTGT!=='' && r.thueGTGT!=null && Math.abs(num(r.thueGTGT)-Math.round(num(r.tt)*num(r.thueSuat)))>1).map(r=>`${fmtD(r.ngayNhap)} HĐ ${r.hoaDon||''} · ${r.ma}: thuế ${fmtN(num(r.thueGTGT))} ≠ ${fmtN(num(r.tt))} × ${fmtP(num(r.thueSuat))} = ${fmtN(Math.round(num(r.tt)*num(r.thueSuat)))}`);
  add('Tiền thuế GTGT lệch thành tiền × thuế suất', vat, 'Y', 'Đối chiếu với hóa đơn; nếu sai thì xóa ô tiền thuế để tự tính lại.', 'd_purchases', 'Mua hàng');
  const opR = (state.opening && state.opening.rows) || {}; const dk=[];
  Object.entries(opR).forEach(([ma,v])=>{ const q=num(v.sl), t=num(v.tt); if (q<0||t<0) dk.push(`${ma} ${TN(ma)}: số âm (SL ${fmtQ(q)}, giá trị ${fmtN(t)})`); else if (q && !t) dk.push(`${ma} ${TN(ma)}: có SL nhưng giá trị = 0`); else if (!q && t) dk.push(`${ma} ${TN(ma)}: có giá trị nhưng SL = 0`); });
  add('Số dư đầu kỳ bất thường (âm, hoặc có SL mà không có giá trị)', dk, 'Y', 'Sửa ở Số dư NXT đầu kỳ.', 'd_opening', 'Số dư NXT đầu kỳ');
  const bomCua={}; state.bom.forEach(b=>(bomCua[b.maTP]=bomCua[b.maTP]||[]).push(b.maNVL)); const coVai=(ma, sau)=>sau<12 && (bomCua[ma]||[]).some(v=>isVaiIt(items[v]) || coVai(v, sau+1));   // dò qua mọi khâu: thành phẩm → dép đã may → đã dán → quai → vải
  const tpBom = Object.keys(bomCua).filter(ma=>isFinal(items[ma]) && !coVai(ma, 0));
  add('Thành phẩm chưa có vải / da trong định mức của khâu quai', tpBom.map(ma=>`${ma} ${TN(ma)}`), 'Y', 'Bổ sung vải / da vào định mức mã quai (QU_) của thành phẩm.', 'd_bom', 'Định mức');
  add('Mã lệnh SX bị trùng / điều chỉnh TP nhập sai dòng', [...o.dupLenh.map(([k,v])=>`${k} – ${v} dòng`), ...o.adjTP.map(x=>`${x.maLenh} (${x.maTP}): chỉ nhập +/- ở dòng thành phẩm`)], 'R', 'Sửa ở Lệnh sản xuất.', 'd_orders', 'Lệnh sản xuất');
  return out; }
const cbTabs = t => `<div class="tabs"><button data-cbt="kq" class="${t==='kq'?'act':''}">Cảnh báo rủi ro</button><button data-cbt="kt" class="${t==='kt'?'act':''}">Kiểm tra số liệu</button><button data-cbt="ng" class="${t==='ng'?'act':''}">Ngưỡng cảnh báo</button></div>`;
const bindCbTabs = m => m.querySelectorAll('[data-cbt]').forEach(b=>b.onclick=()=>guardEdit(()=>{ m.dataset.cbt=b.dataset.cbt; render(); }));
/* Dữ liệu kiểm tra dùng chung cho Cảnh báo & kiểm tra và Luồng xử lý */
function cbData(){
  const y=workYear();
  const c=calc(); const p=P();
  const items=itemMap(); const missing = {};
  const chk=(ma,src)=>{ if(ma && !items[ma]) (missing[ma]=missing[ma]||new Set()).add(src); };
  state.purchases.forEach(r=>chk(r.ma,'Mua hàng')); state.sales.forEach(r=>chk(r.ma,'Bán hàng')); state.bom.forEach(b=>{chk(b.maTP,'Định mức (TP)');chk(b.maNVL,'Định mức (NVL)');}); state.orders.forEach(o=>chk(o.maTP,'Lệnh SX')); state.adjustments.forEach(a=>{chk(a.maVT,'Cân đối NVL');chk(a.maTP,'Cân đối NVL');}); state.issues.forEach(i=>chk(i.maVT,'Xuất dùng chung'));
  const noBom = state.orders.map(o=>o.maTP+'|'+(o.loaiDM||'DM')).filter((v,i,a)=>a.indexOf(v)===i).filter(k=>{const [tp,l]=k.split('|'); return !bomFor(tp,l).length;});
  const badBom = state.bom.filter(b=>!b.maNVL || !num(b.slNVL) || !num(b.slTP));
  const soldNoBom = [...new Set(state.sales.map(s=>s.ma))].filter(ma=>isFinal(items[ma]) && !state.bom.some(b=>b.maTP===ma));
  const dupLenh = Object.entries(state.orders.reduce((a,o)=>{a[o.maLenh]=(a[o.maLenh]||0)+1;return a;},{})).filter(([k,v])=>v>1);
  const adjTP = state.orders.filter(o=>num(o.dieuChinhTP) && !isFinal(items[o.maTP]));
  const am = p ? p.nxt.filter(x=>x.closeSL<-1e-9) : [];
  const noPrice = p ? p.lines.filter(l=>l.tong>0 && !l.dg && l.tonTruoc>1e-9).map(l=>l.maVT).filter((v,i,a)=>a.indexOf(v)===i) : [];
  const pcM=purchaseChecks(), pcB=salesChecks(c); const itm=itemMap();
  const pwRows=[...state.purchases.filter(r=>selHas(r.ngayNhap) && (pcM[r._id]||{}).lvl).map(r=>({...pcM[r._id], loai:'Mua', ngay:r.ngayNhap, hd:r.hoaDon, ma:r.ma, dg:num(r.donGia)||(num(r.sl)?num(r.tt)/num(r.sl):0), go:'d_purchases'})),
    ...state.sales.filter(r=>selHas(r.ngay) && (pcB[r._id]||{}).lvl).map(r=>({...pcB[r._id], loai:'Bán', ngay:r.ngay, hd:r.hoaDon, ma:r.ma, dg:num(r.sl)?num(r.doanhSo)/num(r.sl):0, go:'d_sales'}))]
    .sort((a,b)=>(a.lvl===b.lvl?0:a.lvl==='R'?-1:1) || a.loai.localeCompare(b.loai) || (a.ngay||'').localeCompare(b.ngay||''));
  const prio = p ? p.nxt.filter(x=>x.closeSL<-1e-9 || x.risk==='RỦI RO CAO' || (x.status && x.status.includes('cần mua'))) : [];
  const badOrd = (p ? p.orders : []).filter(o=>o.status!=='Đủ').sort((a,b)=>(a.ngaySX+a.maLenh).localeCompare(b.ngaySX+b.maLenh)); const cw = c.warnings.filter(w=>w.loai!=='Lệnh SX');
  const incomplete = Object.entries(GRID).filter(([e,g])=>g.req && state[e]).map(([e,g])=>{ const n=state[e].filter(r=>!r._new && (g.noKy || !g.kyf || selHas(r[g.kyf])) && g.req.some(k=>{ const c=g.cols.find(c=>c.k===k); return c && c.n ? !num(r[k]) : !r[k]; })).length; return n ? {e, t:(NAV.find(x=>x.id==='d_'+e)||{}).t || g.t, n} : null; }).filter(Boolean);
  const noDong = state.items.filter(i=>String(i.nhom||'').trim()==='Thành phẩm');
  const dupS = (()=>{ const m0={}; state.sales.filter(r=>selHas(r.ngay)).forEach(r=>{ const k=[r.ngay,r.hoaDon,r.ma,num(r.sl),num(r.doanhSo)].join('|'); (m0[k]=m0[k]||[]).push(r); }); return Object.values(m0).filter(a=>a.length>1); })();
  const thieuBy = (()=>{ const g={}; (p?p.lines:[]).filter(l=>l.thieuSL>1e-9).forEach(l=>{ const x=g[l.maVT]||(g[l.maVT]={ma:l.maVT, n:0, sl:0, tt:0, from:l.ngayXuatNVL, to:l.ngayXuatNVL}); x.n++; x.sl+=l.thieuSL; x.tt+=l.thieuTT; if (l.ngayXuatNVL<x.from) x.from=l.ngayXuatNVL; if (l.ngayXuatNVL>x.to) x.to=l.ngayXuatNVL; }); return Object.values(g).sort((a,b)=>b.tt-a.tt); })();
  const ops = opChecks({c, p, items, y, incomplete, missing, dupLenh, adjTP, dupS, noDong});
  const opFail = ops.filter(x=>x.n);
  return {c,p,items,missing,noBom,badBom,soldNoBom,dupLenh,adjTP,am,noPrice,pcM,pcB,itm,pwRows,prio,badOrd,incomplete,noDong,dupS,thieuBy,ops,opFail,cw,y};
}
function vCanhBao(m){
  const {c,p,items,missing,noBom,badBom,soldNoBom,dupLenh,adjTP,am,noPrice,pcM,pcB,itm,pwRows,prio,badOrd,incomplete,noDong,dupS,thieuBy,ops,opFail,cw} = cbData();
  const sec=(t,ok,body)=>`<div class="box"><h3>${t} <span class="pill ${ok?'ok':'bad'}">${ok?'Đạt':'Cần xử lý'}</span></h3>${body}</div>`;
  // Chỉ tiêu theo tháng (sheet Canh bao)
  const y=workYear(); const kys=Array.from({length:12},(_,i)=>`${y}-${String(i+1).padStart(2,'0')}`).filter(k=>c.periods[k]); const KPI=kpiList(); const NG=kpiNg();
  const cell = (dir, fm, v, lo, hi, noThr) => { if (v==null) return '<td class="n mut">–</td>'; const l = noThr ? (v?'Y':'') : kpiLevel(dir, v, lo, hi); const cls = l==='R' ? 'background:#fee2e2;color:#991b1b;font-weight:600' : (l==='Y' ? 'background:#fef3c7;color:#92400e' : ''); return `<td class="n" style="${cls}">${fm(v)}</td>`; };
  let lastG=''; const kpiTbl = kys.length ? `<div class="tw" style="max-height:none"><table><thead><tr><th>Chỉ tiêu</th><th>Chiều</th><th class="n">Cảnh báo</th><th class="n">Rủi ro cao</th>${kys.map(k=>`<th class="n">T${+k.slice(5)}</th>`).join('')}<th class="n">Số tháng cảnh báo</th><th class="n">Số tháng rủi ro cao</th></tr></thead><tbody>${KPI.map(([g,t,dir,key,f,fm,noThr])=>{ const [lo,hi]=key?NG[key]:[0,0]; const vs=kys.map(k=>f(c.periods[k],k)); const nY=vs.filter(v=>!noThr && kpiLevel(dir,v,lo,hi)==='Y').length, nR=vs.filter(v=>!noThr && kpiLevel(dir,v,lo,hi)==='R').length; const gh = g!==lastG ? `<tr><td colspan="${kys.length+6}" style="background:#eef4ff;font-weight:600">${esc(g)}</td></tr>` : ''; lastG=g; return gh+`<tr><td style="white-space:normal;min-width:280px">${t}</td><td>${dir}</td><td class="n">${noThr?'':fm(lo)}</td><td class="n">${noThr?'':fm(hi)}</td>${vs.map(v=>cell(dir, fm, v, lo, hi, noThr)).join('')}<td class="n">${noThr?'':nY}</td><td class="n ${nR?'neg':''}">${noThr?'':nR}</td></tr>`; }).join('')}</tbody></table></div>` : '<div class="mut">Chưa có dữ liệu năm.</div>';
  const cbt = m.dataset.cbt==='kt' ? 'kt' : 'kq';
  const secK=(t,ok,b)=>ok?'':sec(t,ok,b); const ktWrap=h=>h.trim()?h:'<div class="box"><div class="mut">Không phát hiện sai sót số liệu.</div></div>';
  const opHtml = secK(`Sai sót do thao tác – nhập liệu & quy trình Tính giá thành${opFail.length?` (${opFail.length} mục)`:''}`, !opFail.length, opFail.length ? table([
    {t:'Mức',raw:1,f:x=>`<span class="pill nfs ${x.lvl==='R'?'bad':'warn'}">${x.lvl==='R'?'Cần xử lý':'Nên xem'}</span>`},
    {t:'Mục kiểm tra',raw:1,f:x=>`<div style="white-space:normal;min-width:260px;max-width:360px">${esc(x.t)}</div>`},
    {t:'Số lỗi',n:1,f:x=>x.n},
    {t:'Chi tiết',raw:1,f:x=>x.n?`<div style="white-space:normal;min-width:320px;max-width:520px;line-height:1.35">${x.list.slice(0,8).map(z=>`<div>• ${esc(z)}</div>`).join('')}${x.n>8?`<div class="mut">… và ${x.n-8} dòng khác (xem file Excel)</div>`:''}</div>`:''},
    {t:'Cách xử lý',raw:1,f:x=>x.n?`<div style="white-space:normal;min-width:260px;max-width:380px">${esc(x.fix)}</div>`:''},
    {t:'',raw:1,f:x=>x.n&&x.go?(x.go==='run'?`<button class="btn s p" data-oprun="1">${esc(x.goT)}</button>`:`<button class="btn s" data-opgo="${x.go}">Đi tới ${esc(x.goT)}</button>`):''}
  ], [...opFail].sort((a,b)=>(a.lvl===b.lvl?0:a.lvl==='R'?-1:1)), {h:'none'}) : '<div class="mut">Không có.</div>');
  m.innerHTML = head(`Cảnh báo & kiểm tra dữ liệu – ${fmtKy(selKy)}`, `<button class="btn p" id="cbXl">${IC.exp}Xuất Excel toàn bộ</button>`) + cbTabs(cbt) + (cbt==='kt' ? ktWrap(opHtml + (  sec('Định mức: lệnh SX không có định mức / dòng định mức lỗi / thành phẩm có bán nhưng chưa có định mức', !noBom.length && !badBom.length && !soldNoBom.length, (noBom.length||badBom.length||soldNoBom.length)?`<ul class="tight">${noBom.map(k=>`<li>Lệnh SX không có định mức: ${esc(k.replace('|',' / '))}</li>`).join('')}${badBom.map(b=>`<li>Định mức lỗi: ${esc(b.maTP)} – ${esc(b.maNVL||'(thiếu mã NVL)')} (SL = 0)</li>`).join('')}${soldNoBom.map(ma=>`<li>Có bán nhưng chưa có định mức: ${esc(ma)}</li>`).join('')}</ul>`:'<div class="mut">Không có.</div>') +
  secK('NVL xuất dùng nhưng chưa có giá (không tồn đầu, không mua; hoặc bán thành phẩm chưa có giá thành trong tháng)', !noPrice.length, noPrice.length?`<ul class="tight">${noPrice.map(k=>`<li>${esc(k)} – ${esc((items[k]||{}).ten||'')}</li>`).join('')}</ul>`:'<div class="mut">Không có.</div>') +
  secK(`Kiểm tra lệnh sản xuất${badOrd.length?` (${badOrd.length} lệnh chưa đủ dữ liệu)`:''}`, !badOrd.length, badOrd.length?table([{t:'Mã lệnh',f:x=>x.maLenh},{t:'Ngày SX',f:x=>fmtD(x.ngaySX)},{t:'Mã sản phẩm',f:x=>x.maTP},{t:'Tên sản phẩm',f:x=>(itm[x.maTP]||{}).ten||''},{t:'SL thực hiện',n:1,d:2,f:x=>x.slTH},{t:'Kiểm tra',raw:1,f:x=>`<span class="pill bad nfs">${esc(x.status)}</span>`},{t:'Cách xử lý',f:x=>/định mức/i.test(x.status)?'Khai báo định mức cho sản phẩm ở Định mức':/mã NVL/i.test(x.status)?'Thêm mã NVL vào Danh mục hàng hoặc sửa định mức':/giá thành/i.test(x.status)?'Kiểm tra lệnh bán thành phẩm cùng tháng (chưa có SL / giá thành)':'Bổ sung tồn đầu kỳ hoặc chứng từ mua cho NVL chưa có giá'},{t:'',raw:1,f:x=>`<button class="btn s" data-golenh="${esc(x.maLenh)}">Đi tới lệnh</button>`}], badOrd, {h:'40vh'}):'<div class="mut">Tất cả lệnh đủ định mức, mã NVL và giá.</div>') +
  secK('Cảnh báo khác khi tính toán', !cw.length, cw.length?table([{t:'Loại',f:x=>x.loai},{t:'Mã',f:x=>x.ma},{t:'Nội dung',f:x=>x.nd}], cw.slice(0,500), {h:'40vh'}):'<div class="mut">Không có.</div>'))) : (
  `<div class="box"><h3>Chỉ tiêu đánh giá rủi ro theo tháng – năm ${y}</h3>${kpiTbl}</div>` +
  sec(`Rủi ro tồn kho cần xử lý – gồm tồn cuối kỳ âm${prio.length?` (${prio.length} mã${am.length?`, ${am.length} mã âm kho`:''})`:''}`, !prio.length, (prio.length ? table([
    {t:'Mã hàng',f:x=>x.ma},{t:'Tên hàng',f:x=>x.ten},{t:'Nhóm hàng',f:x=>x.nhom},{t:'Phân loại',raw:1,f:x=>`<span class="pill nfs ${x.risk==='RỦI RO CAO'?'bad':x.risk==='CẢNH BÁO'?'warn':'ok'}">${esc(riskLbl(x.risk))}</span>`},{t:'Trạng thái rủi ro',f:x=>x.status},
    {t:'Tồn đầu SL',n:1,d:2,f:x=>x.openSL},{t:'Nhập SL',n:1,d:2,f:x=>x.nhapSL},{t:'Xuất SL',n:1,d:2,f:x=>x.xuatSL},{t:'Tồn cuối kỳ',n:1,d:2,f:x=>x.closeSL},{t:'Cần lấy đủ 15 ngày',n:1,d:2,f:x=>x.can15||0},{t:'Số ngày còn dùng',n:1,d:0,f:x=>x.days==null?'':x.days,fmt:v=>v===''?'':fmtN(v,0)}
  ], [...prio].sort((x,y)=>((x.closeSL<-1e-9)?0:1)-((y.closeSL<-1e-9)?0:1)), {h:'50vh'}) : '<div class="mut">Không có mã cần ưu tiên, không có mã âm kho.</div>') + ``) +
  sec(`NVL thiếu phải cân đối tự động${thieuBy.length?` (${thieuBy.length} mã · ${fmtN(sum(thieuBy,x=>x.tt))} đ)`:''}`, !thieuBy.length, thieuBy.length?table([{t:'Mã NVL',f:x=>x.ma},{t:'Tên NVL',f:x=>(items[x.ma]||{}).ten||''},{t:'Số dòng xuất bị cân đối',n:1,f:x=>x.n},{t:'SL thiếu',n:1,d:2,f:x=>x.sl},{t:'Giá trị thiếu',n:1,f:x=>x.tt,sum:1},{t:'Từ ngày',f:x=>fmtD(x.from)},{t:'Đến ngày',f:x=>fmtD(x.to)}], thieuBy, {total:true, h:'35vh'})+``:'<div class="mut">Không có.</div>')));
  $('#cbXl').onclick=()=>{
    const wb=XW.book_new(); const R2=v=>v==null||v===''?'':round(v,2);
    const add=(name, rows, fz)=>{ if(!rows.length) return; const ws=XW.json_to_sheet(rows); ws['!freeze']=fz||{x:0,y:1}; XW.book_append_sheet(wb, ws, name); };
    const st=(ok)=>ok?'Đạt':'Cần xử lý';
    const sums=[
      ['Chỉ tiêu đánh giá rủi ro theo tháng', '', 'ChiTieu'],
      ['Sai sót do thao tác – nhập liệu & quy trình Tính giá thành', opFail.length, 'SaiThaoTac'],
      ['Rủi ro tồn kho cần xử lý – gồm tồn cuối kỳ âm', prio.length, 'RuiRoTonKho'],
      ['Dòng nhập liệu chưa đầy đủ thông tin bắt buộc', incomplete.length, 'NhapThieu'],
      ['Mã phát sinh nhưng chưa có trong danh mục', Object.keys(missing).length, 'ThieuDanhMuc'],
      ['Định mức: lệnh SX không có ĐM / dòng ĐM lỗi / TP có bán chưa có ĐM', noBom.length+badBom.length+soldNoBom.length, 'DinhMuc'],
      ['Mã lệnh SX bị trùng / điều chỉnh TP nhập sai dòng', dupLenh.length+adjTP.length, 'TrungLenh'],
      ['NVL xuất dùng nhưng chưa có giá', noPrice.length, 'ChuaCoGia'],
      ['Kiểm tra lệnh sản xuất', badOrd.length, 'LenhSX'],
      ['NVL thiếu phải cân đối tự động (NVL có HĐ không đủ cho SL sản xuất)', thieuBy.length, 'NVLThieu'],
      ['Dòng bán nghi trùng (cùng ngày, HĐ, mã, SL, doanh số)', dupS.length, 'BanNghiTrung'],
      ['Thành phẩm chưa chọn nhóm Thành phẩm hoàn thiện', noDong.length, 'DongSP'],
      ['Cảnh báo khác khi tính toán', cw.length, 'CanhBaoKhac'],
    ];
    add('TongHop', sums.map(([t,n,sh])=>({'Mục kiểm tra':t, 'Số dòng / mã':n===''?'':n, 'Kết quả':n===''?'':st(!n), 'Sheet chi tiết':(n===''||n)?sh:'', 'Kỳ':fmtKy(selKy)})));
    add('ChiTieu', KPI.map(([g,t,dir,key,f,fm,noThr])=>{ const [lo,hi]=key?NG[key]:['','']; const o={'Nhóm':g,'Chỉ tiêu':String(t).replace(/<[^>]+>/g,''),'Chiều':dir,'Ngưỡng cảnh báo':noThr?'':lo,'Ngưỡng rủi ro cao':noThr?'':hi}; let nY=0,nR=0;
      kys.forEach(k=>{ const v=f(c.periods[k],k); o['T'+(+k.slice(5))]= v==null?'':(noThr?(v?'Chưa nhập':''):round(v,4)); const l=noThr?'':kpiLevel(dir,v,lo,hi); if (l==='R') nR++; else if (l==='Y') nY++; });
      o['Số tháng vượt cảnh báo']=nY; o['Số tháng rủi ro cao']=nR; return o; }), {x:2,y:1});
    add('SaiThaoTac', opFail.flatMap(x=>x.list.map(z=>({'Mục kiểm tra':x.t,'Mức':x.lvl==='R'?'Cần xử lý':'Nên xem','Chi tiết':z,'Cách xử lý':x.fix}))));
    add('NVLThieu', thieuBy.map(x=>({'Mã NVL':x.ma,'Tên':(items[x.ma]||{}).ten||'','Số dòng xuất bị cân đối':x.n,'SL thiếu':round(x.sl,2),'Giá trị thiếu':round(x.tt,0),'Từ ngày':fmtD(x.from),'Đến ngày':fmtD(x.to)})));
    add('BanNghiTrung', dupS.flatMap(a=>a.map(r=>({'Ngày':fmtD(r.ngay),'Số HĐ':r.hoaDon,'Khách hàng':r.khach,'Mã':r.ma,'SL':num(r.sl),'Doanh số':num(r.doanhSo)}))));
    add('DongSP', noDong.map(i=>({'Mã':i.ma,'Tên':i.ten,'Vấn đề':'Nhóm "Thành phẩm" chưa rõ DDH hay SX – đang tính như Thành phẩm hoàn thiện'})));
    add('RuiRoTonKho', [...prio].sort((x,y)=>((x.closeSL<-1e-9)?0:1)-((y.closeSL<-1e-9)?0:1)).map(x=>({'Mã hàng':x.ma,'Tên hàng':x.ten,'Nhóm hàng':x.nhom,'Phân loại':riskLbl(x.risk),'Trạng thái rủi ro':x.status,'Tồn đầu SL':R2(x.openSL),'Nhập SL':R2(x.nhapSL),'Xuất SL':R2(x.xuatSL),'Tồn cuối kỳ':R2(x.closeSL),'Cần lấy đủ 15 ngày':R2(x.can15||0),'Số ngày còn dùng':x.days==null?'':Math.round(x.days)})), {x:2,y:1});
    add('NhapThieu', incomplete.map(x=>({'Màn hình':x.t,'Số dòng thiếu thông tin bắt buộc':x.n})));
    add('ThieuDanhMuc', Object.entries(missing).map(([k,v])=>({'Mã':k,'Phát sinh ở':[...v].join(', ')})));
    add('DinhMuc', [...noBom.map(k=>({'Loại lỗi':'Lệnh SX không có định mức','Mã TP':k.split('|')[0],'Mã NVL':'','Ghi chú':'Loại ĐM '+(k.split('|')[1]||'')})),
      ...badBom.map(b=>({'Loại lỗi':'Dòng định mức lỗi (SL = 0 / thiếu mã NVL)','Mã TP':b.maTP,'Mã NVL':b.maNVL||'','Ghi chú':''})),
      ...soldNoBom.map(ma=>({'Loại lỗi':'Có bán nhưng chưa có định mức','Mã TP':ma,'Mã NVL':'','Ghi chú':''}))]);
    add('TrungLenh', [...dupLenh.map(([k,v])=>({'Loại lỗi':'Mã lệnh bị trùng','Mã lệnh':k,'Mã TP':'','Ghi chú':v+' dòng'})), ...adjTP.map(o=>({'Loại lỗi':'Điều chỉnh TP nhập sai dòng','Mã lệnh':o.maLenh,'Mã TP':o.maTP,'Ghi chú':'Chỉ nhập +/- ở dòng thành phẩm'}))]);
    add('ChuaCoGia', noPrice.map(k=>({'Mã':k,'Tên hàng':(items[k]||{}).ten||''})));
    add('LenhSX', badOrd.map(x=>({'Mã lệnh':x.maLenh,'Ngày SX':fmtD(x.ngaySX),'Mã sản phẩm':x.maTP,'Tên sản phẩm':(itm[x.maTP]||{}).ten||'','SL thực hiện':R2(x.slTH),'Kiểm tra':x.status})));
    add('CanhBaoKhac', cw.map(x=>({'Loại':x.loai,'Mã':x.ma,'Nội dung':x.nd})));
    saveWb(wb, `CanhBao_KiemTra_${String(selKy).replace(/[^0-9A-Za-z_-]/g,'_')}.xlsx`);
  };
  m.querySelectorAll('[data-golenh]').forEach(b=>b.onclick=()=>{ view='d_orders'; search=b.dataset.golenh; render(); });
  m.querySelectorAll('[data-opgo]').forEach(b=>b.onclick=()=>{ view=b.dataset.opgo; render(); }); m.querySelectorAll('[data-oprun]').forEach(b=>b.onclick=()=>runCalc());
  m.querySelectorAll('[data-pw]').forEach(b=>b.onclick=()=>{ view=b.dataset.pw; search=b.dataset.q.trim(); render(); });
  bindKy(); bindCbTabs(m); const b=$('#goDc'); if(b) b.onclick=()=>dcModal();
  m.querySelectorAll('[data-go]').forEach(a=>a.onclick=e=>{ e.preventDefault(); view=a.dataset.go; render(); });
}

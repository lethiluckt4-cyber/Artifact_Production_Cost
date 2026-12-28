/* Đề xuất sản xuất – Việt Phước
   Năng lực các khâu linh hoạt, mọi khâu làm xong và nhập kho trong ngày → không xếp lịch theo năng lực.
   1. Đề xuất số thành phẩm: dò từng ngày bán; ngày nào tồn thành phẩm (sau khi bán) thấp hơn tồn an toàn thì lập lệnh bù đúng phần thiếu, cùng ngày.
   2. Từ lệnh thành phẩm, theo định mức lập lệnh cho các khâu trước (dép đã may, quai, mặt đế, keo; đế bán trực tiếp) – genSubOrders.
   3. Giao hộ kinh doanh cho từng lệnh: khâu có hộ cố định (đổ đế, giày) lấy theo Đơn giá gia công; dán đế và may đế giao hộ đã làm mã đó gần nhất, chưa có thì chia đều theo số đôi. */
'use strict';
const KHAU_DAN = 'Dán đế + quai', KHAU_MAY = 'May đế';
function vpPrm(){ return Object.assign({tonAT:0, lo:0, chia:'gan', hkdDan:null, hkdMay:null, loQuai:100, loQuaiMax:200, loQuaiTu:'2026-07-01', soMaChay:15, tonChay:30, tonThuong:10}, state.settings.vpDX||{}); }
function vpSetPrm(o){ state.settings.vpDX = Object.assign({}, state.settings.vpDX||{}, o); }
// Các hộ từng làm một khâu (theo đơn giá gia công, bảng kê mua HKD, thanh toán HKD)
function hkdCuaKhau(khau){ const s=new Set(); const add=(k,h)=>{ if (h && String(k||'').trim()===khau) s.add(h); };
  state.gcp.forEach(g=>add(g.khau,g.hkd)); state.hkdbk.forEach(b=>add(b.khau,b.hkd)); state.hkdtt.forEach(t=>add(t.khau,t.hkd)); return [...s].sort(); }
const vpHoDan = () => { const p=vpPrm(); return Array.isArray(p.hkdDan) ? p.hkdDan : hkdCuaKhau(KHAU_DAN); };
const vpHoMay = () => { const p=vpPrm(); return Array.isArray(p.hkdMay) ? p.hkdMay : hkdCuaKhau(KHAU_MAY); };
const vpTonAT = it => { const v=String((it||{}).tonAT??'').trim(); return v==='' ? num(vpPrm().tonAT) : num(v); };
const vpLo = it => { if (!num(vpPrm().lo)) return 1; const l=num((it||{}).lo); return l>0 ? l : 1; };
const isPM = o => String(o.nguon||'').startsWith('PM');

// ---- 1. Đề xuất thành phẩm cho một tháng ----
function vpBuild(ky, ov){ ov=ov||{};
  const items=itemMap(); const fin=ma=>isFinal(items[ma]); const ev={};
  const add=(ma,d,q,t)=>{ if (!ma || !d || !fin(ma)) return; (ev[ma]=ev[ma]||[]).push([d,q,t]); };
  const op=(state.opening||{}).rows||{}; Object.keys(op).forEach(ma=>{ if (fin(ma) && num(op[ma].sl)) add(ma,'0000-00-00',num(op[ma].sl),'n'); });
  state.purchases.forEach(r=>add(r.ma, r.ngayNhap, num(r.sl), 'n'));
  state.orders.forEach(o=>{ if (isPM(o) && kyDXof(o)===ky) return; const sl=Math.max(0, num(o.slKH)+num(o.dieuChinhTP)); if (sl) add(o.maTP, o.ngaySX, sl, 'n'); });
  state.sales.forEach(r=>{ const q=num(r.sl); if (q<0) add(r.ma, r.ngay, -q, 'n'); else if (q>0) add(r.ma, r.ngay, -q, 'b'); });
  const rows=[]; let am=0; const end=ky+'-31';
  Object.keys(ev).forEach(ma=>{ const it=items[ma]; const L=ev[ma].filter(e=>e[0]<=end).sort((a,b)=>a[0].localeCompare(b[0])); let ton=0, i=0, started=false;
    while (i<L.length) { const d=L[i][0]; let nhap=0, ban=0; while (i<L.length && L[i][0]===d) { if (L[i][2]==='b') ban-=L[i][1]; else nhap+=L[i][1]; i++; }
      if (kyOf(d)===ky && !started) { started=true; if (ton<-1e-9) { am++; ton=0; } }
      const truoc=ton+nhap; ton=truoc-ban;
      if (kyOf(d)===ky) { const at=vpTonAT(it); if (ton<at-1e-9) { const lo=vpLo(it); const goc=Math.ceil(round((at-ton)/lo,9))*lo; const k=ky+'|'+d+'|'+ma; const sl = k in ov ? Math.max(0,num(ov[k])) : goc; rows.push({d, ma, ten:it.ten||'', truoc, ban, at, goc, sl, sua:k in ov}); ton+=sl; } } }
  });
  rows.sort((a,b)=>(a.d+a.ma).localeCompare(b.d+b.ma));
  return {rows, am};
}

// Khâu gia công ngoài của một mã: theo Đơn giá gia công, cộng mặc định theo nhóm (đế hoàn thiện → dán; dép đã may → dán + may đế, trừ giày gia công trọn gói)
// Giày: HKD gia công giày trọn công đoạn làm toàn bộ; đế chỉ dùng cho giày (D001) cũng giao hộ đó, không qua hộ dán
const KHAU_GIAY = 'Gia công giày trọn công đoạn';
function giayHo(ma){ const g=state.gcp.find(x=>x.ma===ma && x.khau===KHAU_GIAY && x.hkd); if (g) return g.hkd;
  const it=itemMap()[ma]; if (NB((it||{}).nhom)!==N_DE) return '';
  const par=[...new Set(state.bom.filter(b=>b.maNVL===ma).map(b=>b.maTP))]; if (!par.length) return '';
  const hs=par.map(p=>{ const x=state.gcp.find(y=>y.ma===p && y.khau===KHAU_GIAY && y.hkd); return x?x.hkd:''; });
  return hs.every(h=>h && h===hs[0]) ? hs[0] : ''; }
function vpKhauGC(ma){ const it=itemMap()[ma]; if (it && it.nhom===N_DE) return new Set();   /* đế bán: giao khách mặt trên + mặt dưới, không qua khâu dán */
  const s=new Set(state.gcp.filter(g=>g.ma===ma).map(g=>g.khau)); const k=(khauOf(it)||{}).k;
  if (giayHo(ma)) { s.delete(KHAU_DAN); s.delete(KHAU_MAY); s.add(KHAU_GIAY); return s; }
  if (k==='K2') { if (state.gcp.some(g=>g.ma===ma && g.khau==='May quai' && num(g.donGia)>0) || hkdMacDinh(ma)) s.add('May quai'); else s.delete('May quai'); } if (!s.has(KHAU_GIAY)) { if (k==='K3' || k==='K3-4') s.add(KHAU_DAN); if (k==='K3-4' || k==='K4') s.add(KHAU_MAY); } if (k==='K4') s.delete(KHAU_DAN); return s; }
/* lệnh chỉ có công đoạn may đế (khâu 4: dép đã dán → dép đã may) – hộ may ghi ở cột HKD thực hiện */
const chiMay = ma => { const ks=vpKhauGC(ma); return ks.has(KHAU_MAY) && !ks.has(KHAU_DAN) && !ks.has(KHAU_GIAY); };
// ---- 3. Giao hộ cho lệnh dán đế / may đế ----
// Ngày HKD bắt đầu nhận khâu làm ra mã này ('' = không xác định / chưa có khoản trả)
function hkdTuCuaMa(ma){ const ks=vpKhauGC(ma); const k = ks.has(KHAU_GIAY) || (ks.has('May quai') && hkdMacDinh(ma)) ? KHAU_GIAY : KHAU_DODE.some(x=>ks.has(x)) ? 'Sơn đế' : ks.has(KHAU_DAN) ? KHAU_DAN : ks.has(KHAU_MAY) ? KHAU_MAY : ''; return k ? hkdTuKhau(k) : ''; }
// Mã có đơn giá gia công HKD (> 0) → được chốt theo khoản trả; lệnh tự sinh ngoài khoản trả của mã này là Cty tự làm
const hkdCoGia = ma => state.gcp.some(g=>g.ma===ma && g.hkd!==DV_VINHTHUAN && g.khau!=='May quai' && num(g.donGia)>0);
const hkdNoiBoNgay = (ma, d) => { const tu=hkdTuCuaMa(ma); return !!tu && !!d && d<tu; };   // trước khi HKD nhận khâu: Cty tự làm
function hkdGanHoDan(){ const OF=o=>kyOf(o.ngayXuatNVL||o.ngaySX);   /* Lệnh khâu trước tự sinh (ngoài khoản trả) là Cty tự làm → không ghi hộ; mã không có công gia công (vd dép không có công may đế) cũng là nội bộ. Chỉ giữ hộ cho quai của giày (HKD làm giày trọn công đoạn may luôn quai) */
  state.orders.forEach(o=>{ if (o.nguon!=='Khau' || !(o.hkd || o.hkd2) || o.hkd===DV_VINHTHUAN || isLocked(OF(o))) return; const quaiGiay = vpKhauGC(o.maTP).has('May quai') && !!hkdMacDinh(o.maTP) && !hkdNoiBoNgay(o.maTP, o.ngaySX||''); if (quaiGiay) return; o.hkd=''; o.hkd2=''; }); return 0; }
function vpGanHo(ky, lamLai){
  const items=itemMap(); const p=vpPrm(); const OF=o=>kyOf(o.ngayXuatNVL||o.ngaySX);
  const ords=state.orders.filter(o=>OF(o)===ky && !isLocked(ky)).sort((a,b)=>(a.ngaySX+a.maLenh).localeCompare(b.ngaySX+b.maLenh));
  const last={}; // hộ đã làm mã này gần nhất: lệnh các tháng trước rồi bảng kê mua HKD
  state.hkdbk.slice().sort((a,b)=>(a.ngay||'').localeCompare(b.ngay||'')).forEach(b=>{ if (b.hkd && b.ma) last[b.khau+'|'+b.ma]=b.hkd; });
  state.orders.filter(o=>OF(o)<ky).sort((a,b)=>(a.ngaySX||'').localeCompare(b.ngaySX||'')).forEach(o=>{ if (o.hkd) last[(vpKhauGC(o.maTP).has('May quai')?'May quai':chiMay(o.maTP)?KHAU_MAY:KHAU_DAN)+'|'+o.maTP]=o.hkd; if (o.hkd2) last[KHAU_MAY+'|'+o.maTP]=o.hkd2; });
  const load={}; const pick=(khau, ma, sl, ds)=>{ if (!ds.length) return ''; const L=load[khau]||(load[khau]={}); let h = p.chia==='gan' ? last[khau+'|'+ma] : ''; if (!h || !ds.includes(h)) h = ds.slice().sort((a,b)=>(L[a]||0)-(L[b]||0) || a.localeCompare(b))[0]; L[h]=(L[h]||0)+sl; return h; };
  const ds=vpHoDan(), dm=vpHoMay(); let n=0;
  if (!lamLai) ords.forEach(o=>{ const sl=num(o.slKH); if (o.hkd) { const kk=vpKhauGC(o.maTP).has('May quai')?'May quai':chiMay(o.maTP)?KHAU_MAY:KHAU_DAN; const L=load[kk]||(load[kk]={}); L[o.hkd]=(L[o.hkd]||0)+sl; } if (o.hkd2) { const L=load[KHAU_MAY]||(load[KHAU_MAY]={}); L[o.hkd2]=(L[o.hkd2]||0)+sl; } });
  ords.forEach(o=>{ const ks=vpKhauGC(o.maTP); const sl=Math.max(0,num(o.slKH)+num(o.dieuChinhTP)); const fixed=giayHo(o.maTP)||hkdMacDinh(o.maTP);
    if (ks.has('May quai')) { const fx=hkdMacDinh(o.maTP); if (lamLai || !o.hkd) { const h = fx || pick('May quai', o.maTP, sl, hkdCuaKhau('May quai')); if (h && h!==o.hkd) { o.hkd=h; n++; } } return; }
    if (chiMay(o.maTP)) { if (lamLai || !o.hkd) { const h = fixed || pick(KHAU_MAY, o.maTP, sl, dm); if (h!==o.hkd) { o.hkd=h; n++; } } if (o.hkd2) { o.hkd2=''; n++; } return; }
    if (ks.has(KHAU_DAN) && !fixed && (lamLai || !o.hkd)) { const h=pick(KHAU_DAN, o.maTP, sl, ds); if (h!==o.hkd) { o.hkd=h; n++; } }
    else if (fixed && (lamLai || !o.hkd) && o.hkd!==fixed) { o.hkd=fixed; n++; }
    if (ks.has(KHAU_MAY) && (lamLai || !o.hkd2)) { const h=pick(KHAU_MAY, o.maTP, sl, dm); if (h!==o.hkd2) { o.hkd2=h; n++; } } });
  return n;
}

// ---- Tạo lệnh cho một tháng: lệnh thành phẩm (đề xuất) + lệnh các khâu trước + giao hộ ----
function vpApply(ky, rows){
  if (!ky || ky.length!==7 || isLocked(ky)) return {nTP:0, slTP:0, nKhau:0, noBom:[]};
  if (!rows) rows=vpBuild(ky).rows;
  state.orders=state.orders.filter(o=>!(isPM(o) && kyDXof(o)===ky));
  rows.filter(r=>num(r.sl)>0).forEach(r=>state.orders.push({_id:uid(), maLenh:genMaLenh(r.d), ngayXuatNVL:r.d, ngaySX:r.d, maTP:r.ma, loaiDM:'DM', slKH:num(r.sl), dieuChinhTP:0, ghiChu:`Đề xuất: bù tồn bán ngày ${fmtD(r.d)}`, khoa:'', nguon:'PM', slDX:num(r.sl), loaiLenh:'SX', thamChieu:'', kyDX:ky, hkd:'', hkd2:''}));
  const g=genSubOrders(); vpGanHo(ky, false); markProposed(ky); calcCache=null;
  const OF=o=>kyOf(o.ngayXuatNVL||o.ngaySX);
  return {nTP:rows.filter(r=>num(r.sl)>0).length, slTP:sum(rows,r=>num(r.sl)), nKhau:state.orders.filter(o=>o.nguon==='Khau' && OF(o)===ky).length, noBom:g.noBomList||[]};
}
// Số dòng đề xuất chưa lập lệnh (badge menu, kết quả tính giá thành)
function planPending(ky){ return 0; try { if (!ky || ky.length!==7 || isLocked(ky) || isProposed(ky)) return 0; return vpBuild(ky).rows.length; } catch(e){ return 0; } }

// ---- Màn hình ----
function hkdLanTraHtml(D, loc){ const R0=D.rows.filter(loc); const lechX=x=>Math.abs(Math.round(x.lech))>=1; const nL=R0.filter(lechX).length; const nDC=R0.filter(x=>x.dc && !lechX(x) && x.hkd!==DV_VINHTHUAN).length; const nCT=R0.filter(x=>x.dc && !lechX(x) && x.hkd===DV_VINHTHUAN).length; const chiLech=hkdLanTraHtml.chiLech!==false; const R=chiLech ? R0.filter(lechX) : R0; const N=D.ngoai;
  const loc2=`<div class="bar" style="margin:6px 0"><label><input type="checkbox" id="ltChiLech" ${chiLech?'checked':''}> Chỉ hiện khoản trả bị lệch</label><span class="pill ${nL?'bad':'ok'}">${nL} khoản lệch</span></div>`;
  const T=R.reduce((a,x)=>{ a.tra+=x.tra; a.cong+=x.cong; a.sl+=x.sl; return a; },{tra:0,cong:0,sl:0});
  if (R0.length && !R.length) return loc2;
  return (R0.length?loc2:'') + (R.length ? `<div class="tw" style="max-height:56vh"><table><thead><tr><th>Ngày chi</th><th>Hộ kinh doanh</th><th>Khâu</th><th>Gia công từ</th><th>đến</th><th class="n">Tiền thực trả</th><th class="n">Số lệnh</th><th class="n">Số đôi nhập kho của khâu</th><th class="n">Tiền công theo lệnh</th><th class="n">Chênh (trả − lệnh)</th><th>Kết luận</th></tr></thead><tbody>${R.map(x=>{ const l=Math.round(x.lech); return `<tr data-ltk="${esc(x.khoa)}" style="cursor:pointer" title="Bấm để xem / điều chỉnh mã hàng và số đôi của khoản trả này"><td>${fmtD(x.ngay)}</td><td>${esc(x.hkd)}</td><td>${esc(x.khau)}</td><td>${fmtD(x.tu)}</td><td>${fmtD(x.den)}</td><td class="n">${fmtN(x.tra)}</td><td class="n">${x.nLenh||''}</td><td class="n">${x.sl?fmtQ(x.sl):''}</td><td class="n">${x.cong?fmtN(Math.round(x.cong)):''}</td><td class="n ${Math.abs(l)>=1?'neg':''}">${l?fmtN(l):''}</td><td class="small">${x.dc?(x.hkd===DV_VINHTHUAN?'📄 Theo bảng công nợ · ':'✎ Đã điều chỉnh tay · '):''}${!x.cong?'Chưa có lệnh':Math.abs(l)<1?'Khớp':l>0?(l<1000?'Lệch lẻ – đơn giá không chia hết':'Trả nhiều hơn lệnh'):'Lệnh nhiều hơn tiền trả (khâu sau cần thêm hàng)'}</td></tr>`; }).join('')}<tr class="tot"><td colspan="5">Cộng ${R.length} lần trả</td><td class="n">${fmtN(T.tra)}</td><td></td><td class="n">${fmtQ(T.sl)}</td><td class="n">${fmtN(Math.round(T.cong))}</td><td class="n">${fmtN(Math.round(T.tra-T.cong))}</td><td></td></tr></tbody></table></div>` : '<div class="note">Kỳ đang xem chưa có khoản trả HKD nào (Phát sinh hàng ngày → Thanh toán HKD gia công).</div>'); }
function hkdNgoaiHtml(D, loc){ const N=D.ngoai.filter(loc); if (!N.length) return '';
  return `<details class="gon" data-mo="ngoai" ${hkdGon.ngoai?'open':''}><summary><b>Lệnh gia công chưa gắn với khoản trả nào</b> <span class="pill warn">${fmtQ(sum(N,x=>x.sl))} đôi · ${fmtN(Math.round(sum(N,x=>x.cong)))} đ</span> <span class="small mut">bấm để xem</span></summary><div class="small mut" style="margin:6px 0">Hàng các khâu trước phần mềm phải lập thêm cho đủ dùng (hoặc lệnh nhập tay) nhưng không nằm trong kỳ của khoản trả nào – cần bổ sung khoản trả HKD hoặc tồn đầu kỳ.</div><div class="tw" style="max-height:40vh"><table><thead><tr><th>Tháng</th><th>Hộ kinh doanh</th><th>Khâu</th><th class="n">Số đôi</th><th class="n">Tiền công theo lệnh</th></tr></thead><tbody>${N.map(x=>`<tr><td>${fmtKy(x.ky)}</td><td>${esc(x.hkd)}</td><td>${esc(x.khau)}</td><td class="n">${fmtQ(x.sl)}</td><td class="n">${fmtN(Math.round(x.cong))}</td></tr>`).join('')}<tr class="tot"><td colspan="3">Cộng</td><td class="n">${fmtQ(sum(N,x=>x.sl))}</td><td class="n">${fmtN(Math.round(sum(N,x=>x.cong)))}</td></tr></tbody></table></div></details>`; }
const hkdGon={ngoai:false, candoi:false}; document.addEventListener('toggle', e=>{ const d=e.target; if (d && d.dataset && d.dataset.mo in hkdGon) hkdGon[d.dataset.mo]=d.open; }, true);
// Hộp điều chỉnh một khoản trả: từng dòng = 1 ngày làm × 1 mã hàng (số đôi, tiền); sửa / xóa / thêm được. Khoản đã điều chỉnh được giữ nguyên khi Tính lại
function hkdDieuChinh(khoa){ const t=state.hkdtt.find(x=>x.hkd && hkdKhoa(x)===khoa); if (!t) return toast('Không tìm thấy khoản trả'); const im=itemMap(); const G=hkdGiaMa(t); const den=t.denNgay||t.ngay, tu=t.tuNgay||den;
  if (isLocked(kyOf(den))) return toast('Tháng của khoản trả đã khóa'); hkdDieuChinh.mo=null;
  const luu=(state.settings.hkdDC||{})[khoa]; const ngayLam=hkdNgayLam(tu, den);
  let rows = luu && luu.rows ? luu.rows.map(x=>({ngay:x.ngay||ngayLam[0], ma:x.ma, sl:num(x.sl), gia:num(x.gia)||G[x.ma]})) : state.orders.filter(o=>o.nguon==='HKD' && o.thamChieu===khoa).map(o=>({ngay:o.ngaySX, ma:o.maTP, sl:Math.max(0,num(o.slKH)+num(o.dieuChinhTP)), gia:num(o.giaGC)||G[o.maTP]}));
  rows=rows.filter(x=>G[x.ma]);
  const kyHieu=L=>{ const g={}; L.forEach(x=>{ const sl=Math.round(num(x.sl)); if (sl>0 && x.ngay) { const k=x.ngay+'|'+(num(x.gia)||G[x.ma])+'|'+x.ma; g[k]=(g[k]||0)+sl; } }); return Object.keys(g).sort().map(k=>k+'='+g[k]).join(';'); }; const goc=kyHieu(rows);   /* để biết khi bấm Lưu có thay đổi thật hay không */
  const sap=()=>rows.sort((a,b)=>(a.ngay||'').localeCompare(b.ngay||'') || a.ma.localeCompare(b.ma)); sap();
  // Tồn đầu kỳ / cần trong kỳ của từng mã → tồn cuối kỳ (để biết mã nào dư, mã nào thiếu khi chỉnh)
  const NC=hkdNhuCau(); const bomOf={}; state.bom.forEach(b=>{ if (b.loai && b.loai!=='DM') return; (bomOf[b.maTP]=bomOf[b.maTP]||[]).push(b); });
  const nhap={}, dung={}; state.orders.forEach(o=>{ const d=o.ngaySX||''; const sl=Math.max(0,num(o.slKH)+num(o.dieuChinhTP)); if (!d || !sl) return; (nhap[o.maTP]=nhap[o.maTP]||[]).push([d, sl, o.thamChieu]); (bomOf[o.maTP]||[]).forEach(b=>{ (dung[b.maNVL]=dung[b.maNVL]||[]).push([d, sl*num(b.slNVL)/(num(b.slTP)||1)]); }); });
  const tg=(L, a, b, f)=>(L||[]).reduce((s,e)=>s+((!a || e[0]>=a) && (!b || e[0]<=b) && (!f || f(e)) ? e[1] : 0),0); const truoc=addDays(tu,-1);
  const tonTr=ma=>NC.ton0(ma)+tg(nhap[ma],'',truoc)-tg(dung[ma],'',truoc)-tg(NC.ban[ma],'',truoc);
  const TK={}; const tk=ma=>{ if (TK[ma]) return TK[ma]; const dk=tg(dung[ma],tu,den); let dau=tonTr(ma), can=dk+tg(NC.ban[ma],tu,den);
    if (!(dk>0)) (NC.dung[ma]||[]).forEach(([f,r])=>{ if (f===ma) return; can+=r*tg(NC.ban[f],tu,den); dau+=Math.max(0, tonTr(f)); });
    return TK[ma]={dau, can, khac:tg(nhap[ma],tu,den,e=>e[2]!==khoa)}; };
  const slMa=ma=>rows.reduce((a,x)=>a+(x.ma===ma?Math.round(num(x.sl)):0),0); const cuoi=ma=>{ const k=tk(ma); return k.dau+k.khac+slMa(ma)-k.can; };
  const gia=x=>num(x.gia)>0?num(x.gia):(G[x.ma]||0); const tien=()=>rows.reduce((a,x)=>a+Math.round(num(x.sl))*gia(x),0);
  // Lệnh thực tế trong kỳ gia công: số lệnh của từng dòng + các lệnh phần mềm tự lập ngoài khoản trả (chỉ xem)
  const soLenh={}; state.orders.forEach(o=>{ if (o.nguon==='HKD' && o.thamChieu===khoa) { const k=o.ngaySX+'|'+o.maTP; soLenh[k]=soLenh[k]?soLenh[k]+', '+o.maLenh:o.maLenh; } });
  const draw=()=>{ sap(); const con=Object.keys(G).sort(); let ng='';
    const body=rows.map((x,i)=>{ let h=''; if (x.ngay!==ng) { ng=x.ngay; const D=rows.filter(z=>z.ngay===ng); h=`<tr><td colspan="9" style="background:#f8fafc;font-weight:600;color:#475569">${fmtD(ng)} <span class="small mut" style="font-weight:400" data-ngt="${ng}">· ${fmtQ(D.reduce((a,z)=>a+Math.round(num(z.sl)),0))} đôi · ${fmtN(D.reduce((a,z)=>a+Math.round(num(z.sl))*gia(z),0))} đ</span></td></tr>`; }
      const c=cuoi(x.ma); return h+`<tr><td><input type="date" data-i="${i}" data-f="ngay" min="${tu}" max="${den}" value="${x.ngay||''}" style="width:140px"></td><td class="small">${esc(soLenh[x.ngay+'|'+x.ma]||'')||'<span class="mut">mới</span>'}</td><td><b>${esc(x.ma)}</b></td><td>${esc(((im[x.ma]||{}).ten||'').slice(0,40))}</td><td class="n"><input type="number" min="0" step="1" data-i="${i}" data-f="sl" value="${Math.round(num(x.sl))}" style="width:86px;text-align:right"></td><td class="n"><input type="text" inputmode="numeric" data-i="${i}" data-f="gia" value="${fmtN(gia(x))}" title="Đơn giá thực trả của dòng này (mặc định ${fmtN(G[x.ma])} đ theo Đơn giá gia công). Sửa ở đây chỉ áp cho dòng này và đi vào giá thành." style="width:90px;text-align:right${gia(x)!==G[x.ma]?';background:#fef3c7':''}"></td><td class="n" data-tt="${i}">${fmtN(Math.round(num(x.sl))*gia(x))}</td><td class="n ${c<-0.5?'neg':''}" data-ck="${esc(x.ma)}" title="Tồn đầu kỳ ${fmtQ(Math.round(tk(x.ma).dau))} + nguồn khác ${fmtQ(Math.round(tk(x.ma).khac))} + chốt cả kỳ ${fmtQ(slMa(x.ma))} − cần trong kỳ ${fmtQ(Math.round(tk(x.ma).can))}">${fmtQ(Math.round(c))}</td><td><button class="btn s ib d" data-rm="${i}" title="Xóa dòng này">${IC.del||'🗑'}</button></td></tr>`; }).join('');
    modal(`<h3>Điều chỉnh khoản trả HKD</h3>
      <div class="small" style="line-height:1.6;margin-bottom:8px"><b>${esc(t.hkd)}</b> · ${esc(t.khau)} · gia công ${fmtD(tu)} – ${fmtD(den)} · chi ngày ${fmtD(t.ngay)} · tiền thực trả <b>${fmtN(num(t.soTien))} đ</b>${luu?' · <span class="pill warn">đã điều chỉnh tay</span>':''}</div>
      <div id="dcGoiY" class="note small" style="margin-bottom:8px;line-height:1.6"></div>
      <div class="small" style="margin-bottom:6px"><a href="#" id="dcMo"></a></div>
      <div id="dcBang"><div class="tw" style="max-height:44vh"><table data-xl="1" id="dcT" style="width:100%"><thead><tr><th>Ngày làm</th><th title="Số lệnh sản xuất hiện có của dòng này. Dòng mới thêm hoặc đổi ngày sẽ có số lệnh sau khi lưu.">Số lệnh</th><th>Mã hàng</th><th>Tên</th><th class="n">Số đôi</th><th class="n">Đơn giá thực trả</th><th class="n">Thành tiền</th><th class="n" title="Của cả mã trong kỳ: tồn đầu kỳ + nguồn khác + số đôi chốt − cần trong kỳ. Âm = thiếu hàng cho khâu sau / bán">Tồn cuối kỳ của mã</th><th></th></tr></thead><tbody>${body||'<tr><td colspan="9" class="mut">Chưa có dòng nào</td></tr>'}
      <tr class="tot"><td colspan="4">Cộng ${rows.length} lệnh theo khoản trả · ${new Set(rows.map(x=>x.ngay)).size} ngày làm</td><td class="n" id="dcSL"></td><td></td><td class="n" id="dcTT"></td><td></td><td></td></tr></tbody></table></div>
      <div class="bar" style="gap:8px;margin-top:8px"><span><b>Thêm dòng:</b> ngày làm</span><input type="date" id="dcNg" min="${tu}" max="${den}" value="${hkdDieuChinh.ng && hkdDieuChinh.ng>=tu && hkdDieuChinh.ng<=den ? hkdDieuChinh.ng : ngayLam[0]}"><select id="dcMa" style="max-width:380px"><option value="">Chọn mã hàng…</option>${con.map(ma=>`<option value="${esc(ma)}">${esc(ma)} – ${esc(((im[ma]||{}).ten||'').slice(0,36))} · ${fmtN(G[ma])} đ</option>`).join('')}</select><input type="number" id="dcSLm" min="1" step="1" placeholder="Số đôi" style="width:90px;text-align:right"><button class="btn p" id="dcThem">+ Thêm dòng</button><span class="sp"></span><span id="dcLech"></span></div></div>
      <div class="small mut" style="margin-top:6px">Lưu xong phần mềm lập lại bước 1 cho khoảng ngày đã chốt lần trước: khoản này giữ đúng ngày, mã và số đôi bạn nhập; các khoản khác và các khâu trước tính lại theo đó. Sau đó bấm ▶ Tính giá thành.</div>
      <div style="display:flex;justify-content:space-between;margin-top:14px"><span>${luu?'<button class="btn d" id="dcBo">Bỏ điều chỉnh – để phần mềm tự chia</button>':''}</span><span><button class="btn" id="dcX">Hủy</button> <button class="btn p" id="dcOK">Lưu điều chỉnh & tính lại bước 1</button></span></div>`);
    const md=$('#modal .modal'); if (md) md.style.maxWidth='1180px';
    const tong=()=>{ const tt=tien(); const l=num(t.soTien)-tt; $('#dcSL').textContent=fmtQ(rows.reduce((a,x)=>a+Math.round(num(x.sl)),0)); $('#dcTT').textContent=fmtN(tt); $('#dcLech').innerHTML = Math.abs(l)<1 ? '<span class="pill ok">Khớp tiền trả</span>' : `<span class="pill bad">${l>0?'Còn thiếu':'Vượt'} ${fmtN(Math.abs(l))} đ so với tiền trả</span>`; };
    $('#modal').querySelectorAll('#dcT input[data-f="sl"]').forEach(el=>el.oninput=()=>{ const i=+el.dataset.i; const x=rows[i]; x.sl=Math.max(0,num(el.value)); $('#modal').querySelector(`[data-tt="${i}"]`).textContent=fmtN(Math.round(x.sl)*gia(x));
      const c=cuoi(x.ma); $('#modal').querySelectorAll(`[data-ck="${CSS.escape(x.ma)}"]`).forEach(ck=>{ ck.textContent=fmtQ(Math.round(c)); ck.classList.toggle('neg', c<-0.5); });
      const D=rows.filter(z=>z.ngay===x.ngay); const nt=$('#modal').querySelector(`[data-ngt="${x.ngay}"]`); if (nt) nt.textContent=`· ${fmtQ(D.reduce((a,z)=>a+Math.round(num(z.sl)),0))} đôi · ${fmtN(D.reduce((a,z)=>a+Math.round(num(z.sl))*gia(z),0))} đ`; tong(); goiY(); });
    $('#modal').querySelectorAll('#dcT input[data-f="gia"]').forEach(el=>el.onchange=()=>{ const x=rows[+el.dataset.i]; const v=num(el.value); x.gia = v>0 ? v : G[x.ma]; setTimeout(draw,0); });
    $('#modal').querySelectorAll('#dcT input[data-f="ngay"]').forEach(el=>el.onchange=()=>{ const v=el.value; if (!v || v<tu || v>den) { toast(`Ngày làm phải trong kỳ gia công ${fmtD(tu)} – ${fmtD(den)}`); el.value=rows[+el.dataset.i].ngay; return; } rows[+el.dataset.i].ngay=v; setTimeout(draw,0); });
    $('#modal').querySelectorAll('[data-rm]').forEach(b=>b.onclick=()=>{ rows.splice(+b.dataset.rm,1); draw(); });
    $('#dcNg').onchange=()=>{ hkdDieuChinh.ng=$('#dcNg').value; };
    $('#dcThem').onclick=()=>{ const ma=$('#dcMa').value, d=$('#dcNg').value, sl0=Math.max(0,Math.round(num($('#dcSLm').value))); if (!ma) return toast('Chọn mã hàng cần thêm'); if (!d || d<tu || d>den) return toast(`Chọn ngày trong kỳ gia công ${fmtD(tu)} – ${fmtD(den)}`); hkdDieuChinh.ng=d; hkdDieuChinh.mo=true; rows.push({ngay:d, ma, sl:sl0, gia:G[ma]}); draw(); if (sl0) return; const inp=[...$('#modal').querySelectorAll('#dcT input[data-f="sl"]')].find(e=>{ const r=rows[+e.dataset.i]; return r.ma===ma && r.ngay===d && !num(r.sl); }); if (inp) { inp.focus(); inp.scrollIntoView({block:'center'}); } };
    // Gợi ý cách khớp: thay đổi nhỏ nhất (thêm / bớt vài đôi ở 1–2 mã) để tổng đúng bằng tiền trả; nếu không thể thì nói rõ vì sao
    const goiY=()=>{ const l=num(t.soTien)-tien(); const el=$('#dcGoiY'); const H=[];
      const ng=state.orders.filter(o=>o.nguon==='Khau' && o.hkd===t.hkd && G[o.maTP] && (o.ngaySX||'')>=tu && (o.ngaySX||'')<=den); if (ng.length) { const q={}; ng.forEach(o=>q[o.maTP]=(q[o.maTP]||0)+num(o.slKH)); const L=Object.entries(q).sort((a,b)=>b[1]*G[b[0]]-a[1]*G[a[0]]); const tn=L.reduce((a,[m,v])=>a+v*G[m],0);
        H.push(`<b>Lệnh ngoài khoản trả:</b> trong kỳ này phần mềm phải lập thêm <b>${fmtQ(sum(L,x=>x[1]))} đôi ≈ ${fmtN(Math.round(tn))} đ</b> của hộ này cho đủ hàng khâu sau (không sửa được ở bảng dưới): ${L.slice(0,6).map(([m,v])=>`${esc(m)} ${fmtQ(v)}`).join(' · ')}${L.length>6?` … (${L.length} mã)`:''}. Xử lý: nhập tồn đầu kỳ của các mã này, kiểm tra đơn giá, hoặc bổ sung khoản trả.`); }
      if (Math.abs(l)<1) H.push('Các dòng ở bảng dưới <b>đã khớp</b> tiền trả.');
      else { const g=(a,b)=>b?g(b,a%b):a; const u=Object.values(G).reduce((a,c)=>g(a,c),0)||1; const al=Math.abs(l);
        if (al%u!==0) H.push(`<b>Lệch ${fmtN(al)} đ không thể khớp tuyệt đối:</b> mọi đơn giá của hộ / khâu này đều là bội số của ${fmtN(u)} đ, nên tổng tiền theo số đôi luôn chẵn ${fmtN(u)} đ, còn tiền trả ${fmtN(num(t.soTien))} đ lẻ ${fmtN(num(t.soTien)%u)} đ. Không cần sửa dòng nào ở bảng dưới. Nếu muốn hết lệch: sửa số tiền ở Thanh toán HKD (${fmtN(num(t.soTien)-num(t.soTien)%u)} hoặc ${fmtN(num(t.soTien)-num(t.soTien)%u+u)} đ), hoặc – nếu tiền trả không đúng đơn giá gốc (trừ hàng hư, làm tròn…) – <b>sửa đơn giá thực trả của một dòng</b> ở bảng dưới: giá sửa chỉ áp cho dòng đó và đi vào giá thành. <button class="btn s p" id="dcGiaLe">Tách 1 đôi với đơn giá lẻ để khớp</button>`);
        else { let best=null; const R=[...new Set(rows.map(x=>x.ma))].map(ma=>({ma, sl:slMa(ma), p:G[ma], co:true})); const A=[...R, ...Object.keys(G).filter(m=>!R.some(x=>x.ma===m)).map(m=>({ma:m, sl:0, p:G[m], co:false}))];
          for (let ka=1; ka<=40 && !best; ka++) for (const a of A) { if (best) break; if (l>0) { const r=ka*a.p-l; if (r===0) { best=[[a,ka]]; break; } if (r>0) for (const b of R) { if (b.ma!==a.ma && r%b.p===0 && r/b.p<=b.sl && r/b.p<=40) { best=[[a,ka],[b,-r/b.p]]; break; } } }
            else { if (!a.co || a.sl<ka) continue; const r=ka*a.p+l; if (r===0) { best=[[a,-ka]]; break; } if (r>0) for (const b of A) { if (b.ma!==a.ma && r%b.p===0 && r/b.p<=40) { best=[[a,-ka],[b,r/b.p]]; break; } } } }
          if (best) { goiY.best=best; H.push(`<b>Gợi ý để khớp ${fmtN(al)} đ:</b> ${best.map(([x,k])=>`${k>0?'thêm':'bớt'} <b>${Math.abs(k)}</b> đôi ${esc(x.ma)} (${fmtN(x.p)} đ/đôi)`).join(' và ')}. <button class="btn s p" id="dcApDung">Áp dụng gợi ý</button>`); }
          else H.push(`Đang ${l>0?'thiếu':'vượt'} <b>${fmtN(al)} đ</b>. Chưa tìm được cách thêm / bớt vài đôi ở 1–2 mã để khớp – bạn chỉnh số đôi ở các dòng có đơn giá phù hợp.`); } }
      el.innerHTML=H.join('<br>'); if ($('#dcGiaLe')) $('#dcGiaLe').onclick=()=>{ const l=num(t.soTien)-tien(); const z=rows.filter(x=>Math.round(num(x.sl))>=1 && gia(x)+l>0).sort((a,b)=>num(b.sl)-num(a.sl))[0]; if (!z) return toast('Không có dòng nào để tách'); z.sl=Math.round(num(z.sl))-1; rows.push({ngay:z.ngay, ma:z.ma, sl:1, gia:gia(z)+l}); hkdDieuChinh.mo=true; draw(); };
      if ($('#dcApDung')) $('#dcApDung').onclick=()=>{ goiY.best.forEach(([x,k])=>{ const L=rows.filter(z=>z.ma===x.ma).sort((a,b)=>num(b.sl)-num(a.sl)); if (k>0) { if (L.length) L[0].sl=Math.round(num(L[0].sl))+k; else rows.push({ngay:ngayLam[ngayLam.length-1], ma:x.ma, sl:k, gia:G[x.ma]}); } else { let can=-k; for (const z of L) { const b=Math.min(can, Math.round(num(z.sl))); z.sl=Math.round(num(z.sl))-b; can-=b; if (!can) break; } } }); hkdDieuChinh.mo=true; draw(); }; };
    { const g=(a,b)=>b?g(b,a%b):a; const u=Object.values(G).reduce((a,c)=>g(a,c),0)||1; const l0=Math.abs(num(t.soTien)-tien()); const khongCanSua = l0<1 || l0%u!==0;
      if (hkdDieuChinh.mo==null) hkdDieuChinh.mo = !khongCanSua || !!luu; const ve=()=>{ $('#dcBang').style.display=hkdDieuChinh.mo?'':'none'; $('#dcMo').textContent = hkdDieuChinh.mo ? '▾ Thu gọn bảng chi tiết theo ngày' : `▸ Hiện ${rows.length} dòng chi tiết theo ngày của khoản trả này (để xem / sửa / xóa)`; }; ve(); $('#dcMo').onclick=e=>{ e.preventDefault(); hkdDieuChinh.mo=!hkdDieuChinh.mo; ve(); }; }
    $('#dcX').onclick=closeModal; tong(); goiY();
    const chay=()=>{ const c=state.settings.hkdChot||{}; closeModal(); const r=hkdChotLap(c.tu||'', c.den||''); changed(); render(); toast(`Đã tính lại bước 1: ${fmtQ(r.lenh)} lệnh theo khoản trả${r.dc?` (${r.dc} khoản điều chỉnh tay)`:''}${r.lech.length?` · ${r.lech.length} khoản chưa khớp tuyệt đối`:''}. Bấm ▶ Tính giá thành để lập lại khâu hoàn thiện.`, 9000); };
    if ($('#dcBo')) $('#dcBo').onclick=()=>{ delete state.settings.hkdDC[khoa]; chay(); };
    $('#dcOK').onclick=()=>{ const gop={}; rows.forEach(x=>{ const sl=Math.round(num(x.sl)); if (sl>0 && x.ngay) { const k=x.ngay+'|'+gia(x)+'|'+x.ma; gop[k]=(gop[k]||0)+sl; } }); const R=Object.entries(gop).map(([k,sl])=>{ const [ng,g,...m]=k.split('|'); const ma=m.join('|'); const o={ngay:ng, ma, sl}; if (num(g)!==G[ma]) o.gia=num(g); return o; }); if (!R.length) return toast('Nhập số đôi cho ít nhất một dòng (hoặc bấm Bỏ điều chỉnh)'); if (kyHieu(rows)===goc) { closeModal(); return toast(luu ? 'Không có thay đổi – giữ nguyên điều chỉnh đã lưu.' : 'Không có thay đổi – khoản trả giữ nguyên, phần mềm vẫn tự chia.', 5000); } const l=num(t.soTien)-R.reduce((a,x)=>a+x.sl*(x.gia||G[x.ma]),0);
      const go=()=>{ (state.settings.hkdDC=state.settings.hkdDC||{})[khoa]={rows:R, luc:todayD()}; chay(); };
      if (Math.abs(l)>=1) return confirmBox(`Tổng tiền các dòng đang <b>${l>0?'thiếu':'vượt'} ${fmtN(Math.abs(l))} đ</b> so với tiền thực trả. Vẫn lưu? Khoản này sẽ hiện là chưa khớp ở đối chiếu.`, go); go(); }; };
  draw(); }
function vDeXuatVP(m){
  const tab=m.dataset.tab==='lenh'?'lenh':'dx'; m.dataset.tab=tab;
  const ky = selKy && !isRange(selKy) && selKy.length===7 ? selKy : null;
  const tabs=`<div class="tabs"><button data-t="dx" class="${tab==='dx'?'act':''}">① Khoản trả HKD</button><button data-t="lenh" class="${tab==='lenh'?'act':''}">② Lệnh theo hộ</button></div>`;
  let body='', btn='';
  if (tab==='dx') { const D=hkdTheoLanTra(); const c=state.settings.hkdChot; const nHKD=state.orders.filter(o=>o.nguon==='HKD').length, nK=state.orders.filter(o=>o.nguon==='Khau').length;
    btn = `<button class="btn p" id="hkGo" ${state.hkdtt.length?'':'disabled'}>⟲ Tính lại – chốt theo khoản trả HKD</button><button class="btn" id="hkAll" ${state.hkdtt.length?'':'disabled'} title="Chạy liền một mạch: bước 1 → tính giá thành → chuyển ngày nhập kho → cân đối NVL → lập bảng kê mua HKD">Chạy lại toàn bộ</button>`;
    body = (nHKD ? '' : `<div class="bar"><span class="pill warn">Chưa lập lệnh theo khoản trả HKD</span></div>`) + hkdLanTraHtml(D, x=>selHas(x.den)) + hkdNgoaiHtml(D, x=>selHas(x.ky+'-15')) + (nHKD ? (()=>{ const r = isRange(selKy) ? rangeOf(selKy) : selKy.length===7 ? {from:selKy+'-01', to:`${selKy}-${String(daysInMonth(selKy)).padStart(2,'0')}`} : {from:selKy+'-01-01', to:selKy+'-12-31'}; return hkdCanDoiHtml(r.from, r.to); })() : ''); }
  else body=vpLenhHtml(ky);
  m.innerHTML = head(`Đề xuất sản xuất ${fmtKy(ky||selKy)}`, btn) + tabs + body;
  bindKy(); m.querySelectorAll('.tabs button').forEach(b=>b.onclick=()=>guardEdit(()=>{ vpTsHtml.sua=false; m.dataset.tab=b.dataset.t; render(); }));
  if (tab==='dx') { if ($('#ltChiLech')) $('#ltChiLech').onchange=()=>{ hkdLanTraHtml.chiLech=$('#ltChiLech').checked; render(); };
    m.querySelectorAll('tr[data-ltk]').forEach(tr=>tr.onclick=()=>guardEdit(()=>hkdDieuChinh(tr.dataset.ltk)));
    if ($('#hkAll')) $('#hkAll').onclick=()=>guardEdit(()=>{ const fx=(state.settings.nhomFix=state.settings.nhomFix||{}); fx.__chay1127=0; vpChayLaiHoi(); });
    if ($('#hkGo')) $('#hkGo').onclick=()=>guardEdit(()=>{ const OF=o=>kyOf(o.ngayXuatNVL||o.ngaySX); const TT=state.hkdtt.filter(t=>t.hkd && t.khau && num(t.soTien)>0 && (t.denNgay||t.ngay));
      const ds=TT.map(t=>t.tuNgay||t.denNgay||t.ngay).sort(), de=TT.map(t=>t.denNgay||t.ngay).sort(); const st={tu: ky ? ky+'-01' : (ds[0]||''), den: ky ? `${ky}-${String(daysInMonth(ky)).padStart(2,'0')}` : (de[de.length-1]||'')};
      const dem=()=>{ const trong=d=>!!d && (!st.tu || d>=st.tu) && (!st.den || d<=st.den); const C=TT.filter(t=>hkdTrongKy(t,st.tu,st.den)); const kh=C.filter(t=>isLocked(kyOf(t.denNgay||t.ngay))).length;
        const nO=state.orders.filter(o=>!isLocked(OF(o)) && trong(o.ngaySX||o.ngayXuatNVL)).length, nA=state.adjustments.filter(a=>!isLocked(kyOf(a.ngaySX)) && trong(a.ngaySX)).length;
        $('#hkInfo').innerHTML = `<b>${C.length}</b> khoản trả có ngày kết thúc gia công trong khoảng này, tổng <b>${fmtN(sum(C,t=>num(t.soTien)))} đ</b>${kh?` (${kh} khoản thuộc tháng đã khóa – bỏ qua)`:''}.<br>Sẽ <b>xóa ${fmtQ(nO)} lệnh sản xuất</b> và <b>${fmtQ(nA)} dòng cân đối NVL</b> trong khoảng ngày này ở các tháng chưa khóa (mọi khâu, kể cả hoàn thiện và lệnh nhập tay), rồi lập lại lệnh các khâu HKD theo các khoản trả đó. Lệnh ngoài khoảng ngày giữ nguyên; lệnh khâu trước tự sinh (quai, mặt đế, keo) được dò lại toàn bộ.`; $('#hkOK').disabled=!C.length; };
      modal(`<h3>Tính lại – chốt sản lượng theo khoản trả HKD (bước 1)</h3>
        <div class="bar" style="gap:8px;margin:8px 0"><span>Từ ngày</span><input type="date" id="hkTu" value="${st.tu}"><span>đến ngày</span><input type="date" id="hkDen" value="${st.den}"><a href="#" id="hkAll" class="small">Tất cả khoản trả</a></div>
        <div class="small" id="hkInfo" style="line-height:1.6"></div>
        <div class="small mut" style="margin-top:8px"><b>Bước 1:</b> mỗi khoản trả → lệnh mỗi ngày của HKD (số đôi × đơn giá = tiền trả), cơ cấu mã theo nhu cầu bán; quai, mặt đế, keo, đế bán tự sinh theo. Lệnh hoàn thiện (khâu 5) cũ trong khoảng ngày cũng bị xóa. <b>Bước 2:</b> bấm <b>▶ Tính giá thành</b> – phần mềm đề xuất khâu 5 hoàn thiện theo nhu cầu bán, rồi tính giá thành và cân đối NVL.</div>
        <div style="text-align:right;margin-top:14px"><button class="btn" id="hkX">Hủy</button> <button class="btn p" id="hkOK">Đồng ý</button></div>`);
      const doc=()=>{ st.tu=$('#hkTu').value; st.den=$('#hkDen').value; dem(); }; $('#hkTu').onchange=doc; $('#hkDen').onchange=doc; $('#hkAll').onclick=e=>{ e.preventDefault(); $('#hkTu').value=ds[0]||''; $('#hkDen').value=de[de.length-1]||''; doc(); };
      $('#hkX').onclick=closeModal; dem();
      $('#hkOK').onclick=()=>{ if (st.tu && st.den && st.tu>st.den) return toast('Từ ngày phải trước đến ngày'); closeModal();
        const r=hkdChotLap(st.tu, st.den); changed(); render(); toast(`Đã lập ${fmtQ(r.lenh)} lệnh gia công theo khoản trả, ${fmtQ(r.khau)} lệnh khâu trước (quai, mặt đế, keo, đế bán)${r.lech.length?` · ${r.lech.length} khoản trả chưa khớp tuyệt đối`:''}${r.noBom.length?` · ${r.noBom.length} mã chưa có định mức`:''}`, 9000); }; }); return; }
  if (!ky) return;
  vpLenhBind(m, ky);
}
function vpLenhRows(ky){ const items=itemMap(); const OF=o=>kyOf(o.ngayXuatNVL||o.ngaySX);
  return state.orders.filter(o=> ky ? OF(o)===ky : selHas(o.ngayXuatNVL||o.ngaySX)).map(o=>{ const it=items[o.maTP]||{}; const kh=khauOf(it)||{}; const sl=Math.max(0,num(o.slKH)+num(o.dieuChinhTP)); const gc=gcDonGia(o.maTP, o.ngaySX, o); const ks=[...vpKhauGC(o.maTP)];
    return {o, ngay:o.ngaySX, maLenh:o.maLenh, ma:o.maTP, ten:it.ten||'', khau:kh.t||'(chưa xếp khâu)', k:kh.k||'', sl, gc, tien:sum(gc,g=>sl*(g.cho?g.giaCho:g.donGia)), cho:gc.some(g=>g.cho), canHkd: ks.length>0, canHkd2: ks.includes(KHAU_MAY) && ks.includes(KHAU_DAN), nguon:o.nguon}; })
   .sort((a,b)=>(a.k+a.ngay+a.ma).localeCompare(b.k+b.ngay+b.ma)); }
function vpLenhHtml(ky){ const R=vpLenhRows(ky); if (!R.length) return '<div class="note">Kỳ đang xem chưa có lệnh sản xuất. Sang tab ① để lập lệnh theo khoản trả HKD.</div>';
  const g={}; R.forEach(x=>{ const hs = x.canHkd2 ? [[x.o.hkd||'',x.gc.filter(z=>z.khau!==KHAU_MAY)],[x.o.hkd2||'',x.gc.filter(z=>z.khau===KHAU_MAY)]] : [[x.canHkd?(x.o.hkd||''):(x.k==='K1'?'Không tính công riêng (đi cùng đổ đế)':'Nội bộ công ty'), x.gc]];
    hs.forEach(([h,gl])=>{ const kh = x.canHkd2 && gl.some(z=>z.khau===KHAU_MAY) ? 'Khâu 4 – May đế' : x.khau; const key=kh+'|'+h; const y=g[key]||(g[key]={key, kh, h:h||(hkdNoiBoNgay(x.ma, x.ngay)?'Nội bộ công ty (trước khi có HKD)':x.nguon==='Khau'?'Nội bộ công ty (ngoài khoản trả HKD)':'⚠ chưa giao hộ'), n:0, sl:0, tien:0, L:[]}); const t=sum(gl,z=>x.sl*(z.cho?z.giaCho:z.donGia)); y.n++; y.sl+=x.sl; y.tien+=t; y.L.push({x, tien:t}); }); });
  const G=Object.values(g).sort((a,b)=>(a.kh+a.h).localeCompare(b.kh+b.h)); const f=vpLenhHtml.f||(vpLenhHtml.f={q:''}); const chon=G.find(y=>y.key===vpLenhHtml.chon); vpLenhHtml.G=G;
  const L = chon ? chon.L.filter(e=>!f.q || matchQ(f.q, searchText([e.x.maLenh,e.x.ma,e.x.ten]))) : [];
  return `<div class="bar"><span class="small mut">Bấm vào một dòng để xem các lệnh của hộ / bộ phận đó.</span><span class="sp"></span><button class="btn" id="vlXl">${IC.exp}Xuất Excel tất cả lệnh</button></div>
  <div class="tw" style="max-height:none"><table><thead><tr><th>Khâu</th><th>Hộ kinh doanh / bộ phận</th><th class="n">Số lệnh</th><th class="n">Số đôi</th><th class="n">Tiền công theo lệnh</th></tr></thead><tbody>${G.map((y,i)=>`<tr data-gk="${i}" style="cursor:pointer${chon===y?';background:#fef3c7;font-weight:600':''}"><td>${esc(y.kh)}</td><td>${esc(y.h)}</td><td class="n">${y.n}</td><td class="n">${fmtQ(y.sl)}</td><td class="n">${y.tien?fmtN(Math.round(y.tien)):''}</td></tr>`).join('')}<tr class="tot"><td colspan="2">Cộng ${fmtKy(ky||selKy)}</td><td class="n">${fmtQ(R.length)}</td><td></td><td class="n">${fmtN(Math.round(sum(G,y=>y.tien)))}</td></tr></tbody></table></div>
  ${chon ? `<h3 style="margin:16px 0 6px">${esc(chon.kh)} · ${esc(chon.h)}</h3><div class="bar"><input type="text" id="vlQ" placeholder="Lọc mã / lệnh" value="${esc(f.q)}"><span class="small mut">${L.length} / ${chon.L.length} lệnh</span><span class="sp"></span><button class="btn" id="vlDong">✕ Đóng</button></div>
  <div class="tw" style="max-height:55vh"><table data-xl="1"><thead><tr><th>Ngày</th><th>Lệnh</th><th>Mã hàng</th><th>Tên</th><th class="n">Số lượng</th><th class="n">Tiền công</th><th>Nguồn</th></tr></thead><tbody>${L.slice(0,800).map(({x,tien})=>`<tr><td>${fmtD(x.ngay)}</td><td>${esc(x.maLenh)}</td><td>${esc(x.ma)}</td><td>${esc(x.ten)}</td><td class="n">${fmtQ(x.sl)}</td><td class="n">${tien?fmtN(Math.round(tien)):''}</td><td>${esc(NGUON_T[x.nguon]||x.nguon||'')}</td></tr>`).join('')}<tr class="tot"><td colspan="4">Cộng</td><td class="n">${fmtQ(sum(L,e=>e.x.sl))}</td><td class="n">${fmtN(Math.round(sum(L,e=>e.tien)))}</td><td></td></tr></tbody></table>${L.length>800?'<div class="small mut">Chỉ hiện 800 lệnh đầu – dùng ô lọc hoặc xuất Excel để xem đủ.</div>':''}</div>` : ''}`; }
function vpLenhBind(m, ky){ const f=vpLenhHtml.f||{}; const G=vpLenhHtml.G||[];
  m.querySelectorAll('tr[data-gk]').forEach(tr=>tr.onclick=()=>{ const y=G[+tr.dataset.gk]; vpLenhHtml.chon = vpLenhHtml.chon===y.key ? '' : y.key; f.q=''; render(); });
  if ($('#vlQ')) $('#vlQ').onchange=e=>{ f.q=e.target.value.trim(); render(); }; if ($('#vlDong')) $('#vlDong').onclick=()=>{ vpLenhHtml.chon=''; render(); };
  if ($('#vlXl')) $('#vlXl').onclick=()=>exportSheet(`LenhSX_KhauHo_${ky||selKy}.xlsx`, 'LenhSX', vpLenhRows(ky).map(x=>({'Ngày':x.ngay,'Lệnh SX':x.maLenh,'Khâu':x.khau,'Mã hàng':x.ma,'Tên hàng':x.ten,'Số lượng':x.sl,'Hộ thực hiện':x.canHkd?(x.o.hkd||''):'Nội bộ','Hộ may đế':x.canHkd2?(x.o.hkd2||''):'','Tiền công theo lệnh':Math.round(x.tien),'Nguồn':NGUON_T[x.nguon]||x.nguon||''})));
}
function vpTsHtml(){ const p=vpPrm(); const ds=vpHoDan(), dm=vpHoMay(); const items=itemMap();
  const hoKhau=(khau,sel)=>[...new Set([...hkdCuaKhau(khau), ...sel])].sort();
  const cb=(cls,list,sel)=>list.length ? list.map(h=>`<label style="display:inline-block;margin:2px 16px 2px 0"><input type="checkbox" class="${cls}" value="${esc(h)}" ${sel.includes(h)?'checked':''}> ${esc(h)}</label>`).join('') : '<span class="mut">Chưa có hộ nào cho khâu này (nhập ở Đơn giá gia công / Thanh toán HKD).</span>';
  const doDe={}; state.gcp.filter(g=>/^Đổ đế|^Sơn đế/.test(g.khau) && g.hkd).forEach(g=>{ (doDe[g.hkd]=doDe[g.hkd]||new Set()).add(g.ma); });
  const giay=[...new Set(state.gcp.filter(g=>g.khau===KHAU_GIAY && g.hkd).map(g=>g.hkd))];
  const giayMa=state.gcp.filter(g=>g.khau===KHAU_GIAY).map(g=>g.ma); const deGiay=state.items.filter(i=>NB(i.nhom)===N_DE && giayHo(i.ma)).map(i=>i.ma);
  const ex=state.items.find(i=>isFinal(i) && num(i.tonAT)>0);
  return `<div class="box"><h3>A. Số đôi thành phẩm đề xuất làm</h3>
   <div class="small" style="line-height:1.7;margin-bottom:8px">Phần mềm dò từng ngày bán. Sau khi trừ số bán trong ngày, nếu tồn thành phẩm còn lại <b>thấp hơn mức tồn an toàn</b> thì đề xuất làm thêm cho đủ mức đó, cùng ngày.<br>
   <i>Ví dụ:</i> mã TP_DK tồn 20 đôi, ngày 10 bán 30 đôi → còn −10. Tồn an toàn 0 → đề xuất làm <b>10 đôi</b>. Tồn an toàn 15 → đề xuất làm <b>25 đôi</b> (để còn lại 15 đôi).</div>
   <div class="grid2"><div class="fld"><label>Tồn an toàn chung cho mọi mã thành phẩm (đôi)</label><input type="number" min="0" id="vpAT" value="${num(p.tonAT)}" style="max-width:160px"><div class="small mut">Để 0: chỉ làm đúng số đang thiếu, không làm dư. Mã nào cần mức riêng: ghi ở cột <i>Tồn an toàn</i> của mã đó trong Danh mục hàng – mức riêng được ưu tiên hơn mức chung${ex?` (đang có, ví dụ ${esc(ex.ma)}: ${fmtQ(num(ex.tonAT))} đôi)`:''}.</div></div>
   <div class="fld"><label><input type="checkbox" id="vpLo" ${num(p.lo)?'checked':''}> Làm tròn lên theo lô sản xuất</label><div class="small mut">Chỉ dùng khi mỗi lần làm phải đủ một số đôi nhất định. Số đôi một lô ghi ở cột <i>Lô</i> của Danh mục hàng. <i>Ví dụ:</i> lô 12 đôi, thiếu 5 đôi → đề xuất 12 đôi. Không tick: làm đúng số đôi thiếu.</div></div></div></div>
  <div class="box"><h3>A2. Lô dập quai (khâu 2)</h3>
   <div class="small" style="line-height:1.7;margin-bottom:8px">Quai dập theo mẻ: lệnh quai lấy quai còn tồn (kho 155-QU) trước, phần thiếu <b>làm tròn lên bội số lô</b>; quai dư để tồn, đơn sau dùng tiếp. Mỗi lần dập tối đa theo ô bên phải – mã bán chạy thiếu nhiều thì dập nhiều lần.<br><i>Ví dụ:</i> lô 100, tối đa 200/lần: thiếu 90 → lệnh 100 (1 lần); thiếu 450 → lệnh 500 (dập 3 lần: 200 + 200 + 100). Mã quai cần lô riêng: ghi ở cột <i>Lô</i> của mã quai.</div>
   <div class="grid2"><div class="fld"><label>Lô dập quai – làm tròn lên (cái)</label><input type="number" min="0" step="10" id="vpLoQ" value="${num(p.loQuai)}" style="max-width:160px"><div class="small mut">0 = làm đúng số thiếu, không làm tròn.</div></div><div class="fld"><label>Áp dụng lô dập từ ngày</label><input type="date" id="vpLoQT" value="${esc(p.loQuaiTu||'')}" style="max-width:160px"><div class="small mut">Trước ngày này quai cắt vừa đủ, không làm tròn lô.</div></div><div class="fld"><label>Tối đa mỗi lần dập (cái)</label><input type="number" min="0" step="10" id="vpLoQM" value="${num(p.loQuaiMax)}" style="max-width:160px"><div class="small mut">Dùng để ghi số lần dập trên lệnh quai.</div></div></div></div>
  <div class="box"><h3>B. Giao hộ kinh doanh cho lệnh các khâu</h3>
   <div class="tw" style="max-height:none;margin-bottom:10px"><table><thead><tr><th>Khâu</th><th>Hộ thực hiện</th><th>Cách giao</th></tr></thead><tbody>
    <tr><td>Khâu 1 – Pha keo, đổ đế, sơn đế</td><td>${Object.keys(doDe).sort().map(h=>`${esc(h)} <span class="mut">(${doDe[h].size} mã)</span>`).join('<br>')||'<span class="mut">–</span>'}</td><td>Cố định theo mã đế (sheet Phân công). Sửa tại <b>Đơn giá gia công</b>, cột HKD mặc định.</td></tr>
    <tr><td>Giày – gia công trọn công đoạn (từ đế + quai thành giày)</td><td>${giay.map(esc).join(', ')||'<span class="mut">–</span>'}</td><td>Toàn bộ ${giayMa.length} mã giày${deGiay.length?` và đế dùng cho giày (${deGiay.map(esc).join(', ')})`:''}, giá trọn gói – không giao hộ dán / may đế.</td></tr>
    <tr><td>Khâu 2 – Dập liệu, may viền quai</td><td>Tổ quai công ty</td><td>Nội bộ, không giao hộ.</td></tr>
    <tr><td>Khâu 3 – Dán đế + quai</td><td>${ds.map(esc).join(', ')||'<span class="mut">chưa chọn</span>'}</td><td>Linh hoạt theo lệnh – theo cách chọn bên dưới.</td></tr>
    <tr><td>Khâu 4 – May đế</td><td>${dm.map(esc).join(', ')||'<span class="mut">chưa chọn</span>'}</td><td>Linh hoạt theo lệnh – theo cách chọn bên dưới.</td></tr>
    <tr><td>Khâu 5 – Hoàn thiện, đóng gói</td><td>Công ty</td><td>Nội bộ, không giao hộ.</td></tr></tbody></table></div>
   <b>Cách giao lệnh dán đế và may đế:</b>
   <div style="margin:6px 0 0 4px;line-height:1.7"><label><input type="radio" name="vpChia" value="gan" ${p.chia!=='deu'?'checked':''}> <b>Giữ hộ quen của từng mẫu</b></label><div class="small mut" style="margin-left:22px">Mẫu nào trước đây hộ nào làm thì tiếp tục giao hộ đó (lấy theo lệnh các tháng trước và Bảng kê mua HKD). <i>Ví dụ:</i> tháng trước TP_DK dán ở Thòng Xường Nịp → tháng này lệnh TP_DK vẫn giao Thòng Xường Nịp. Mẫu chưa hộ nào làm thì giao cho hộ đang nhận ít đôi nhất trong tháng.</div>
   <label><input type="radio" name="vpChia" value="deu" ${p.chia==='deu'?'checked':''}> <b>Chia đều số đôi giữa các hộ</b></label><div class="small mut" style="margin-left:22px">Không xét hộ đã làm trước đây; mỗi lệnh lần lượt giao cho hộ đang nhận ít đôi nhất trong tháng, để các hộ có lượng việc gần bằng nhau.</div></div>
   <div style="margin-top:10px"><b>Hộ được nhận lệnh dán đế + quai</b> <span class="small mut">(bỏ tick hộ tạm nghỉ)</span><br>${cb('vpD',hoKhau(KHAU_DAN,ds),ds)}</div>
   <div style="margin-top:8px"><b>Hộ được nhận lệnh may đế</b> <span class="small mut">(bỏ tick hộ tạm nghỉ)</span><br>${cb('vpM',hoKhau(KHAU_MAY,dm),dm)}</div>
</div></div>
  <div style="text-align:right">${vpTsHtml.sua?`<button class="btn" id="vpTsH">Hủy</button> <button class="btn p" id="vpTsS">${IC.save}Lưu</button>`:`<button class="btn p" id="vpTsE">${IC.edit}Sửa</button>`}</div>`; }
function vpTsBind(){ const sua=!!vpTsHtml.sua;
  document.querySelectorAll('#vpAT,#vpLo,#vpLoQ,#vpLoQM,input[name=vpChia],input.vpD,input.vpM').forEach(x=>{ x.disabled=!sua; });
  if ($('#vpTsE')) $('#vpTsE').onclick=()=>{ vpTsHtml.sua=true; render(); };
  if ($('#vpTsH')) $('#vpTsH').onclick=()=>{ vpTsHtml.sua=false; render(); };
  if ($('#vpTsS')) $('#vpTsS').onclick=()=>{ vpTsHtml.sua=false; const v=c=>[...document.querySelectorAll('input.'+c+':checked')].map(x=>x.value);
  vpSetPrm({tonAT:Math.max(0,num($('#vpAT').value)), lo:$('#vpLo').checked?1:0, loQuai:Math.max(0,num($('#vpLoQ').value)), loQuaiTu:($('#vpLoQT')||{}).value||'', loQuaiMax:Math.max(0,num($('#vpLoQM').value)), chia:(document.querySelector('input[name=vpChia]:checked')||{}).value||'gan', hkdDan:v('vpD'), hkdMay:v('vpM')}); changed(); toast('Đã lưu tham số đề xuất'); render(); }; }

// ================= Chốt sản lượng theo khoản trả HKD (11/2026) =================
// Mỗi khoản trả (HKD × khâu × từ ngày – đến ngày) → số đôi nhập kho của khâu đó trong kỳ, sao cho số đôi × đơn giá = số tiền trả.
// Cơ cấu mã hàng theo nhu cầu bán dồn ngược qua định mức (tồn mục tiêu 0, tính liên tục qua tháng); số đôi nguyên; dư thành tồn kho.
const KHAU_DODE = ['Đổ đế mặt trên','Đổ đế mặt dưới','Sơn đế'];
const HKD_KEO_SOM=1.5, HKD_LO_NHO=200, HKD_LO_LE=20;   // xếp ngày làm trong kỳ trả: mức kéo sớm tối đa so với làm đều; lô nhỏ làm gọn 1 ngày
const hkdNhomKhau = k => { const t=String(k||'').trim(); return /đổ đế|sơn đế/i.test(t) ? 'DODE' : t; };
const hkdKhauCuaNhom = n => n==='DODE' ? KHAU_DODE : [n];
function hkdGiaMa(t){ // mã hàng + đơn giá / đôi mà khoản trả t có thể chốt
  const im=itemMap(); const ks=hkdKhauCuaNhom(hkdNhomKhau(t.khau)); const d=t.denNgay||t.ngay; const by={};
  state.gcp.forEach(g=>{ if (!ks.includes(g.khau) || !im[g.ma] || !(num(g.donGia)>0)) return; if ((g.tuNgay && d<g.tuNgay) || (g.denNgay && d>g.denNgay)) return;
    const x=by[g.ma]||(by[g.ma]={}); const k=g.khau; const dung=g.hkd===t.hkd; if (g.hkd && !dung) return; if (!x[k] || dung) x[k]={gia:num(g.donGia), dung}; });
  const out={}; Object.entries(by).forEach(([ma,x])=>{ const L=Object.values(x); if (ks.length>1 && !L.some(z=>z.dung)) return; const gia=L.reduce((a,z)=>a+z.gia,0); if (gia>0) out[ma]=gia; });
  // mã đã ghi riêng cho hộ khác (cùng khâu) thì không chốt cho hộ này
  state.gcp.forEach(g=>{ if (ks.includes(g.khau) && g.hkd && g.hkd!==t.hkd && out[g.ma] && !state.gcp.some(z=>z.ma===g.ma && ks.includes(z.khau) && (!z.hkd || z.hkd===t.hkd))) delete out[g.ma]; });
  return out; }
function hkdNhuCau(){ // nhu cầu dồn ngược: thành phần → [(mã bán, tỷ lệ)] ; bán lũy kế theo ngày
  const im=itemMap(); const bomOf={}; state.bom.forEach(b=>{ if (b.loai && b.loai!=='DM') return; (bomOf[b.maTP]=bomOf[b.maTP]||[]).push(b); });
  const ban={}; state.sales.forEach(r=>{ const it=im[r.ma]; if (!r.ngay || !isProd(it)) return; (ban[r.ma]=ban[r.ma]||[]).push([r.ngay, num(r.sl)]); });
  Object.values(ban).forEach(L=>L.sort((a,b)=>a[0].localeCompare(b[0])));
  const dung={}; const di=(goc, ma, tl, sau)=>{ if (sau>10) return; (bomOf[ma]||[]).forEach(b=>{ const c=im[b.maNVL]; if (!isProd(c)) return; const r=tl*num(b.slNVL)/(num(b.slTP)||1); if (/^đôi$/i.test(String(c.dvt||'').trim())) (dung[b.maNVL]=dung[b.maNVL]||[]).push([goc, r]); di(goc, b.maNVL, r, sau+1); }); };
  Object.keys(ban).forEach(f=>{ (dung[f]=dung[f]||[]).push([f,1]); di(f, f, 1, 0); });
  const op=(state.opening||{}).rows||{}; const ton0=ma=>num((op[ma]||{}).sl);
  const banLK=(f, d)=>{ let s=0; const L=ban[f]||[]; for (let i=0;i<L.length && L[i][0]<=d;i++) s+=L[i][1]; return s; };
  return {dung, ton0, banLK, ban}; }
function hkdChiaTien(tien, C){ // C=[{ma, gia, w[]}] – w theo các tầm nhìn; trả {q:{ma:sl}, du}
  const q={}; C.forEach(c=>q[c.ma]=0); let con=tien; const H=C.length?C[0].w.length:0;
  for (let h=0; h<H && con>0; h++) { const w=C.map(c=>Math.max(0, Math.ceil(c.w[h]-1e-9)-q[c.ma])); const tt=C.reduce((a,c,i)=>a+w[i]*c.gia,0); if (tt<=0) continue;
    if (tt>=con) { const l=con/tt; C.forEach((c,i)=>{ const x=Math.floor(l*w[i]+1e-9); q[c.ma]+=x; con-=x*c.gia; }); break; }
    C.forEach((c,i)=>{ q[c.ma]+=w[i]; con-=w[i]*c.gia; }); }
  if (con>0 && C.length) { // còn dư sau mọi tầm nhìn → chia theo tỷ trọng tầm xa nhất (thành tồn kho)
    const w=C.map(c=>Math.max(1e-6, c.w[H-1]||0)); const tt=C.reduce((a,c,i)=>a+w[i]*c.gia,0); const l=con/tt; C.forEach((c,i)=>{ const x=Math.floor(l*w[i]+1e-9); q[c.ma]+=x; con-=x*c.gia; }); }
  // khớp phần lẻ đúng số tiền: quy hoạch động trên các đơn giá
  if (con>0 && C.length) { const g=(a,b)=>b?g(b,a%b):a; const u=C.reduce((a,c)=>g(a,c.gia),0)||1; const gs=C.map(c=>c.gia); const pm=Math.max(...gs), pn=Math.min(...gs); const canCo=Math.max(4*pm, (pn/u)*(pm/u)*u);
    { let doi=true; while (con<canCo && doi) { doi=false; for (const c of C) { if (con>=canCo) break; if (q[c.ma]>0) { q[c.ma]--; con+=c.gia; doi=true; } } } }   // nới bớt vài đôi để phần lẻ đủ lớn, ghép được đúng số tiền
    const T=Math.floor(con/u); const S=C.slice().sort((a,b)=>(b.w[H-1]||0)-(a.w[H-1]||0));
    if (T>0 && T<=200000) { const tr=new Int32Array(T+1).fill(-1); tr[0]=-2; for (let v=1;v<=T;v++) for (let i=0;i<S.length;i++) { const p=S[i].gia/u; if (p<=v && tr[v-p]!==-1) { tr[v]=i; break; } }
      let v=T; while (v>0 && tr[v]===-1) v--; while (v>0) { const c=S[tr[v]]; q[c.ma]++; con-=c.gia; v-=c.gia/u; } } }
  return {q, du:con}; }
function hkdNgayLam(tu, den){ const out=[]; let d=tu; let n=0; while (d<=den && n++<400) { if (isWorkDay(d)) out.push(d); d=addDays(d,1); } return out.length?out:[den]; }
// Lập lại toàn bộ lệnh các tháng chưa khóa theo khoản trả HKD
const hkdKhoa = t => `Trả HKD ${fmtD(t.ngay||t.denNgay)} · ${t.hkd} · ${t.khau} · ${fmtD(t.tuNgay||t.denNgay||t.ngay)}–${fmtD(t.denNgay||t.ngay)}`;
const hkdTrongKy = (t, tu, den) => { const d=t.denNgay||t.ngay; return !!d && (!tu || d>=tu) && (!den || d<=den); };
function hkdChotLap(tu, den){
  const im=itemMap(); const OF=o=>kyOf(o.ngayXuatNVL||o.ngaySX); const out={xoa:0, xoaCD:0, lenh:0, tp:0, khau:0, lech:[], boQua:0, noBom:[]};
  const TT=state.hkdtt.filter(t=>t.hkd && t.khau && num(t.soTien)>0 && (t.denNgay||t.ngay)); const khoaT=t=>isLocked(kyOf(t.denNgay||t.ngay)) || isLocked(kyOf(t.tuNgay||t.denNgay||t.ngay));   /* khoản trả có ngày gia công nằm ở tháng đã khóa (hoặc ngoài khoảng chạy lại): giữ nguyên lệnh cũ */
  const chon=new Set(TT.filter(t=>hkdTrongKy(t,tu,den) && !khoaT(t)).map(hkdKhoa)), kChon=new Set(TT.filter(t=>!hkdTrongKy(t,tu,den) || khoaT(t)).map(hkdKhoa));
  const trong=d=>!!d && (!tu || d>=tu) && (!den || d<=den); const xoaO=o=>!isLocked(OF(o)) && (chon.has(o.thamChieu) || (trong(o.ngaySX||o.ngayXuatNVL) && !(o.nguon==='HKD' && kChon.has(o.thamChieu))));
  { const n0=state.orders.length; state.orders=state.orders.filter(o=>!xoaO(o)); out.xoa=n0-state.orders.length; const a0=state.adjustments.length; state.adjustments=state.adjustments.filter(a=>isLocked(kyOf(a.ngaySX)) || !trong(a.ngaySX)); out.xoaCD=a0-state.adjustments.length; }
  const NC=hkdNhuCau(); state.orders=state.orders.filter(o=>!(o.nguon==='Khau' && !isLocked(OF(o))));   // lệnh khâu trước tự sinh sẽ dò lại sau
  const d00 = tu || (TT.map(t=>t.tuNgay||t.denNgay||t.ngay).sort()[0]||'');   // mốc bắt đầu tạo lệnh
  const bomOf={}; state.bom.forEach(b=>{ if (b.loai && b.loai!=='DM') return; (bomOf[b.maTP]=bomOf[b.maTP]||[]).push(b); });
  // Số dư tại mốc bắt đầu tạo lệnh = tồn đầu năm + nhập từ lệnh trước mốc − dùng cho lệnh trước mốc − bán trước mốc (không âm); nhu cầu chỉ tính từ mốc trở đi
  const lam={}, nhapTr={}, dungTr={}; state.orders.forEach(o=>{ const sl=Math.max(0,num(o.slKH)+num(o.dieuChinhTP)); const d=o.ngaySX||o.ngayXuatNVL||''; if (d00 && d<d00) { nhapTr[o.maTP]=(nhapTr[o.maTP]||0)+sl; (bomOf[o.maTP]||[]).forEach(b=>{ dungTr[b.maNVL]=(dungTr[b.maNVL]||0)+sl*num(b.slNVL)/(num(b.slTP)||1); }); } else lam[o.maTP]=(lam[o.maTP]||0)+sl; });
  const banTruoc={}; const bt=f=>f in banTruoc ? banTruoc[f] : (banTruoc[f]=d00?NC.banLK(f, addDays(d00,-1)):0);
  const tonD_={}; const tonD=ma=>ma in tonD_ ? tonD_[ma] : (tonD_[ma]=Math.max(0, NC.ton0(ma)+(nhapTr[ma]||0)-(dungTr[ma]||0)-bt(ma)));
  out.d00=d00;
  const can=(ma, d)=>{ let s=-tonD(ma)-(lam[ma]||0); (NC.dung[ma]||[]).forEach(([f,r])=>{ let giua=0; if (f!==ma) { const c=tpChuoi(f)||{}; if (c.btp && ma!==c.btp) { giua+=tonD(c.btp); if (c.dan && ma!==c.dan) giua+=tonD(c.dan); } }
    s+=r*Math.max(0, NC.banLK(f,d)-bt(f)-(f===ma?0:tonD(f))-giua); }); return s; };
  const tpCua={}; state.items.forEach(i=>{ if (!isFinal(i)) return; const c=tpChuoi(i.ma); if (c.btp) tpCua[c.btp]=i.ma; if (c.dan) tpCua['~'+c.dan]={tp:i.ma, btp:c.btp}; });
  const coGiaMay = btp => state.gcp.some(g=>g.ma===btp && (g.khau===KHAU_MAY || g.khau===KHAU_GIAY) && num(g.donGia)>0);
  const used=new Set(state.orders.map(o=>o.maLenh)); const seq={}; const maL=(d,p)=>{ const [y,mm,dd]=d.split('-'); let c; do { seq[p+d]=(seq[p+d]||0)+1; c=`${p}${y}-${mm}.${dd}-${String(seq[p+d]).padStart(3,'0')}`; } while (used.has(c)); used.add(c); return c; };
  const them=(d, ma, sl, hkd, ghiChu, tc, p, giaGC)=>{ const o={giaGC:giaGC||'', _id:uid(), maLenh:maL(d,p), ngayXuatNVL:d, ngaySX:d, maTP:ma, loaiDM:'DM', slKH:sl, dieuChinhTP:0, ghiChu, khoa:'', nguon:'HKD', slDX:sl, loaiLenh:'SX', thamChieu:tc||'', kyDX:kyOf(d), hkd:hkd||'', hkd2:''}; state.orders.push(o); lam[ma]=(lam[ma]||0)+sl; if (hkd) ghiTieu(d, ma, sl); return o; };
  const tieu={};
  const ghiTieu=(d, ma, sl)=>(bomOf[ma]||[]).forEach(b=>{ const c=im[b.maNVL]; if (!isProd(c) || !/^đôi$/i.test(String(c.dvt||'').trim())) return; (tieu[b.maNVL]=tieu[b.maNVL]||[]).push([d, sl*num(b.slNVL)/(num(b.slTP)||1)]); });
  const canTieu=(ma, d)=>{ let s=0; (tieu[ma]||[]).forEach(e=>{ if (e[0]<=d) s+=e[1]; }); return s-tonD(ma)-(lam[ma]||0); };
  const TAM=[7,14,30]; let xoay=0;
  /* mã chỉ dùng cho hàng ngừng bán (settings.ngungBan): không chia tiền HKD làm thêm để khỏi tồn; phần đã bán Cty tự làm vừa đủ */
  const NGUNG=new Set(state.settings.ngungBan||[]); const chiNgung=ma=>{ const L=NC.dung[ma]||[]; return NGUNG.size>0 && L.length>0 && L.every(([f])=>NGUNG.has(f)); };
  // Tiền trả nhiều hơn nhu cầu 30 ngày tới → phần dư làm hàng tồn cho các mã bán chạy (xếp theo số bán của tháng), chia theo số bán ±30 ngày quanh kỳ trả
  const nChay=Math.max(0,num(vpPrm().soMaChay)); const chayKy={}; { const th={}; state.sales.forEach(r=>{ const it=im[r.ma]; if (!r.ngay || !isFinal(it)) return; const x=(th[kyOf(r.ngay)]=th[kyOf(r.ngay)]||{}); x[r.ma]=(x[r.ma]||0)+num(r.sl); }); Object.entries(th).forEach(([k,x])=>{ chayKy[k]=new Set(Object.entries(x).sort((a,b)=>b[1]-a[1]).slice(0,nChay).filter(e=>e[1]>0).map(e=>e[0])); }); }
  const banQuanh=(ma, den, chiChay)=>{ const S=chayKy[kyOf(den)]||new Set(); let v=0; (NC.dung[ma]||[]).forEach(([f,r])=>{ if (chiChay && !S.has(f)) return; v+=r*Math.max(0, NC.banLK(f, addDays(den,30))-NC.banLK(f, addDays(den,-31))); }); return v; }; const bac=t=>{ const n=hkdNhomKhau(t.khau); return n==='DODE'?2 : n===KHAU_DAN?1 : 0; };
  TT.filter(t=>hkdTrongKy(t,tu,den)).sort((a,b)=>bac(a)-bac(b) || ((a.denNgay||a.ngay)+(a.tuNgay||'')).localeCompare((b.denNgay||b.ngay)+(b.tuNgay||''))).forEach(t=>{
    const den=t.denNgay||t.ngay, tu=t.tuNgay||den; if (isLocked(kyOf(den)) || isLocked(kyOf(tu))) { out.boQua++; return; }
    const G=hkdGiaMa(t); const C=Object.keys(G).filter(ma=>!chiNgung(ma)).map(ma=>{ const co=!!tieu[ma]; const nh=TAM.map(h=>Math.max(co?canTieu(ma, addDays(den,h)):0, can(ma, addDays(den,h)))); const n30=Math.max(0, nh[nh.length-1]); const bc=banQuanh(ma, den, true); return {ma, gia:G[ma], w:[co?canTieu(ma, den):0, co?canTieu(ma, addDays(den,3)):0, ...nh, n30+1000*bc, n30+1000*bc+1000*banQuanh(ma, den, false)]}; });   // trước hết đủ cho khâu sau đã chốt (kịp ngày), rồi mới theo nhu cầu bán
    if (!C.length) { out.lech.push({t, du:num(t.soTien), lyDo:'Chưa có mã hàng nào có đơn giá gia công cho hộ / khâu này'}); return; }
    const dc=(state.settings.hkdDC||{})[hkdKhoa(t)]; let r;
    if (dc && Array.isArray(dc.rows) && dc.rows.length) { const q={}; let tt=0; dc.rows.forEach(x=>{ const sl=Math.round(num(x.sl)); if (G[x.ma] && sl>0) { q[x.ma]=(q[x.ma]||0)+sl; tt+=sl*(num(x.gia)>0?num(x.gia):G[x.ma]); } }); r={q, du:num(t.soTien)-tt}; out.dc=(out.dc||0)+1; if (Math.abs(r.du)>0.5) out.lech.push({t, du:r.du, lyDo:'Đã điều chỉnh tay – tổng chưa bằng tiền trả'}); }   // khoản đã điều chỉnh tay: giữ đúng số đôi đã chốt
    else { r=hkdChiaTien(num(t.soTien), C); if (Math.abs(r.du)>0.5) out.lech.push({t, du:r.du, lyDo:'Đơn giá không chia hết số tiền trả'}); }
    const days=hkdNgayLam(tu, den); const tc=hkdKhoa(t); const gc=`Chốt theo khoản trả ${t.hkd} · ${fmtD(tu)}–${fmtD(den)}`;
    if (dc && Array.isArray(dc.rows) && dc.rows.some(x=>x.ngay)) { dc.rows.forEach(x=>{ const sl=Math.round(num(x.sl)); if (G[x.ma] && sl>0) { const d = x.ngay && x.ngay>=tu && x.ngay<=den ? x.ngay : days[0]; them(d, x.ma, sl, t.hkd, gc.replace('Chốt theo','Điều chỉnh tay –')+(num(x.gia)>0 && num(x.gia)!==G[x.ma]?` · đơn giá thực trả ${fmtN(num(x.gia))} đ`:''), tc, 'LH', num(x.gia)>0 && num(x.gia)!==G[x.ma] ? num(x.gia) : ''); out.lenh++; } }); return; }   // khoản điều chỉnh tay: giữ đúng ngày, mã, số đôi
    // Rải ngày trong kỳ gia công của khoản trả: ngày nào khâu sau (hoặc bán hàng) cần thì hàng phải có trước – làm đủ nhu cầu tới 2 ngày làm việc kế tiếp; phần còn dư của khoản trả rải đều các ngày còn lại
    // Xếp ngày làm: HKD làm mỗi ngày gần như nhau → tổng số đôi của khoản trả chia đều các ngày làm việc trong kỳ (mức ngày = tổng ÷ số ngày).
    // Ngày nào khâu sau đã có lệnh dùng tới (hoặc chính mã đó được bán) thì mã đó phải có kịp ngày – phần bắt buộc xếp trước; còn lại lấp cho đủ mức ngày, mã cần sớm làm trước. Không cắt lô lẻ dưới HKD_LO_LE đôi.
    { const n=days.length; const tr=addDays(tu,-1); const c=x=>Math.max(0, Math.ceil(x-1e-9)); const toi=i=> i+1<n ? addDays(days[i+1],-1) : den;
      const IT=Object.entries(r.q).filter(([,v])=>v>0).map(([ma,sl])=>{ const co=!!tieu[ma]; const nhuCau=d=>Math.max(co?canTieu(ma,d):-1e9, can(ma,d));
        const cung=d=>{ let v=0, v0=0; (tieu[ma]||[]).forEach(e=>{ if (e[0]<=tr) v0+=e[1]; else if (e[0]<=d) v+=e[1]; }); (NC.dung[ma]||[]).forEach(([f,r])=>{ if (f!==ma) return; v0+=r*Math.max(0, NC.banLK(f,tr)-bt(f)); v+=r*Math.max(0, NC.banLK(f,d)-Math.max(bt(f), NC.banLK(f,tr))); }); return v-Math.max(0, tonD(ma)+(lam[ma]||0)-v0); };
        const H=days.map((d,i)=>Math.min(sl, c(cung(toi(i))))); for (let i=1;i<n;i++) H[i]=Math.max(H[i], H[i-1]); let u=days.findIndex((d,i)=>nhuCau(toi(i))>0); if (u<0) u=n;
        return {ma, sl, H, u, da:0, lam:days.map(()=>0)}; });
      const Q=sum(IT, x=>x.sl); let daTong=0;
      days.forEach((d,i)=>{ IT.forEach(x=>{ const y=x.H[i]-x.da; if (y>0) { x.lam[i]+=y; x.da+=y; daTong+=y; } });
        let room = (i===n-1 ? Q : Math.ceil(Q*(i+1)/n)) - daTong; if (room<=0) return;
        const hang=IT.filter(x=>x.da<x.sl).sort((a,b)=>a.u-b.u || (b.sl-b.da)-(a.sl-a.da) || a.ma.localeCompare(b.ma));
        for (const x of hang) { if (room<=0) break; const con=x.sl-x.da; let y=Math.min(room, con); if (i<n-1) { if (con-y>0 && con-y<HKD_LO_LE) y=con; else if (y<con && y<HKD_LO_LE) continue; } x.lam[i]+=y; x.da+=y; daTong+=y; room-=y; } });
      IT.forEach(x=>days.forEach((d,i)=>{ if (x.lam[i]>0) { them(d, x.ma, x.lam[i], t.hkd, gc, tc, 'LH'); out.lenh++; } })); } });
  const g=genSubOrders(); hkdGanHoDan(); out.khau=state.orders.filter(o=>o.nguon==='Khau' && !isLocked(OF(o))).length; out.noBom=g.noBomList||[];
  [...new Set(state.orders.map(OF).filter(k=>k && !isLocked(k)))].forEach(k=>{ try { markProposed(k); } catch(e){} });
  state.settings.hkdChot={luc:todayD(), tu:tu||'', den:den||'', lech:out.lech.map(x=>({ngay:x.t.ngay, hkd:x.t.hkd, khau:x.t.khau, tu:x.t.tuNgay, den:x.t.denNgay, du:x.du, lyDo:x.lyDo}))};
  calcCache=null; return out; }
// Bước 2 (chạy khi bấm ▶ Tính giá thành) – khâu 5 hoàn thiện theo nhu cầu bán, không phụ thuộc khoản trả HKD:
// tồn thành phẩm xuống dưới nửa số ngày tồn thì làm lên đủ số ngày tồn (mã bán chạy / mã còn lại); không vượt số dép đã may / đã dán đang có.
const TC_HT = 'Hoàn thiện theo nhu cầu bán';
function hkdHoanThien(){ const out={tp:0, thieu:0, maChay:0, xoa:0}; const OF=o=>kyOf(o.ngayXuatNVL||o.ngaySX);
  { const n0=state.orders.length; state.orders=state.orders.filter(o=>!((o.thamChieu===TC_HT || o.nguon==='Khau') && !isLocked(OF(o)))); out.xoa=n0-state.orders.length; }
  const NC=hkdNhuCau(); const coGiaMay = btp => state.gcp.some(g=>g.ma===btp && (g.khau===KHAU_MAY || g.khau===KHAU_GIAY) && num(g.donGia)>0);
  const used=new Set(state.orders.map(o=>o.maLenh)); const seq={}; const maL=d=>{ const [y,mm,dd]=d.split('-'); let c; do { seq[d]=(seq[d]||0)+1; c=`LT${y}-${mm}.${dd}-${String(seq[d]).padStart(3,'0')}`; } while (used.has(c)); used.add(c); return c; };
  const them=(d, ma, sl, hkd, ghiChu)=>{ state.orders.push({_id:uid(), maLenh:maL(d), ngayXuatNVL:d, ngaySX:d, maTP:ma, loaiDM:'DM', slKH:sl, dieuChinhTP:0, ghiChu, khoa:'', nguon:'HKD', slDX:sl, loaiLenh:'SX', thamChieu:TC_HT, kyDX:kyOf(d), hkd:'', hkd2:''}); };
  const trongKy=()=>true;
  { const pr=vpPrm(); const nChay=Math.max(0,num(pr.soMaChay)), tChay=Math.max(1,num(pr.tonChay)), tThuong=Math.max(1,num(pr.tonThuong));
    const F=[...new Map(state.items.filter(i=>isFinal(i) && tpChuoi(i.ma).btp).map(i=>[i.ma,i])).values()]; const banN={}; state.sales.forEach(r=>{ if (!r.ngay) return; const x=banN[r.ma]||(banN[r.ma]={}); x[r.ngay]=(x[r.ngay]||0)+num(r.sl); });
    const chay={}; { const th={}; F.forEach(i=>Object.entries(banN[i.ma]||{}).forEach(([d,q])=>{ const k=kyOf(d); const x=(th[k]=th[k]||{}); const y=x[i.ma]||(x[i.ma]={q:0,n:0}); y.q+=q; if (q>0) y.n++; }));
      Object.entries(th).forEach(([k,x])=>{ chay[k]=new Set(Object.entries(x).sort((a,b)=>b[1].q-a[1].q || b[1].n-a[1].n).slice(0,nChay).filter(e=>e[1].q>0).map(e=>e[0])); }); }
    const nhapN={}; state.orders.forEach(o=>{ const d=o.ngaySX; if (!d) return; const x=nhapN[o.maTP]||(nhapN[o.maTP]={}); x[d]=(x[d]||0)+Math.max(0,num(o.slKH)+num(o.dieuChinhTP)); });
    const ds=[...state.sales.map(r=>r.ngay), ...state.orders.map(o=>o.ngaySX)].filter(Boolean).sort(); const d0=ds[0], d1=ds[ds.length-1]; out.thieu=0; out.maChay={};
    if (d0) F.forEach(i=>{ const c=tpChuoi(i.ma); const src = coGiaMay(c.btp) || !c.dan ? c.btp : c.dan; const B=banN[i.ma]||{}, NS=nhapN[src]||{}, NT=nhapN[i.ma]||{}; if (!Object.keys(B).length && !Object.keys(NS).length) return;
      const tuHKD=hkdTuCuaMa(src); const tronGoi = state.gcp.some(g=>g.ma===src && g.khau===KHAU_GIAY && num(g.donGia)>0);   /* giày: HKD làm trọn đến hoàn thiện → nhận về là thành phẩm, không để tồn ở dạng đã may */
      let ton=NC.ton0(i.ma), co=NC.ton0(src) + (src!==c.btp ? NC.ton0(c.btp) : 0); const ban=(d,n)=>{ let s=0; for (let k=0;k<n;k++) s+=B[addDays(d,k)]||0; return s; };
      for (let d=d0; d<=d1; d=addDays(d,1)) { co+=NS[d]||0; const daCo=NT[d]||0; ton+=daCo; co-=daCo;
        const truocHKD=!!tuHKD && d<tuHKD; if (trongKy(d) && !isLocked(kyOf(d)) && isWorkDay(d)) { const fast=(chay[kyOf(d)]||new Set()).has(i.ma); let can=0;
          const N=fast?tChay:tThuong; if (ton<ban(d, Math.max(1, Math.ceil(N/2)))) can=ban(d,N)-ton;   // tồn xuống dưới nửa số ngày thì làm lên đủ N ngày bán
          const slH = tronGoi ? Math.max(0, Math.floor(Math.max(0,co)+1e-9)) : Math.max(0, Math.min(Math.floor(Math.max(0,co)+1e-9), Math.ceil(can-1e-9)));   /* hàng HKD giao: làm theo mức tồn N ngày; giày trọn gói: nhập thành phẩm hết số HKD giao */
          let kN=1; while (kN<10 && !isWorkDay(addDays(d,kN))) kN++;   /* Cty tự làm: chỉ vừa đủ bán tới ngày làm việc kế tiếp, không làm để tồn */
          const tuLam=Math.max(0, Math.ceil(ban(d,kN)-(ton+slH)-1e-9)); const sl=slH+tuLam; const noiBo=tuLam>0; if (sl>0) { them(d, i.ma, sl, '', (tronGoi && slH>0 ? 'Giày HKD làm trọn đến hoàn thiện · nhập thành phẩm theo số HKD giao' : fast?`Hoàn thiện theo nhu cầu bán · mã bán chạy, tồn ${tChay} ngày bán`:`Hoàn thiện theo nhu cầu bán · tồn ${tThuong} ngày bán`)+(noiBo?(truocHKD?` · Cty tự làm ${fmtQ(tuLam)} đôi vừa đủ bán`:` · HKD giao không đủ, Cty tự làm ${fmtQ(tuLam)} đôi vừa đủ bán`):'')); out.tp++; if (noiBo) out.noiBo=(out.noiBo||0)+tuLam; ton+=sl; co=Math.max(0, co-sl); if (fast) out.maChay[i.ma]=1; } }
        ton-=B[d]||0; if (ton<-1e-9) { if (trongKy(d)) out.thieu+=-ton; ton=0; } } }); out.maChay=Object.keys(out.maChay).length; }
  const g=genSubOrders(); hkdGanHoDan(); out.noBom=g.noBomList||[]; calcCache=null; return out; }
// Cân đối hàng HKD giao so với bán theo từng thành phẩm (để xem khoản trả đã phân mã hợp lý chưa): dư / thiếu và gợi ý
function hkdCanDoiTP(tu, den){ const im=itemMap(); const NC=hkdNhuCau(); const coGiaMay = btp => state.gcp.some(g=>g.ma===btp && (g.khau===KHAU_MAY || g.khau===KHAU_GIAY) && num(g.donGia)>0);
  const giaoN={}; state.orders.forEach(o=>{ if (o.nguon!=='HKD' || o.thamChieu===TC_HT || !o.ngaySX) return; (giaoN[o.maTP]=giaoN[o.maTP]||[]).push([o.ngaySX, Math.max(0,num(o.slKH)+num(o.dieuChinhTP)), o.hkd]); });
  const cov={}; state.hkdtt.forEach(t=>{ const d=t.denNgay||t.ngay, a=t.tuNgay||d; if (!d || !t.khau || !(num(t.soTien)>0)) return; const x=cov[t.khau]||(cov[t.khau]={tu:a, den:d}); if (a<x.tu) x.tu=a; if (d>x.den) x.den=d; });   // chỉ kiểm tra trong phạm vi ngày có trả tiền HKD của khâu đó
  const tu0=tu, den0=den; const rows=[]; state.items.filter(i=>isFinal(i) && tpChuoi(i.ma).btp).forEach(i=>{ const c=tpChuoi(i.ma); const may=coGiaMay(c.btp); const src = may || !c.dan ? c.btp : c.dan; const G=giaoN[src]||[], B=NC.ban[i.ma]||[];
    const kh = may ? (/^BTP_G/.test(c.btp)||state.gcp.some(g=>g.ma===c.btp&&g.khau===KHAU_GIAY) ? KHAU_GIAY : KHAU_MAY) : KHAU_DAN; const cv=cov[kh]; if (!cv) return; const tu = !tu0 || cv.tu>tu0 ? cv.tu : tu0, den = !den0 || cv.den<den0 ? cv.den : den0; if (tu>den) return;
    const tong=(L, a, b)=>L.reduce((s,e)=>s+((!a || e[0]>=a) && (!b || e[0]<=b) ? e[1] : 0),0); const truoc=addDays(tu,-1);
    const dau = Math.max(0, NC.ton0(i.ma)+NC.ton0(src)+(src!==c.btp?NC.ton0(c.btp):0)+tong(G,'',truoc)-tong(B,'',truoc));   // phần bán trước khi có khoản trả không tính là thiếu của kỳ này
    const giao=tong(G,tu,den), ban=tong(B,tu,den); if (!giao && !ban && Math.abs(dau)<0.5) return; const cuoi=dau+giao-ban; const ng=den&&tu ? Math.max(1,(new Date(den)-new Date(tu))/864e5+1) : 30; const banNgay=ban/ng;
    const gia=(state.gcp.find(g=>g.ma===src && g.khau===kh && num(g.donGia)>0)||{}).donGia||0;
    let goiY=''; if (cuoi<-0.5) goiY=`Thiếu ${fmtQ(Math.round(-cuoi))} đôi: bổ sung khoản trả ${kh}${gia?` ≈ ${fmtN(Math.round(-cuoi)*gia)} đ`:''} hoặc tồn đầu kỳ`+(gia?'':' · mã chưa có đơn giá gia công nên không được chốt theo khoản trả');
      else if (banNgay>0 && cuoi/banNgay>45) goiY=`Dư ≈ ${fmtQ(Math.round(cuoi/banNgay))} ngày bán: HKD giao nhiều hơn bán – kiểm tra đơn giá / khoản trả của khâu ${kh}`; else if (!ban && giao>0) goiY='HKD có giao nhưng kỳ này không bán – hàng nằm tồn';
    rows.push({ma:i.ma, ten:i.ten||'', khau:kh, tu, den, dau, giao, ban, cuoi, goiY}); });
  return rows.sort((a,b)=>a.cuoi-b.cuoi); }
function hkdCanDoiHtml(tu, den){ const R=hkdCanDoiTP(tu, den); if (!R.length) return ''; const th=R.filter(x=>x.cuoi<-0.5), du=R.filter(x=>x.cuoi>0.5);
  return `<details class="gon" data-mo="candoi" ${hkdGon.candoi?'open':''}><summary><b>Hàng HKD giao so với bán – theo thành phẩm</b> <span class="pill ${th.length?'warn':'ok'}">${th.length} mã HKD giao không đủ · ${fmtQ(Math.round(-sum(th,x=>x.cuoi)))} đôi Cty tự làm</span> <span class="pill">${du.length} mã dư · ${fmtQ(Math.round(sum(du,x=>x.cuoi)))} đôi</span> <span class="small mut">bấm để xem</span></summary><div class="bar"><span class="small mut">Chỉ kiểm tra trong <b>phạm vi ngày có khoản trả HKD</b> của khâu cuối (cột Phạm vi); bán trước phạm vi đó không tính là thiếu. Tồn đầu gồm thành phẩm + dép đã may / đã dán.</span></div>
  <div class="tw" style="max-height:48vh"><table><thead><tr><th>Mã thành phẩm</th><th>Tên</th><th>Khâu HKD cuối</th><th>Phạm vi kiểm tra</th><th class="n">Tồn đầu</th><th class="n">HKD giao trong kỳ</th><th class="n">Bán trong kỳ</th><th class="n">Dư (+) / Thiếu (−)</th><th>Gợi ý</th></tr></thead><tbody>${R.map(x=>`<tr><td>${esc(x.ma)}</td><td>${esc(x.ten)}</td><td>${esc(x.khau)}</td><td>${fmtD(x.tu)} – ${fmtD(x.den)}</td><td class="n">${fmtQ(Math.round(x.dau))}</td><td class="n">${fmtQ(Math.round(x.giao))}</td><td class="n">${fmtQ(Math.round(x.ban))}</td><td class="n ${x.cuoi<-0.5?'neg':''}">${fmtQ(Math.round(x.cuoi))}</td><td class="small" style="white-space:normal;min-width:260px">${esc(x.goiY)}</td></tr>`).join('')}<tr class="tot"><td colspan="4">Cộng ${R.length} mã</td><td class="n">${fmtQ(Math.round(sum(R,x=>x.dau)))}</td><td class="n">${fmtQ(Math.round(sum(R,x=>x.giao)))}</td><td class="n">${fmtQ(Math.round(sum(R,x=>x.ban)))}</td><td class="n">${fmtQ(Math.round(sum(R,x=>x.cuoi)))}</td><td></td></tr></tbody></table></div></details>`; }
// Đối chiếu công nợ HKD theo từng lần trả: tiền công theo lệnh (nhập kho của khâu trong kỳ trả) so với tiền thực trả
function hkdTheoLanTra(){ const C=calc(); const G=[]; Object.values(C.periods).forEach(P=>(P.gcRows||[]).forEach(g=>G.push(g))); const dung=new Set();
  const KH=new Set(state.hkdtt.map(hkdKhoa)); const tcL={}; state.orders.forEach(o=>{ if (o.thamChieu && KH.has(o.thamChieu)) tcL[o.maLenh]=o.thamChieu; });   /* lệnh lập theo khoản trả nào thì chỉ tính cho khoản trả đó (kỳ gia công của hai khoản có thể trùng ngày) */
  const rows=state.hkdtt.filter(t=>t.hkd && num(t.soTien)).map(t=>{ const den=t.denNgay||t.ngay, tu=t.tuNgay||den; const kh=hkdKhoa(t); const n=hkdNhomKhau(t.khau); const ks=hkdKhauCuaNhom(n); let sl=0, slSon=0, tt=0; const ma=new Set();
      G.forEach((g,i)=>{ if (g.hkd!==t.hkd || !ks.includes(g.khau)) return; const tc=tcL[g.maLenh]; if (tc ? tc!==kh : (dung.has(i) || g.ngay<tu || g.ngay>den)) return; dung.add(i); tt+=g.tt; ma.add(g.maLenh); if (n!=='DODE' || g.khau!=='Sơn đế') sl+=g.sl; else slSon+=g.sl; }); sl=sl||slSon;
      return {khoa:hkdKhoa(t), dc:!!(state.settings.hkdDC||{})[hkdKhoa(t)], ngay:t.ngay, hkd:t.hkd, khau:t.khau, tu, den, tra:num(t.soTien), sl, nLenh:ma.size, cong:tt, lech:num(t.soTien)-tt}; }).sort((a,b)=>(a.den+a.hkd).localeCompare(b.den+b.hkd));
  const ngoai={}; G.forEach((g,i)=>{ if (dung.has(i) || !(g.tt>0)) return; const k=(g.hkd||HKD_TRONG)+'|'+g.khau+'|'+kyOf(g.ngay); const x=ngoai[k]||(ngoai[k]={hkd:g.hkd||HKD_TRONG, khau:g.khau, ky:kyOf(g.ngay), sl:0, cong:0}); x.sl+=g.sl; x.cong+=g.tt; });
  return {rows, ngoai:Object.values(ngoai).sort((a,b)=>(a.ky+a.hkd+a.khau).localeCompare(b.ky+b.hkd+b.khau))}; }

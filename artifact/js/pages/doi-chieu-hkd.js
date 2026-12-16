/* Màn hình Bảng kê gia công theo hộ kinh doanh (ngày, mã, tên, số lượng, đơn giá, thành tiền) + đối chiếu tiền thực trả */
'use strict';
const HKD_TRONG='(chưa ghi HKD trên lệnh)';
function hkdDCData(p){
  const rows=(p.gcRows||[]); const by={}; const get=h=>by[h]||(by[h]={hkd:h, sl:0, cong:0, cho:0, tra:0, bk:0, bkSL:0, khau:{}});
  state.hkdbk.forEach(b=>{ if (b._new || !b.ngay || !selHas(b.ngay)) return; const x=get(b.hkd||'(không ghi HKD)'); x.bk+=num(b.tt); x.bkSL+=num(b.sl); });
  rows.forEach(g=>{ const x=get(g.hkd||HKD_TRONG); x.sl+=g.sl; x.cong+=g.tt; if (g.cho) x.cho+=g.sl*g.giaCho; const k=x.khau[g.khau]||(x.khau[g.khau]={sl:0,tt:0}); k.sl+=g.sl; k.tt+=g.tt; });
  state.hkdtt.forEach(t=>{ const d=t.denNgay||t.ngay; if (!d || !selHas(d)) return; get(t.hkd||'(không ghi HKD)').tra+=num(t.soTien); });
  return Object.values(by).sort((a,b)=>a.hkd.localeCompare(b.hkd));
}
const hkdKetLuan = x => { const d=x.tra-x.cong; if (!x.cong && x.tra) return 'Có thực trả, chưa có lệnh ghi cho HKD này'; if (x.cong && !x.tra) return 'Chưa có khoản thực trả trong kỳ'; return Math.abs(d)<1 ? 'Khớp tiền' : (d>0 ? 'Trả nhiều hơn bảng kê' : 'Trả ít hơn bảng kê (còn nợ HKD)'); };
// Bảng kê: mỗi dòng = 1 lệnh × 1 khâu gia công
function hkdBangKe(p, hkd){ const items=itemMap(); return (p?p.gcRows||[]:[]).filter(g=>!hkd || (g.hkd||HKD_TRONG)===hkd).slice().sort((a,b)=>((a.hkd||'~')+a.ngay+a.maLenh).localeCompare((b.hkd||'~')+b.ngay+b.maLenh)).map((g,i)=>({stt:i+1, ngay:g.ngay, hkd:g.hkd||HKD_TRONG, khau:g.khau, maLenh:g.maLenh, ma:g.ma, ten:(items[g.ma]||{}).ten||'', dvt:(items[g.ma]||{}).dvt||'', sl:g.sl, donGia:g.cho?g.giaCho:g.donGia, tt:g.tt, ghiChu:g.cho?'Đơn giá chờ duyệt – chưa tính tiền':''})); }
function vHkdDC(m){
  const tab=['dc','lenh','lt'].includes(m.dataset.tab)?m.dataset.tab:'bk'; m.dataset.tab=tab;
  const tabs=`<div class="tabs tabs-hkd"><button data-t="bk" class="${tab==='bk'?'act':''}">Bảng kê mua HKD</button><button data-t="lenh" class="${tab==='lenh'?'act':''}">Tiền công tính theo lệnh sản xuất</button><button data-t="lt" class="${tab==='lt'?'act':''}">Đối chiếu theo từng lần trả</button><button data-t="dc" class="${tab==='dc'?'act':''}">Tổng hợp & đối chiếu</button></div>`;
  const bindTabs=()=>m.querySelectorAll('.tabs-hkd button').forEach(b=>b.onclick=()=>guardEdit(()=>{ m.dataset.tab=b.dataset.t; render(); }));
  if (tab==='bk') { vGrid('hkdbk'); const t=document.createElement('div'); t.innerHTML=tabs; const anchor=m.querySelector('.toolbar')||m.querySelector('.top'); if (anchor) anchor.after(t.firstChild); else m.prepend(t.firstChild); bindTabs();
    const add=m.querySelector('#xl'); if (add) { const b=document.createElement('button'); b.className='btn btn-os'; b.id='m02'; b.title='Lập Mẫu số 02/TNDN (Thông tư 20/2026/TT-BTC) từ các dòng bảng kê của kỳ đang xem để in / xuất Excel'; b.textContent='🖨 Mẫu 02/TNDN'; add.before(b); b.onclick=()=>guardEdit(()=>m02Dialog());
      const l=document.createElement('button'); l.className='btn pri'; l.id='bkLap'; l.title='Lập bảng kê mua HKD của kỳ đang xem từ các lệnh sản xuất theo khoản trả HKD: mỗi ngày – hộ – công đoạn – mã hàng – số đôi – đơn giá. Dòng tự lập trước đó trong kỳ được thay mới; dòng bạn nhập tay giữ nguyên.'; l.textContent='⟲ Lập bảng kê'; { const ks=document.querySelector('#main .tbl-l .ksel'); if (ks) { l.style.marginLeft='10px'; ks.after(l); } else add.before(l); } l.onclick=()=>guardEdit(()=>{ const r=hkdBangKeLap(); changed(); render(); toast(r.n ? `Đã lập ${fmtQ(r.n)} dòng bảng kê · ${fmtN(Math.round(r.tt))} đ cho ${r.hkd} hộ${r.tay?` · giữ nguyên ${r.tay} dòng nhập tay (kiểm tra kẻo trùng)`:''}${r.khoa?` · bỏ qua ${r.khoa} tháng đã khóa`:''}` : 'Kỳ đang xem chưa có lệnh HKD theo khoản trả – chạy bước 1 ở Đề xuất sản xuất trước.', 9000); });
      const c=document.createElement('button'); c.className='btn btn-os'; c.id='s1a'; c.title='Lập Sổ doanh thu bán hàng hóa, dịch vụ – Mẫu S1a-HKD (Thông tư 152/2025/TT-BTC) cho từng hộ kinh doanh từ bảng kê của kỳ đang xem'; c.textContent='📒 Sổ S1a-HKD'; add.before(c); c.onclick=()=>guardEdit(()=>s1aDialog()); { const L=document.querySelector('#main .tbl-l'); if (L && l.parentElement===L) { l.style.marginLeft='4px'; l.after(b); b.after(c); [l,b,c].forEach(x=>x.classList.add('row1')); } } } return; }
  if (tab==='lt') { const D=hkdTheoLanTra(); m.innerHTML = head(`Bảng kê mua HKD ${fmtKy(selKy)}`, `<button class="btn" id="xl">${IC.exp}Xuất Excel</button>`) + tabs + hkdLanTraHtml(D, x=>selHas(x.den)) + hkdNgoaiHtml(D, x=>selHas(x.ky+'-15')); bindKy(); bindTabs(); if ($('#ltChiLech')) $('#ltChiLech').onchange=()=>{ hkdLanTraHtml.chiLech=$('#ltChiLech').checked; render(); }; m.querySelectorAll('tr[data-ltk]').forEach(tr=>tr.onclick=()=>guardEdit(()=>hkdDieuChinh(tr.dataset.ltk))); $('#xl').onclick=()=>{ const t=m.querySelector('.tw table'); if (t) exportDomTable(t, 'DoiChieu_HKD_TheoLanTra.xlsx', 'TheoLanTra'); }; return; }
  const p=P(); const items=itemMap(); const R = p ? hkdDCData(p) : [];
  const hs=[...new Set((p?p.gcRows||[]:[]).map(g=>g.hkd||HKD_TRONG))].sort(); const hf=hs.includes(m.dataset.hkd)?m.dataset.hkd:''; m.dataset.hkd=hf;
  let body;
  if (tab==='dc') body = R.length ? table([
    {t:'Hộ kinh doanh',f:x=>x.hkd},{t:'Số lượng theo bảng kê',n:1,d:0,f:x=>x.bkSL,sum:1},{t:'Thành tiền theo bảng kê mua HKD',n:1,f:x=>x.bk,sum:1},{t:'Số lượng theo lệnh SX',n:1,d:0,f:x=>x.sl,sum:1},{t:'Tiền công theo lệnh SX (vào giá thành)',n:1,f:x=>x.cong,sum:1},{t:'Chênh (bảng kê − lệnh)',n:1,f:x=>x.bk-x.cong,sum:1},{t:'Thực trả',n:1,f:x=>x.tra,sum:1},{t:'Chênh (thực trả − bảng kê)',n:1,f:x=>x.tra-x.bk,sum:1}
  ], R, {total:true, h:'65vh'}) : '<div class="note">Kỳ này chưa có bảng kê, lệnh sản xuất có tiền gia công hay khoản thực trả nào.</div>';
  else { const D=hkdBangKe(p, hf).filter(x=>!search || matchQ(search, searchText([x.maLenh,x.ma,x.ten,x.hkd,x.khau])));
    body = table([{t:'STT',n:1,f:x=>x.stt},{t:'Ngày',f:x=>fmtD(x.ngay)},{t:'Hộ kinh doanh',f:x=>x.hkd},{t:'Công đoạn',f:x=>x.khau},{t:'Mã lệnh',f:x=>x.maLenh},{t:'Mã hàng',f:x=>x.ma},{t:'Tên hàng',f:x=>x.ten},{t:'ĐVT',f:x=>x.dvt},{t:'Số lượng',n:1,d:0,f:x=>x.sl,sum:1},{t:'Đơn giá (đ)',n:1,f:x=>x.donGia},{t:'Thành tiền (đ)',n:1,f:x=>x.tt,sum:1},{t:'Ghi chú',f:x=>x.ghiChu}], D, {total:true, h:'65vh', freeze:3}); }
  m.innerHTML = head(`Bảng kê mua HKD ${fmtKy(selKy)}`, `<button class="btn" id="xl">${IC.exp}Xuất Excel</button>`) + tabs +
    `<div class="bar">${tab==='lenh'?`<select id="hkdF"><option value="">Mọi hộ kinh doanh</option>${hs.map(h=>`<option ${h===hf?'selected':''}>${esc(h)}</option>`).join('')}</select><input type="text" id="q" placeholder="Lọc theo lệnh / mã / tên" value="${esc(search)}">`:''}</div>` + body;
  bindKy(); bindSearch(); bindTabs();
  if ($('#hkdF')) $('#hkdF').onchange=e=>{ m.dataset.hkd=e.target.value; render(); };
  $('#xl').onclick=()=>{ const wb=XW.book_new(); const D=hkdBangKe(p, hf);
    XW.book_append_sheet(wb, XW.json_to_sheet(R.map(x=>({'Hộ kinh doanh':x.hkd,'SL theo bảng kê':round(x.bkSL,2),'Thành tiền theo bảng kê':Math.round(x.bk),'SL theo lệnh SX':round(x.sl,2),'Tiền công theo lệnh SX':Math.round(x.cong),'Chênh (bảng kê − lệnh)':Math.round(x.bk-x.cong),'Thực trả':Math.round(x.tra),'Chênh (thực trả − bảng kê)':Math.round(x.tra-x.bk)}))), 'DoiChieu');
    XW.book_append_sheet(wb, XW.json_to_sheet(D.map(x=>({'STT':x.stt,'Ngày':x.ngay,'Hộ kinh doanh':x.hkd,'Công đoạn':x.khau,'Mã lệnh':x.maLenh,'Mã hàng':x.ma,'Tên hàng':x.ten,'ĐVT':x.dvt,'Số lượng':round(x.sl,2),'Đơn giá (đ)':x.donGia,'Thành tiền (đ)':Math.round(x.tt),'Ghi chú':x.ghiChu}))), 'TheoLenhSX');
    saveWb(wb, `DoiChieu_HKD_${selKy}.xlsx`); };
}

/* Lập bảng kê mua HKD từ lệnh theo khoản trả (tiền công đã tính ở giá thành): gộp theo ngày – hộ – công đoạn – mã – đơn giá. Không gồm Cty Vĩnh Thuận (có hóa đơn GTGT) */
const BK_TULAP='Tự lập từ lệnh theo khoản trả';
function hkdBangKeLap(){ const C=calc(); const out={n:0, tt:0, hkd:0, tay:0, khoa:0}; const khoaK=new Set(); const g={};
  const ngTra={}; state.hkdtt.forEach(t=>{ if (t.hkd) ngTra[hkdKhoa(t)]=t.ngay||''; }); const traLenh={}; state.orders.forEach(o=>{ if (o.thamChieu && ngTra[o.thamChieu]!=null) traLenh[o.maLenh]=ngTra[o.thamChieu]; });   /* ngày trả tiền của lệnh = ngày chi của khoản trả HKD mà lệnh thuộc về */
  Object.values(C.periods).forEach(P=>(P.gcRows||[]).forEach(x=>{ if (!x.hkd || x.hkd===DV_VINHTHUAN || !(x.tt>0) || !x.ngay || !selHas(x.ngay)) return; if (isLocked(kyOf(x.ngay))) { khoaK.add(kyOf(x.ngay)); return; }
    const tra=traLenh[x.maLenh]||''; const k=[x.ngay, x.hkd, x.khau, x.ma, Math.round(num(x.donGia)*100)/100, tra].join('|'); const y=g[k]||(g[k]={ngay:x.ngay, hkd:x.hkd, khau:x.khau, ma:x.ma, donGia:num(x.donGia), ngayTra:tra, sl:0, tt:0}); y.sl+=num(x.sl); y.tt+=num(x.tt); }));
  const trong=r=>r.ngay && selHas(r.ngay) && !isLocked(kyOf(r.ngay));
  state.hkdbk=state.hkdbk.filter(r=>!(trong(r) && String(r.ghiChu||'').startsWith(BK_TULAP))); out.tay=state.hkdbk.filter(r=>!r._new && trong(r)).length;
  const hs=new Set(); Object.values(g).sort((a,b)=>(a.ngay+a.hkd+a.khau+a.ma).localeCompare(b.ngay+b.hkd+b.khau+b.ma)).forEach(y=>{ state.hkdbk.push({_id:uid(), ngay:y.ngay, hkd:y.hkd, khau:y.khau, ma:y.ma, sl:Math.round(y.sl*100)/100, donGia:Math.round(y.donGia), tt:Math.round(y.tt), ghiChu:BK_TULAP, ngayTra:y.ngayTra||''}); out.n++; out.tt+=Math.round(y.tt); hs.add(y.hkd); });
  out.hkd=hs.size; out.khoa=khoaK.size; return out; }

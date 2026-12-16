/* Màn hình Tổng hợp bán hàng theo mặt hàng */
'use strict';
// ---- Bán hàng ----
function vBanHang(m){
  const p=P(); if(!p) return noData(m);
  const items=itemMap();
  const byTP={}; p.sales.forEach(x=>{ const it=items[x.ma]||{}; const r=byTP[x.ma]||(byTP[x.ma]={ma:x.ma, ten:it.ten||'', nhom:it.nhom||'', dvt:it.dvt||'', sl:0, ds:0, gvTT:0, lai:0, hd:new Set()}); r.sl+=num(x.sl); r.ds+=num(x.ds); r.gvTT+=num(x.gv)*num(x.sl); r.lai+=num(x.lai); if (x.hoaDon) r.hd.add(x.hoaDon); });
  const totDS = sum(Object.values(byTP), r=>r.ds);
  const rows = Object.values(byTP).map(r=>{ const n=p.nxt.find(x=>x.ma===r.ma)||{}; return {...r, gb:r.sl?r.ds/r.sl:0, gv:r.sl?r.gvTT/r.sl:0, tl:r.ds?r.lai/r.ds:0, tt:totDS?r.ds/totDS:0, soHD:r.hd.size, ton:n.closeSL||0}; })
    .filter(r=>!search || matchQ(search, [r.ma,r.ten,r.nhom].join(' '))).sort((a,b)=>b.ds-a.ds);
  m.innerHTML = head(`Tổng hợp bán hàng theo mặt hàng ${isRange(selKy)||selKy.length===4?'':'tháng '}${fmtKy(selKy)}`, `<button class="btn" id="xl">${IC.exp}Xuất Excel</button>`) +
  `<div class="cards" style="margin:8px 0"><div class="card"><div class="l">Doanh số</div><div class="v">${fmtN(p.doanhSo)}</div></div><div class="card"><div class="l">Giá vốn hàng bán</div><div class="v">${fmtN(p.doanhSo-p.lai)}</div></div><div class="card"><div class="l">Lãi gộp</div><div class="v">${fmtN(p.lai)}</div></div></div>
  <div class="bar"><input type="text" id="q" placeholder="Tìm mã / tên" value="${esc(search)}" style="width:220px"></div>` +
  table([{t:'Mã',f:x=>x.ma},{t:'Mặt hàng',f:x=>x.ten},{t:'Nhóm',f:x=>x.nhom},{t:'ĐVT',f:x=>x.dvt},{t:'SL bán',n:1,d:2,f:x=>x.sl,sum:1},{t:'Đơn giá bán BQ',n:1,f:x=>x.gb},{t:'Doanh số',n:1,f:x=>x.ds,sum:1},{t:'Tỷ trọng doanh số',n:1,f:x=>x.tt,fmt:fmtP},{t:'Giá vốn',n:1,f:x=>x.gv},{t:'Giá vốn hàng bán',n:1,f:x=>x.gvTT,sum:1},{t:'Lãi gộp',n:1,f:x=>x.lai,sum:1},{t:'Tỷ lệ lãi',n:1,f:x=>x.tl,fmt:fmtP}], rows, {total:true, freeze:2, click:true});
  bindKy(); bindSearch();
  { const ci=[...m.querySelectorAll('.tw > table thead th')].findIndex(h=>h.textContent.replace('▼','').trim()==='Mã'); m.querySelectorAll('tbody tr[data-i]').forEach(tr=>{ const td=tr.children[ci]; if (td) { td.classList.add('lnkc'); td.title='Bấm để xem các dòng bán hàng của mã này'; } tr.onclick=e=>{ if (e.target.closest('a,button')) return; banDetail(rows[+tr.dataset.i], p); }; }); }
  $('#xl').onclick=()=>exportSheet(`TongHopBanHang_${selKy}.xlsx`, 'TheoMatHang', rows.map(x=>({'Mã':x.ma,'Mặt hàng':x.ten,'Nhóm':x.nhom,'ĐVT':x.dvt,'SL bán':x.sl,'Đơn giá bán BQ':x.gb,'Doanh số':x.ds,'Tỷ trọng doanh số':x.tt,'Giá vốn':x.gv,'Giá vốn hàng bán':x.gvTT,'Lãi gộp':x.lai,'Tỷ lệ lãi':x.tl})));
}
// Chi tiết bán hàng của 1 mã (bấm từ Tổng hợp bán hàng): từng dòng hóa đơn bán trong kỳ → cộng đúng bằng dòng tổng hợp
function banDetail(r, p){ const L=p.sales.filter(x=>x.ma===r.ma).map(x=>({ngay:x.ngay, hd:x.hoaDon||'', kh:x.khach||'', sl:num(x.sl), gb:num(x.sl)?num(x.ds)/num(x.sl):0, ds:num(x.ds), gv:num(x.gv), gvTT:num(x.gv)*num(x.sl), lai:num(x.lai)})).sort((a,b)=>String(a.ngay).localeCompare(String(b.ngay)) || String(a.hd).localeCompare(String(b.hd)));
  L.forEach(x=>x.tl=x.ds?x.lai/x.ds:0);
  modal(`<div class="tcm-h"><h3>Chi tiết bán hàng: ${esc(r.ma)} – ${esc(r.ten||'')}</h3><button class="tcm-x" id="mc2" title="Đóng" aria-label="Đóng">${IC.x}</button></div>
  <div class="mut small" style="margin:-2px 0 8px">${esc(fmtKy(selKy))} · ${L.length} dòng bán · ${r.soHD} hóa đơn</div>
  ${table([{t:'Ngày',f:x=>fmtD(x.ngay)},{t:'Số hóa đơn',f:x=>x.hd},{t:'Tên khách hàng',f:x=>x.kh},{t:'SL bán',n:1,d:2,f:x=>x.sl,sum:1},{t:'Đơn giá bán',n:1,f:x=>x.gb},{t:'Doanh số',n:1,f:x=>x.ds,sum:1},{t:'Giá vốn',n:1,f:x=>x.gv},{t:'Giá vốn hàng bán',n:1,f:x=>x.gvTT,sum:1},{t:'Lãi gộp',n:1,f:x=>x.lai,sum:1},{t:'Tỷ lệ lãi',n:1,f:x=>x.tl,fmt:fmtP}], L, {total:true, freeze:2})}
  <div style="text-align:right;margin-top:10px"><button class="btn" id="bdXl">${IC.exp}Xuất Excel</button> <button class="btn p" id="mclose">Đóng</button></div>`);
  { const inn=$('#modal .in'); if (inn) { inn.style.maxWidth='min(1300px,96vw)'; const tw=inn.querySelector('.tw'); if (tw) tw.style.maxHeight='66vh'; } }
  $('#mclose').onclick=$('#mc2').onclick=()=>closeModal();
  $('#bdXl').onclick=()=>exportSheet(`BanHang_${r.ma}_${selKy}.xlsx`, 'ChiTietBan', L.map(x=>({'Ngày':x.ngay,'Số hóa đơn':x.hd,'Tên khách hàng':x.kh,'SL bán':x.sl,'Đơn giá bán':x.gb,'Doanh số':x.ds,'Giá vốn':x.gv,'Giá vốn hàng bán':x.gvTT,'Lãi gộp':x.lai,'Tỷ lệ lãi':x.tl}))); }

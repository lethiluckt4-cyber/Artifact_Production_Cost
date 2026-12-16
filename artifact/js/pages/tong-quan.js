/* Màn hình Tổng quan */
'use strict';
// ---- Tổng quan ----
function vTongQuan(m){
  const p = P(); if (!p) return noData(m);
  const bien = p.doanhSo ? p.lai/p.doanhSo : 0; const items=itemMap();
  const c = calc(); const prio = p.nxt.filter(x=>x.risk==='RỦI RO CAO' || (x.status && x.status.includes('cần mua'))).slice(0,40);
  const warns = c.warnings.length;
  const kys = c.list.filter(k=>selKyHas(k)); const caps = kys.map(capMonth); const nl = sum(caps,x=>x.nangLuc); const cn = caps.length ? sum(caps,x=>x.cn)/caps.length : 0; const hs = nl ? p.qdNK/nl : null;
  const nkBy = d => sum((c.rcvAll||[]).filter(r=>selHas(r.d) && r.o.dong===d), r=>r.sl);
  m.innerHTML = head(`Tổng quan điều hành ${isRange(selKy)?'':(selKy.length===4?'':'tháng ')}${fmtKy(selKy)}`) + emptyNote() +
  `<div class="cards">
    <div class="card"><div class="l">Doanh số bán</div><div class="v">${fmtN(p.doanhSo)}</div></div>
    <div class="card"><div class="l">Tổng lãi gộp</div><div class="v">${fmtN(p.lai)}</div><div class="s">Biên lợi nhuận ${fmtP(bien)}</div></div>
    <div class="card"><div class="l">Thành phẩm nhập kho</div><div class="v">${fmtQ(p.slNK||0)}</div></div>
    <div class="card"><div class="l">Giá trị thành phẩm nhập kho (155)</div><div class="v">${fmtN(p.c154NK||0)}</div></div>
    <div class="card"><div class="l">Năng lực công nhân</div><div class="v">${hs==null?'–':fmtP(hs)}</div></div>
    <div class="card"><div class="l">Giá trị tồn cuối kỳ</div><div class="v">${fmtN(p.tonCuoi)}</div><div class="s">${p.nxt.filter(x=>x.closeSL<-1e-9).length} mã âm kho</div></div>
    <div class="card"><div class="l">Cảnh báo dữ liệu</div><div class="v">${warns}</div><div class="s">${prio.length?`${prio.length} mã rủi ro tồn kho – xem Cảnh báo & kiểm tra`:(warns?'Xem mục Cảnh báo & kiểm tra':'Dữ liệu sạch')}</div></div>
  </div>
  `;
  bindKy(); bindSeed();
  m.querySelectorAll('[data-go]').forEach(a=>a.onclick=e=>{ e.preventDefault(); view=a.dataset.go; if(view==='giathanh') m.dataset.tab='tp'; render(); });
}
function tpSummary(p){
  const byTP = {};
  p.orders.forEach(o=>{ const x=byTP[o.maTP]||(byTP[o.maTP]={ma:o.maTP, cd:o.cd, dong:o.dong, sl:0, qd:0, c621:0, c622:0, c627:0, c154:0, lenh:0}); x.sl+=o.slTH; x.qd+=o.qd; x.c621+=o.c621-(o.cBTP||0); x.cBTP=(x.cBTP||0)+(o.cBTP||0); x.cGC=(x.cGC||0)+(o.cGC||0); x.c622+=o.c622; x.c627+=o.c627; x.c154+=o.c154; x.lenh++; });
  const items=itemMap();
  return Object.values(byTP).map(x=>{ const s=p.sales.filter(z=>z.ma===x.ma); const slBan=sum(s,z=>z.sl), ds=sum(s,z=>z.ds); x.ten=(items[x.ma]||{}).ten||''; x.dvt=(items[x.ma]||{}).dvt||''; x.gtdv = x.sl? x.c154/x.sl : 0; x.gv = p.giaVon[x.ma]||0; x.gb = slBan? ds/slBan : 0; x.slBan=slBan; x.ds=ds; x.lai=sum(s,z=>z.lai); x.tl = x.ds ? x.lai/x.ds : 0; x.ton=(p.close[x.ma]||{}).sl||0; return x; }).sort((a,b)=>(a.dong||'').localeCompare(b.dong||'')||a.ma.localeCompare(b.ma));
}
function tpSummaryTable(p, cfg){
  return table([
    {t:'Mã sản phẩm',f:x=>x.ma},{t:'Tên sản phẩm',f:x=>x.ten},{t:'Nhóm',f:x=>(itemMap()[x.ma]||{}).nhom||''},{t:'Lệnh',n:1,f:x=>x.lenh},{t:'SL sản xuất',n:1,d:2,f:x=>x.sl,sum:1},{t:'ĐVT',f:x=>x.dvt},{t:'621 NVL mua',n:1,f:x=>x.c621,sum:1},{t:'BTP khâu trước',n:1,f:x=>x.cBTP||0,sum:1},{t:'Gia công HKD',n:1,f:x=>x.cGC||0,sum:1},{t:'622',n:1,f:x=>x.c622,sum:1},{t:'627',n:1,f:x=>x.c627,sum:1},{t:'Giá thành 154',n:1,f:x=>x.c154,sum:1},{t:'Giá thành/đv',n:1,f:x=>x.gtdv},{t:'Đơn giá bình quân',n:1,f:x=>x.gv},{t:'SL bán',n:1,d:2,f:x=>x.slBan,sum:1},{t:'Giá bán BQ',n:1,f:x=>x.gb},{t:'Lãi gộp',n:1,f:x=>x.lai,sum:1},{t:'Tỷ lệ lãi',n:1,f:x=>x.tl,fmt:fmtP},{t:'Tồn cuối kỳ',n:1,d:2,f:x=>x.ton}
  ], tpSummary(p), {total:true, h:'55vh', freeze:2, cfg});
}

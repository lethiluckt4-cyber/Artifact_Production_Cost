/* Màn hình Tổng hợp năm */
'use strict';
// ---- Năm ----
function vNam(m){
  const c=calc(); const y=workYear();
  const rows = Array.from({length:12},(_,i)=>{ const ky=`${y}-${String(i+1).padStart(2,'0')}`; const p=c.periods[ky]; const cm=capMonth(ky); return {ky, lenh:p?p.orders.length:0, slNK:p?p.slNK:0, qdNK:p?p.qdNK:0, nk:p?p.c154NK:0, s154:p?p.sum154:0, dd:p?p.ddCK:0, ds:p?p.doanhSo:0, lai:p?p.lai:0, ton:p?p.tonCuoi:0, cn:cm.cn, nl:cm.nangLuc, hs:cm.nangLuc&&p?p.qdNK/cm.nangLuc:null, has:!!p}; });
  const T={ds:sum(rows,x=>x.ds), lai:sum(rows,x=>x.lai), nl:sum(rows,x=>x.nl), qd:sum(rows,x=>x.qdNK)}; const lastR=rows.filter(x=>x.has).pop()||{};
  const tab = m.dataset.ntab==='th' ? 'th' : 'nam'; m.dataset.ntab=tab;
  const tabs = `<div class="tabs"><button data-t="nam" class="${tab==='nam'?'act':''}">Tổng hợp năm</button><button data-t="th" class="${tab==='th'?'act':''}">Tổng hợp 154 theo tháng</button></div>`;
  if (tab==='th') { const R=tongHop154(y);
    m.innerHTML = head(`Tổng hợp năm ${y}`, `<button class="btn" id="xl">${IC.exp}Xuất Excel</button>`) + tabs +
    `<div class="tw" style="max-height:none"><table><thead><tr><th>Chỉ tiêu</th>${Array.from({length:12},(_,i)=>`<th class="n">T${i+1}</th>`).join('')}<th class="n">Cả năm</th></tr></thead><tbody>${R.map(r=>`<tr${/^Tổng giá thành|^Cộng CP|^Lãi gộp/.test(r.t)?' style="font-weight:600"':''}><td style="white-space:normal;min-width:260px">${esc(r.t)}</td>${r.v.map(v=>`<td class="n ${v<0?'neg':''}">${v?fmtN(v):''}</td>`).join('')}<td class="n">${r.tot?fmtN(r.tot):''}</td></tr>`).join('')}</tbody></table></div>`;
    bindKy(); m.querySelectorAll('.tabs button').forEach(b=>b.onclick=()=>{ m.dataset.ntab=b.dataset.t; render(); });
    $('#xl').onclick=()=>{ const wb=XW.book_new(); const ws=XW.aoa_to_sheet([['Chỉ tiêu', ...Array.from({length:12},(_,i)=>'T'+(i+1)), 'Cả năm'], ...R.map(r=>[r.t, ...r.v.map(v=>round(v,0)), round(r.tot,0)])]); ws['!freeze']={x:1,y:1}; XW.book_append_sheet(wb, ws, 'TongHop154'); saveWb(wb, `TongHop154_${y}.xlsx`); };
    return; }
  m.innerHTML = head(`Tổng hợp năm ${y}`, `<button class="btn" id="xl">${IC.exp}Xuất Excel</button>`) + tabs +
  `<div class="tw"><table><thead><tr><th>Tháng</th><th class="n">Số lệnh</th><th class="n">SL sản xuất (SP nhập kho)</th><th class="n">Giá trị SX 154 (nhập kho)</th><th class="n">CP sản xuất phát sinh</th><th class="n">Dở dang cuối kỳ</th><th class="n">Hệ số sử dụng năng lực</th><th class="n">Doanh số bán</th><th class="n">Tổng lãi gộp</th><th class="n">Biên LN</th><th class="n">Tồn cuối kho</th></tr></thead><tbody>${rows.map(x=>`<tr><td>${fmtKy(x.ky)}</td><td class="n">${x.lenh||''}</td><td class="n">${x.slNK?fmtN(x.slNK):''}</td><td class="n">${x.nk?fmtN(x.nk):''}</td><td class="n">${x.s154?fmtN(x.s154):''}</td><td class="n">${x.dd?fmtN(x.dd):''}</td><td class="n">${x.hs==null?'':fmtP(x.hs)}</td><td class="n">${x.ds?fmtN(x.ds):''}</td><td class="n">${x.lai?fmtN(x.lai):''}</td><td class="n">${x.ds?fmtP(x.lai/x.ds):''}</td><td class="n">${x.has?fmtN(x.ton):''}</td></tr>`).join('')}
  <tr class="tot"><td>Tổng cộng</td><td class="n">${fmtN(sum(rows,x=>x.lenh))}</td><td class="n">${fmtN(sum(rows,x=>x.slNK))}</td><td class="n">${fmtN(sum(rows,x=>x.nk))}</td><td class="n">${fmtN(sum(rows,x=>x.s154))}</td><td class="n">${fmtN(lastR.dd||0)}</td><td class="n">${T.nl?fmtP(T.qd/T.nl):''}</td><td class="n">${fmtN(T.ds)}</td><td class="n">${fmtN(T.lai)}</td><td class="n">${T.ds?fmtP(T.lai/T.ds):''}</td><td class="n">${fmtN(lastR.ton||0)}</td></tr></tbody></table></div>
  `;
  bindKy(); m.querySelectorAll('.tabs button').forEach(b=>b.onclick=()=>{ m.dataset.ntab=b.dataset.t; render(); }); $('#xl').onclick=()=>exportSheet(`TongHop_${y}.xlsx`,'Nam', rows.map(x=>({'Tháng':x.ky,'Số lệnh':x.lenh,'SL sản xuất':round(x.slNK,2),'Giá trị SX 154':round(x.nk,0),'CP sản xuất phát sinh':round(x.s154,0),'Dở dang cuối kỳ':round(x.dd,0),'Hệ số sử dụng năng lực':x.hs==null?'':round(x.hs,4),'Doanh số bán':round(x.ds,0),'Tổng lãi gộp':round(x.lai,0),'Biên LN':x.ds?round(x.lai/x.ds,4):0,'Tồn cuối kho':round(x.ton,0)})));
}

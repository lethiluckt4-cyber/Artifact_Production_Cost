/* Màn hình Tổng hợp năm */
'use strict';
// ---- Năm ----
function vNam(m){
  const c=calc(); const y=workYear();
  const rows = Array.from({length:12},(_,i)=>{ const ky=`${y}-${String(i+1).padStart(2,'0')}`; const p=c.periods[ky]; const cm=capMonth(ky); return {ky, lenh:p?p.orders.length:0, slNK:p?p.slNK:0, qdNK:p?p.qdNK:0, nk:p?p.c154NK:0, s154:p?p.sum154:0, dd:p?p.ddCK:0, ds:p?p.doanhSo:0, lai:p?p.lai:0, ton:p?p.tonCuoi:0, cn:cm.cn, nl:cm.nangLuc, hs:cm.nangLuc&&p?p.qdNK/cm.nangLuc:null, has:!!p}; });
  const T={ds:sum(rows,x=>x.ds), lai:sum(rows,x=>x.lai), nl:sum(rows,x=>x.nl), qd:sum(rows,x=>x.qdNK)}; const lastR=rows.filter(x=>x.has).pop()||{};
  m.innerHTML = head(`Tổng hợp năm ${y}`, `<button class="btn" id="xl">${IC.exp}Xuất Excel</button>`) +
  `<div class="tw"><table><thead><tr><th>Tháng</th><th class="n">Số lệnh</th><th class="n">SL sản xuất (SP nhập kho)</th><th class="n">Giá trị SX 154 (nhập kho)</th><th class="n">CP sản xuất phát sinh</th><th class="n">Dở dang cuối kỳ</th><th class="n">Hệ số sử dụng năng lực</th><th class="n">Doanh số bán</th><th class="n">Tổng lãi gộp</th><th class="n">Biên LN</th><th class="n">Tồn cuối kho</th></tr></thead><tbody>${rows.map(x=>`<tr><td>${fmtKy(x.ky)}</td><td class="n">${x.lenh||''}</td><td class="n">${x.slNK?fmtN(x.slNK):''}</td><td class="n">${x.nk?fmtN(x.nk):''}</td><td class="n">${x.s154?fmtN(x.s154):''}</td><td class="n">${x.dd?fmtN(x.dd):''}</td><td class="n">${x.hs==null?'':fmtP(x.hs)}</td><td class="n">${x.ds?fmtN(x.ds):''}</td><td class="n">${x.lai?fmtN(x.lai):''}</td><td class="n">${x.ds?fmtP(x.lai/x.ds):''}</td><td class="n">${x.has?fmtN(x.ton):''}</td></tr>`).join('')}
  <tr class="tot"><td>Tổng cộng</td><td class="n">${fmtN(sum(rows,x=>x.lenh))}</td><td class="n">${fmtN(sum(rows,x=>x.slNK))}</td><td class="n">${fmtN(sum(rows,x=>x.nk))}</td><td class="n">${fmtN(sum(rows,x=>x.s154))}</td><td class="n">${fmtN(lastR.dd||0)}</td><td class="n">${T.nl?fmtP(T.qd/T.nl):''}</td><td class="n">${fmtN(T.ds)}</td><td class="n">${fmtN(T.lai)}</td><td class="n">${T.ds?fmtP(T.lai/T.ds):''}</td><td class="n">${fmtN(lastR.ton||0)}</td></tr></tbody></table></div>
  `;
  bindKy(); $('#xl').onclick=()=>exportSheet(`TongHop_${y}.xlsx`,'Nam', rows.map(x=>({'Tháng':x.ky,'Số lệnh':x.lenh,'SL sản xuất':round(x.slNK,2),'Giá trị SX 154':round(x.nk,0),'CP sản xuất phát sinh':round(x.s154,0),'Dở dang cuối kỳ':round(x.dd,0),'Hệ số sử dụng năng lực':x.hs==null?'':round(x.hs,4),'Doanh số bán':round(x.ds,0),'Tổng lãi gộp':round(x.lai,0),'Biên LN':x.ds?round(x.lai/x.ds,4):0,'Tồn cuối kho':round(x.ton,0)})));
}

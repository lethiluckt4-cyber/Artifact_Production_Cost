//# Màn hình Tổng hợp năm
// ---- Năm ----
function vNam(m){
  const c=calc(); const y=curYear(); const tab = m.dataset.tab==='c154' ? 'c154' : 'thang'; m.dataset.tab=tab;
  const kys = Array.from({length:12},(_,i)=>`${y}-${String(i+1).padStart(2,'0')}`);
  const tabs = `<div class="tabs"><button data-t="thang" class="${tab==='thang'?'act':''}">Theo tháng</button><button data-t="c154" class="${tab==='c154'?'act':''}">Tổng hợp 154 theo tháng</button></div>`;
  let body='';
  if (tab==='thang') {
    const rows = kys.map(ky=>{ const p=c.periods[ky]; return {ky, slSX:p?p.slSX:0, s154:p?p.sum154:0, ds:p?p.doanhSo:0, lai:p?p.lai:0, ton:p?p.tonCuoi:0, lenh:p?p.orders.length:0, has:!!p}; });
    body = table([{t:'Tháng',f:x=>fmtKy(x.ky)},{t:'Số lệnh',n:1,f:x=>x.lenh,sum:1},{t:'SL sản xuất',n:1,d:2,f:x=>x.slSX,sum:1},{t:'Giá trị SX 154',n:1,f:x=>x.s154,sum:1},{t:'Doanh số bán',n:1,f:x=>x.ds,sum:1},{t:'Tổng lãi gộp',n:1,f:x=>x.lai,sum:1},{t:'Biên LN',n:1,f:x=>x.ds?x.lai/x.ds:0,fmt:fmtP},{t:'Tồn cuối kho',n:1,f:x=>x.ton}], rows, {total:true});
  } else {
    // Tổng hợp TK 154 theo tháng: dở dang đầu kỳ + chi phí phát sinh (621 + 622 + 627) − dở dang cuối kỳ = giá thành thành phẩm nhập kho.
    // Phần mềm tính giá thành theo lệnh hoàn thành trong tháng nên không có sản phẩm dở dang (đầu kỳ / cuối kỳ = 0).
    const P = kys.map(k=>{ const p=c.periods[k]; return p && (p.orders.length || p.sum621) ? p : null; });
    const v = f => P.map(p=>p?f(p):null);
    const R = [
      {t:'CP SXKD dở dang đầu kỳ (154)', v:v(p=>0), sum:'first'},
      {t:'CP NVL trực tiếp (621)', v:v(p=>p.sum621)},
      {t:'CP nhân công trực tiếp (622)', v:v(p=>p.sum622)},
      {t:'CP sản xuất chung (627)', v:v(p=>p.sum627)},
      {t:'Tổng chi phí phát sinh trong kỳ', v:v(p=>p.sum621+p.sum622+p.sum627), b:1},
      {t:'CP SXKD dở dang cuối kỳ (154)', v:v(p=>0), sum:'last'},
      {t:'Giá thành thành phẩm nhập kho (154 → 155)', v:v(p=>p.sum154), b:1},
      {t:'Sản lượng nhập kho', v:v(p=>p.slSX), d:2},
      {t:'Giá thành bình quân / đơn vị', v:v(p=>p.slSX?p.sum154/p.slSX:0), avg:1},
      {t:'Số lệnh sản xuất', v:v(p=>p.orders.length)},
      {t:'Kiểm tra chênh lệch (phải bằng 0)', v:v(p=>Math.round(p.sum621+p.sum622+p.sum627-p.sum154))},
    ];
    const yr = r => { const xs=r.v.filter(x=>x!=null); if (!xs.length) return null; if (r.sum==='first') return xs[0]; if (r.sum==='last') return xs[xs.length-1]; if (r.avg) { const sl=sum(P.filter(Boolean),p=>p.slSX); return sl?sum(P.filter(Boolean),p=>p.sum154)/sl:0; } return sum(xs); };
    const cell = (x,d,b) => x==null ? '<td class="n"></td>' : `<td class="n ${x<0?'neg':''}" ${b?'style="font-weight:600"':''}>${esc(fmtN(x,d||0))}</td>`;
    body = `<div class="tw"><table><thead><tr><th style="min-width:330px">Chỉ tiêu</th>${kys.map((k,i)=>`<th class="n">T${i+1}</th>`).join('')}<th class="n">Cả năm</th></tr></thead><tbody>
      ${R.map(r=>`<tr><td ${r.b?'style="font-weight:600"':''}>${esc(r.t)}</td>${r.v.map(x=>cell(x,r.d,r.b)).join('')}${cell(yr(r),r.d,1)}</tr>`).join('')}
    </tbody></table></div><div class="small mut" style="margin-top:6px">Giá thành tính theo lệnh sản xuất hoàn thành trong tháng nên không có sản phẩm dở dang. Tháng trống = chưa có lệnh sản xuất.</div>`;
  }
  m.innerHTML = head(`Tổng hợp năm ${y}`, `<button class="btn" id="xl">${IC('xlOut')}Xuất Excel</button>`) + tabs + body;
  bindKy(); m.querySelectorAll('.tabs button').forEach(b=>b.onclick=()=>{ m.dataset.tab=b.dataset.t; render(); });
  $('#xl').onclick=()=>exportDomTable(m.querySelector('.tw table'), tab==='c154' ? `TongHop154_${y}.xlsx` : `TongHop_${y}.xlsx`, tab==='c154' ? 'TongHop154' : 'Nam');
}

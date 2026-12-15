// ---- Năm ----
function vNam(m){
  const c=calc(); const y=workYear();
  const rows = Array.from({length:12},(_,i)=>{ const ky=`${y}-${String(i+1).padStart(2,'0')}`; const p=c.periods[ky]; return {ky, slSX:p?p.slSX:0, slBTP:p?p.slBTP:0, s154:p?sum(p.orders.filter(o=>o.cd==='TP'),o=>o.c154):0, bgkt:p?sum(p.orders.filter(o=>o.maTP==='BTP_BGKT'),o=>o.c154):0, c622:p?p.cp.c622:0, c627:p?p.cp.c627:0, ds:p?p.doanhSo:0, lai:p?p.lai:0, ton:p?p.tonCuoi:0, lenh:p?p.orders.length:0, has:!!p}; });
  const ntab = m.dataset.ntab==='154' ? '154' : 'th';
  const tabs = `<div class="tabs"><button data-t="th" class="${ntab==='th'?'act':''}">Theo tháng</button><button data-t="154" class="${ntab==='154'?'act':''}">Tổng hợp 154 theo tháng</button></div>`;
  if (ntab==='154') { m.innerHTML = head(`Tổng hợp năm`, `<button class="btn" id="xl">⬇ Xuất Excel</button>`) + tabs + tong154Html(c, y);
    m.querySelectorAll('.tabs button').forEach(b=>b.onclick=()=>{ m.dataset.ntab=b.dataset.t; render(); });
    bindKy(); $('#xl').onclick=()=>exportTable(mainTable(), `TongHop154_${y}.xlsx`, '154'); return; }
  m.innerHTML = head(`Tổng hợp năm`, `<button class="btn" id="xl">⬇ Xuất Excel</button>`) + tabs +
  table([{t:'Tháng',f:x=>fmtKy(x.ky)},{t:'Số lệnh',n:1,f:x=>x.lenh,sum:1},{t:'SL sản xuất',n:1,d:0,f:x=>x.slSX,sum:1},{t:'Giá trị SX 154',n:1,f:x=>x.s154,sum:1},{t:'Doanh số bán',n:1,f:x=>x.ds,sum:1},{t:'Tổng lãi gộp',n:1,f:x=>x.lai,sum:1},{t:'Biên LN',n:1,f:x=>x.ds?x.lai/x.ds:0,fmt:fmtP},{t:'Tồn cuối kho',n:1,f:x=>x.ton}], rows, {total:true}).replace(/(<tr class="tot">(?:<td[^>]*>[^<]*<\/td>){6})<td><\/td>/, `$1<td class="n">${fmtP(sum(rows,x=>x.ds)?sum(rows,x=>x.lai)/sum(rows,x=>x.ds):0)}</td>`);
  m.querySelectorAll('.tabs button').forEach(b=>b.onclick=()=>{ m.dataset.ntab=b.dataset.t; render(); });
  bindKy(); $('#xl').onclick=()=>exportTable(mainTable(), `TongHop_${y}.xlsx`, 'Nam');
}
// ---- Tổng hợp 154 theo tháng (Thiên Hồng: CĐ1 bán thành phẩm BGK/KT/BGKT → CĐ2 đóng gói thành phẩm) ----
// Dở dang 154 = lệnh đã xuất NVL trong tháng nhưng ngày SX (nhập kho) thuộc tháng sau.
function tong154Data(c, y){
  const items=itemMap(); const ks=Array.from({length:12},(_,i)=>`${y}-${String(i+1).padStart(2,'0')}`);
  const all=[]; (c.list||Object.keys(c.periods)).forEach(k=>{ const P=c.periods[k]; if (P) P.orders.forEach(o=>all.push({o, kx:k, kn:kyOf(o.ngaySX)})); });
  const tps=[...new Set(all.filter(x=>x.o.cd==='TP').map(x=>x.o.maTP))].sort(); const btps=[...new Set(all.filter(x=>x.o.cd!=='TP').map(x=>x.o.maTP))].sort((a,b)=>(prodLevels()[a]||0)-(prodLevels()[b]||0)||a.localeCompare(b));
  const dd = k => sum(all.filter(x=>x.kx<=k && x.kn>k), x=>x.o.c154); const pk = k => { const y2=+k.slice(0,4), m2=+k.slice(5); return m2===1 ? `${y2-1}-12` : `${y2}-${String(m2-1).padStart(2,'0')}`; };
  const col = k => { const P=c.periods[k]; const xs=all.filter(x=>x.kx===k).map(x=>x.o); const nk=all.filter(x=>x.kn===k).map(x=>x.o);
    const ln=xs.flatMap(o=>o.lines||[]); const tp=nk.filter(o=>o.cd==='TP'), bt=nk.filter(o=>o.cd!=='TP');
    const kgBGKT=sum(tp.flatMap(o=>o.lines||[]).filter(l=>l.prod),l=>l.tong);
    const v={ ddk:dd(pk(k)), c621:sum(xs,o=>o.c621), mua:sum(ln.filter(l=>!l.prod),l=>l.tt), btp:sum(ln.filter(l=>l.prod),l=>l.tt), c622:sum(xs,o=>o.c622), c627:sum(xs,o=>o.c627),
      ddc:dd(k), gt:sum(nk,o=>o.c154), gt1:sum(bt,o=>o.c154), gt2:sum(tp,o=>o.c154), loi:sum(nk,o=>o.thuHoi), slTP:sum(tp,o=>o.slTH), kg:kgBGKT, un:P?Math.abs(P.unalloc622||0)+Math.abs(P.unalloc627||0):0, has:!!P };
    tps.forEach(ma=>{ const os=tp.filter(o=>o.maTP===ma); v['g_'+ma]=sum(os,o=>o.gtNhap); v['s_'+ma]=sum(os,o=>o.slDat); });
    btps.forEach(ma=>{ const os=bt.filter(o=>o.maTP===ma); v['g_'+ma]=sum(os,o=>o.gtNhap); v['s_'+ma]=sum(os,o=>o.slDat); });
    v.cp=v.c621+v.c622+v.c627; v.kt=v.ddk+v.cp-v.ddc-v.gt; return v; };
  const cols=ks.map(col); const Y={}; Object.keys(cols[0]).forEach(key=>Y[key]=key==='ddk'?cols[0].ddk:key==='ddc'?cols[11].ddc:sum(cols,v=>+v[key]||0)); Y.kt=Y.ddk+Y.cp-Y.ddc-Y.gt;
  return {ks, cols, Y, tps, btps, items};
}
function tong154Html(c, y){
  const D=tong154Data(c, y); const it=D.items; const nm=ma=>(it[ma]||{}).ten||ma; const dv=ma=>(it[ma]||{}).dvt||'';
  const avg=(g,s)=>v=>v[s]?v[g]/v[s]:0;
  // [nhãn, giá trị, kiểu: m=tiền q=SL a=đơn giá z=hiện cả số 0, b=đậm, sub=thụt]
  const R=[
    ['CP SXKD dở dang đầu kỳ (154)', v=>v.ddk, 'm'],
    ['CP NVL trực tiếp (621)', v=>v.c621, 'm'],
    ['– NVL mua ngoài', v=>v.mua, 'm', 0, 1],
    ['– Bán thành phẩm xuất dùng (BGK, KT, BGKT)', v=>v.btp, 'm', 0, 1],
    ['CP nhân công trực tiếp (622) đã phân bổ', v=>v.c622, 'm'],
    ['CP sản xuất chung (627) đã phân bổ', v=>v.c627, 'm'],
    ['Cộng CP sản xuất phát sinh', v=>v.cp, 'm', 1],
    ['CP SXKD dở dang cuối kỳ (154)', v=>v.ddc, 'm'],
    ['Tổng giá thành SP hoàn thành nhập kho (155)', v=>v.gt, 'm', 1],
    ['– Công đoạn 1: bán thành phẩm', v=>v.gt1, 'm', 0, 1],
    ['– Công đoạn 2: thành phẩm đóng gói', v=>v.gt2, 'm', 0, 1],
    ['– Trong đó SP lỗi thu hồi (155 SP lỗi)', v=>v.loi, 'm', 0, 1],
    ['Kiểm tra (DDĐK + CP − DDCK − GT) = 0', v=>Math.round(v.kt), 'z'],
    ['SL thành phẩm nhập kho (thùng)', v=>v.slTP, 'q'],
    ['SL quy đổi bánh gấu kem tươi đóng gói (kg)', v=>v.kg, 'q'],
    ['Giá thành bình quân / kg BGKT quy đổi', avg('gt2','kg'), 'a', 1],
    ...[...D.tps, ...D.btps].flatMap(ma=>[[`– Giá thành ${nm(ma)}`, v=>v['g_'+ma], 'm', 0, 1], [`SL nhập kho (${dv(ma)})`, v=>v['s_'+ma], 'q', 0, 2], [`Giá thành BQ / ${dv(ma)}`, avg('g_'+ma,'s_'+ma), 'a', 0, 2]]),
    ['CP 622 + 627 chưa phân bổ (tháng không có lệnh)', v=>v.un, 'z'],
  ];
  const cell=(r,v)=>{ const x=r[1](v); if (!x && r[2]!=='z') return '<td class="n"></td>'; return `<td class="n">${r[2]==='q'?fmtQ(x):fmtN(x)}</td>`; };
  const rows=R.map(r=>`<tr class="${r[3]?'b154':''}"><td style="${r[4]===2?'padding-left:28px':r[4]?'padding-left:16px':''}">${esc(r[0])}</td>${D.cols.map(v=>cell(r,v)).join('')}${cell(r,D.Y)}</tr>`);
  return `<div class="tw" style="max-height:72vh"><table class="t154" ><thead><tr><th>Chỉ tiêu</th>${D.ks.map(k=>`<th class="n">T${+k.slice(5)}</th>`).join('')}<th class="n">Cả năm</th></tr></thead><tbody>${rows.join('')}</tbody></table></div>`;
}

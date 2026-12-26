// ---------- Nhập – Xuất – Tồn → nút "Kiểm tra đề xuất": NVL còn nhiều, vì sao chưa sản xuất thêm – CHỈ XEM, không ghi dữ liệu ----------
// Dùng đúng căn cứ của Đề xuất sản xuất Thiên Hồng: công suất tháng (kg bánh gấu kem tươi) = (điện + gas) ÷ Năng lượng/kg; làm thêm tới khi thành phẩm đủ tồn maxDays ngày bán.
let kdS=null; // {k, tab:'nvl'|'tp', q, all, tp, n}
function kdData(k){
  const c=calc(), p=c.periods[k]; if (!p) return null; const pl=buildPlan(k.slice(0,4)); const it=itemMap(), date=kyLast(k); const ST=planStructure(date); if (!ST) return {err:pl.msg||'Chưa nhận dạng được cấu trúc định mức'};
  const nx={}; p.nxt.forEach(x=>nx[x.ma]=x); const M=(pl.ok&&pl.months[k])||{}; const lam=sum(p.orders.filter(o=>o.maTP===ST.X),o=>o.slTH); const cap=num(M.capKg);
  const nk=kyOf(addDays(date,1)), mua={}; state.purchases.forEach(r=>{ if (r._new || kyOf(r.ngayNhap)!==nk || !(num(r.sl)>0)) return; const b=mua[r.ma]||(mua[r.ma]={sl:0,d:r.ngayNhap}); b.sl+=num(r.sl); if (r.ngayNhap<b.d) b.d=r.ngayNhap; });
  const sv=selKy; let gia; try { selKy=k; gia=giaNVLNam(); } finally { selKy=sv; }
  const tps=ST.finals.map(f=>{ const q={}; // lượng NVL mua ngoài cho 1 thùng, bung hết các công đoạn (gồm NVL thay thế, hao hụt, tỷ lệ SP lỗi)
    const bung=(ma,sl,sau)=>{ if (sau>8) return; const ex=expandBom(ma,'DM',date), st=ex.slTP||1, me=batchSize(ma,date); ex.lines.forEach(l=>{ const v=sl*l.dm/st*(me?1:1+num(l.haoHut)); if (isProd(it[l.maVT])) { const lr=loiRule(l.maVT,date); bung(l.maVT, v/(lr?Math.max(0.01,1-num(lr.tyLe)):1), sau+1); } else q[l.maVT]=(q[l.maVT]||0)+v; }); }; bung(f.ma,1,0);
    const gt=sum(Object.keys(q),ma=>q[ma]*gia(ma)); const x=nx[f.ma]||{closeSL:0,bq:0,days:null};
    const nvl=Object.keys(q).filter(ma=>q[ma]>0).map(ma=>{ const ton=Math.max(0,num((nx[ma]||{}).closeSL)); return {ma, ten:(it[ma]||{}).ten||'', dvt:(it[ma]||{}).dvt||'', q:q[ma], ton, me:Math.floor(ton/q[ma]+1e-9), ty:gt?q[ma]*gia(ma)/gt:0}; }).sort((a,b)=>b.ty-a.ty);
    return {ma:f.ma, ten:f.ten, dm:f.dm, ton:x.closeSL, bq:x.bq, days:x.bq>0?x.closeSL/x.bq:null, lam:sum(p.orders.filter(o=>o.maTP===f.ma),o=>o.slTH), nvl}; });
  return {k, p, it, nx, ST, tps, mua, nk, cap, lam, conKg:Math.max(0,cap-lam), E:num(M.E), rate:num(M.rate), srcE:M.src||'', maxDays:planPrm().maxDays||15};
}
// Số thùng còn làm thêm được và điều kiện chặn; nl=false → giả sử đủ năng lượng
function kdLimit(D, t, nl=true){ let lim=nl?Math.floor(D.conKg/t.dm+1e-9):Infinity, by=nl?{nl:true}:null; t.nvl.forEach(n=>{ if (n.me<lim) { lim=n.me; by=n; } }); return {lim, kg:lim*t.dm, by}; }
const kdTen = n => n ? (n.nl ? 'công suất năng lượng' : `${n.ten||n.ma} (${n.ma})`) : '';
const kdLaNVL = (D,x) => !isProd(D.it[x.ma]||{}) && !isLoi(D.it[x.ma]||{});
function kdNvlRows(D){ // ô tìm: chọn trong danh sách → đúng 1 mã; gõ chữ → lọc theo mã / tên
  const q=(kdS.q||'').trim(), dung=D.p.nxt.some(x=>x.ma===q); const duTon=D.tps.filter(t=>t.bq>0); const du = duTon.length && duTon.every(t=>t.days>=D.maxDays);
  return D.p.nxt.filter(x=>kdLaNVL(D,x)).filter(x=> dung ? x.ma===q : q ? matchQ(q,[x.ma,x.ten].join(' ')) : x.closeSL>0.005 && (kdS.all || /^Tồn sử dụng trên/.test(x.status||''))).map(x=>{
    const L=D.tps.filter(t=>t.nvl.some(n=>n.ma===x.ma)); if (!L.length && /nhiên liệu/i.test((D.it[x.ma]||{}).nhom||'')) return {x, vi:'Nhiên liệu, không nằm trong định mức', cach:'Xuất ở Xuất dùng chung (627)'};
    if (!L.length) return {x, vi:'Không nằm trong định mức nào', cach:'Kiểm tra Định mức, NVL thay thế hoặc Xuất dùng chung'};
    const best=L.map(t=>({t, l:kdLimit(D,t), l2:kdLimit(D,t,false), n:t.nvl.find(n=>n.ma===x.ma)})).sort((a,b)=>b.l.kg-a.l.kg||b.l2.kg-a.l2.kg)[0]; const {t,l,l2,n}=best; let vi,cach='',st='';
    const them = l2.lim>0 ? `Nếu đủ năng lượng thì làm thêm được ${fmtN(l2.kg)} kg, vướng ${kdTen(l2.by)}` : `Có thêm năng lượng cũng chưa làm được vì hết ${kdTen(l2.by)}`;
    const het=t.nvl.filter(v=>v.me<1), coMua=het.filter(v=>D.mua[v.ma]), chuaMua=het.filter(v=>!D.mua[v.ma]); const mas=a=>a.map(v=>v.ma).join(', ');
    if (!(D.cap>0)) { st='bad'; vi='Chưa có điện + gas hoặc Năng lượng/kg của tháng'; cach='Nhập ở Đề xuất sản xuất, mục Thông số đề xuất'; }
    else if (l.lim<=0 && l.by.nl) { st='bad'; vi=`Hết công suất năng lượng: đã làm ${fmtN(D.lam)} / ${fmtN(D.cap)} kg`; cach=them; }
    else if (l.lim<=0) { st='bad'; vi=`Không đủ ${het.length>1?het.length+' NVL':'NVL'}: ${mas(het)}`; cach=[coMua.length?`Tháng ${D.nk.slice(5)} có mua ${mas(coMua)}, xem Chuyển ngày nhập kho`:'', chuaMua.length?`Cần mua thêm ${mas(chuaMua)}`:''].filter(Boolean).join('. '); }
    else if (du) { st='warn'; vi=`Thành phẩm đã đủ tồn từ ${D.maxDays} ngày bán nên không đề xuất thêm`; cach=`Còn làm thêm được, giới hạn bởi ${kdTen(l.by)}`; }
    else { st='ok'; vi=`Còn làm thêm được, giới hạn bởi ${kdTen(l.by)}`; cach='Thêm số lượng ở Lệnh sản xuất, hoặc Đề xuất lại từ đầu'; }
    return {x, L, n, kg:l.kg, nkg:n.me*t.dm, q100:n.q/t.dm*100, st, vi, cach}; }).sort((a,b)=>num(b.x.closeTT)-num(a.x.closeTT)); }
function kiemTraDeXuat(){ const c=calc(); if (!c.list.length) return toast('Chưa có dữ liệu để kiểm tra'); const co=c.list.filter(k=>c.periods[k].orders.length), sel=c.list.filter(selKyHas); const def = selKy.length===7 && c.periods[selKy] ? selKy : (co.filter(k=>sel.includes(k)).pop() || co[co.length-1] || c.list[c.list.length-1]);
  kdS={k:def, tab:'nvl', q:search||'', all:false, tp:'', n:0}; kdDraw(); }
function kdDraw(){
  const S=kdS, D=kdData(S.k); if (!D) return toast('Tháng này chưa có số liệu'); if (D.err) return toast(D.err,5000);
  const C={bad:'color:var(--bad)', ok:'color:#15803d', warn:'color:#b45309'}; let body=''; const w='white-space:normal;min-width:210px';
  if (S.tab==='nvl') { const R=kdNvlRows(D);
    body=`<div class="bar" style="margin:8px 0"><input type="text" id="kdQ" autocomplete="off" placeholder="Tìm mã / tên NVL" value="${esc(S.q)}" style="width:220px"><label><input type="radio" name="kdA" value="0" ${S.all?'':'checked'} ${S.q?'disabled':''}> NVL tồn vượt mốc cảnh báo</label><label><input type="radio" name="kdA" value="1" ${S.all?'checked':''} ${S.q?'disabled':''}> Tất cả NVL còn tồn</label></div>
    <div class="tw" style="max-height:56vh"><table id="kdTb"><thead><tr><th>Mã NVL</th><th>Tên NVL</th><th class="n">Tồn cuối</th><th>ĐVT</th><th class="n">Số ngày còn dùng</th><th class="n" title="Kg bánh gấu kem tươi còn làm thêm được khi xét đủ các NVL khác và năng lượng">Làm thêm được (kg bánh)</th><th>Vì sao</th><th>Cách xử lý</th><th>Thành phẩm dùng</th><th class="n" title="Kg bánh gấu kem tươi mà riêng NVL này đủ làm">NVL này đủ làm (kg bánh)</th><th class="n">Cần / 100 kg bánh</th></tr></thead><tbody>${R.map(r=>`<tr><td>${esc(r.x.ma)}</td><td>${esc(r.x.ten)}</td><td class="n">${fmtQ(r.x.closeSL)||0}</td><td>${esc(r.x.dvt)}</td><td class="n">${r.x.days==null?'':fmtN(r.x.days,0)}</td><td class="n"><b style="${C[r.st]||''}">${r.L?fmtN(r.kg):''}</b></td><td style="${w};${r.st==='bad'?C.bad:''}">${esc(r.vi)}</td><td style="${w}">${esc(r.cach)}</td><td style="white-space:normal">${(r.L||[]).map(t=>`<a href="#" data-kt="${esc(t.ma)}" title="${esc(t.ten)}">${esc(t.ma)}</a>`).join(', ')}</td><td class="n">${r.L?fmtN(r.nkg):''}</td><td class="n">${r.L?fmtQ(r.q100):''}</td></tr>`).join('')||`<tr><td colspan="11" class="mut">${S.q?'Không có NVL nào khớp':'Không có NVL nào tồn vượt mốc'}</td></tr>`}</tbody></table></div>`;
  } else { if (!D.tps.some(t=>t.ma===S.tp)) S.tp=D.tps[0].ma; const t=D.tps.find(t=>t.ma===S.tp), l=kdLimit(D,t), N=Math.max(0,num(S.n)), nlT=Math.floor(D.conKg/t.dm+1e-9);
    const thieu=N>0?[...(N>nlT?[`vượt công suất ${fmtN((N-nlT)*t.dm)} kg bánh`]:[]), ...t.nvl.filter(n=>n.q*N>n.ton+1e-9).map(n=>`thiếu ${fmtQ(n.q*N-n.ton)} ${n.dvt} ${n.ten||n.ma}`)]:[];
    const kq = N>0 ? (thieu.length?`<b style="${C.bad}">Chưa làm được ${fmtQ(N)} thùng:</b> ${esc(thieu.join('; '))}`:`<b style="${C.ok}">Làm được ${fmtQ(N)} thùng</b>`) : (l.lim<=0?`<b style="${C.bad}">Chưa làm thêm được</b>, vướng: ${esc([...(nlT<1?['công suất năng lượng']:[]), ...t.nvl.filter(n=>n.me<1).map(n=>n.ma)].join(', '))}`:`<b style="${C.ok}">Còn làm thêm được ${fmtN(l.lim)} thùng</b>, giới hạn bởi ${esc(kdTen(l.by))}`);
    const o=(ok)=>`<td style="${ok?C.ok:C.bad}">${ok?'Đủ':'Đang chặn'}</td>`; const sau=t.ton+N;
    body=`<div class="bar" style="margin:8px 0"><label>Thành phẩm <select id="kdT">${D.tps.map(x=>`<option value="${esc(x.ma)}" ${x.ma===S.tp?'selected':''}>${esc(x.ma)} – ${esc(x.ten)}</option>`).join('')}</select></label><label>Thử thêm số thùng <input type="text" id="kdN" style="width:110px;text-align:right" value="${N?fmtQ(N):''}"></label></div>
    <div style="margin:0 0 4px">${kq}</div><div class="mut" style="margin:0 0 8px">Đã làm ${fmtN(t.lam)} thùng, tồn cuối ${fmtN(t.ton)} thùng${t.days==null?'':` = ${fmtN(t.days,1)} ngày bán`}${N?`; sau khi thêm: ${fmtN(sau)} thùng${t.bq>0?` = ${fmtN(sau/t.bq,1)} ngày bán`:''}`:''}. Năng lượng: đã làm ${fmtN(D.lam)} / ${fmtN(D.cap)} kg bánh${D.srcE?` (${esc(D.srcE.toLowerCase())})`:''}.</div>
    <div class="tw" style="max-height:50vh"><table id="kdTb"><thead><tr><th>Điều kiện</th><th>Tên</th><th>Kết quả</th><th>ĐVT</th><th class="n">Tỷ trọng NVL</th><th class="n">Còn dùng được</th><th class="n">Cần / thùng</th><th class="n">Đủ làm (thùng)</th>${N?`<th class="n">Cần cho ${fmtQ(N)} thùng</th><th class="n">Thiếu</th>`:''}</tr></thead><tbody>
    <tr><td>Năng lượng</td><td>Công suất điện + gas</td>${o(N?N<=nlT:nlT>0)}<td>kg bánh</td><td class="n"></td><td class="n">${fmtN(D.conKg)}</td><td class="n">${fmtQ(t.dm)}</td><td class="n"><b>${fmtN(nlT)}</b></td>${N?`<td class="n">${fmtN(N*t.dm)}</td><td class="n">${N>nlT?fmtN(N*t.dm-D.conKg):''}</td>`:''}</tr>
    ${t.nvl.map(n=>{ const can=n.q*N, th=Math.max(0,can-n.ton); return `<tr><td>${esc(n.ma)}</td><td>${esc(n.ten)}</td>${o(N?th<=1e-9:n.me>0)}<td>${esc(n.dvt)}</td><td class="n">${fmtP(n.ty)}</td><td class="n">${fmtQ(n.ton)||0}</td><td class="n">${fmtQ4(n.q)}</td><td class="n"><b>${fmtN(n.me)}</b></td>${N?`<td class="n">${fmtQ(can)}</td><td class="n">${th>1e-9?`<b style="${C.bad}">${fmtQ(th)}</b>`:''}</td>`:''}</tr>`; }).join('')}</tbody></table></div>`; }
  modal(`<div class="tsh"><h3>Kiểm tra đề xuất sản xuất</h3><button class="tsx" id="kdX" title="Đóng" aria-label="Đóng">${icon('x')}</button></div>
    <div class="bar"><label>Tháng <select id="kdK">${calc().list.map(k=>`<option value="${k}" ${k===S.k?'selected':''}>${fmtKy(k)}</option>`).join('')}</select></label></div>
    <div class="tabs"><button data-kd="nvl" class="${S.tab==='nvl'?'act':''}">NVL còn nhiều, vì sao chưa sản xuất thêm</button><button data-kd="tp" class="${S.tab==='tp'?'act':''}">Theo thành phẩm, muốn làm thêm thì vướng gì</button></div>${body}
    <div class="tsf"><span class="sp"></span><button class="btn" id="kdXl">⬇ Xuất Excel</button><button class="btn p" id="kdC">Đóng</button></div>`);
  const box=$('#modal .in'); box.classList.add('tsm'); box.style.width='min(1400px,96vw)'; box.style.maxWidth='96vw'; const re=()=>setTimeout(()=>{ if ($('#kdK')) kdDraw(); },0);
  $('#kdX').onclick=$('#kdC').onclick=closeModal; $('#kdK').onchange=e=>{ S.k=e.target.value; re(); };
  box.querySelectorAll('[data-kd]').forEach(b=>b.onclick=()=>{ S.tab=b.dataset.kd; re(); }); box.querySelectorAll('[data-kt]').forEach(a=>a.onclick=e=>{ e.preventDefault(); S.tab='tp'; S.tp=a.dataset.kt; S.n=0; re(); });
  box.querySelectorAll('[name=kdA]').forEach(r=>r.onchange=()=>{ S.all=r.value==='1'; re(); });
  if ($('#kdQ')) { const o=$('#kdQ'); oChonNVL(o, D.p.nxt.filter(x=>kdLaNVL(D,x)).map(x=>({ma:x.ma, ten:x.ten, dvt:x.dvt})).sort((a,b)=>a.ma.localeCompare(b.ma)), S.q, ma=>{ S.q=ma; re(); }); o.onchange=()=>{ S.q=o.value.trim(); re(); }; } // xóa trắng ô = xem lại cả danh sách
  if ($('#kdT')) $('#kdT').onchange=e=>{ S.tp=e.target.value; re(); }; if ($('#kdN')) $('#kdN').onchange=e=>{ S.n=num(e.target.value); re(); };
  $('#kdXl').onclick=()=>exportTable($('#kdTb'), `KiemTraDeXuat_${S.tab==='tp'?S.tp+'_':''}${S.k}.xlsx`, 'Kiem tra');
}

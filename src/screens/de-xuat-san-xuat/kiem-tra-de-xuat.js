//# Kiểm tra đề xuất (nút ở Nhập – Xuất – Tồn): vì sao NVL còn nhiều mà không tăng sản xuất – CHỈ XEM, không ghi dữ liệu
let kdS = null; // {k, tab:'nvl'|'tp', q, all, tp, n}
// Tính cho 1 tháng: buildProposal/bomFor dựa vào selKy nên đổi tạm selKy khi tính
function kdData(k){
  const sv=selKy; selKy=k; try { const p=calcLive().periods[k]; if (!p) return null; const d=buildProposal(p); const it=itemMap(); const nx={}; p.nxt.forEach(x=>nx[x.ma]=x); const prm=d.prm;
    const use = ma => { const x=nx[ma]; return x ? Math.max(0, x.closeSL - x.bq*prm.duPhong) : 0; };
    const nk=(()=>{ const [y,m]=k.split('-').map(Number); return m===12 ? `${y+1}-01` : `${y}-${String(m+1).padStart(2,'0')}`; })(); const nextBuy={};
    state.purchases.forEach(r=>{ if (r._new || kyOf(r.ngayNhap)!==nk || !(num(r.sl)>0)) return; const b=nextBuy[r.ma]||(nextBuy[r.ma]={sl:0,d:r.ngayNhap}); b.sl+=num(r.sl); if (r.ngayNhap<b.d) b.d=r.ngayNhap; });
    const tps={}; Object.keys(d.share).forEach(tp=>{ const inf=bomInfo(tp,'DM',kyEnd(k)); const me=sum(p.orders.filter(o=>o.maTP===tp),o=>o.soMe); const cap=d.capLeft(tp); const x=nx[tp]||{closeSL:0,bq:0};
      const nvl=bomFor(tp,'DM').filter(b=>num(b.slNVL)>0).map(b=>{ const ty=d.share[tp][b.maNVL]||0; const u=use(b.maNVL); return {ma:b.maNVL, ten:(it[b.maNVL]||{}).ten||'', dvt:(it[b.maNVL]||{}).dvt||'', ty, q:num(b.slNVL), ton:(nx[b.maNVL]||{}).closeSL||0, use:u, me:Math.floor(u/num(b.slNVL)+1e-9), xet:ty>prm.boQua}; }).sort((a,b)=>b.ty-a.ty);
      tps[tp]={tp, ten:(it[tp]||{}).ten||'', dvt:(it[tp]||{}).dvt||'', slTP:inf.slTP, ban:d.everSold(tp), lanNgay:inf.lanNgay, meThang:inf.meThang, me, cap, ton:x.closeSL, bq:x.bq, days:x.bq>0?Math.max(0,x.closeSL/x.bq):null, nvl}; });
    return {k, p, prm, nx, it, tps, nextBuy, nk};
  } finally { selKy=sv; } }
// Số mẻ còn tăng được của 1 TP; own = mã NVL đang tra (luôn xét dù tỷ trọng nhỏ)
function kdLimit(t, own){ let lim=t.cap, by = {cap:true}; t.nvl.forEach(n=>{ if (!n.xet && n.ma!==own) return; if (n.me<lim) { lim=n.me; by=n; } }); return {lim, by}; }
function kdBuyTxt(D, n, me){ const need=round(n.q*me-n.use,3); const nb=D.nextBuy[n.ma]; return `${need>0?`Cần thêm khoảng ${fmtQ(need)} ${n.dvt} ${n.ma} để làm ${fmtQ(me)} mẻ`:''}${nb?`${need>0?'. ':''}Tháng ${D.nk.slice(5)} có mua ${fmtQ(nb.sl)} ${n.dvt} (từ ${fmtD(nb.d)})`:''}`; }
function kdNvlRows(D){
  const out=[]; const q=normS((kdS.q||'').trim()); const inBom={}; Object.values(D.tps).forEach(t=>t.nvl.forEach(n=>{ (inBom[n.ma]=inBom[n.ma]||[]).push(t); }));
  D.p.nxt.filter(x=>x.nhom!=='Thành phẩm' && (q || x.closeSL>0)).filter(x=> q ? normS(x.ma+' '+x.ten).includes(q) : (x.nhom==='NVLC' && (kdS.all || x.days==null || x.days>D.prm.tonLau))).sort((a,b)=>num(b.closeTT)-num(a.closeTT)).forEach(x=>{
    const base={x, vuot: x.days!=null && x.days>D.prm.tonLau}; const L=inBom[x.ma]||[];
    if (!L.length) { out.push({...base, t:null, vi:'Không nằm trong định mức nào', cach:'Kiểm tra lại định mức hoặc NVL thay thế'}); return; }
    L.map(t=>({t, n:t.nvl.find(n=>n.ma===x.ma)})).sort((a,b)=>b.n.ty-a.n.ty).forEach(({t,n})=>{ const {lim,by}=kdLimit(t, x.ma); const L2=kdLimit(t, x.ma); let vi, cach='', st='';
      const muc = base.vuot ? Math.max(1, Math.floor((x.closeSL-x.bq*D.prm.tonLau)/n.q)) : n.me; const target=Math.max(1, Math.min(muc, t.cap)); // số mẻ cần để tồn về mốc, trong năng lực
      if (lim<=0 && by.cap) { st='bad'; vi=`Hết năng lực: đã đủ ${fmtQ(t.lanNgay)} mẻ/ngày${t.meThang?`, ${fmtQ(t.meThang)} mẻ/tháng`:''}`; cach='Xem lại Lần/ngày trong Định mức hoặc khai tăng ca'; }
      else if (lim<=0 && by.ma===x.ma) { st='bad'; vi = x.closeSL<=0 ? `Chính NVL này đã hết tồn (${fmtQ(x.closeSL)||0})` : `Tồn còn lại không đủ 1 mẻ sau khi giữ ${fmtQ(D.prm.duPhong)} ngày dự phòng`; cach=kdBuyTxt(D, by, 1); }
      else if (lim<=0) { st='bad'; vi=`Hết ${by.ten||by.ma} (${by.ma}): dùng được ${fmtQ(by.use)}, mỗi mẻ cần ${fmtQ(by.q)} ${by.dvt}`; cach=kdBuyTxt(D, by, target); }
      else { const l2=L2.by; const gh = l2.cap ? `năng lực ${fmtQ(t.lanNgay)} mẻ/ngày` : (l2.ma===x.ma ? 'chính NVL này' : `${l2.ten||l2.ma} (${l2.ma})`);
        if (x.nhom!=='NVLC') { vi=`Không phải NVL chính nên phần mềm không đề xuất theo mã này. Giới hạn: ${gh}`; }
        else if (!t.ban) { vi=`${t.tp} chưa bán lần nào nên phần mềm không đề xuất. Giới hạn: ${gh}`; }
        else if (!n.xet && t.bq>0 && (t.ton+t.slTP)/t.bq>TP_DU_BAN) { vi=`${x.ma} chỉ chiếm ${fmtP(n.ty)} giá trị ${t.tp}, mà thêm 1 mẻ thì tồn ${t.tp} quá ${TP_DU_BAN} ngày bán nên phần mềm không tăng`; }
        else if (x.days==null) { vi=`Tháng này chưa xuất dùng, toàn bộ tồn là dư. Còn tăng được, giới hạn bởi ${gh}`; st='warn'; cach='Có thể thêm lệnh ở Lệnh sản xuất thực tế nếu bán được'; }
        else if (!base.vuot) { vi=`Tồn ${fmtN(x.days,0)} ngày, chưa quá mốc ${fmtQ(D.prm.tonLau)} ngày nên chưa đề xuất. Giới hạn: ${gh}`; cach='Chưa cần tăng. Muốn đề xuất sớm hơn thì giảm Mốc NVLC tồn lâu'; }
        else { vi=`Còn tăng được, giới hạn bởi ${gh}`; st='ok'; cach='Thêm mẻ ở Lệnh sản xuất thực tế, hoặc Đề xuất lại từ đầu (xóa cân đối NVL từ tháng này đến cuối năm)'; } }
      out.push({...base, t, n, lim, st, vi, cach}); }); });
  return out; }
const kdMe = v => v===Infinity ? 'Không giới hạn' : fmtQ(v)||'0';
function kiemTraDeXuat(){
  const list=calcLive().list.filter(k=>/^\d{4}-\d{2}$/.test(k)); if (!list.length) return toast('Chưa có dữ liệu để kiểm tra');
  const inSel=list.filter(k=>selHas(k+'-01')||k===selKy); const withO=(inSel.length?inSel:list).filter(k=>state.orders.some(o=>kyOf(o.ngaySX)===k)); const def=(withO.length?withO:(inSel.length?inSel:list)).slice(-1)[0];
  kdS={k:def, tab:'nvl', q:search||'', all:false, tp:'', n:''}; kdDraw(); }
function kdDraw(){
  const D=kdData(kdS.k); if (!D) return toast('Tháng này chưa có số liệu'); const ks=calcLive().list.filter(k=>/^\d{4}-\d{2}$/.test(k)); const S=kdS; const tl=Object.keys(D.tps).sort(); if (!D.tps[S.tp]) S.tp=tl[0]||'';
  const col={bad:'color:#c00',ok:'color:#15803d',warn:'color:#b45309'}; let body='';
  if (S.tab==='nvl') { const R=kdNvlRows(D);
    body=`<div class="bar" style="margin-top:8px"><input type="text" id="kdQ" placeholder="Tìm NVL (mã / tên)" value="${esc(S.q)}" style="width:220px"><label><input type="radio" name="kdA" value="0" ${S.all?'':'checked'} ${S.q?'disabled':''}> NVL chính tồn trên ${fmtQ(D.prm.tonLau)} ngày</label><label><input type="radio" name="kdA" value="1" ${S.all?'checked':''} ${S.q?'disabled':''}> Tất cả NVL chính còn tồn</label></div>
    <div class="tw" style="max-height:58vh"><table><thead><tr><th>Mã NVL</th><th>Tên NVL</th><th class="n">Tồn cuối</th><th>ĐVT</th><th class="n" title="Tồn cuối ÷ lượng xuất bình quân ngày">Số ngày còn dùng</th><th>Thành phẩm</th><th class="n" title="Số mẻ còn tăng được khi xét đủ các NVL chính khác và năng lực">Tăng thêm được (mẻ)</th><th>Vì sao</th><th>Cách xử lý</th><th class="n" title="Số mẻ NVL này đủ làm, đã trừ ${fmtQ(D.prm.duPhong)} ngày dự phòng">NVL này đủ làm (mẻ)</th><th class="n">Cần / mẻ</th><th class="n" title="Tỷ trọng giá trị của NVL trong thành phẩm">Tỷ trọng</th></tr></thead><tbody>
    ${R.map(r=>`<tr><td>${esc(r.x.ma)}</td><td>${esc(r.x.ten)}</td><td class="n">${fmtQ(r.x.closeSL)}</td><td>${esc(r.x.dvt)}</td><td class="n">${r.x.days==null?'':fmtN(r.x.days,0)}</td><td>${r.t?`<a href="#" class="lnk" data-kt="${esc(r.t.tp)}" title="${esc(r.t.ten)}">${esc(r.t.tp)}</a>`:''}</td><td class="n"><b style="${col[r.st]||''}">${r.t?kdMe(r.lim):''}</b></td><td style="white-space:normal;min-width:230px;${r.st==='bad'?col.bad:''}">${esc(r.vi)}</td><td style="white-space:normal;min-width:230px">${esc(r.cach)}</td><td class="n">${r.n?kdMe(r.n.me):''}</td><td class="n">${r.n?fmtQ(r.n.q):''}</td><td class="n">${r.n?fmtP(r.n.ty):''}</td></tr>`).join('')||`<tr><td colspan="12" class="mut">${S.q?'Không có NVL nào khớp từ tìm':'Không có NVL chính nào tồn quá mốc'}</td></tr>`}</tbody></table></div>`;
  } else { const t=D.tps[S.tp]; if (t) { const {lim,by}=kdLimit(t); const N=num(S.n); const thu=N>0; const after=t.ton+N*t.slTP;
    const kq = !thu ? (lim<=0 ? `<b style="${col.bad}">Chưa tăng được mẻ nào</b>, vướng ${by.cap?'năng lực':esc((by.ten||by.ma)+' ('+by.ma+')')}` : `<b style="${col.ok}">Còn tăng được ${kdMe(lim)} mẻ</b>${lim===Infinity?'':`, giới hạn bởi ${by.cap?'năng lực':esc((by.ten||by.ma)+' ('+by.ma+')')}`}`)
      : (()=>{ const th=t.nvl.filter(n=>n.xet&&n.q*N>n.use+1e-9); const nho=t.nvl.filter(n=>!n.xet&&n.q*N>n.use+1e-9); const oc=N>t.cap; return (th.length||oc) ? `<b style="${col.bad}">Chưa làm được ${fmtQ(N)} mẻ:</b> ${[...(oc?[`vượt năng lực ${fmtQ(N-t.cap)} mẻ`]:[]),...th.map(n=>`thiếu ${fmtQ(round(n.q*N-n.use,3))} ${esc(n.dvt)} ${esc(n.ten||n.ma)}`)].join('; ')}` : `<b style="${col.ok}">Làm được ${fmtQ(N)} mẻ</b>${nho.length?`, cần bổ sung ${nho.length} NVL nhỏ (xem cột Thiếu)`:''}`; })();
    const cap=t.cap===Infinity?'Không giới hạn':fmtQ(t.cap)||'0';
    body=`<div class="bar" style="margin-top:8px"><label>Thành phẩm <select id="kdT">${tl.map(x=>`<option value="${esc(x)}" ${x===S.tp?'selected':''}>${esc(x)} – ${esc(D.tps[x].ten)}</option>`).join('')}</select></label><label>Thử thêm số mẻ <input type="text" id="kdN" style="width:132px;text-align:right" value="${esc(S.n)}" placeholder="vd: 10"></label></div>
    <div style="margin:8px 0">${kq}</div>
    <div style="margin:0 0 8px">Đã sản xuất ${fmtQ(t.me)||0} mẻ trong tháng (${fmtQ(t.slTP)} ${esc(t.dvt)}/mẻ). Tồn cuối ${fmtQ(t.ton)||0} ${esc(t.dvt)}${t.days==null?', tháng này không bán':` = ${fmtN(t.days,1)} ngày bán`}${thu?`. Sau khi thêm ${fmtQ(N)} mẻ: tồn ${fmtQ(after)} ${esc(t.dvt)}${t.bq>0?` = ${fmtN(after/t.bq,1)} ngày bán`:''}`:''}.</div>
    <div class="tw" style="max-height:52vh"><table><thead><tr><th>Điều kiện</th><th>Tên</th><th>ĐVT</th><th class="n">Tỷ trọng</th><th class="n">Tồn cuối</th><th class="n" title="Tồn cuối − ${fmtQ(D.prm.duPhong)} ngày dự phòng">Dùng được</th><th class="n">Cần / mẻ</th><th class="n">Đủ làm (mẻ)</th>${thu?`<th class="n">Cần cho ${fmtQ(N)} mẻ</th><th class="n">Thiếu</th>`:''}<th>Kết quả</th></tr></thead><tbody>
    <tr><td>Năng lực</td><td>${t.lanNgay?`${fmtQ(t.lanNgay)} mẻ/ngày${t.meThang?`, ${fmtQ(t.meThang)} mẻ/tháng`:''}`:'Chưa khai Lần/ngày'}</td><td>mẻ</td><td></td><td></td><td class="n">${cap}</td><td class="n">1</td><td class="n"><b>${cap}</b></td>${thu?`<td class="n">${fmtQ(N)}</td><td class="n">${N>t.cap?`<b style="${col.bad}">${fmtQ(N-t.cap)}</b>`:''}</td>`:''}<td style="${(thu?N>t.cap:t.cap<=0)?col.bad:col.ok}">${(thu?N>t.cap:t.cap<=0)?'⛔ Đang chặn':'✓ Đủ'}</td></tr>
    ${t.nvl.map(n=>{ const need=round(n.q*N,3), th=round(Math.max(0,need-n.use),3); const bad=thu?th>0:n.me<=0; return `<tr><td>${esc(n.ma)}</td><td>${esc(n.ten)}</td><td>${esc(n.dvt)}</td><td class="n">${fmtP(n.ty)}</td><td class="n">${fmtQ(n.ton)||0}</td><td class="n">${fmtQ(n.use)||0}</td><td class="n">${fmtQ(n.q)}</td><td class="n"><b>${kdMe(n.me)}</b></td>${thu?`<td class="n">${fmtQ(need)}</td><td class="n">${th>0?`<b style="${n.xet?col.bad:col.warn}">${fmtQ(th)}</b>`:''}</td>`:''}<td style="${bad?(n.xet?col.bad:col.warn):(n.xet?col.ok:'')}">${bad?(n.xet?'⛔ Đang chặn':'Cần mua thêm, vẫn đề xuất được (tỷ trọng ≤ '+fmtP(D.prm.boQua)+')'):(n.xet?'✓ Đủ':'✓ Đủ, không xét')}</td></tr>`; }).join('')}</tbody></table></div>`; } }
  modal(`<div class="hd"><h3>🔍 Kiểm tra đề xuất sản xuất</h3><button class="x" id="kdX" title="Đóng" aria-label="Đóng">${IC('x')}</button></div>
   <div class="bar"><label>Tháng <select id="kdK">${ks.map(k=>`<option value="${k}" ${k===S.k?'selected':''}>${fmtKy(k)}</option>`).join('')}</select></label></div>
   <div class="tabs"><button data-kd="nvl" class="${S.tab==='nvl'?'act':''}">NVL còn nhiều – vì sao chưa sản xuất thêm</button><button data-kd="tp" class="${S.tab==='tp'?'act':''}">Theo thành phẩm – muốn làm thêm thì vướng gì</button></div>${body}
   <div class="ft"><button class="btn" id="kdXl">${IC('xlOut')}Xuất Excel</button><button class="btn p" id="kdC">Đóng</button></div>`);
  const box=$('#modal .in'); box.classList.add('tcm','wide'); box.style.width='96vw'; box.style.maxWidth='1500px'; const re=()=>setTimeout(()=>{ if ($('#kdK')) kdDraw(); },0);
  $('#kdX').onclick=$('#kdC').onclick=()=>closeModal();
  $('#kdK').onchange=e=>{ S.k=e.target.value; re(); };
  box.querySelectorAll('[data-kd]').forEach(b=>b.onclick=()=>{ S.tab=b.dataset.kd; re(); });
  box.querySelectorAll('[data-kt]').forEach(a=>a.onclick=e=>{ e.preventDefault(); S.tab='tp'; S.tp=a.dataset.kt; S.n=''; re(); });
  box.querySelectorAll('[name=kdA]').forEach(r=>r.onchange=()=>{ S.all=r.value==='1'; re(); });
  if ($('#kdQ')) { let h; $('#kdQ').oninput=e=>{ S.q=e.target.value; clearTimeout(h); h=setTimeout(()=>{ if (!$('#kdQ')) return; kdDraw(); const i=$('#kdQ'); i.focus(); i.setSelectionRange(i.value.length,i.value.length); },300); }; }
  if ($('#kdT')) $('#kdT').onchange=e=>{ S.tp=e.target.value; re(); };
  if ($('#kdN')) { const go=()=>{ const v=$('#kdN')&&$('#kdN').value.trim(); if (v!=null && v!==S.n) { S.n=v; re(); } }; $('#kdN').onchange=go; $('#kdN').onkeydown=e=>{ if (e.key==='Enter') go(); }; }
  $('#kdXl').onclick=()=>exportDomTable(box.querySelector('.tw table'), `KiemTraDeXuat_${S.tab==='tp'?S.tp+'_':''}${S.k}.xlsx`, 'KiemTra');
}

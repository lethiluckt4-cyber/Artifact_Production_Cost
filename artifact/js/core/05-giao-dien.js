/* Menu, khung màn hình, chọn kỳ, bảng */
'use strict';
// ---------- Giao diện ----------
const NAV = [
  {id:'tongquan', t:'Tổng quan'}, {id:'canhbao', t:'Cảnh báo & kiểm tra'},
  {g:'1 · Dữ liệu nền', c:'#5eead4'}, {id:'d_items', t:'Danh mục hàng'}, {id:'d_opening', t:'Số dư NXT đầu kỳ'}, {id:'d_bom', t:'Định mức'}, {id:'d_gcp', t:'Đơn giá gia công (HKD)'}, {id:'d_subs', t:'NVL thay thế'},
  {g:'2 · Phát sinh hằng ngày', c:'#fcd34d'}, {id:'d_purchases', t:'Mua hàng & Bán hàng'}, {id:'d_hkdtt', t:'Thanh toán HKD gia công'}, {id:'d_issues', t:'Xuất dùng chung'}, {id:'d_costs', t:'Chi phí 622/627'}, {id:'sokhuon', t:'Sổ khuôn (CCDC)'},
  {g:'3 · Kế hoạch & giá thành', c:'#86efac'}, {id:'luong', t:'Luồng xử lý'}, {id:'kehoach', t:'Đề xuất sản xuất'}, {id:'soche', t:'Chuẩn bị NVL (quai, pho, foam)'}, {id:'d_orders', t:'Lệnh sản xuất'}, {id:'d_adjustments', t:'Cân đối NVL'}, {id:'giathanh', t:'Giá thành'},
  {g:'4 · Báo cáo', c:'#93c5fd'}, {id:'nxt', t:'Nhập – Xuất – Tồn'}, {id:'hkddc', t:'Bảng kê mua HKD'}, {id:'banhang', t:'Tổng hợp bán hàng theo mặt hàng'}, {id:'nam', t:'Tổng hợp năm'}, {id:'xuatphieu', t:'File tải dữ liệu kế toán'},
  {g:'Hệ thống', c:'#cbd5e1'}, {id:'thietlap', t:'Thiết lập & sao lưu'}, {id:'huongdan', t:'Hướng dẫn'},
];
let navBadge = '';
function renderNav(){
  const n = $('#nav'); try { const pp=pendingProposal(); navBadge = pp.n ? pp.n : ''; } catch(e){ navBadge=''; }
  n.innerHTML = `<h1>Phần mềm Giá thành<small>${esc(state.settings.company||'')}</small></h1>` + NAV.map((x,i)=> x.g ? `<div class="grp"><i></i>${x.g}</div>` : `<button data-v="${x.id}" class="${(i<2?'top ':'')}${view===x.id||(x.id==='d_purchases'&&(view==='d_sales'||view==='d_returns'))?'act':''}">${x.t}${x.id==='kehoach'&&navBadge?` <span style="background:#f97316;color:#fff;border-radius:10px;padding:0 7px;font-size:var(--fs-s);font-weight:700">${navBadge}</span>`:''}</button>`).join('') + `<div class="grp">Lưu trữ</div><div id="savebadge" style="padding:4px 10px;font-size:var(--fs-s);color:#9fb3d6"></div><div class="grp">Tính toán</div><div id="calcstat" style="padding:4px 10px;font-size:var(--fs-s);color:#9fb3d6">${calcStatHtml()}</div>`;
  n.querySelectorAll('button').forEach(b=>b.onclick=()=>guardEdit(()=>{ view=b.dataset.v; render(); }));
  updateSaveBadge(store._badge||'ok');
}
function hstatText(){ const st=store._badge||'ok'; if (store.kind==='offline') return '⚠ Chưa kết nối – chỉ xem'; return st==='saving' ? 'Đang lưu…' : st==='err' ? '⚠ Lỗi lưu dữ liệu' : 'Đã lưu dữ liệu'; }
function updateSaveBadge(st, msg){
  store._badge = st; { const h=$('#hstat'); if (h) { h.textContent=hstatText(); h.classList.toggle('err', st==='err'||store.kind==='offline'); } } const el=$('#savebadge'); if(!el) return;
  if (store.kind==='offline') { el.innerHTML = `<span style="color:#fca5a5">⚠ Chưa kết nối kho dữ liệu</span><br><span style="color:#8ea4cc">Đang xem bản sao trên máy – chưa lưu được</span>`; return; }
  const kind = store.kind==='cloud' ? 'Đã lưu trên tài khoản Claude (dùng được mọi máy)' : store.kind==='local' ? 'Lưu trong trình duyệt máy này – nhớ Sao lưu định kỳ' : 'Chưa lưu được – chỉ trong phiên này';
  el.innerHTML = (st==='saving' ? '⏳ Đang lưu…' : st==='err' ? `<span style="color:#fca5a5">⚠ Lỗi lưu: ${esc(msg||'')}</span>` : '✔ Đã lưu') + `<br><span style="color:#8ea4cc">${kind}</span>`;
}
function workYear(){ if (!state.settings.workYear) { const ks=allKys(); state.settings.workYear = ks.length ? ks[ks.length-1].slice(0,4) : String(new Date().getFullYear()); } return String(state.settings.workYear); }
function setWorkYear(y){ state.settings.workYear=String(y); store.schedule(); selKy = String(y); kyByView={}; lastKy=selKy; }
function kySelector(){
  const wy = workYear(); if (!selKy || (!isRange(selKy) && selKy.slice(0,4)!==wy)) selKy = wy;
  const rng = isRange(selKy) ? rangeOf(selKy) : null; const m = rng ? 'RANGE' : (selKy.length===4 ? 'ALL' : selKy.slice(5,7));
  const nowY = new Date().getFullYear(); const ks=allKys(); const yMin = Math.min(+(state.settings.startKy||`${nowY}`).slice(0,4), ...ks.map(x=>+x.slice(0,4)), nowY); const yMax = Math.max(nowY+1, ...ks.map(x=>+x.slice(0,4)), +wy);
  const ys=[]; for (let k=yMin; k<=yMax; k++) ys.push(String(k));
  const monthSel = `<select id="selM"><option value="ALL" ${m==='ALL'?'selected':''}>Cả năm</option>${Array.from({length:12},(_,i)=>{const mm=String(i+1).padStart(2,'0');return `<option value="${mm}" ${mm===m?'selected':''}>Tháng ${i+1}</option>`;}).join('')}<option value="RANGE" ${m==='RANGE'?'selected':''}>Từ ngày – đến ngày</option></select>${m==='RANGE'?`<input type="date" id="selFrom" value="${rng?rng.from:''}" style="padding:4px"> → <input type="date" id="selTo" value="${rng?rng.to:''}" style="padding:4px"><button class="btn s p" id="selGo">Xem</button>`:''}`;
  if (view==='tongquan') return `<div class="sel"><span class="yr">Năm làm việc:</span> <select id="selY" class="yr">${ys.map(v=>`<option ${v===wy?'selected':''}>${v}</option>`).join('')}</select> · Xem: ${monthSel}</div>`;
  return `<div class="sel"><span class="yr">Năm <b>${wy}</b></span> · Xem: ${monthSel}</div>`;
}
function bindKy(){ const sy=$('#selY'); if (sy) sy.onchange=()=>guardEdit(()=>{ setWorkYear(sy.value); render(); toast(`Năm làm việc: ${sy.value} – tất cả phân hệ chuyển theo`); }); const rb0=$('#recalc'); if (rb0) rb0.onclick=null; const lb=$('#lockbtn'); if (lb) lb.onclick=lockDialog; const rb=$('#recalc'); if (rb) rb.onclick=runCalc; const f=()=>{ const v=$('#selM').value; if (v==='RANGE') { const r=isRange(selKy)?rangeOf(selKy):null; const wy=workYear(); const nk = r ? selKy : `R:${wy}-01-01:${wy}-12-31`; guardEdit(()=>{ selKy=nk; render(); }); return; } const nk = v==='ALL' ? workYear() : `${workYear()}-${v}`; guardEdit(()=>{ selKy=nk; render(); }); if (editRow) render(); }; $('#selM').onchange=f; const go=$('#selGo'); if (go) go.onclick=()=>{ const a=$('#selFrom').value, b2=$('#selTo').value; if(!a||!b2) return toast('Chọn đủ Từ ngày và Đến ngày'); if (a>b2) return toast('Từ ngày phải ≤ Đến ngày'); guardEdit(()=>{ selKy=`R:${a}:${b2}`; render(); }); }; }
let lastView=null, kyTruocTQ=null, kyTQ=null, gridEnt=null; let kyByView={}, lastKy=null; // kỳ xem riêng từng menu (mặc định cả năm)
function bindRefresh(){ const b=$('#refresh'); if (b && !b.dataset.rb) { b.dataset.rb='1'; b.onclick=()=>refreshData(); } }
function render(){
  renderNav(); gridEnt=null;
  { const k=curSearchKey(); if (searchKey!==null && k!==searchKey) { searchBy[searchKey]=searchLast; if (search===searchLast) search=searchBy[k]||''; } }
  // Tổng quan luôn mở ở chế độ cả năm (vẫn chọn được tháng); rời Tổng quan thì các màn hình khác trở lại kỳ đang xem trước đó
  if (view!==lastView) { const explicit = lastKy!==null && selKy!==lastKy; /* chỗ khác chủ động mở màn hình ở kỳ cụ thể */ if (!explicit && lastKy!==null) { selKy = kyByView[view] || workYear(); } }
  lastView = view;
  if (!selKy) selKy = workYear();
  const m = $('#main');
  const R = { dcsan:vDoiChieuSan, luong:vLuong, xuatphieu:vXuatPhieu, kehoach:vDeXuatVP, soche:vSoChe, sokhuon:vSoKhuon, thamso:m=>{ view='canhbao'; m.dataset.cbt='ng'; renderNav(); vThamSo(m); }, canhbao:m=>m.dataset.cbt==='ng'?vThamSo(m):vCanhBao(m), d_cal:m=>{ view='thietlap'; m.dataset.tlt='cal'; renderNav(); vSetup(m); }, d_pb:m=>{ view='thietlap'; m.dataset.tlt='pb'; renderNav(); vSetup(m); }, tongquan:vTongQuan, nxt:vNXT, giathanh:vGiaThanh, banhang:vBanHang, chiphi:vChiPhi,  nam:vNam, taidulieu:vTaiDuLieu, d_items:m=>vDanhMuc(m), d_opening:vOpening, d_bom:()=>vGrid('bom'), d_subs:()=>vGrid('subs'), d_caps:()=>vGrid('caps'), d_purchases:()=>vGrid('purchases'), d_orders:()=>vGrid('orders'), d_adjustments:m=>vCanDoi(m), d_issues:m=>m.dataset.xdt==='xt'?vXuatThem(m):vGrid('issues'), d_gcp:()=>{ vGrid('gcp'); hkdNutThem(); }, d_hkdtt:()=>{ vGrid('hkdtt'); hkdNutThem(); }, hkddc:vHkdDC, d_sales:()=>vGrid('sales'), d_returns:()=>vGrid('sales'), d_costs:vCosts, thietlap:vSetup, huongdan:vHuongDan };
  m.innerHTML = '';
  try { (R[view]||vTongQuan)(m); }
  catch(e){ console.error(e); m.innerHTML = `<div class="note" style="background:#fef2f2;border:1px solid #fca5a5;color:#991b1b"><b>⚠ Màn hình này bị lỗi khi hiển thị.</b> Dữ liệu vẫn còn nguyên (${state.items.length} mã hàng, ${state.purchases.length} dòng mua, ${state.sales.length} dòng bán, ${state.orders.length} lệnh SX). Hãy chọn màn hình khác và chụp khung này gửi lại để sửa.<br><small>${esc(e&&e.message||e)}</small></div>`; }
  try { const top=m.querySelector(':scope > .top'), tb=m.querySelector(':scope > .toolbar'); if (top && tb) {
      const tabs=[...m.children].find(e=>e.classList.contains('tabs') && (tb.compareDocumentPosition(e) & Node.DOCUMENT_POSITION_FOLLOWING)); if (tabs) top.after(tabs);
      const q=m.querySelector('#q'); const L=tb.querySelector('.tbl-l'); if (q && L && !tb.contains(q)) { const bar=q.closest('.bar'); q.style.width=''; L.appendChild(q); if (bar) { [...bar.children].filter(c=>c.matches('input,select,label')).forEach(c=>L.appendChild(c)); if (!bar.textContent.trim() && !bar.children.length) bar.remove(); } }
      if (L) { const q2=L.querySelector('#q'); { const ak=L.querySelector('#allky'); const R=tb.querySelector('.tbl-r'); if (ak && R) R.prepend(ak.closest('label')||ak); }
      ['#delSel','#nhDelSel','#opDelSel','#gcAuto'].reverse().forEach(sel=>{ const b=tb.querySelector(sel); if (b) { if (q2) q2.after(b); else L.appendChild(b); } }); } } } catch(e){ console.error(e); }
  try { if (NOKY_VIEWS.includes(view)) { const k=m.querySelector(':scope > .toolbar .ksel'); if (k) k.remove(); } } catch(e){}
  try { enhanceTables(m); } catch(e){ console.error(e); }
  try { bindRefresh(); } catch(e){}
  try { fitToolbar(); } catch(e){ console.error(e); }
  kyByView[view]=selKy; lastKy=selKy;
  try { routeSync(); } catch(e){}
  searchKey=curSearchKey(); searchLast=search; searchBy[searchKey]=search;
  uiSnapLater();
  if (store.kind==='offline') {
    const has = state.items.length || state.purchases.length || state.orders.length;
    const b = document.createElement('div'); b.className='note'; b.id='offlineBar';
    b.style.cssText='background:#fef2f2;border:1px solid #fca5a5;color:#991b1b;margin-bottom:10px';
    b.innerHTML = `<b>⚠ Chưa kết nối được kho dữ liệu trên tài khoản Claude.</b> Dữ liệu của bạn <b>vẫn còn nguyên</b> trên tài khoản – chỉ là lần mở này trình duyệt chưa tải được. `+
      (has ? 'Đang hiển thị <b>bản sao lần trước trên máy này (chỉ xem)</b> – mọi chỉnh sửa lúc này sẽ <b>không được lưu</b>. ' : '')+
      `Hãy bấm <b>Thử kết nối lại</b>; nếu vẫn không được, tải lại trang (F5) và kiểm tra đã đăng nhập Claude.<br><small style="color:#7f1d1d">Chi tiết: ${esc(store.lastErr||'')}</small> `+
      `<button class="btn p" id="reconBtn" style="margin-left:8px">↻ Thử kết nối lại</button>`;
    m.prepend(b); $('#reconBtn').onclick = async ()=>{ $('#reconBtn').disabled=true; $('#reconBtn').textContent='Đang kết nối…'; await store.reconnect(); };
  }
}
// Bộ biểu tượng nút (Thêm, Xuất / Nhập Excel, Làm mới, Thiết lập bảng, Sửa, Lưu, Xóa)
const IC = (()=>{ const sv=(d,cls='')=>`<svg class="ico ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`; const P={add:'<path d="M12 5v14M5 12h14"/>',exp:'<path d="M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h8"/><path d="M14 3v5h5v3"/><path d="M11 16h10"/><path d="M18 13l3 3-3 3"/>',imp:'<path d="M9 3h5l5 5v12a1 1 0 0 1-1 1H9"/><path d="M14 3v5h5"/><path d="M2 15h11"/><path d="M10 12l3 3-3 3"/>',chk:'<path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>', ref:'<path d="M20 11a8 8 0 0 0-14.3-4.9L4 8"/><path d="M4 3v5h5"/><path d="M4 13a8 8 0 0 0 14.3 4.9L20 16"/><path d="M20 21v-5h-5"/>',cfg:'<path d="M21 5h-7M10 5H3M21 12h-9M8 12H3M21 19h-5M12 19H3M14 3v4M8 10v4M16 17v4"/>',edit:'<path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/><path d="M15 5l4 4"/>',save:'<path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><path d="M17 21v-8H7v8"/><path d="M7 3v5h8"/>',del:'<path d="M3 6h18"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/><path d="M10 11v6M14 11v6"/>',x:'<path d="M18 6 6 18M6 6l12 12"/>',up:'<path d="m6 15 6-6 6 6"/>',down:'<path d="m6 9 6 6 6-6"/>',undo:'<path d="M9 14 4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-3"/>'}; const o={}; for (const k in P) o[k]=sv(P[k], k==='del'?'red':''); return o; })();
/* Thanh công cụ 2 dòng: dòng 1 = ô Năm / Xem; dòng 2 = ô Tìm (canh trái) + các nút chức năng (canh phải) */
const NOKY_VIEWS=['d_items','d_gcp']; /* màn hình không cần chọn kỳ */
function fitToolbar(){
  const tb=document.querySelector('#main > .toolbar'); if (!tb) return;
  const L=tb.querySelector('.tbl-l'), R=tb.querySelector('.tbl-r'); if (!L||!R) return;
  const B0=R.querySelector(':scope > .tbl-b'); if (B0) { [...B0.children].forEach(c=>R.insertBefore(c, B0)); B0.remove(); }
  let Q=R.querySelector(':scope > .tbl-q');
  if (Q) { [...Q.children].forEach(c=>{ if (c.matches('label') && c.querySelector('#allky')) R.prepend(c); else L.appendChild(c); }); Q.remove(); tb.classList.remove('tb2'); }
  const mov=[...L.children].filter(c=>!c.classList.contains('ksel') && !c.classList.contains('row1'));   /* nút có lớp row1 ở lại dòng 1, cạnh ô Năm / Xem */
  if (!L.querySelector('.ksel')) return; // không có ô Năm/Xem → để 1 dòng
  if (!mov.length) return;
  Q=document.createElement('span'); Q.className='tbl-q'; mov.forEach(c=>Q.appendChild(c));
  const ak=R.querySelector(':scope > label'); R.prepend(Q); if (ak) Q.appendChild(ak); tb.classList.add('tb2');
  /* các nút chức năng gom thành 1 nhóm: không đủ chỗ cạnh ô Tìm thì cả nhóm xuống dòng, canh phải */
  const B=document.createElement('span'); B.className='tbl-b'; [...R.children].filter(c=>c!==Q).forEach(c=>B.appendChild(c)); R.appendChild(B);
}
let _ftT; window.addEventListener('resize', ()=>{ clearTimeout(_ftT); _ftT=setTimeout(()=>{ try{fitToolbar();}catch(e){} }, 120); });
function head(title, extra=''){ title = String(title).replace(/\s*[–-]?\s*(?:tháng\s+|cả năm\s+|năm\s+)?(?:\d{2}\/\d{2}\/20\d{2}\s*–\s*\d{2}\/\d{2}\/20\d{2}|\d{2}\/20\d{2}|20\d{2})\s*$/, ''); /* kỳ đã có ở ô Năm / Xem – tiêu đề không ghi kỳ */ const editNote = ((editRow && editRow!==formEditId) || panelEdit() ? `<span class="pill warn" style="font-size:var(--fs-s)">✎ Đang sửa – nhớ bấm Lưu</span>` : '') + (calcDirty && !editRow && view==='giathanh' ? `<span class="pill warn" style="font-size:var(--fs-s)" title="Đã có dữ liệu thay đổi từ lần Tính giá thành gần nhất – bấm ▶ Tính giá thành để chạy lại đề xuất lệnh SX, lô gia công, cân đối NVL">⚠ Có dữ liệu mới – chưa Tính giá thành</span>` : ''); const lkNow = selKy && !isRange(selKy) && selKy.length===7 && isLocked(selKy); const lk = `<button class="btn btn-y${lkNow?' on':''}" id="lockbtn" title="Chọn tháng để khóa / mở khóa">${lkNow?'🔒 Tháng này đã khóa':'🔒 Khóa kỳ'}</button>`; return `<div class="top"><h2>${title}</h2>${editNote}<span class="sp"></span><span class="hstat" id="hstat">${hstatText()}</span></div><div class="toolbar"><span class="tbl-l"><span class="ksel">${kySelector()}</span></span><span class="tbl-r">${(view!=='huongdan' && !String(extra).includes('id="refresh"')) ? `<button class="btn ib" id="refresh" title="Làm mới dữ liệu – lấy dữ liệu mới nhất đã lưu và tính lại" aria-label="Làm mới dữ liệu">${IC.ref}</button>` : ''}${view==='tongquan'?lk:''}${view==='giathanh'?`<button class="btn btn-g" id="recalc" title="Chạy tuần tự từng tháng đến kỳ đang chọn và kiểm tra giá xuất kho" style="${calcDirty?'box-shadow:0 0 0 3px #fde68a':''}">▶ Tính giá thành${calcDirty?' (có dữ liệu mới)':''}</button>`:''}${extra}</span></div>`; }
function P(){ const c=calc(); if (isRange(selKy)) return rangePeriod(c, selKy); if (selKy.length===4) return yearPeriod(c, selKy); return c.periods[selKy] || null; }
function rangePeriod(c, key){
  c.ranges = c.ranges||{}; if (c.ranges[key]) return c.ranges[key];
  const {from,to}=rangeOf(key); const kys=c.list.filter(k=>k>=from.slice(0,7) && k<=to.slice(0,7)); if (!kys.length) return null;
  const items=itemMap(); const Y={ky:key, open:{}, close:{}, nhap:{}, xuat:{}, giaVon:{}, nhapSX:{}, xuatSX:{}, xuatBan:{}, xuatChung:{}, xuatGC:{}, orders:[], lines:[], sales:[], issues:[], gcGui:[], gcNhan:[], cost:{}, cp:{c622:0,c627:0,gas:0}, rates:{r622:0,r627:0}, sum621:0,sum622:0,sum627:0,sum154:0, sumGC:0, sumBTP:0, gcRows:[], slSX:0, slNK:0, qdNK:0, c154NK:0, slXuat:0, qdXuat:0, thieuTT:0, dmTT:0, ddDK:0, ddCK:0, gcDD:0, unalloc622:0, unalloc627:0, doanhSo:0, lai:0, nxt:[], isRange:true};
  const openSL={}, openTT={}, inSL={}, inTT={}, outSL={}, outTT={}; const add=(o,k,v)=>{o[k]=(o[k]||0)+v;};
  const first=c.periods[kys[0]];
  for (const ma in first.open) { openSL[ma]=first.open[ma].sl; openTT[ma]=first.open[ma].tt; }
  let days=0;
  kys.forEach(k=>{ const p=c.periods[k]; const gv=ma=>p.giaVon[ma]||0;
    const ev=[]; state.purchases.filter(r=>kyOf(r.ngayNhap)===k).forEach(r=>ev.push({d:r.ngayNhap, ma:r.ma, sl:num(r.sl), tt:num(r.tt), kind:'in'}));
    (c.rcvAll||[]).forEach(r=>{ if (kyOf(r.d)===k) ev.push({d:r.d, ma:r.ma, sl:r.sl, tt:r.tt, kind:'in', sx:true}); });
    p.lines.forEach(l=>ev.push({d:l.ngayXuatNVL, ma:l.maVT, sl:l.tong, tt:l.tong*gv(l.maVT), kind:'out', sx:true}));
    [...state.issues.filter(r=>kyOf(r.ngay)===k), ...bbAutoIssues(k).rows].forEach(r=>ev.push({d:r.ngay, ma:r.maVT, sl:num(r.sl), tt:num(r.sl)*gv(r.maVT), kind:'out', chung:true}));
    state.sales.filter(r=>kyOf(r.ngay)===k).forEach(r=>ev.push({d:r.ngay, ma:r.ma, sl:num(r.sl), tt:num(r.sl)*gv(r.ma), kind:'out', ban:true}));
    (p.gcGui||[]).forEach(x=>ev.push({d:x.ngay, ma:x.ma, sl:x.sl, tt:x.tt, kind:'out', gc:true})); (p.gcNhan||[]).forEach(x=>{ ev.push({d:x.ngay, ma:x.ma, sl:x.sl, tt:x.tt, kind:'in'}); if (x.g.maDV && num(x.g.slDV)) ev.push({d:x.ngay, ma:x.g.maDV, sl:num(x.g.slDV), tt:x.vDV, kind:'out', gc:true}); });
    ev.forEach(e=>{ if (e.d<from) { if (e.kind==='in'){ add(openSL,e.ma,e.sl); add(openTT,e.ma,e.tt); } else { add(openSL,e.ma,-e.sl); add(openTT,e.ma,-e.tt); } } else if (e.d<=to) { if (e.kind==='in'){ add(inSL,e.ma,e.sl); add(inTT,e.ma,e.tt); if(e.sx) add(Y.nhapSX,e.ma,e.sl); } else { add(outSL,e.ma,e.sl); add(outTT,e.ma,e.tt); if(e.sx) add(Y.xuatSX,e.ma,e.sl); if(e.ban) add(Y.xuatBan,e.ma,e.sl); if(e.chung) add(Y.xuatChung,e.ma,e.sl); if(e.gc) add(Y.xuatGC,e.ma,e.sl); } } });
    Y.orders.push(...p.orders.filter(o=>o.ngayXuatNVL>=from && o.ngayXuatNVL<=to)); Y.lines.push(...p.lines.filter(l=>l.ngayXuatNVL>=from && l.ngayXuatNVL<=to)); Y.sales.push(...p.sales.filter(s=>s.ngay>=from && s.ngay<=to));
    for (const ma in p.giaVon) Y.giaVon[ma]=p.giaVon[ma];
    const dFrom = k===from.slice(0,7) ? +from.slice(8,10) : 1; const dTo = k===to.slice(0,7) ? +to.slice(8,10) : Math.min(daysInMonth(k), p.daysData||daysInMonth(k)); days += Math.max(0, dTo-dFrom+1);
  });
  Y.sumBTP=sum(Y.orders,o=>o.cBTP||0); Y.sum621=sum(Y.orders,o=>o.c621)-Y.sumBTP; Y.sumGC=sum(Y.orders,o=>o.cGC||0); Y.gcRows=kys.flatMap(k=>(c.periods[k].gcRows||[]).filter(g=>g.ngay>=from && g.ngay<=to)); Y.sum622=sum(Y.orders,o=>o.c622); Y.sum627=sum(Y.orders,o=>o.c627); Y.sum154=sum(Y.orders,o=>o.c154); Y.slXuat=sum(Y.orders.filter(o=>o.fin),o=>o.slTH); Y.qdXuat=sum(Y.orders.filter(o=>o.fin),o=>o.qd); Y.thieuTT=sum(Y.lines,l=>l.thieuTT||0); Y.dmTT=sum(Y.lines,l=>l.dmTT||0); { const rr=(c.rcvAll||[]).filter(r=>r.d>=from && r.d<=to); Y.slNK=sum(rr.filter(r=>r.fin),r=>r.sl); Y.qdNK=sum(rr.filter(r=>r.fin),r=>r.qd); Y.c154NK=sum(rr,r=>r.tt); Y.rcv=rr; } Y.slSX=Y.slNK; Y.doanhSo=sum(Y.sales,s=>s.ds); Y.lai=sum(Y.sales,s=>s.lai); Y.rates.r622=Y.sum621?Y.sum622/Y.sum621:0; Y.rates.r627=Y.sum621?Y.sum627/Y.sum621:0;
  const codes=new Set([...Object.keys(openSL),...Object.keys(inSL),...Object.keys(outSL),...Object.keys(items)]);
  codes.forEach(ma=>{ const o=openSL[ma]||0, ot=openTT[ma]||0, i=inSL[ma]||0, it2=inTT[ma]||0, x=outSL[ma]||0, xt=outTT[ma]||0; const cs=round(o+i-x,6); const ct = cs===0?0:Math.round(ot+it2-xt); Y.open[ma]={sl:o,tt:ot}; Y.nhap[ma]={sl:i,tt:it2}; Y.xuat[ma]=x; Y.close[ma]={sl:cs,tt:ct}; const it=items[ma]||{ma,ten:'(chưa có trong danh mục)',nhom:'',dvt:'',kho:''}; const isTP=isFinal(it); const bq=(isTP?(Y.xuatBan[ma]||0):isProd(it)?((Y.nhapSX[ma]||0)):((Y.xuatSX[ma]||0)+(Y.xuatChung[ma]||0)))/Math.max(1,days); const dys=bq>0?Math.max(0,cs/bq):null; const gv=Y.giaVon[ma]||0;
    if (o||i||x||cs) Y.nxt.push({ma, ten:it.ten, nhom:it.nhom, dvt:it.dvt, kho:it.kho, gv, openSL:o, openTT:ot, nhapSL:i, nhapTT:it2, xuatSL:x, xuatTT:xt, closeSL:cs, closeTT:ct, bq, days:dys, canLay5: (!isProd(it)&&bq>0)?Math.max(0,bq*15-cs):0, can15:(!isProd(it)&&bq>0)?Math.max(0,bq*15-cs):0, pBQ:null, risk: cs<0?'RỦI RO CAO':'', status: cs<0?'Âm kho – xử lý ngay':''}); });
  Y.nxt.sort((a,b)=>((NHOM_ORDER[a.nhom]??9)-(NHOM_ORDER[b.nhom]??9))||a.ma.localeCompare(b.ma)); Y.tonCuoi=sum(Y.nxt,x=>x.closeTT); Y.daysData=days;
  c.ranges[key]=Y; return Y;
}
function yearPeriod(c, y){
  if (c.years && c.years[y]) return c.years[y];
  const kys = c.list.filter(k=>k.startsWith(y)); if (!kys.length) return null;
  const first=c.periods[kys[0]], last=c.periods[kys[kys.length-1]];
  const Y = {ky:y, open:first.open, close:last.close, nhap:{}, xuat:{}, giaVon:{}, nhapSX:{}, xuatSX:{}, xuatBan:{}, xuatChung:{}, xuatGC:{}, orders:[], lines:[], sales:[], issues:[], gcGui:[], gcNhan:[], cost:{}, cp:{c622:0,c627:0,gas:0}, rates:{r622:0,r627:0}, sum621:0, sum622:0, sum627:0, sum154:0, sumGC:0, sumBTP:0, gcRows:[], slSX:0, slNK:0, qdNK:0, c154NK:0, slXuat:0, qdXuat:0, thieuTT:0, dmTT:0, unalloc622:0, unalloc627:0, chi641:0, ddDK:first.ddDK||0, ddCK:last.ddCK||0, gcDD:last.gcDD||0, doanhSo:0, lai:0, nxt:[], tonCuoi:last.tonCuoi, isYear:true};
  const add=(o,ma,v)=>{o[ma]=(o[ma]||0)+v;};
  let days=0;
  kys.forEach(k=>{ const p=c.periods[k]; days+=(p.daysData||daysInMonth(k));
    for (const ma in p.nhap){ const x=Y.nhap[ma]||(Y.nhap[ma]={sl:0,tt:0}); x.sl+=p.nhap[ma].sl; x.tt+=p.nhap[ma].tt; }
    for (const ma in p.nhapSX) add(Y.nhapSX,ma,p.nhapSX[ma].sl); for (const ma in p.xuat) add(Y.xuat,ma,p.xuat[ma]); for (const ma in p.xuatSX) add(Y.xuatSX,ma,p.xuatSX[ma]); for (const ma in p.xuatBan) add(Y.xuatBan,ma,p.xuatBan[ma]); for (const ma in p.xuatChung) add(Y.xuatChung,ma,p.xuatChung[ma]);
    Y.orders.push(...p.orders); Y.lines.push(...p.lines); Y.sales.push(...p.sales); Y.issues.push(...(p.issues||[])); Y.gcGui.push(...(p.gcGui||[])); Y.gcNhan.push(...(p.gcNhan||[])); (Y.rcv||(Y.rcv=[])).push(...(p.rcv||[])); for (const ma in (p.xuatGC||{})) add(Y.xuatGC,ma,p.xuatGC[ma]);
    ['slNK','qdNK','c154NK','slXuat','qdXuat','thieuTT','dmTT','unalloc622','unalloc627','chi641'].forEach(f=>Y[f]+=num(p[f])); Y.cp.c622+=num((p.cp||{}).c622); Y.cp.c627+=num((p.cp||{}).c627); Y.cp.gas+=num((p.cp||{}).gas);
    Y.sumGC+=num(p.sumGC); Y.sumBTP+=num(p.sumBTP); Y.gcRows.push(...(p.gcRows||[])); Y.sum621+=p.sum621; Y.sum622+=p.sum622; Y.sum627+=p.sum627; Y.sum154+=p.sum154; Y.slSX+=p.slSX; Y.doanhSo+=p.doanhSo; Y.lai+=p.lai;
    [...costF(),'soCN'].forEach(f=>Y.cost[f]=(Y.cost[f]||0)+num((p.cost||{})[f]));
  }); Y.slSX=Y.slNK;
  Y.rates.r622 = Y.sum621 ? Y.sum622/Y.sum621 : 0; Y.rates.r627 = Y.sum621 ? Y.sum627/Y.sum621 : 0;
  const items=itemMap(); const codes=new Set([...Object.keys(Y.open),...Object.keys(Y.close),...Object.keys(Y.nhap),...Object.keys(Y.xuat)]);
  codes.forEach(ma=>{ const o=Y.open[ma]||{sl:0,tt:0}, n=Y.nhap[ma]||{sl:0,tt:0}, cl=Y.close[ma]||{sl:0,tt:0}, xs=Y.xuat[ma]||0; const xt=o.tt+n.tt-cl.tt; const gv=(o.sl+n.sl)?(o.tt+n.tt)/(o.sl+n.sl):0; Y.giaVon[ma]=gv;
    const it=items[ma]||{ma,ten:'(chưa có trong danh mục)',nhom:'',dvt:'',kho:''}; const isTP=isFinal(it); const bq=(isTP?(Y.xuatBan[ma]||0):isProd(it)?(Y.nhapSX[ma]||0):((Y.xuatSX[ma]||0)+(Y.xuatChung[ma]||0)+(Y.xuatGC[ma]||0)))/Math.max(1,days); const dys=bq>0?Math.max(0,cl.sl/bq):null; const lastRow=last.nxt.find(x=>x.ma===ma);
    Y.nxt.push({ma, ten:it.ten, nhom:it.nhom, dong:dongOf(it), dvt:it.dvt, kho:it.kho, gv, openSL:o.sl, openTT:o.tt, nhapSL:n.sl, nhapTT:n.tt, xuatSL:xs, xuatTT:xt, closeSL:cl.sl, closeTT:cl.tt, bq, days:dys, canLay5:lastRow?lastRow.canLay5:0, can15:lastRow?lastRow.can15:0, pBQ:lastRow?lastRow.pBQ:null, risk:lastRow?lastRow.risk:'', status:lastRow?lastRow.status:''}); });
  Y.nxt.sort((a,b)=>((NHOM_ORDER[a.nhom]??9)-(NHOM_ORDER[b.nhom]??9))||a.ma.localeCompare(b.ma));
  (c.years=c.years||{})[y]=Y; return Y;
}
function hasSeed(){ try { const d=JSON.parse($('#seed').textContent); return !!(d.items && d.items.rows && d.items.rows.length); } catch(e){ return false; } }
function emptyNote(){ return allKys().length ? '' : `<div class="note">Chưa có dữ liệu. ${hasSeed()?'Bạn có thể: (1) bấm <b>Nạp dữ liệu bán hàng 2026</b> (bán hàng + trả hàng của Việt Phước tháng 1–10/2026, kèm danh mục 98 mã), hoặc (2) nhập':'Nhập'} tại nhóm <b>1 · Dữ liệu nền</b> và <b>2 · Phát sinh hằng ngày</b> – mỗi bảng có nút <b>Nhập Excel</b> kèm tệp mẫu.</div>${hasSeed()?`<div class="bar" style="margin-bottom:10px"><button class="btn p" id="seedbtn">Nạp dữ liệu bán hàng 2026 – Việt Phước</button></div>`:''}`; }
function bindSeed(){ const b=$('#seedbtn'); if (b) b.onclick=()=>{ try { const d=JSON.parse($('#seed').textContent); fromDocs(d); try { migrateLoCat(); } catch(e){ console.error(e); } changed(); selKy=''; render(); toast('Đã nạp dữ liệu bán hàng 2026 của Việt Phước (98 mã, 2.965 dòng bán, 1.055 dòng trả hàng) – xem Tổng hợp bán hàng', 6000); } catch(e){ toast('Không nạp được dữ liệu mẫu'); } }; }
function noData(m){ const nv=NAV.find(x=>x.id===view); m.innerHTML = head(nv?nv.t:'Tổng quan') + emptyNote(); bindKy(); bindSeed(); }
const NAME_COL = t => /^(Tên|Mặt hàng)/i.test(String(t||'').replace(/<[^>]+>/g,'').trim());
const autoFreeze = titles => { let k=0; titles.slice(0,7).forEach((t,i)=>{ if (NAME_COL(t)) k=i+1; }); return k>=2 ? k : 0; };
function table(cols, rows, opts={}){
  if (opts.cfg) { const K=opts.cfg; (tableCfgDialog.def||(tableCfgDialog.def={}))[K]=cols.map(c=>c.t); const ord=uiPref('uiOrder')[K]||[], hid=new Set(uiPref('uiHide')[K]||[]); const vt=t=>{ const i=ord.indexOf(t); return i<0?1e9:i; };
    const sx=ord.length ? cols.map((c,i)=>({c,i})).sort((a,b)=>(vt(a.c.t)-vt(b.c.t))||(a.i-b.i)).map(x=>x.c) : cols.slice(); (table.cfgCols||(table.cfgCols={}))[K]=sx.map(c=>({t:c.t})); const hien=sx.filter(c=>!hid.has(c.t)); cols = hien.length ? hien : sx; }
  if (opts.freeze==null) opts.freeze = autoFreeze(cols.map(c=>c.t));
  const th = cols.map(c=>`<th class="${c.n?'n':''}">${c.t}</th>`).join('');
  const body = rows.map((r,i)=>`<tr data-i="${i}" ${opts.rowCls?`class="${opts.rowCls(r)}"`:''} ${opts.click?'style="cursor:pointer"':''}>${cols.map(c=>{ const v=c.f(r); const neg = c.n && typeof v==='number' && v<0; return `<td class="${c.n?'n':''} ${neg?'neg':''}">${c.raw?v:esc((c.fmt&&c.fmt!==fmtQ&&!(c.fmt===fmtN))?c.fmt(v):(c.n||c.fmt)?(typeof v==='number'||(c.fmt&&v!==''&&v!=null)?fmtCot(c.t, num(v), c.d):v):v)}</td>`; }).join('')}</tr>`).join('');
  let tot=''; if (opts.total) tot = `<tr class="tot">${cols.map((c,i)=> i===0 ? `<td>Tổng cộng</td>` : c.sum ? (()=>{ const t=sum(rows, r=>{ const v=c.f(r); return typeof v==='number' ? v : num(v); }); return `<td class="n">${esc((c.fmt&&c.fmt!==fmtQ)?c.fmt(t):fmtCot(c.t, t, c.d))}</td>`; })() : '<td></td>').join('')}</tr>`;
  return `<div class="tw" style="${opts.h?`max-height:${opts.h}`:''}"><table${opts.freeze?` data-freeze="${opts.freeze}"`:''}><thead><tr>${th}</tr></thead><tbody>${body}${tot}</tbody></table></div>`;
}


/* Nút ⚙ Thiết lập cột cho các bảng báo cáo vẽ bằng table(..., {cfg:key}): ẩn / hiện, đổi thứ tự cột; nhớ riêng từng bảng */
const nutCot = () => `<button class="btn" id="cotCfg" title="Thiết lập cột – ẩn / hiện cột, đổi thứ tự cột của bảng đang xem" aria-label="Thiết lập cột">${IC.cfg}</button>`;
function nutCotBind(key){ const b=$('#cotCfg'); if (!b) return; const n=(uiPref('uiHide')[key]||[]).length; if (n) { b.innerHTML=`${IC.cfg}<span class="small">${n}</span>`; b.title=`Thiết lập cột – đang ẩn ${n} cột`; } b.onclick=()=>{ const c=(table.cfgCols||{})[key]; if (!c || !c.length) return toast('Bảng này chưa có dữ liệu để thiết lập cột'); tableCfgDialog(c, key); }; }

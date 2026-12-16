/* Trạng thái, lưu trữ (kho dữ liệu Claude / IndexedDB), chạy Tính giá thành, khóa kỳ */
'use strict';
// ---------- Trạng thái ----------
const state = {
  settings:{company:'Việt Phước', startKy:''},
  items:[], bom:[], opening:{ky:'', rows:{}},
  purchases:[], orders:[], adjustments:[], issues:[], sales:[], costs:{}, plan:[], subs:[], caps:[], cal:[], gc:[], gcp:[], hkdtt:[], hkdbk:[],
};
let view = 'tongquan', selKy = '', calcCache = null, showAllKy = false, search = '', editRow = null;
/* Ô Tìm riêng cho từng màn hình / từng tab: chữ tìm ở tab này không hiện sang tab khác */
const searchBy = {}; let searchKey = null, searchLast = '';
function curSearchKey(){ const d=($('#main')||{}).dataset||{}; return [view, d.cbt||'', d.dmt||'', d.tlt||'', d.tab||'', d.ptab||'', d.nt||'', d.adt||''].join('|'); }

// ---------- Lưu trữ (DB artifact → IndexedDB) ----------
const store = {
  backend:null, kind:'', lastSaved:{}, timer:null, saving:false, pending:false,
  async init(){
    const sleep = ms => new Promise(r=>setTimeout(r,ms));
    const within = (pr, ms) => Promise.race([pr, new Promise((_,j)=>setTimeout(()=>j(new Error('Hết thời gian chờ')),ms))]);
    const say = t => { const m=$('#main'); if (m) m.innerHTML = `<div class="note">${t}</div>`; };
    this.backend = null; this.readOnly = false; this.cache = null; this.lastErr = '';
    window.__bootStep = 'mở bộ nhớ trình duyệt';
    try { this.cache = await within(idbBackend(), 4000); } catch(e){ this.cache = null; }
    window.__bootStep = 'chờ kết nối Claude';
    const framed = (()=>{ try { return window.self!==window.top; } catch(e){ return true; } })();
    if (framed) for (let i=0; i<12 && !(window.claude && typeof window.claude.use==='function'); i++) await sleep(250);
    this.inClaude = !!(window.claude && typeof window.claude.use==='function');
    if (this.inClaude) {
      say('Đang kết nối kho dữ liệu trên tài khoản Claude…');
      let db = null;
      window.__bootStep = 'kết nối kho dữ liệu (claude.use db)';
      try { db = await within(window.claude.use('db'), 30000); } catch(e){ this.lastErr = e.message||String(e); }
      if (db) {
        const be = dbBackend(db);
        for (let i=1; i<=3; i++) {
          try { window.__bootStep = 'tải dữ liệu lần '+i; say(`Đang tải dữ liệu… ${i>1?`(thử lại lần ${i}/3)`:''}`); const docs = await within(be.loadAll(), 30000);
            this.backend = be; this.kind = 'cloud'; this.apply(docs);
            if (this.cache) { Object.keys(docs).forEach(k=>this.cache.put(k, docs[k]).catch(()=>{})); }
            return;
          } catch(e){ this.lastErr = e.message||String(e); await sleep(2000*i); }
        }
      } else if (!this.lastErr) this.lastErr = 'Trình duyệt chưa kết nối được kho dữ liệu (có thể chưa đăng nhập Claude hoặc mạng chậm)';
      // Không kết nối được đám mây: hiện bản sao gần nhất trên máy, CHỈ XEM – không ghi để tránh lệch dữ liệu
      this.kind = 'offline'; this.readOnly = true; this.backend = memBackend();
      let docs = {}; try { if (this.cache) docs = await this.cache.loadAll(); } catch(e){}
      this.apply(docs); return;
    }
    if (this.cache) { this.backend = this.cache; this.kind='local'; } else { this.backend = memBackend(); this.kind='mem'; }
    this.apply(await this.backend.loadAll());
  },
  apply(docs){ fromDocs(docs); this.lastSaved = {}; for (const k in docs) this.lastSaved[k] = JSON.stringify(docs[k]); },
  async reconnect(){ await this.init(); calcCache=null; selKy=''; render(); },
  schedule(){ clearTimeout(this.timer); this.timer = setTimeout(()=>this.flush(), 1200); },
  async flush(){
    if (this.readOnly) { updateSaveBadge('err', 'chưa kết nối kho dữ liệu – thay đổi chưa được lưu'); return; }
    if (this.saving) { this.pending = true; return; }
    this.saving = true; updateSaveBadge('saving');
    try {
      const docs = toDocs();
      const loi=[];   // một tài liệu lưu lỗi không được chặn các tài liệu khác
      for (const k in docs) { const s = JSON.stringify(docs[k]); if (this.lastSaved[k] !== s) { try { await this.backend.put(k, docs[k]); this.lastSaved[k] = s; if (this.kind==='cloud' && this.cache) this.cache.put(k, docs[k]).catch(()=>{}); } catch(e){ console.error('Lưu lỗi', k, e); loi.push(k+': '+((e && (e.message||e.code))||e)); } } }
      for (const k in this.lastSaved) if (!(k in docs)) { await this.backend.del(k); delete this.lastSaved[k]; if (this.kind==='cloud' && this.cache) this.cache.del(k).catch(()=>{}); }
      if (loi.length) { this.loiLuu=loi; try { toast(`⚠ Chưa lưu được ${loi.length} phần dữ liệu lên kho (${loi[0]}). Đừng tải lại trang – hãy bấm Sao lưu rồi báo lại.`, 12000); } catch(e){} updateSaveBadge('err', `chưa lưu được ${loi.length} phần dữ liệu (${loi[0]})`); } else { this.loiLuu=null; updateSaveBadge('ok'); }
    } catch(e){ console.error(e); updateSaveBadge('err', e && (e.message||e.code)); }
    this.saving = false; if (this.pending) { this.pending=false; this.flush(); }
  }
};
function dbBackend(db){
  const col = db.collection('gt');
  return {
    async loadAll(){ const snap = await col.get(); const o={}; snap.docs.forEach(d=>{ if(d.exists) o[d.id]=JSON.parse(JSON.stringify(d.data())); }); return o; },
    async put(k,v){ await col.doc(k).set(v); },
    async del(k){ await col.doc(k).delete(); },
  };
}
function idbBackend(){
  return new Promise((res, rej)=>{
    const req = indexedDB.open('giathanh_vietphuoc', 1);
    req.onupgradeneeded = () => req.result.createObjectStore('docs');
    req.onerror = () => rej(req.error);
    req.onsuccess = () => {
      const idb = req.result;
      const tx = (mode, fn) => new Promise((r, j)=>{ const t=idb.transaction('docs', mode); const s=t.store||t.objectStore('docs'); const q=fn(s); t.oncomplete=()=>r(q && q.result); t.onerror=()=>j(t.error); });
      res({
        async loadAll(){ const o={}; await new Promise((r,j)=>{ const t=idb.transaction('docs'); const c=t.objectStore('docs').openCursor(); c.onsuccess=()=>{ const cur=c.result; if(cur){ o[cur.key]=cur.value; cur.continue(); } }; t.oncomplete=r; t.onerror=()=>j(t.error); }); return o; },
        put(k,v){ return tx('readwrite', s=>s.put(v,k)); },
        del(k){ return tx('readwrite', s=>s.delete(k)); },
      });
    };
  });
}
function memBackend(){ const m={}; return { async loadAll(){return {...m};}, async put(k,v){m[k]=v;}, async del(k){delete m[k];} }; }

function rowsToArr(rows, fields){ return rows.filter(r=>!r._new).map(r=>fields.map(f=>r[f] ?? '')); }
function arrToRows(arr, fields){ return (arr||[]).map(a=>{ const o={_id:uid()}; fields.forEach((f,i)=>o[f]=a[i] ?? (NUMF.has(f)?0:'')); return o; }); }
function toDocs(){
  const d = {};
  d.settings = {...state.settings};
  d.items = {rows: rowsToArr(state.items, F.items)};
  { const B=rowsToArr(state.bom, F.bom); const N=350; d.bom = {rows: B.slice(0,N)}; for (let i=N, j=2; i<B.length; i+=N, j++) d['bom_'+j] = {rows: B.slice(i,i+N)}; } /* định mức nhiều dòng: chia nhiều tài liệu nhỏ để lưu an toàn */
  d.subs = {rows: rowsToArr(state.subs, F.subs)};
  d.caps = {rows: rowsToArr(state.caps, F.caps)};
  d.cal = {rows: rowsToArr(state.cal, F.cal)};
  if (state.gcp.length) d.gcp = {rows: rowsToArr(state.gcp, F.gcp)};
  if (state.hkdtt.length) d.hkdtt = {rows: rowsToArr(state.hkdtt, F.hkdtt)};
  d.opening = {ky: state.opening.ky, rows: Object.entries(state.opening.rows).map(([ma,v])=>[ma, v.sl, v.tt, v.kho||''])};
  // Mỗi tài liệu lưu trên kho dữ liệu có giới hạn dung lượng: tháng nhiều dòng (lệnh sản xuất, bán hàng…) được chia thành nhiều tài liệu nhỏ  khoa, khoa_2, khoa_3…
  const chia = (key, rows, extra) => { const MAX=45000; let j=1, cur=[], n=0; const day=()=>{ d[j===1?key:key+'_'+j] = j===1 ? Object.assign({rows:cur}, extra||{}) : {rows:cur}; j++; cur=[]; n=0; };
    rows.forEach(r=>{ const l=JSON.stringify(r).length+1; if (cur.length && n+l>MAX) day(); cur.push(r); n+=l; }); if (cur.length || j===1) day(); };
  const byKy = (arr, f) => { const g={}; arr.forEach(r=>{ const k = kyOf(r[f]) || 'none'; (g[k]=g[k]||[]).push(r); }); return g; };
  const P = byKy(state.purchases,'ngayNhap'); for (const k in P) chia('p_'+k, rowsToArr(P[k], F.purchases));
  const S = byKy(state.sales,'ngay'); for (const k in S) chia('s_'+k, rowsToArr(S[k], F.sales));
  const I = byKy(state.issues,'ngay'); for (const k in I) chia('i_'+k, rowsToArr(I[k], F.issues));
  { const g={}; state.gc.forEach(r=>{ const k=kyOf(r.ngayNhan||r.ngayGui)||'none'; (g[k]=g[k]||[]).push(r); }); for (const k in g) d['g_'+k] = {rows: rowsToArr(g[k], F.gc)}; }
  { const Bk = byKy(state.hkdbk,'ngay'); for (const k in Bk) chia('b_'+k, rowsToArr(Bk[k], F.hkdbk)); }
  const K = byKy(state.plan,'ngaySX'); for (const k in K) d['k_'+k] = {rows: rowsToArr(K[k], F.plan)};
  const O = byKy(state.orders,'ngaySX');
  const A = byKy(state.adjustments,'ngaySX');
  const oks = new Set([...Object.keys(O), ...Object.keys(A)]);
  oks.forEach(k=>chia('o_'+k, rowsToArr(O[k]||[], F.orders), {adj: rowsToArr(A[k]||[], F.adjustments)}));
  for (const k in state.costs) { const c=state.costs[k]; if (Object.keys(c).some(f=>num(c[f]))) d['c_'+k] = {...c}; }
  return d;
}
function fromDocs(docs){
  state.settings = Object.assign({company:'Việt Phước', startKy:''}, docs.settings||{}); if (!state.settings.company) state.settings.company='Việt Phước';
  state.items = arrToRows(docs.items && docs.items.rows, F.items).map(normNhom);
  state.bom = arrToRows(docs.bom && docs.bom.rows, F.bom); Object.keys(docs).filter(k=>/^bom_\d+$/.test(k)).sort((a,b)=>+a.slice(4)-+b.slice(4)).forEach(k=>state.bom.push(...arrToRows(docs[k].rows, F.bom)));
  state.subs = arrToRows(docs.subs && docs.subs.rows, F.subs);
  state.caps = arrToRows(docs.caps && docs.caps.rows, F.caps);
  state.cal = arrToRows(docs.cal && docs.cal.rows, F.cal);
  state.gcp = arrToRows(docs.gcp && docs.gcp.rows, F.gcp);
  state.hkdtt = arrToRows(docs.hkdtt && docs.hkdtt.rows, F.hkdtt);
  state.opening = {ky: (docs.opening && docs.opening.ky) || '', rows:{}};
  ((docs.opening && docs.opening.rows)||[]).forEach(a=>state.opening.rows[a[0]]={sl:num(a[1]), tt:num(a[2]), kho:a[3]||''});
  state.purchases=[]; state.sales=[]; state.issues=[]; state.orders=[]; state.adjustments=[]; state.costs={}; state.plan=[]; state.gc=[]; state.hkdbk=[];
  Object.keys(docs).sort((a,b)=>a.localeCompare(b, undefined, {numeric:true})).forEach(k=>{
    const v = docs[k]; if (!v) return;
    if (k.startsWith('p_')) state.purchases.push(...arrToRows(v.rows, F.purchases).map(r=>{ if (r.tt!==''&&r.tt!=null) r.tt=Math.round(num(r.tt)); return r; })); // thành tiền mua hàng làm tròn số nguyên
    else if (k.startsWith('s_')) state.sales.push(...arrToRows(v.rows, F.sales));
    else if (k.startsWith('i_')) state.issues.push(...arrToRows(v.rows, F.issues).map(r=>{ r.loai = issueType(r.loai); return r; }));
    else if (k.startsWith('k_')) state.plan.push(...arrToRows(v.rows, F.plan));
    else if (k.startsWith('b_')) state.hkdbk.push(...arrToRows(v.rows, F.hkdbk));
    else if (k.startsWith('g_')) state.gc.push(...arrToRows(v.rows, F.gc));
    else if (k.startsWith('o_')) { state.orders.push(...arrToRows(v.rows, F.orders)); state.adjustments.push(...arrToRows(v.adj, F.adjustments)); }
    else if (k.startsWith('c_')) { const c={}; Object.keys(v).forEach(f=>{ if (f!=='ky') c[f]=num(v[f]); }); state.costs[k.slice(2)] = c; }
  });
  if (!state.settings.startKy && state.opening.ky) state.settings.startKy = state.opening.ky;
  // Chứng từ chưa có số (dữ liệu nạp từ Excel cũ): cấp số ngay khi mở, không đợi sửa/lưu
  soCTFixed = 0; [...state.gc].sort((a,b)=>String(a.ngayGui||'').localeCompare(String(b.ngayGui||''))).forEach(g=>{ if (!g.soCT && g.ngayGui) { g.soCT=genMaGC(g.ngayGui); soCTFixed++; } }); [...state.issues].sort((a,b)=>String(a.ngay||'').localeCompare(String(b.ngay||''))).forEach(r=>{ if (!r.maPhieu && r.ngay) { r.maPhieu=genMaPhieu(r.ngay); soCTFixed++; } });
  calcCache = null;
}
let soCTFixed = 0;
// Khách hàng của lệnh SX theo đơn (DDH): lấy tên khách theo số hóa đơn bán ghi ở Tham chiếu "HĐ xxx - tên khách"
function orderCust(o, idx){ const t=String(o.thamChieu||o.ghiChu||''); const m=/^HĐ\s*([^\s-][^-]*?)\s+-\s+(.*)$/.exec(t); if (!m) return null; const hd=m[1].trim(); const r=idx[hd+'|'+o.maTP]||idx[hd]; return {ten: (r && r.khach) || m[2].trim()}; }
function salesHdIdx(){ const ix={}; state.sales.forEach(r=>{ if (!r.hoaDon) return; ix[r.hoaDon+'|'+r.ma]=ix[r.hoaDon+'|'+r.ma]||r; ix[r.hoaDon]=ix[r.hoaDon]||r; }); return ix; }
let lastCalc = null, recalcPending = false, calcDirty = false;
function discardEdit(){ ['items','bom','subs','caps','cal','purchases','orders','adjustments','issues','sales','plan','gc','gcp','hkdtt','hkdbk'].forEach(e=>{ if (state[e]) state[e] = state[e].filter(r=>!r._new); }); editRow=null; }
let curSave = null;
function panelEdit(){ const m=$('#main'); if (!m) return null; if (view==='canhbao' && m.dataset.cbt==='ng' && m.dataset.ngEd==='1') return {t:'Ngưỡng cảnh báo', save:'#ngSave', drop:'#ngC'}; if (view==='kehoach' && m.dataset.ppEd==='1') return {t:'Thông số đề xuất', save:'#ppSave', drop:'#ppC'}; if (view==='kehoach' && m.dataset.cnEd==='1') return {t:'Số công nhân theo tháng', save:'#cnSave', drop:'#cnC'}; if (view==='thietlap' && m.dataset.tlt==='pb' && m.dataset.alEd==='1') return {t:'Tiêu thức phân bổ 622 / 627', save:'#alSave', drop:'#alC'}; return null; }
function isEditing(){ return !!(editRow || panelEdit() || $('#modal .frm-in')); }
function guardEdit(next){ const pe=panelEdit();
  if (!editRow && pe) { modal(`<h3>⚠ ${esc(pe.t)} đang sửa chưa được lưu</h3><div>Bạn đã bấm <b>Sửa</b> nhưng chưa bấm <b>Lưu</b>. Chọn:</div><ul class="tight small mut"><li><b>Lưu rồi tiếp tục</b>: lưu thay đổi rồi chuyển.</li><li><b>Bỏ thay đổi</b>: trả lại như trước khi sửa.</li><li><b>Ở lại</b>: quay lại để kiểm tra.</li></ul><div style="text-align:right;margin-top:12px"><button class="btn" id="gStay">Ở lại</button> <button class="btn d" id="gDrop">Bỏ thay đổi</button> <button class="btn p" id="gSave">Lưu rồi tiếp tục</button></div>`);
    $('#gStay').onclick=()=>closeModal();
    $('#gDrop').onclick=()=>{ closeModal(); const b=$(pe.drop); if (b) b.click(); next(); };
    $('#gSave').onclick=()=>{ closeModal(); const b=$(pe.save); if (b) b.click(); if (panelEdit()) return toast('Chưa lưu được – kiểm tra lại số liệu', 4000); next(); };
    return; }
  if (!editRow) return next();
  modal(`<h3>⚠ Dòng đang sửa chưa được lưu</h3><div>Bạn có thể quên bấm <b>Lưu</b>. Chọn:</div><ul class="tight small mut"><li><b>Lưu rồi tiếp tục</b>: lưu dòng đang sửa (nếu đủ thông tin bắt buộc) rồi chuyển.</li><li><b>Bỏ thay đổi</b>: không lưu – dòng mới sẽ bị xóa, dòng cũ giữ số trước đó.</li><li><b>Ở lại</b>: quay lại để kiểm tra.</li></ul><div style="text-align:right;margin-top:12px"><button class="btn" id="gStay">Ở lại</button> <button class="btn d" id="gDrop">Bỏ thay đổi</button> <button class="btn p" id="gSave">Lưu rồi tiếp tục</button></div>`);
  $('#gStay').onclick=()=>{ closeModal(); };
  $('#gDrop').onclick=()=>{ closeModal(); discardEdit(); next(); };
  $('#gSave').onclick=()=>{ closeModal(); if (curSave) { try { curSave(); } catch(e){ console.error(e); } } if (editRow) { toast('Chưa lưu được – kiểm tra thông tin bắt buộc trên dòng đang sửa', 4000); return; } next(); };
}
document.addEventListener('keydown', e=>{ if (e.key!=='Escape') return; if (curForm && curForm.ask && document.querySelector('#modal .frm-in') && !document.querySelector('#gStay')) { e.preventDefault(); curForm.ask(); } });
window.addEventListener('beforeunload', e=>{ if (isEditing()) { e.preventDefault(); e.returnValue=''; } });
function changed(){ try { fillKhoAll(); } catch(e){}  calcDirty = true; calcCache = null; /* lưu là tính lại ngay giá thành, NXT, gia công… (đề xuất SX vẫn chạy khi bấm ▶ Tính giá thành) */ store.schedule(); const el=$('#calcstat'); if (el) el.innerHTML=calcStatHtml(); }
let busyEl=null;
function showBusy(msg, st){ if(!busyEl){ busyEl=document.createElement('div'); busyEl.className='busy'; document.body.appendChild(busyEl); } busyEl.innerHTML=`<div class="in"><div class="sp"></div><div><b>${esc(msg)}</b></div><div class="st">${esc(st||'')}</div></div>`; busyEl.onkeydown=e=>e.stopPropagation(); }
function hideBusy(){ if(busyEl){ busyEl.remove(); busyEl=null; } }
function runCalcStatus(){ if (!recalcPending) return; recalcPending=false; runCalc(); }
// Tính giá thành đi lần lượt từng tháng: tháng có dữ liệu chưa đề xuất (chưa khóa) đầu tiên phải tính trước
function monthsWithData(y){ const s=new Set(); const add=d=>{ const k=kyOf(d); if (k && k.startsWith(y)) s.add(k); }; state.sales.forEach(r=>add(r.ngay)); state.purchases.forEach(r=>add(r.ngayNhap)); state.orders.forEach(o=>add(o.ngayXuatNVL||o.ngaySX)); Object.keys(state.costs||{}).forEach(k=>{ if (k.startsWith(y) && Object.values(state.costs[k]||{}).some(v=>num(v))) s.add(k); }); return [...s].sort(); }
function nextCalcMonth(y){ const ms=monthsWithData(y); return ms.find(k=>!isProposed(k) && !isLocked(k)) || null; }
function runCalc(){
  if (editRow) return guardEdit(runCalc);
  const y0 = workYear(); const nx = nextCalcMonth(y0); const ms=monthsWithData(y0); const m0 = selKy && !isRange(selKy) && selKy.length===7 ? selKy.slice(5,7) : (nx || ms[ms.length-1] || `${y0}-01`).slice(5,7);
  modal(`<h3>▶ Tính giá thành</h3>
  <div class="bar" style="margin-top:12px"><label>Tháng <select id="rcM">${Array.from({length:12},(_,i)=>{const mm=String(i+1).padStart(2,'0'); const k=`${y0}-${mm}`; const tag = isLocked(k)?' 🔒':isProposed(k)?' ✔':ms.includes(k)?' – chưa tính':''; return `<option value="${mm}" ${mm===m0?'selected':''}>Tháng ${i+1}${tag}</option>`;}).join('')}</select></label><span class="pill">Năm làm việc: <b>${y0}</b> (đổi tại Tổng quan)</span></div>
  <div class="bar" style="margin-top:10px" id="rcResetWrap"><label><input type="checkbox" id="rcReset"> <b>Đề xuất lại từ đầu</b> – xóa <b>toàn bộ</b> Lệnh sản xuất và Cân đối NVL <b>từ tháng này trở về sau</b> (lệnh đề xuất, sửa tay, nhập tay, nhập Excel), rồi đề xuất lại tháng này và các tháng sau</label></div>
  <div class="bar" style="gap:8px;margin-top:10px"><label><input type="checkbox" id="rcK5" checked> <b>Đề xuất khâu 5 – hoàn thiện theo nhu cầu bán</b></label></div>
  <div class="bar" style="gap:8px;margin:4px 0 0 22px"><span>Số mã bán chạy</span><input type="number" id="rcN" min="0" step="1" value="${num(vpPrm().soMaChay)}" style="width:60px;text-align:right"><span>tồn</span><input type="number" id="rcC" min="1" step="1" value="${num(vpPrm().tonChay)}" style="width:56px;text-align:right"><span>ngày bán · mã còn lại tồn</span><input type="number" id="rcT" min="1" step="1" value="${num(vpPrm().tonThuong)}" style="width:56px;text-align:right"><span>ngày bán</span></div>
  <div class="small mut" id="rcState" style="margin-top:8px"></div>
  <div style="text-align:right;margin-top:12px"><button class="btn" id="mc">Hủy</button> <button class="btn p" id="rcGo">Tính</button></div>`);
  const upd = () => { const mm=$('#rcM').value; const k=`${y0}-${mm}`; const first=nextCalcMonth(y0); const blk = first && first<k && !isProposed(k); $('#rcGo').disabled=false; $('#rcGo').textContent = blk ? `▶ Tính lần lượt tháng ${+first.slice(5,7)} → tháng ${+mm}` : 'Tính'; if (blk) { $('#rcResetWrap').style.display='none'; $('#rcReset').checked=false; $('#rcState').innerHTML=`<span style="color:#b45309">Tháng ${+first.slice(5,7)}/${y0} chưa tính – phần mềm sẽ đề xuất & tính lần lượt từ tháng ${+first.slice(5,7)} đến tháng cuối có dữ liệu.</span>`; return; } const w=$('#rcResetWrap'); const st=$('#rcState'); const ri=mm==='ALL'?null:resetInfo(k); const lbl=$('#rcReset').parentElement; if (ri) lbl.title=`Sẽ xóa ${ri.ords} lệnh và ${ri.adj} dòng cân đối NVL`; if (mm==='ALL' || isLocked(k)) { w.style.display='none'; $('#rcReset').checked=false; st.textContent = mm==='ALL' ? '' : '🔒 Tháng đã khóa – chỉ tính lại, không đề xuất.'; } else { w.style.display=''; const cm=capMonth(k); st.textContent = (isProposed(k) ? `Tháng ${+mm}/${y0} đã chạy đề xuất trước đó → lần này giữ nguyên Lệnh sản xuất (trừ khi tick Đề xuất lại từ đầu).` : `Tháng ${+mm}/${y0} chưa chạy đề xuất → phần mềm sẽ tạo lệnh sản xuất từ bán hàng và năng lực công nhân của tháng.`) + (cm.cn ? ` Năng lực: ${fmtN(cm.cn)} CN × ${cm.wd} ngày × ${fmtN(num(planPrm().nangSuat))} bộ chuẩn × ${fmtP(tyLeMay())} thời gian may = ${fmtN(cm.nangLuc)} bộ chuẩn.` : ' ⚠ Chưa nhập số công nhân trực tiếp của tháng (Đề xuất sản xuất hoặc Chi phí 622/627) – chỉ đề xuất theo bán hàng, không may tồn kho theo năng lực.'); } };
  const upd2 = () => { $('#rcResetWrap').style.display='none'; $('#rcReset').checked=false; $('#rcGo').disabled=false; $('#rcGo').textContent='Tính'; const k=`${y0}-${$('#rcM').value}`; const n=state.orders.filter(o=>kyOf(o.ngayXuatNVL||o.ngaySX)===k).length; $('#rcState').innerHTML = (isLocked(k)?'🔒 Tháng đã khóa – chỉ tính lại. ':'') + `Tháng đang có <b>${fmtQ(n)} lệnh sản xuất</b>. Lệnh các khâu HKD (bước 1) giữ nguyên – lập lại ở <b>Đề xuất sản xuất → ① Tính lại</b>. Nếu tick đề xuất khâu 5: lệnh hoàn thiện của mọi tháng chưa khóa được lập lại theo nhu cầu bán (kể cả lệnh hoàn thiện đã sửa tay), rồi tính giá thành, NXT và đề xuất cân đối NVL.` + (n?'':' <span style="color:#b45309">Tháng này chưa có lệnh nào.</span>'); };
  $('#rcM').onchange=upd2; upd2();
  $('#rcReset').onchange=()=>{ const mm=$('#rcM').value; if (mm==='ALL') return; const ri=resetInfo(`${y0}-${mm}`); const st=$('#rcState'); if ($('#rcReset').checked) st.innerHTML = ri.locked.length ? `<span style="color:var(--bad)">⚠ ${ri.locked.map(fmtKy).join(', ')} đã khóa – mở khóa trước khi đề xuất lại.</span>` : `<span style="color:var(--bad)">⚠ Sẽ xóa <b>${ri.ords}</b> lệnh sản xuất và <b>${ri.adj}</b> dòng cân đối NVL của <b>${ri.months.map(fmtKy).join(', ')}</b>, rồi đề xuất lại các tháng này – không hoàn tác được (nên Sao lưu trước).</span>`; else upd(); };
  $('#mc').onclick=()=>closeModal();
  $('#rcGo').onclick=()=>{ const k=`${y0}-${$('#rcM').value}`; const o={k5:$('#rcK5').checked, soMaChay:$('#rcN').value, tonChay:$('#rcC').value, tonThuong:$('#rcT').value}; closeModal(); selKy=k; runCalcFor(o); };
}
function runCalcFor(opt){ opt=opt||{};
  const kys=periodList(); const target = selKy; const tEnd = isRange(target) ? rangeOf(target).to.slice(0,7) : (target.length===4 ? target+'-12' : target); const upto = kys.filter(k=>k<=tEnd);
  const month = (!isRange(target) && target.length===7) ? target : null;
  showBusy(`Đang tính giá thành ${fmtKy(target)}…`, 'Đang tính…');
  setTimeout(()=>{ const t0=performance.now(); let c; const log={steps:[]};
    try {
      if (month) { log.steps.push({t:'Bước 1 – lệnh các khâu HKD', s:`Giữ nguyên ${fmtQ(state.orders.filter(o=>o.nguon==='HKD' && o.thamChieu!==TC_HT).length)} lệnh đã chốt theo khoản trả HKD (lập lại ở Đề xuất sản xuất → ① Tính lại).`, keep:true});
        if (opt.k5!==false) { const pr=vpPrm(); vpSetPrm({soMaChay:Math.max(0,Math.round(num(opt.soMaChay??pr.soMaChay))), tonChay:Math.max(1,num(opt.tonChay??pr.tonChay)), tonThuong:Math.max(1,num(opt.tonThuong??pr.tonThuong))}); const r=hkdHoanThien();
          log.steps.push({t:'Bước 2 – đề xuất khâu 5 hoàn thiện', s:`Đã lập ${fmtQ(r.tp)} lệnh hoàn thiện theo nhu cầu bán (${r.maChay} mã bán chạy tồn ${vpPrm().tonChay} ngày, mã còn lại ${vpPrm().tonThuong} ngày) cho mọi tháng chưa khóa; lệnh khâu trước tự sinh được dò lại.${r.thieu>0.5?` Thiếu ${fmtQ(Math.round(r.thieu))} đôi thành phẩm để bán vì hàng HKD giao chưa đủ.`:''}`}); } }
      if (false && month && !isLocked(month)) {
        let redo=[month];
        // Đề xuất một tháng mà các tháng sau đã có đề xuất → bắt buộc đề xuất lại từ tháng này trở về sau (xóa đề xuất cũ, cân đối NVL, lệnh nhập tay)
        if (!opt.reset && !isProposed(month)) { const later=resetMonths(month).filter(k=>k>month && isProposed(k)); if (later.length) { opt.reset=true; log.steps.push({t:'Đề xuất lại các tháng sau', s:`${later.map(fmtKy).join(', ')} đã có đề xuất trước đó → tự đề xuất lại từ ${fmtKy(month)} trở về sau.`}); } }
        if (opt.reset) { const ri=resetInfo(month); if (ri.locked.length) { log.steps.push({t:'Đề xuất lại từ đầu', s:`Không thực hiện: ${ri.locked.map(fmtKy).join(', ')} đã khóa – mở khóa trước.`}); redo=null; }
          else { redo=ri.months; const r=resetProposal(month); log.steps.push({t:'Đề xuất lại từ đầu', s:`Đã xóa toàn bộ ${r.ords} lệnh sản xuất và ${r.adj} dòng cân đối NVL từ ${fmtKy(month)} trở về sau (${redo.map(fmtKy).join(', ')}).`}); } }
        calcCache=null; c=calc();
        if (opt.reset && redo) { let tot=0, nk=0; const per=[]; redo.slice().sort().filter(k=>!isLocked(k)).forEach(k=>{ const r=vpApply(k); tot+=r.nTP; nk+=r.nKhau; per.push(`${fmtKy(k)}: ${r.nTP}`); });
          log.applied={nNew:tot}; log.steps.push({t:'Đề xuất sản xuất → Lệnh sản xuất', s:`Đã lập ${tot} lệnh thành phẩm (${per.join(' · ')}) và lệnh các khâu trước, giao hộ kinh doanh – xem Đề xuất sản xuất → Lệnh theo khâu & hộ.`}); }
        else if (!isProposed(month)) { const r=vpApply(month); log.applied={nNew:r.nTP};
          log.steps.push({t:'Đề xuất sản xuất → Lệnh sản xuất', s: r.nTP ? `Đã lập ${r.nTP} lệnh thành phẩm (${fmtQ(r.slTP)} đôi) bù phần tồn thiếu cho bán hàng, ${r.nKhau} lệnh các khâu trước và giao hộ kinh doanh.${r.noBom.length?` ${r.noBom.length} mã chưa có định mức nên chưa lập được lệnh khâu trước.`:''}` : 'Tồn thành phẩm đủ cho bán hàng – không cần lập lệnh mới.'}); }
        else log.steps.push({t:'Đề xuất sản xuất', s:'Tháng đã tạo lệnh từ đề xuất trước đó → giữ nguyên Lệnh sản xuất hiện có (kể cả phần sửa tay). Muốn đề xuất lại: tick "Đề xuất lại từ đầu" hoặc vào Đề xuất sản xuất.', keep:true});
      }
      showBusy(`Đang tính giá thành ${fmtKy(target)}…`, `Bước 2–3/4: tính giá thành và NXT tuần tự ${upto.length} kỳ (tồn cuối tháng trước → tồn đầu tháng sau)…`);
      calcCache=null; c=calc(); log.steps.push({t:'Tính giá thành & NXT', s:`${c.list.length} kỳ · ${state.orders.length} lệnh · cân đối NVL tự động ${num(planPrm().canDoi)===2?'CHỈ VẢI (vải không âm, phụ liệu được âm)':num(planPrm().canDoi)===1?'BẬT (không xuất vượt tồn theo ngày)':'TẮT (xuất đủ định mức)'}`});
      if (month) { showBusy(`Đang tính giá thành ${fmtKy(target)}…`, 'Bước 4/4: kiểm tra tồn âm và lập đề xuất cân đối NVL…');
        try { const a=buildAdjProposal(P()); log.adj=a; log.steps.push({t:'Đề xuất cân đối NVL (tồn âm)', s:a.rows.length?`${a.rows.length} dòng, tổng ${fmtQ(sum(a.rows,r=>r.deXuat))} – chờ bạn chọn áp dụng hay tự cân đối tay.`:'Không có NVL tồn âm cần cân đối.'}); } catch(e){ console.error(e); } }
      try { log.plan=planPending(month||target.slice(0,4)); } catch(e){}
    } finally { hideBusy(); }
    const ms=Math.round(performance.now()-t0); calcDirty=false; lastCalc={at:new Date(), n:c.list.length, ms}; try { render(); } catch(e){ console.error(e); } showCalcResult(c, ms, log); const k5=log.steps.find(x=>/^Bước 2/.test(x.t)); if (k5) toast(k5.s, 9000); }, 60);
}
function showCalcResult(c, ms, log){ log=log||{steps:[]}; showCalcResult.last=[c, ms, log];
  const p=P(); if(!p) { toast('Không có dữ liệu để tính'); return; }
  const noPrice = p.nxt.filter(x=>x.xuatSL>0 && !x.gv && x.closeSL>=-1e-9); const am = p.nxt.filter(x=>x.closeSL<-1e-9); const badOrd = p.orders.filter(o=>o.status!=='Đủ');
  const dc = (log.adj||{rows:[]}).rows.filter(r=>kyXong(adjKyOf(r)) && !isLocked(kyOf(r.ngaySX))).length; const np = log.plan||0;
  const mvP = (()=>{ try { return moveMonths().filter(k=>isRange(selKy) ? (k>=rangeOf(selKy).from.slice(0,7) && k<=rangeOf(selKy).to.slice(0,7)) : selKy.length===4 ? k.startsWith(selKy) : k===selKy); } catch(e){ return []; } })();
  const canAdj = dc && selKy.length===7 && !isLocked(selKy) && kyXong(selKy); const un = Math.abs(p.unalloc622||0)+Math.abs(p.unalloc627||0);
  const ok = () => `<span class="pill ok">Đạt</span>`, bad = s => `<span class="pill bad">${s}</span>`;
  modal(`<h3>✔ Đã tính xong giá thành ${fmtKy(selKy)}</h3>
  <div class="cards" style="margin:10px 0">
    <div class="card"><div class="l">Lệnh sản xuất (xuất NVL trong kỳ)</div><div class="v">${p.orders.length}</div></div>
    <div class="card"><div class="l">Chi phí SX phát sinh</div><div class="v">${fmtN(p.sum154)}</div></div>
    <div class="card"><div class="l">Thành phẩm nhập kho (155)</div><div class="v">${fmtN(p.c154NK||0)}</div></div>
    <div class="card"><div class="l">Tồn cuối kỳ</div><div class="v">${fmtN(p.tonCuoi)}</div></div>
  </div>
  <div class="box"><h3>Kiểm tra</h3>
    <div><b>Giá xuất kho:</b> ${noPrice.length ? bad(`${noPrice.length} mã có xuất kho nhưng không có giá vốn`) : ok()}</div>
    <div style="margin-top:6px"><b>Lệnh sản xuất:</b> ${badOrd.length ? bad(`${badOrd.length} lệnh chưa đủ dữ liệu`) : ok()}</div>
    <div style="margin-top:6px"><b>NVL thiếu phải cân đối tự động:</b> ${p.thieuTT>0.5 ? `<span class="pill warn">${fmtN(p.thieuTT)} đ</span>` : ok()}</div>
    <div style="margin-top:6px"><b>Phân bổ 622/627:</b> ${un>1 ? bad(`còn ${fmtN(un)} chưa phân bổ`) : ok()}</div>
    <div style="margin-top:6px"><b>Tồn kho:</b> ${am.length ? bad(`${am.length} mã tồn cuối âm`) : ok()}</div>
    ${dc?`<div style="margin-top:6px"><b>Đề xuất cân đối NVL:</b> <span class="pill warn">${dc} dòng</span>${mvP.length?` <span class="pill warn">còn phiếu chuyển ngày nhập kho được</span>`:''}</div>`:''}
  </div>
  <div class="bar" style="margin-top:10px">${mvP.length?`<button class="btn btn-os" id="rsMv" title="Lùi ngày nhập kho các phiếu mua của tháng sau về tháng đang âm">① 📅 Chuyển ngày nhập kho</button>`:`<button class="btn btn-g" disabled>① ✓ Không còn phiếu chuyển kho</button>`}<span style="color:#94a3b8">→</span>${!dc?`<button class="btn btn-g" disabled>② ✓ Không cần cân đối NVL</button>`:canAdj?`<button class="btn btn-os" id="rsAdj" title="Giảm tiêu hao NVL ở các lệnh làm tồn âm">② ⚙ Cân đối NVL (${dc} dòng)</button>`:`<button class="btn" disabled title="${selKy.length!==7?'Chọn một tháng để cân đối':isLocked(selKy)?'Tháng đã khóa':'Tháng chưa kết thúc – chưa cân đối'}">② ⚙ Cân đối NVL (${dc} dòng)</button>`}<span class="sp"></span><button class="btn" id="rsGoKH">Đề xuất sản xuất</button><button class="btn ${log.applied&&log.applied.nNew?'p':''}" id="rsGoLT">Lệnh sản xuất</button><button class="btn" id="mclose">Đóng</button></div>`);
  $('#mclose').onclick=()=>{ closeModal(); }; if ($('#rsMv')) $('#rsMv').onclick=()=>mvModal(mvP[0], {recalc:1}); if ($('#rsAdj')) $('#rsAdj').onclick=()=>adjPickModal(); $('#rsGoKH').onclick=()=>{ closeModal(); view='kehoach'; render(); }; $('#rsGoLT').onclick=()=>{ closeModal(); view='d_orders'; render(); };
}
function calcStatHtml(){ return (calcDirty ? '<span style="color:#fcd34d">⚠ Dữ liệu có thay đổi – số liệu đã tự cập nhật; bấm ▶ Tính giá thành nếu cần đề xuất lại khâu hoàn thiện</span><br>' : '') + (lastCalc ? `Tính lần cuối ${lastCalc.at.toLocaleTimeString('vi-VN')} · ${lastCalc.n} kỳ · ${lastCalc.ms} ms` : 'Phiên này chưa bấm ▶ Tính giá thành'); }
function lockedList(){ return (state.settings.locked||[]).slice().sort(); }
function isLocked(ky){ if(!ky) return false; const L=state.settings.locked||[]; if (isRange(ky)) { const r=rangeOf(ky); let k=r.from.slice(0,7); const end=r.to.slice(0,7); let g=0; while (k<=end && g++<600) { if (L.includes(k)) return true; k=nextKy(k); } return false; } if (ky.length===4) { const ms=allKys().filter(k=>k.startsWith(ky)); return ms.length>0 && ms.every(k=>L.includes(k)); } return L.includes(ky); }
function lockedSel(){ return isLocked(selKy); }
function lockDialog(){
  const wy=workYear(); const has=new Set(allKys());
  const row = mm => { const k=`${wy}-${mm}`; const lk=isLocked(k); const d=has.has(k); return `<tr><td>Tháng ${+mm}/${wy}</td><td>${d?'có dữ liệu':'<span class="mut">chưa có dữ liệu</span>'}</td><td>${lk?'<span class="pill bad">🔒 Đã khóa</span>':'<span class="pill ok">🔓 Đang mở</span>'}</td><td class="act"><button class="btn s ${lk?'':'p'}" data-tg="${k}">${lk?'Mở khóa':'Khóa'}</button></td></tr>`; };
  modal(`<h3>🔒 Khóa / mở khóa kỳ – năm ${wy}</h3>
  <div class="tw" style="margin-top:10px;max-height:60vh"><table><thead><tr><th>Kỳ</th><th>Dữ liệu</th><th>Trạng thái</th><th></th></tr></thead><tbody>${Array.from({length:12},(_,i)=>row(String(i+1).padStart(2,'0'))).join('')}</tbody></table></div>
  <div style="text-align:right;margin-top:10px"><button class="btn p" id="mclose">Đóng</button></div>`);
  $('#mclose').onclick=()=>{ closeModal(); render(); };
  document.querySelectorAll('#modal [data-tg]').forEach(b=>b.onclick=()=>{ const k=b.dataset.tg; const lk=isLocked(k); confirmBox(lk?`Mở khóa ${fmtKy(k)}? Dữ liệu kỳ này sẽ sửa được trở lại.`:`Khóa ${fmtKy(k)}?`, ()=>{ toggleLock(k); lockDialog(); toast(lk?`Đã mở khóa ${fmtKy(k)}`:`Đã khóa ${fmtKy(k)}`); }); });
}
function toggleLock(ky){ const L=new Set(state.settings.locked||[]); if (L.has(ky)) L.delete(ky); else L.add(ky); state.settings.locked=[...L]; changed(); }


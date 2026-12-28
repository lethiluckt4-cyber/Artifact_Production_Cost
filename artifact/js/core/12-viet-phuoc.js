/* Việt Phước: nạp dữ liệu thiết lập 5 khâu (1 lần) và tự sinh lệnh các khâu trước theo định mức */
'use strict';
// ---- Nạp dữ liệu thiết lập ban đầu (data/vp-setup.js): mã hàng các khâu, định mức, đơn giá gia công, thanh toán HKD ----
// Chỉ bổ sung phần còn trống; không ghi đè dữ liệu đã nhập (bán hàng, mua hàng, danh mục đã sửa tay…).
function loadScriptOnce(src){ return new Promise((res, rej)=>{ const s=document.createElement('script'); s.src=src; s.onload=()=>res(); s.onerror=()=>rej(new Error('Không tải được '+src)); document.head.appendChild(s); }); }
function vpApplySetup(D){
  const r={items:0, regroup:0, bom:0, gcp:0, hkdtt:0}; const map=itemMap();
  (D.items||[]).forEach(a=>{ if (map[a[0]]) return; const o={_id:uid()}; F.items.forEach((f,i)=>o[f]=a[i] ?? ''); state.items.push(o); map[o.ma]=o; r.items++; });
  Object.entries(D.regroup||{}).forEach(([ma,nhom])=>{ const it=map[ma]; if (it && it.nhom==='Bán thành phẩm') { it.nhom=nhom; it.dong=''; r.regroup++; } });
  if (!state.bom.length) { state.bom = arrToRows(D.bom, F.bom); r.bom=state.bom.length; }
  if (!state.gcp.length) { state.gcp = arrToRows(D.gcp, F.gcp); r.gcp=state.gcp.length; }
  if (!state.hkdtt.length) { state.hkdtt = arrToRows(D.hkdtt, F.hkdtt); r.hkdtt=state.hkdtt.length; }
  if (!Array.isArray(state.settings.hkds) || !state.settings.hkds.length) state.settings.hkds = (D.hkds||[]).slice();
  state.settings.vpSetup = D.ver||1; calcCache=null; return r;
}
async function vpSetupBoot(){ if (store.readOnly || num(state.settings.vpSetup)>=1) return null; await loadScriptOnce('data/vp-setup.js'); if (!window.VP_SETUP) return null; const r=vpApplySetup(window.VP_SETUP); store.schedule(); return r; }

// ---- Sinh lệnh các khâu trước ----
// Dò theo ngày: mỗi lệnh (xuất NVL) và mỗi dòng bán bán thành phẩm (đế bán trực tiếp) cần các mã khâu trước theo định mức;
// mã tự sản xuất nào không đủ tồn tại ngày đó → lập lệnh bù đúng phần thiếu, cùng ngày, rồi dò tiếp xuống các mã trong định mức của nó (tới keo pha).
function genSubOrders(){
  const items=itemMap(); const out={n:0, noBom:0, locked:0}; const noBom=new Set();
  state.orders = state.orders.filter(o=>!(o.nguon==='Khau' && !isLocked(kyOf(o.ngayXuatNVL||o.ngaySX))));
  const lv=prodLevels(); const stock={}; Object.entries((state.opening||{}).rows||{}).forEach(([ma,o])=>{ stock[ma]=num(o.sl); });
  const ev=[];
  state.purchases.forEach(r=>{ if (r.ngayNhap && isProd(items[r.ma])) ev.push({d:r.ngayNhap, t:0, ma:r.ma, q:num(r.sl)}); });
  state.orders.forEach(o=>{ const sl=Math.max(0, num(o.slKH)+num(o.dieuChinhTP)); if (!sl || !o.maTP || !o.ngaySX) return; ev.push({d:o.ngaySX, t:0, ma:o.maTP, q:sl}); ev.push({d:o.ngayXuatNVL||o.ngaySX, t:1, o, sl, lvl:lv[o.maTP]||0}); });
  state.sales.forEach(r=>{ const it=items[r.ma]; if (!r.ngay || !isProd(it) || isFinal(it)) return; const q=num(r.sl); if (q<0) ev.push({d:r.ngay, t:0, ma:r.ma, q:-q}); else if (q>0) ev.push({d:r.ngay, t:2, ma:r.ma, q, lvl:99}); });
  { const ks=[...new Set(state.sales.map(r=>kyOf(r.ngay)).filter(Boolean))]; ks.forEach(k=>{ try { bbAutoIssues(k).rows.forEach(r=>{ if (isProd(items[r.maVT])) ev.push({d:r.ngay, t:2, ma:r.maVT, q:num(r.sl), lvl:99}); }); } catch(e){} }); }   // foam đã cắt xuất theo đơn bán
  ev.sort((a,b)=>a.d.localeCompare(b.d) || (a.t?1:0)-(b.t?1:0) || (b.lvl||0)-(a.lvl||0));
  const seq={}; const made={}; const maLenh=d=>{ const [y,mm,dd]=d.split('-'); let code; do { seq[d]=(seq[d]||0)+1; code=`LK${y}-${mm}.${dd}-${String(seq[d]).padStart(3,'0')}`; } while (used.has(code)); used.add(code); return code; }; const used=new Set(state.orders.map(o=>o.maLenh));
  const isDoi = it => /^đôi$/i.test(String((it||{}).dvt||'').trim());
  const need = (ma, q, d, parent, depth) => { const it=items[ma]; if (!isProd(it) || q<=1e-9 || depth>12) return;
    const have=Math.max(0, stock[ma]||0); let short=round(q-have, 6); stock[ma]=(stock[ma]||0)-q; if (short<=1e-9) return;
    const ex=expandBom(ma, 'DM', d); if (!ex.lines.length) { noBom.add(ma); return; }
    if (isDoi(it)) short=Math.ceil(short-1e-9);
    let gcLo=''; if (NB(it.nhom)===N_SC) { const ex0=expandBom(ma,'DM',d); const bs0=num(ex0.slTP)>1?num(ex0.slTP):(num(it.lo)>0?num(it.lo):0); if (bs0>0) { short=Math.ceil(round(short/bs0,9))*bs0; { const g0=ex0.lines[0]&&items[ex0.lines[0].maVT], q0=qdOf(g0), sg=ex0.lines[0]?short/bs0*ex0.lines[0].dm:0; gcLo = q0 ? `Cắt ${fmtQ(round(sg/q0,4))} ${g0.dvtDM} → ${fmtQ(short)} ${it.dvt||''}` : `Cắt ${fmtQ(short/bs0)} ${(g0||{}).dvt||'lần'} → ${fmtQ(short)} ${it.dvt||''}`; } } }
    if (NB(it.nhom)===N_QU) { const p=(typeof vpPrm==='function')?vpPrm():{}; const lo = (p.loQuaiTu && d<p.loQuaiTu) ? 0 : (num(it.lo)>0 ? num(it.lo) : num(p.loQuai));   /* trước ngày áp dụng lô: cắt vừa đủ */ if (lo>0) { short=Math.ceil(round(short/lo,9))*lo; const mx=num(p.loQuaiMax); gcLo = `Lô dập ${fmtQ(lo)}${mx>0?` · ${Math.ceil(short/mx)} lần dập (tối đa ${fmtQ(mx)}/lần)`:''}`; } }
    if (isLocked(kyOf(d))) { out.locked++; return; }
    stock[ma]+=short; const key=ma+'|'+d; let o=made[key];
    if (o) { o.slKH=round(num(o.slKH)+short,6); o.slDX=o.slKH; if (gcLo) { const p=(typeof vpPrm==='function')?vpPrm():{}; const mx=num(p.loQuaiMax); o.ghiChu=gcLo.replace(/ · \d+ lần dập/, mx>0?` · ${Math.ceil(num(o.slKH)/mx)} lần dập`:''); } }
    else { o={_id:uid(), maLenh:maLenh(d), ngayXuatNVL:d, ngaySX:d, maTP:ma, loaiDM:'DM', slKH:short, dieuChinhTP:0, ghiChu:gcLo, khoa:'', nguon:'Khau', slDX:short, loaiLenh:'SX', thamChieu:parent||'', kyDX:kyOf(d), hkd:hkdMacDinh(ma), hkd2:''}; made[key]=o; state.orders.push(o); out.n++; }
    const bs=num(ex.slTP)>1 ? num(ex.slTP) : 0; const slTP=ex.slTP||1;
    ex.lines.forEach(l=>need(l.maVT, bs ? short/bs*l.dm : short*(1+num(l.haoHut))*l.dm/slTP, d, o.maLenh, depth+1)); };
  ev.forEach(e=>{ if (e.t===0) { stock[e.ma]=(stock[e.ma]||0)+e.q; return; }
    if (e.t===2) return need(e.ma, e.q, e.d, 'Bán hàng', 0);
    const ex=expandBom(e.o.maTP, e.o.loaiDM||'DM', e.d); const bs=num(ex.slTP)>1 ? num(ex.slTP) : 0; const slTP=ex.slTP||1;
    ex.lines.forEach(l=>need(l.maVT, bs ? e.sl/bs*l.dm : e.sl*(1+num(l.haoHut))*l.dm/slTP, e.d, e.o.maLenh, 0)); });
  out.noBom=noBom.size; out.noBomList=[...noBom]; calcCache=null; return out;
}

// ---- Đổi tên nhóm hàng (11/2026) và tách NVL pha keo thành nhóm riêng theo từng loại keo ----
// Đổi tên: Keo pha → BTP: Keo pha, Thành phẩm-SX → Thành phẩm hoàn thiện, Dép đã may / Quai / Mặt đế → BTP: …, Vải → NVL: Vải; bỏ nhóm Hàng hóa.
// NVL pha keo: nguyên liệu trong định mức của từng loại keo (nhóm Keo pha) chuyển sang nhóm tự thêm "NVL: <tên keo>" (tính như Phụ liệu, kho 152).
function vpNhomV2(){ let n=0; const r={doiTen:0, keo:{}, chung:[], hh:0};
  state.items.forEach(i=>{ if (NHOM_DOI[i.nhom]) { i.nhom=NHOM_DOI[i.nhom]; r.doiTen++; n++; } if (i.nhom==='Hàng hóa') r.hh++; });
  const ct=nhomCT(); ct.forEach(g=>{ if (NHOM_DOI[g.loai]) { g.loai=NHOM_DOI[g.loai]; n++; } if (g.loai==='Hàng hóa' || g.loai==='Khác') { g.loai='Phụ liệu'; n++; } });
  const kn=state.settings.khoNhom||{}; Object.keys(kn).forEach(k=>{ if (NHOM_DOI[k]) { kn[NHOM_DOI[k]]=kn[k]; delete kn[k]; n++; } });
  if (!state.settings.nhomKeo) { const items=itemMap(); const dung={};
    state.items.filter(i=>NB(i.nhom)===N_KEO).forEach(k=>{ state.bom.filter(b=>b.maTP===k.ma).forEach(b=>{ const v=items[b.maNVL]; if (!v || isProd(v)) return; (dung[v.ma]=dung[v.ma]||new Set()).add(k.ma); }); });
    const list=Array.isArray(state.settings.nhomCT) ? state.settings.nhomCT : (state.settings.nhomCT=[]);
    Object.entries(dung).forEach(([ma,ks])=>{ if (ks.size>1) { r.chung.push(ma); return; } const k=items[[...ks][0]]; const ten='NVL: '+String(k.ten||k.ma).trim();
      if (!list.some(g=>g.ten===ten)) list.push({ten, loai:'Phụ liệu', kho:'152'}); if (items[ma].nhom!==ten) { items[ma].nhom=ten; (r.keo[ten]=r.keo[ten]||[]).push(ma); n++; } });
    state.settings.nhomKeo=1; n++; }
  // Chỉnh nhóm từng mã theo yêu cầu (chạy 1 lần mỗi mục)
  const fix=state.settings.nhomFix||(state.settings.nhomFix={}); const FIX={'DBV':N_VAI, 'NH_PU':N_VAI, 'NPL_L1':'NVL: Keo phế'};
  if (!fix.__mucThieu) { const goc=['MUC_PU','MUC_PVC'], tt=['MUC_HS-001','MUC_SG-501','SON_M1K']; const im=itemMap();
    if (goc.every(m=>im[m]) && tt.every(m=>im[m])) { goc.forEach(g=>tt.forEach((t,k)=>{ if (!state.subs.some(s=>s.maNVL===g && s.maThayThe===t && s.kieu===KIEU_THIEU)) { state.subs.push({_id:uid(), maTP:'', maNVL:g, maThayThe:t, tuNgay:'', denNgay:'', tyLe:1, ghiChu:`Dùng khi ${g} thiếu – ưu tiên ${k+1}`+(t==='SON_M1K'?' · ⚠ kiểm tra quy đổi kg → lon':''), kieu:KIEU_THIEU}); n++; } }));
      const list=Array.isArray(state.settings.nhomCT) ? state.settings.nhomCT : (state.settings.nhomCT=[]); if (!list.some(g=>g.ten==='NVL: Mực')) list.push({ten:'NVL: Mực', loai:'Phụ liệu', kho:'152'}); tt.forEach(m=>{ if (im[m].nhom!=='NVL: Mực') { im[m].nhom='NVL: Mực'; n++; } }); }
    fix.__mucThieu=1; n++; }
  if (!fix.__vaiThieu) { const tt=['GD_PVC_6554','GD_PVC_8554','TGD_1482206','VD_DAS01','VD_DD01','VD_PC16','VD_PC25','VD_S007','VD_SIMO']; const im=itemMap(); const ttS=new Set(tt);
    const goc=[...new Set(state.bom.map(b=>b.maNVL))].filter(m=>im[m] && NB(im[m].nhom)===N_VAI && m!=='DABO' && !ttS.has(m)).sort();
    goc.forEach(g=>tt.filter(t=>im[t]).forEach((t,k)=>{ if (!state.subs.some(s=>s.maNVL===g && s.maThayThe===t && s.kieu===KIEU_THIEU)) { state.subs.push({_id:uid(), maTP:'', maNVL:g, maThayThe:t, tuNgay:'', denNgay:'', tyLe:1, ghiChu:`Dùng khi ${g} thiếu – ưu tiên ${k+1}`, kieu:KIEU_THIEU}); n++; } }));
    r.vaiGoc=goc; fix.__vaiThieu=1; n++; }
  if (!fix.__tuiDbv) { const im=itemMap(); [['TUI_PP','TUI_PE_2540','Dùng khi TUI_PP thiếu – đóng gói ở khâu hoàn thiện'],['DABO','DBV','Dùng khi DABO thiếu · ⚠ DABO tính Sqft, DBV tính kg – kiểm tra tỷ lệ quy đổi']].forEach(([g,t,gc])=>{
      if (im[g] && im[t] && !state.subs.some(s=>s.maNVL===g && s.maThayThe===t && s.kieu===KIEU_THIEU)) { state.subs.push({_id:uid(), maTP:'', maNVL:g, maThayThe:t, tuNgay:'', denNgay:'', tyLe:1, ghiChu:gc, kieu:KIEU_THIEU}); n++; } });
    fix.__tuiDbv=1; n++; }
  if (!fix.__bbDC) { const list=Array.isArray(state.settings.nhomCT) ? state.settings.nhomCT : (state.settings.nhomCT=[]);
    if (!list.some(g=>g.ten===G_BB641)) list.push({ten:G_BB641, loai:'Phụ liệu', kho:'152'}); if (!list.some(g=>g.ten===G_DCK1)) list.push({ten:G_DCK1, loai:'Phụ liệu', kho:'152'});
    const im=itemMap(); const set=(ma,nh)=>{ if (im[ma] && im[ma].nhom!==nh) { im[ma].nhom=nh; n++; } };
    Object.keys(BB0).forEach(m=>set(m,G_BB641)); ['CHD_DOP','COD_SW-977','CXL_311PW1','DM_H-012','DM_H-026','DM_H-802','DM_H-900'].forEach(m=>set(m,G_DCK1));
    bbCfg(); fix.__bbDC=1; n++; }
  if (!fix.__keoDan) { const ten='NVL: Keo'; const list=Array.isArray(state.settings.nhomCT) ? state.settings.nhomCT : (state.settings.nhomCT=[]); if (!list.some(g=>g.ten===ten)) list.push({ten, loai:'Phụ liệu', kho:'152'});
    const it=state.items.find(i=>i.ma==='KEDA_DE'); if (it && it.nhom!==ten) { it.nhom=ten; n++; } fix.__keoDan=1; n++; }
  if (!fix.__nvlKhac) { const ten='NVL: Khác'; const list=Array.isArray(state.settings.nhomCT) ? state.settings.nhomCT : (state.settings.nhomCT=[]); if (!list.some(g=>g.ten===ten)) list.push({ten, loai:'Phụ liệu', kho:'152'});
    const it=state.items.find(i=>i.ma==='PHTA_600S'); if (it && it.nhom!==ten) { it.nhom=ten; n++; } fix.__nvlKhac=1; n++; }
  // ảnh đính kèm gửi qua trò chuyện → gắn vào mã (mỗi ảnh chạy 1 lần)
  Object.entries({'e4c5340fb944ced0438ee546bf6f3230':'PHTA_600S', '83e88eb7eb6ce99b5838a06d32d8b412':'MC_PE_A1720301000', 'db26a251b399c0866659570223e33a90':'MA_PE_810550', 'b09aa445f82a5116eb5dd9f18c75cbc3':'MC_PE_A1720301000'}).forEach(([id,ma])=>{ const k='anh:'+id; if (fix[k] || (id==='e4c5340fb944ced0438ee546bf6f3230' && fix.__anhPHTA)) return; const it=state.items.find(i=>i.ma===ma); if (it && !anhIds(it).includes(id)) { it.anh=[...anhIds(it), id].join(','); n++; } fix[k]=1; n++; });
  if (!fix.__doiDCK1) { const list=Array.isArray(state.settings.nhomCT) ? state.settings.nhomCT : (state.settings.nhomCT=[]); const g=list.find(x=>x.ten===G_DCK1_CU);
    if (g) { if (list.some(x=>x.ten===G_DCK1)) list.splice(list.indexOf(g),1); else g.ten=G_DCK1; n++; }
    state.items.forEach(i=>{ if (i.nhom===G_DCK1_CU) { i.nhom=G_DCK1; n++; } }); fix.__doiDCK1=1; n++; }
  if (!fix.__bbBK) { const c=bbCfg(); const im=itemMap(); ['BKD','BKT_200Y'].forEach(m=>{ if (im[m] && im[m].nhom!==G_BB641) { im[m].nhom=G_BB641; n++; } if (!c.dm[m]) c.dm[m]=Object.assign({}, BB0[m]); }); fix.__bbBK=1; n++; }
  if (!fix.__nvlHT) { const ten='NVL: Hoàn thiện'; const list=Array.isArray(state.settings.nhomCT) ? state.settings.nhomCT : (state.settings.nhomCT=[]); if (!list.some(g=>g.ten===ten)) list.push({ten, loai:'Phụ liệu', kho:'152'});
    const im=itemMap(); ['MAC_MS621','MAC_MS671','KMQGD','TEM_1226','TUI_PP'].forEach(m=>{ if (im[m] && im[m].nhom!==ten) { im[m].nhom=ten; n++; } }); fix.__nvlHT=1; n++; }
  if (!fix.__boNMBB) { const cu='Nhãn mác – bao bì'; (state.settings.nhomCT||[]).forEach(g=>{ if (g.loai===cu) { g.loai='Phụ liệu'; n++; } }); state.items.forEach(i=>{ if (i.nhom===cu) { i.nhom='Phụ liệu'; n++; } });
    const ng=state.settings.nguong; if (Array.isArray(ng)) { const k=ng.findIndex(x=>x.key===cu); if (k>=0) { ng.splice(k,1); n++; } } fix.__boNMBB=1; n++; }
  if (!fix.__boKhac) { const giu=[]; ['P_PM_1','P_PM_2'].forEach(ma=>{ const k=state.items.findIndex(i=>i.ma===ma); if (k<0) return; if (itemUsage(ma).length) { giu.push(ma); state.items[k].nhom='Phụ liệu'; } else state.items.splice(k,1); n++; });
    (state.settings.nhomCT||[]).forEach(g=>{ if (g.loai==='Khác') { g.loai='Phụ liệu'; n++; } }); state.items.forEach(i=>{ if (i.nhom==='Khác') { i.nhom='Phụ liệu'; n++; } }); r.pmGiu=giu; fix.__boKhac=1; n++; }
  if (!fix.__doiDE) { const cu='Đế hoàn thiện'; state.items.forEach(i=>{ if (i.nhom===cu) { i.nhom=N_DE; n++; } }); (state.settings.nhomCT||[]).forEach(g=>{ if (g.loai===cu) { g.loai=N_DE; n++; } }); fix.__doiDE=1; n++; }
  if (!fix.__gopKMQGD) { if (state.items.some(i=>i.ma==='KMQGD_1') && state.items.some(i=>i.ma==='KMQGD')) { const g=mergeMa('KMQGD_1','KMQGD'); r.gop=g; n++; } fix.__gopKMQGD=1; n++; }
  // Mực có trong định mức → nhóm NVL: Mực
  if (!fix.__muc) { const ten='NVL: Mực'; const dung=new Set(state.bom.map(b=>b.maNVL)); const L=state.items.filter(i=>/^MUC/i.test(i.ma) && dung.has(i.ma) && !isProd(i));
    if (L.length) { const list=Array.isArray(state.settings.nhomCT) ? state.settings.nhomCT : (state.settings.nhomCT=[]); if (!list.some(g=>g.ten===ten)) list.push({ten, loai:'Phụ liệu', kho:'152'}); L.forEach(i=>{ if (i.nhom!==ten) { i.nhom=ten; n++; } }); }
    fix.__muc=1; n++; }
  Object.entries(FIX).forEach(([ma,nh])=>{ if (fix[ma]) return; const it=state.items.find(i=>i.ma===ma); if (it && it.nhom!==nh) { it.nhom=nh; n++; } fix[ma]=1; n++; });
  // Tách khâu dán / may: mỗi mẫu dép có mã "Dép đã dán" (DAN_…, khâu 3 – hộ dán) → "Dép đã may" (BTP_…, khâu 4 – hộ may); giày giữ trọn công đoạn
  if (!fix.__tachDan) { const im=itemMap(); const KD='Dán đế + quai'; let nDan=0;
    state.items.filter(x=>NB(x.nhom)===N_BTP).forEach(x=>{ const L=state.bom.filter(b=>b.maTP===x.ma); if (!L.some(b=>im[b.maNVL] && NB(im[b.maNVL].nhom)===N_MD)) return; // giày (đế hoàn thiện D001) không tách
      const dan='DAN_'+x.ma.replace(/^BTP_/,''); if (!im[dan]) { const it={_id:uid()}; F.items.forEach(f=>it[f]=''); Object.assign(it, {ma:dan, ten:/\(đã may\)/.test(x.ten||'') ? x.ten.replace(/\(đã may\)/,'(đã dán)') : (x.ten||dan)+' (đã dán)', nhom:N_DAN, dvt:x.dvt||'Đôi', kho:'155-DAN'}); state.items.push(it); im[dan]=it; nDan++; }
      L.forEach(b=>{ b.maTP=dan; }); const nb={_id:uid()}; F.bom.forEach(f=>nb[f]=''); Object.assign(nb, {loai:'DM', maTP:x.ma, maNVL:dan, slTP:1, slNVL:1, ghiChu:''}); state.bom.push(nb);
      state.gcp.forEach(g=>{ if (g.ma===x.ma && g.khau===KD) g.ma=dan; }); state.hkdbk.forEach(g=>{ if (g.ma===x.ma && g.khau===KD) g.ma=dan; });
      state.orders.filter(o=>o.maTP===x.ma && !isLocked(kyOf(o.ngayXuatNVL||o.ngaySX))).forEach(o=>{ const d={}; F.orders.forEach(f=>d[f]=o[f]); Object.assign(d, {_id:uid(), maLenh:(o.maLenh||'')+'-D', maTP:dan, hkd:o.hkd||'', hkd2:'', nguon:'Khau', thamChieu:o.maLenh||''}); state.orders.push(d); o.hkd=o.hkd2||''; o.hkd2=''; });
      n++; });
    r.tachDan=nDan; btpTuDan.k=null; fix.__tachDan=1; n++; }
  // Kho bán thành phẩm nhập kho → TK 155 chi tiết (keo pha pha xong dùng hết trong ngày → giữ 154)
  if (!fix.__kho155) { const K={[N_MD]:'155-MD', [N_QU]:'155-QU', [N_DAN]:'155-DAN', [N_BTP]:'155-BTP'}; state.items.forEach(i=>{ const k=K[NB(i.nhom)]; if (k && (!i.kho || i.kho==='154')) { i.kho=k; n++; } }); fix.__kho155=1; n++; }
  // Tách nhóm Thành phẩm hoàn thiện → Thành phẩm dép hoàn thiện / Thành phẩm giày hoàn thiện
  if (!fix.__tachTP) { const im=itemMap(); const list=Array.isArray(state.settings.nhomCT) ? state.settings.nhomCT : (state.settings.nhomCT=[]);
    [G_TPD, G_TPG].forEach(ten=>{ if (!list.some(g=>g.ten===ten)) list.push({ten, loai:TP_SX, kho:'155-TP', ghiChu:''}); });
    const laGiay = ma => /^TP_G/.test(ma) || state.bom.some(b=>b.maTP===ma && im[b.maNVL] && NB(im[b.maNVL].nhom)===N_BTP && state.bom.some(c=>c.maTP===b.maNVL && im[c.maNVL] && NB(im[c.maNVL].nhom)===N_DE));
    state.items.forEach(i=>{ if (NB(i.nhom)!==TP_SX || i.nhom===G_TPD || i.nhom===G_TPG) return; i.nhom = laGiay(i.ma) ? G_TPG : G_TPD; n++; });
    if (!state.items.some(i=>i.nhom===TP_SX)) state.settings.nhomAn=[...new Set([...(state.settings.nhomAn||[]), TP_SX])];
    fix.__tachTP=1; n++; }
  // Xóa 5 thành phẩm chưa có định mức, chưa bán (TP_DN-130/131/132, TP_DNHQ, TP_SPM) – mã nào đã có chứng từ thì giữ lại
  if (!fix.__xoaTP5) { const giu=[]; ['TP_DN-130','TP_DN-131','TP_DN-132','TP_DNHQ','TP_SPM'].forEach(ma=>{ const k=state.items.findIndex(i=>i.ma===ma); if (k<0) return; const u=itemUsage(ma); if (u.length) { giu.push(ma+' ('+u.join(', ')+')'); return; } state.items.splice(k,1); n++; }); r.tp5Giu=giu; fix.__xoaTP5=1; n++; }
  // Thành phẩm đế hoàn thiện: chỉ giữ mã đế có bán ra; giày bỏ D001 → đưa thẳng mặt đế trên/dưới + keo dán (Cty xuất) vào định mức, công dán nằm trong giá trọn công đoạn HKD
  if (!fix.__boDe) { const GIU=['D01','D013','D014','D015','D016','D017','D02','D023','D035','D038','D0TPR']; const im=itemMap();
    const deBo=state.items.filter(i=>NB(i.nhom)===N_DE && !GIU.includes(i.ma) && !state.sales.some(x=>x.ma===i.ma)).map(i=>i.ma); const bo=new Set(deBo);
    // thay mã đế bị bỏ trong định mức các mã khác bằng thành phần của nó (mặt đế trên / dưới, keo dán)
    state.bom.filter(b=>bo.has(b.maNVL) && !bo.has(b.maTP)).forEach(b=>{ const k=num(b.slNVL)/(num(b.slTP)||1); state.bom.filter(c=>c.maTP===b.maNVL).forEach(c=>{ const nb={_id:uid()}; F.bom.forEach(f=>nb[f]=''); Object.assign(nb, {loai:b.loai||'DM', maTP:b.maTP, maNVL:c.maNVL, slTP:1, slNVL:round(k*num(c.slNVL)/(num(c.slTP)||1),9), ghiChu:'Từ đế '+b.maNVL+(c.maNVL==='KEDA_DE'?' – keo Cty xuất, công dán trong giá HKD':'')}); state.bom.push(nb); n++; }); });
    state.bom=state.bom.filter(b=>!bo.has(b.maNVL) && !bo.has(b.maTP)); state.gcp=state.gcp.filter(g=>!bo.has(g.ma)); state.subs=state.subs.filter(x=>!bo.has(x.maTP));
    const giu=[]; deBo.forEach(ma=>{ const u=itemUsage(ma); if (u.length) { giu.push(ma+' ('+u.join(', ')+')'); return; } const k=state.items.findIndex(i=>i.ma===ma); if (k>=0) { state.items.splice(k,1); n++; } });
    r.boDe={xoa:deBo.length-giu.length, giu}; btpTuDan.k=null; fix.__boDe=1; n++; }
  // Tách nhóm BTP: Mặt đế → BTP: Mặt đế trên / BTP: Mặt đế dưới (đơn giá đổ đế khác nhau); vẫn tính như BTP: Mặt đế (khâu 1, kho 155-MD)
  if (!fix.__tachMD) { const list=Array.isArray(state.settings.nhomCT) ? state.settings.nhomCT : (state.settings.nhomCT=[]);
    [[G_MDT,'Đổ đế mặt trên (phao / PU / Zin)'],[G_MDD,'Đổ đế mặt dưới']].forEach(([ten,gc])=>{ if (!list.some(g=>g.ten===ten)) list.push({ten, loai:N_MD, kho:'155-MD', ghiChu:'Gia công: '+gc}); });
    state.items.forEach(i=>{ if (i.nhom!==N_MD && NB(i.nhom)!==N_MD) return; if (i.nhom===G_MDT || i.nhom===G_MDD) return; const g=state.gcp.find(x=>x.ma===i.ma && /^Đổ đế mặt/.test(x.khau||''));
      i.nhom = g ? (/dưới/.test(g.khau)?G_MDD:G_MDT) : (/^DD/i.test(i.ma)?G_MDD:G_MDT); n++; });
    if (!state.items.some(i=>i.nhom===N_MD)) state.settings.nhomAn=[...new Set([...(state.settings.nhomAn||[]), N_MD])];
    fix.__tachMD=1; n++; }
  if (!fix.__khoTP) { state.items.forEach(i=>{ if (isFinal(i) && i.kho!=='155-TP') { i.kho='155-TP'; n++; } }); fix.__khoTP=1; n++; }   // thành phẩm dép / giày hoàn thiện luôn kho 155-TP
  // Định mức theo cái / miếng cho NVL hoàn thiện (quy đổi về ĐVT kho)
  if (!fix.__quyDoi) { const im=itemMap(); [['PHTA_600S','miếng',2500,'1 tấm cắt 2.500 miếng'],['TUI_PP','cái',150,'1 kg = 150 cái'],['TEM_1226','cái',30,'1 tờ = 30 cái']].forEach(([m,d,q,gc])=>{ const it=im[m]; if (!it) return; if (!it.dvtDM) { it.dvtDM=d; it.quyDoi=q; n++; } if (!String(it.ghiChu||'').trim()) it.ghiChu=gc; });
    // chuẩn hóa định mức: pho 2 miếng, túi 1 cái, tem 2 cái / đôi
    const chuan={PHTA_600S:2/2500, TUI_PP:1/150, TEM_1226:2/30}; state.bom.forEach(b=>{ const c=chuan[b.maNVL]; if (c && isFinal(im[b.maTP]) && Math.abs(num(b.slNVL)/(num(b.slTP)||1)-c)>1e-6) { b.slNVL=round(c*(num(b.slTP)||1),9); n++; } });
    fix.__quyDoi=1; n++; }
  if (!fix.__quyDoiFoam) { const it=itemMap()['MA_PE_810550']; if (it && !it.dvtDM) { it.dvtDM='miếng'; it.quyDoi=1000; n++; } fix.__quyDoiFoam=1; n++; }   // màng PE foam: 1 cuộn cắt 1.000 miếng
  // Công đoạn sơ chế: cắt pho tấm → miếng lót, cắt màng PE foam → miếng (kho 155-KHAC); quai sơ chế (dập) giữ kho 155-QU
  if (!fix.__soChe) { const im=itemMap(); const mk=(ma, ten, dvt, goc, bs, gc)=>{ if (!im[goc]) return false; if (!im[ma]) { const it={_id:uid()}; F.items.forEach(k=>it[k]=''); Object.assign(it, {ma, ten, nhom:N_SC, dvt, kho:'155-KHAC', ghiChu:gc}); state.items.push(it); im[ma]=it; n++; }
      if (!state.bom.some(b=>b.maTP===ma)) { const b={_id:uid()}; F.bom.forEach(k=>b[k]=''); Object.assign(b, {loai:'DM', maTP:ma, maNVL:goc, slTP:bs, slNVL:1, ghiChu:gc}); state.bom.push(b); n++; } return true; };
    if (mk('SC_PHTA_600S','Pho tấm đã cắt – miếng lót (sơ chế)','Miếng','PHTA_600S',2500,'1 tấm PHTA_600S cắt 2.500 miếng')) state.bom.forEach(b=>{ if (b.maNVL==='PHTA_600S' && isFinal(im[b.maTP])) { b.maNVL='SC_PHTA_600S'; b.slNVL=round(num(b.slNVL)*2500,6); b.ghiChu='2 miếng/đôi – pho đã cắt (sơ chế)'; n++; } });
    if (mk('SC_MA_PE_810550','Màng PE foam đã cắt – miếng (sơ chế)','Miếng','MA_PE_810550',1000,'1 cuộn MA_PE_810550 cắt 1.000 miếng')) { const c=bbCfg(); const o=c.dm['MA_PE_810550']||{}; c.dm['SC_MA_PE_810550']={kenh:o.kenh||'Bán ngoài', dm:num(o.dm)>0?round(num(o.dm)*1000,6):2, ghiChu:'2 miếng/đôi – foam đã cắt (sơ chế), đơn hàng không online'}; if (c.dm['MA_PE_810550']) { c.dm['MA_PE_810550'].dm=''; c.dm['MA_PE_810550'].ghiChu='Xuất qua sơ chế cắt miếng (SC_MA_PE_810550)'; } n++; }
    btpTuDan.k=null; fix.__soChe=1; n++; }
  // Đơn vị chính = đơn vị nhỏ dùng cho định mức (cái / miếng); đơn vị quy đổi = đơn vị mua (tấm / kg / tờ / cuộn / thùng); quyDoi = số đơn vị chính trong 1 đơn vị quy đổi
  if (!fix.__dvChinh) { r.dvChinh=[]; const im=itemMap();
    [['PHTA_600S','Miếng',2500,'1 tấm cắt 2.500 miếng'],['TUI_PP','Cái',150,'1 kg = 150 cái'],['TEM_1226','Cái',30,'1 tờ = 30 cái'],['MA_PE_810550','Miếng',1000,'1 cuộn cắt 1.000 miếng']].forEach(([m,S,q,gc])=>{ const it=im[m]; if (!it) return;
      if (khongDau(it.dvt).toLowerCase()===khongDau(S).toLowerCase()) { if (num(it.quyDoi)!==q) { it.quyDoi=q; n++; } return; }
      const B = it.dvt || (it.dvtDM && khongDau(it.dvtDM).toLowerCase()!==khongDau(S).toLowerCase() ? it.dvtDM : ''); doiDVChinh(m, q); it.dvt=S; it.dvtDM=B; it.quyDoi=q; if (!String(it.ghiChu||'').trim()) it.ghiChu=gc; r.dvChinh.push(m); n++; });
    // các mã còn lại đang ghi quy đổi kiểu cũ (1 ĐVT kho = ? ĐVT định mức) → bỏ, để tránh hiểu ngược
    state.items.forEach(i=>{ if (r.dvChinh.includes(i.ma) || !i.dvtDM) return; if (!['PHTA_600S','TUI_PP','TEM_1226','MA_PE_810550'].includes(i.ma)) { i.dvtDM=''; i.quyDoi=''; n++; } });
    // keo dán đế: mua theo thùng 16 kg; mã KEDA_TL55 → KEDA_DE
    const kd=im['KEDA_DE']; if (kd) { if (!kd.dvtDM) { kd.dvtDM='Thùng'; kd.quyDoi=16; } if (!String(kd.ghiChu||'').trim()) kd.ghiChu='1 thùng 16 kg: đế DZ040, DZ051 làm ~550 đôi; các đế khác ~350 đôi';
      if (im['KEDA_TL55']) { state.purchases.forEach(p=>{ if (p.ma==='KEDA_TL55' && num(p.sl)>0 && num(p.sl)<=60 && num(p.donGia)>=500000) { p.sl=num(p.sl)*16; p.donGia=num(p.donGia)/16; } }); r.gopKeo=mergeMa('KEDA_TL55','KEDA_DE'); }
      const md=state.settings.maDoi||(state.settings.maDoi={}); md['KEDA_TL55']='KEDA_DE'; n++; }
    fix.__dvChinh=1; n++; }
  if (!fix.__kmChiec) { ['KMQGD','KMQGD_1'].forEach(m=>{ const it=itemMap()[m]; if (it && it.dvt!=='Chiếc') { it.dvt='Chiếc'; n++; } }); fix.__kmChiec=1; n++; }   // khóa móc: định mức theo chiếc
  if (!fix.__gopKeo2) { const im=itemMap(); r.gopKeo2={}; if (im['KEDA_DE']) { const md=state.settings.maDoi||(state.settings.maDoi={});   // keo 3300H (mua kg) + 505H (mua thùng 16 kg) → KEDA_DE
      ['KEDA_3330H','KEDA_505H'].forEach(m=>{ md[m]='KEDA_DE'; if (!im[m]) return; state.purchases.forEach(p=>{ if (p.ma===m && num(p.sl)>0 && num(p.sl)<=60 && num(p.donGia)>=500000) { p.sl=num(p.sl)*16; p.donGia=num(p.donGia)/16; } }); r.gopKeo2[m]=mergeMa(m,'KEDA_DE'); n++; }); }
    fix.__gopKeo2=1; n++; }
  if (!fix.__boKM1) { const md=state.settings.maDoi||(state.settings.maDoi={}); md['KMQGD_1']='KMQGD'; if (state.items.some(i=>i.ma==='KMQGD_1') && state.items.some(i=>i.ma==='KMQGD')) r.boKM1=mergeMa('KMQGD_1','KMQGD'); fix.__boKM1=1; n++; }   // KMQGD_1 là cùng 1 mã → giữ KMQGD
  if (!fix.__kho152SC) { const ma=new Set(); state.items.forEach(i=>{ if (NB(i.nhom)===N_SC && (i.kho==='155-KHAC' || !i.kho)) { i.kho='152-CB'; ma.add(i.ma); n++; } });   // pho, foam đã cắt → kho 152-CB (NVL tự chế biến); quai giữ 155-QU
    (state.settings.nhomCT||[]).forEach(g=>{ if (g.kho==='155-KHAC') { g.kho='152-CB'; n++; } }); if (state.settings.khoNhom && state.settings.khoNhom[N_SC]==='155-KHAC') state.settings.khoNhom[N_SC]='152-CB';
    Object.entries((state.opening||{}).rows||{}).forEach(([m,o])=>{ if (o.kho==='155-KHAC') { o.kho='152-CB'; n++; } }); ['issues','sales'].forEach(e=>state[e].forEach(x=>{ if (x.kho==='155-KHAC') { x.kho='152-CB'; n++; } }));
    fix.__kho152SC=1; n++; }
  if (!fix.__c622k2T) { (state.settings.costCols||[]).forEach(c=>{ if (c.k==='c622k2' && /may viền/.test(c.t||'')) { c.t='622 Lương + BH công nhân dập quai (khâu 2)'; n++; } }); fix.__c622k2T=1; n++; }   // dập quai: công nhân Cty; may quai: HKD
  // Mã qua chuẩn bị NVL (pho tấm, màng foam): 1 mã – 2 đơn vị – 2 kho. Mua & tồn kho 152 theo tấm / cuộn; cắt ra miếng nằm kho 152-CB; định mức nhập theo miếng. Bỏ mã SC_ riêng.
  if (!fix.__scMot) { const im=itemMap(); r.scMot=[];
    [['PHTA_600S','Tấm','Miếng',2500,'SC_PHTA_600S','1 tấm cắt 2.500 miếng'],['MA_PE_810550','Cuộn','Miếng',1000,'SC_MA_PE_810550','1 cuộn cắt 1.000 miếng']].forEach(([m,B,S,q,sc,gc])=>{ const it=im[m]; if (!it) return;
      if (khongDau(it.dvt)===khongDau(S)) doiDVChinh(m, 1/q);   // đã đổi sang miếng → trả về tấm / cuộn
      it.dvt=B; it.dvtDM=S; it.quyDoi=q; it.khoSC='152-CB'; if (!String(it.ghiChu||'').trim() || /^1 (tấm|cuộn)/.test(it.ghiChu)) it.ghiChu=gc+' – cắt ra miếng nằm kho 152-CB';
      if (im[sc]) { const k=1/q;   // 1 miếng = k tấm
        state.bom.forEach(b=>{ if (b.maNVL===sc) { b.maNVL=m; b.slNVL=round(num(b.slNVL)*k,12); } });
        state.bom=state.bom.filter(b=>b.maTP!==sc); state.orders=state.orders.filter(o=>o.maTP!==sc); state.plan=state.plan.filter(o=>o.maTP!==sc);
        state.issues.forEach(x=>{ if (x.maVT===sc) { x.maVT=m; x.sl=round(num(x.sl)*k,12); x.kho='152-CB'; } }); state.adjustments.forEach(x=>{ if (x.maVT===sc) { x.maVT=m; x.dieuChinh=round(num(x.dieuChinh)*k,12); } });
        const op=(state.opening||{}).rows||{}; if (op[sc]) { const o=op[m]||(op[m]={sl:0,tt:0,kho:'152'}); o.sl=num(o.sl)+num(op[sc].sl)*k; o.tt=num(o.tt)+num(op[sc].tt); delete op[sc]; }
        const c=bbCfg(); if (c.dm[sc]) { const o=c.dm[sc]; c.dm[m]={kenh:o.kenh, dm:num(o.dm)>0?round(num(o.dm)*k,12):'', ghiChu:(o.ghiChu||'').replace(/ – foam đã cắt \(sơ chế\)/,'')+' (định mức theo miếng)'}; delete c.dm[sc]; }
        state.items=state.items.filter(i=>i.ma!==sc); r.scMot.push(sc); }
      n++; });
    btpTuDan.k=null; fix.__scMot=1; n++; }
  if (!fix.__gcSC) { n+=ghiChuSC(); fix.__gcSC=1; n++; }   // ghi chú: mã nào thuộc khâu chuẩn bị NVL
  // MLE – mouse lá EVA (lót giày): mua kg (kho 152), cắt ra cái (kho 152-CB, 1 kg = 20 cái), 2 cái/đôi, chỉ dùng cho giày
  if (!fix.__mle) { const im=itemMap(); let it=im['MLE']; const nh=(im['PHTA_600S']||{}).nhom ? 'NVL: Hoàn thiện' : 'Phụ liệu';
    if (!it) { it={_id:uid()}; F.items.forEach(k=>it[k]=''); Object.assign(it, {ma:'MLE', ten:'Mouse lá eva', nhom:nhomAll().includes('NVL: Hoàn thiện')?'NVL: Hoàn thiện':nh, kho:'152'}); state.items.push(it); im['MLE']=it; }
    Object.assign(it, {dvt:'kg', dvtDM:'Cái', quyDoi:20, khoSC:'152-CB'}); it.ghiChu=''; it.ghiChu=gcSC(it)+' · Lót giày, chỉ dùng cho giày (2 cái/đôi)'; { const id='bd469e311a18913669feb95891599ef2'; if (!anhIds(it).includes(id)) it.anh=[...anhIds(it), id].join(','); }
    const k=round(2/20,9); state.items.filter(i=>i.nhom===G_TPG || (isFinal(i) && NB(i.nhom)!==N_DE && /^TP_G/.test(i.ma))).forEach(t=>{ if (!state.bom.some(b=>b.maTP===t.ma && b.maNVL==='MLE')) { const b={_id:uid()}; F.bom.forEach(f=>b[f]=''); Object.assign(b, {loai:'DM', maTP:t.ma, maNVL:'MLE', slTP:1, slNVL:k, ghiChu:'Lót mouse lá EVA – 2 cái/đôi'}); state.bom.push(b); (r.mle=r.mle||[]).push(t.ma); } });
    fix.__mle=1; n++; }
  // Pho tấm PHTA_600S: 1 tấm = 50 cái, 2 cái/đôi, chỉ dùng cho giày nam (TP_GN) và giày nam may tay (TP_GNMT)
  if (!fix.__pho50) { const it=itemMap()['PHTA_600S']; if (it) { const DUNG=['TP_GN','TP_GNMT']; it.dvtDM='Cái'; it.quyDoi=50; it.khoSC=it.khoSC||'152-CB';
      const truoc=state.bom.length; state.bom=state.bom.filter(b=>!(b.maNVL==='PHTA_600S' && !DUNG.includes(b.maTP))); r.phoBo=truoc-state.bom.length;
      DUNG.forEach(m=>{ if (!itemMap()[m]) return; const b=state.bom.find(x=>x.maTP===m && x.maNVL==='PHTA_600S'); const v=round(2/50*(b?(num(b.slTP)||1):1),9); if (b) { b.slNVL=v; b.ghiChu='Pho tấm – 2 cái/đôi (1 tấm = 50 cái)'; } else { const nb={_id:uid()}; F.bom.forEach(f=>nb[f]=''); Object.assign(nb, {loai:'DM', maTP:m, maNVL:'PHTA_600S', slTP:1, slNVL:v, ghiChu:'Pho tấm – 2 cái/đôi (1 tấm = 50 cái)'}); state.bom.push(nb); } });
      it.ghiChu=gcSC(it)+' · Chỉ dùng cho giày nam (TP_GN) và giày nam may tay (TP_GNMT), 2 cái/đôi'; n++; }
    fix.__pho50=1; n++; }
  // Pho cuộn PHCU_600S: mua theo mét (kho 152), cắt ra cái (kho 152-CB, 1 m = 35 cái) – dùng cho giày nam, giày nam may tay
  if (!fix.__phcu) { const im=itemMap(); let it=im['PHCU_600S']; if (!it) { it={_id:uid()}; F.items.forEach(k=>it[k]=''); state.items.push(it); }
    Object.assign(it, {ma:'PHCU_600S', ten:it.ten||'Pho cuộn ZFA TOPSING-600S được nén bằng bột giấy, kích thước: 1.5mm*0.94m*50m', nhom:it.nhom||(im['PHTA_600S']||{}).nhom||'NVL: Khác', dvt:'mét', kho:it.kho||'152', dvtDM:'Cái', quyDoi:35, khoSC:'152-CB'});
    it.ghiChu=gcSC(it)+' · Dùng cho giày nam (TP_GN) và giày nam may tay (TP_GNMT)'; fix.__phcu=1; n++; }
  // Pho lót giày: PHCU_600S (pho cuộn, 1 m = 35 cái) cho giày nam + giày nam may tay; PHTA_600S (pho tấm, 1 tấm = 50 cái) cho các giày còn lại; 2 cái/đôi
  if (!fix.__phoGiay) { const im=itemMap(); const GN=['TP_GN','TP_GNMT']; const KHAC=state.items.filter(i=>(i.nhom===G_TPG || (isFinal(i) && /^TP_G/.test(i.ma))) && !GN.includes(i.ma)).map(i=>i.ma);
    const dat=(ma, ds, q, gc)=>{ if (!im[ma]) return; state.bom=state.bom.filter(b=>!(b.maNVL===ma && !ds.includes(b.maTP)));
      ds.forEach(t=>{ if (!im[t]) return; const v=round(2/q,9); const b=state.bom.find(x=>x.maTP===t && x.maNVL===ma); if (b) { b.slNVL=round(v*(num(b.slTP)||1),9); b.ghiChu=gc; } else { const nb={_id:uid()}; F.bom.forEach(f=>nb[f]=''); Object.assign(nb, {loai:'DM', maTP:t, maNVL:ma, slTP:1, slNVL:v, ghiChu:gc}); state.bom.push(nb); } n++; }); };
    dat('PHCU_600S', GN, 35, 'Pho cuộn – 2 cái/đôi (1 m = 35 cái)'); dat('PHTA_600S', KHAC, 50, 'Pho tấm – 2 cái/đôi (1 tấm = 50 cái)');
    if (im['PHTA_600S']) im['PHTA_600S'].ghiChu=gcSC(im['PHTA_600S'])+' · Dùng cho các giày còn lại ('+KHAC.join(', ')+'), 2 cái/đôi';
    if (im['PHCU_600S']) im['PHCU_600S'].ghiChu=gcSC(im['PHCU_600S'])+' · Dùng cho giày nam (TP_GN) và giày nam may tay (TP_GNMT), 2 cái/đôi';
    fix.__phoGiay=1; n++; }
  if (!fix.__gcQD) { n+=ghiChuQD(); fix.__gcQD=1; n++; }   // ghi chú: mã ngoài chuẩn bị NVL có quy đổi khi nhập hóa đơn
  // Keo dán KEDA_DE: đơn vị chính = Thùng (định mức, tồn kho theo thùng); hóa đơn ghi kg (keo 3300H) tự đổi ra thùng (1 thùng = 16 kg)
  if (!fix.__kedaThung) { const it=itemMap()['KEDA_DE']; if (it) { if (khongDau(it.dvt)==='kg') doiDVChinh('KEDA_DE', 1/16); Object.assign(it, {dvt:'Thùng', dvtDM:'kg', quyDoi:16, dvLon:1});
      it.ghiChu=String(it.ghiChu||'').replace(/^Nhập đầu vào quy đổi:[^·]*(·\s*)?/,'').replace(/^1 thùng 16 kg: /,'1 thùng: ').trim(); ghiChuQD();
      state.bom.forEach(b=>{ if (b.maNVL!=='KEDA_DE') return; b.ghiChu=String(b.ghiChu||'').replace(/1 thùng 16 kg (làm )?~/,'1 thùng $1~'); const d=num(b.slNVL)/(num(b.slTP)||1); [350,550].forEach(k=>{ if (Math.abs(d-1/k)<1e-6) b.slNVL=round((num(b.slTP)||1)/k,9); }); }); n++; }
    fix.__kedaThung=1; n++; }
  if (!fix.__doiTenCB) { const cu='BTP: Sơ chế';   // đổi tên "sơ chế" → "chuẩn bị NVL"
    state.items.forEach(i=>{ if (i.nhom===cu) { i.nhom=N_SC; n++; } }); (state.settings.nhomCT||[]).forEach(g=>{ if (g.loai===cu) g.loai=N_SC; if (g.ten===cu) g.ten=N_SC; });
    if (Array.isArray(state.settings.nhomAn)) state.settings.nhomAn=state.settings.nhomAn.map(x=>x===cu?N_SC:x); const kn=state.settings.khoNhom; if (kn && kn[cu]!=null) { kn[N_SC]=kn[cu]; delete kn[cu]; }
    n+=ghiChuSC(); fix.__doiTenCB=1; n++; }
  // Màng co MC_PE_A1720301000: mua cuộn (kho 152), 1 cuộn ~300 m, 1 m ~8 cái → 1 cuộn = 2.400 cái (kho 152-CB)
  if (!fix.__mcpe) { const it=itemMap()['MC_PE_A1720301000']; if (it) { if (khongDau(it.dvt)!==khongDau('Cuộn')) doiDVChinh(it.ma, 1);
      Object.assign(it, {dvt:'Cuộn', dvtDM:'Cái', quyDoi:2400, khoSC:'152-CB'}); it.ghiChu=String(it.ghiChu||'').replace(/^Khâu (sơ chế|chuẩn bị NVL):[^·]*(·\s*)?/,'').trim();
      it.ghiChu=gcSC(it)+' · 1 cuộn ~300 m, 1 m ~8 cái · Bọc hàng bán online'+(it.ghiChu?' · '+it.ghiChu:''); n++; }
    fix.__mcpe=1; n++; }
  if (!fix.__spDoi) { state.items.forEach(i=>{ if (!PROD_NHOM.includes(NB(i.nhom))) return; if (i.dvtDM||i.quyDoi||i.khoSC||i.dvLon) { i.dvtDM=''; i.quyDoi=''; i.khoSC=''; i.dvLon=''; n++; } if (laSPDoi(i.nhom) && i.dvt!=='Đôi') { i.dvt='Đôi'; n++; } }); fix.__spDoi=1; n++; }   // dép, giày, BTP: tính theo đôi, không quy đổi
  // Chất xử lý 311PW1: chuyển khỏi nhóm dùng chung khâu 1 → nhóm NVL khâu dán; định mức 1 kg ~125 đôi (0,008 kg/đôi) ở mọi mã có keo dán; hóa đơn ghi thùng → 16 kg
  if (!fix.__cxlDan) { const ten='NVL: Dùng cho khâu dán'; const list=Array.isArray(state.settings.nhomCT) ? state.settings.nhomCT : (state.settings.nhomCT=[]); if (!list.some(g=>g.ten===ten)) list.push({ten, loai:'Phụ liệu', kho:'152', ghiChu:'Chất xử lý… xuất theo định mức khâu dán đế + quai (khâu 3) và dán đế hoàn thiện'});
    const it=itemMap()['CXL_311PW1']; if (it) { it.nhom=ten; it.dvt='kg'; it.dvtDM='Thùng'; it.quyDoi=16; it.dvLon=''; it.khoSC=''; it.ghiChu=''; it.ghiChu=gcQD(it)+' · 1 kg làm ~125 đôi (0,008 kg/đôi) – khâu dán';
      const coKeo=[...new Set(state.bom.filter(b=>b.maNVL==='KEDA_DE').map(b=>b.maTP))]; coKeo.forEach(t=>{ if (state.bom.some(b=>b.maTP===t && b.maNVL==='CXL_311PW1')) return; const nb={_id:uid()}; F.bom.forEach(f=>nb[f]=''); Object.assign(nb, {loai:'DM', maTP:t, maNVL:'CXL_311PW1', slTP:1, slNVL:0.008, ghiChu:'Chất xử lý khâu dán – 1 kg ~125 đôi'}); state.bom.push(nb); n++; }); r.cxlDan=coKeo.length; }
    fix.__cxlDan=1; n++; }
  if (!fix.__cxlBoQD) { const it=itemMap()['CXL_311PW1']; if (it) { it.dvtDM=''; it.quyDoi=''; it.ghiChu='1 kg làm ~125 đôi (0,008 kg/đôi) – khâu dán'; n++; } fix.__cxlBoQD=1; n++; }   // CXL: hóa đơn luôn ghi kg → không quy đổi
  if (!fix.__cxlKhac) { const bo='NVL: Dùng cho khâu dán'; state.items.forEach(i=>{ if (i.nhom===bo) { i.nhom='NVL: Khác'; n++; } });   // bỏ nhóm khâu dán → NVL: Khác
    if (Array.isArray(state.settings.nhomCT)) state.settings.nhomCT=state.settings.nhomCT.filter(g=>g.ten!==bo); fix.__cxlKhac=1; n++; }
  // Gộp chất xử lý CXL_311PW1 + CXL_T45 thành mã CXL ("Chất xử lý"); chỉ dùng ở khâu dán đế của dép – bỏ khỏi giày
  if (!fix.__gopCXL) { const im=itemMap(); const goc=im['CXL']||im['CXL_311PW1']||im['CXL_T45']; if (goc) { let it=im['CXL'];
      if (!it) { it={_id:uid()}; F.items.forEach(k=>it[k]=goc[k]); it.ma='CXL'; state.items.push(it); }
      const md=state.settings.maDoi||(state.settings.maDoi={}); r.gopCXL={}; ['CXL_311PW1','CXL_T45'].forEach(m=>{ md[m]='CXL'; if (state.items.some(i=>i.ma===m)) r.gopCXL[m]=mergeMa(m,'CXL'); });
      Object.assign(it, {ten:'Chất xử lý', nhom:'NVL: Khác', dvt:'kg', kho:it.kho||'152', dvtDM:'', quyDoi:'', khoSC:'', dvLon:'', ghiChu:'Gộp 311PW1 + T-45 · 1 kg làm ~125 đôi (0,008 kg/đôi) – khâu dán đế, chỉ dùng cho dép'});
      const giay=new Set(state.items.filter(i=>i.nhom===G_TPG || /^(TP|BTP|DAN)_G/.test(i.ma) || /giày/i.test(i.ten||'')).map(i=>i.ma)); const truoc=state.bom.length;
      state.bom=state.bom.filter(b=>!(b.maNVL==='CXL' && giay.has(b.maTP))); r.cxlBoGiay=truoc-state.bom.length; n++; }
    fix.__gopCXL=1; n++; }
  // Nhóm hàng theo công đoạn: đổi "NVL: Keo" → "NVL: Dán đế"; CXL → NVL: Dán đế; pho tấm / pho cuộn → NVL: Hoàn thiện; gắn công đoạn mặc định
  if (!fix.__nhomCD) { const cu='NVL: Keo', moi='NVL: Dán đế'; (state.settings.nhomCT||[]).forEach(g=>{ if (g.ten===cu) { g.ten=moi; g.ghiChu=g.ghiChu||'Keo dán, chất xử lý – xuất theo định mức khâu dán đế'; } });
    if (!(state.settings.nhomCT||[]).some(g=>g.ten===moi)) (state.settings.nhomCT=state.settings.nhomCT||[]).push({ten:moi, loai:'Phụ liệu', kho:'152', ghiChu:'Keo dán, chất xử lý – xuất theo định mức khâu dán đế'});
    state.items.forEach(i=>{ if (i.nhom===cu) i.nhom=moi; if (i.ma==='CXL') i.nhom=moi; if (['PHTA_600S','PHCU_600S'].includes(i.ma)) i.nhom='NVL: Hoàn thiện'; });
    const cd=state.settings.nhomCD||(state.settings.nhomCD={}); const D={'NVL: Keo PU':'K1','NVL: Keo phế':'K1','NVL: Keo Zin':'K1','NVL: Keo TPR':'K1','NVL: Keo PVC':'K1','NVL: Mực':'K1',[G_DCK1]:'K1C','NVL: Vải':'K2',[moi]:'K3','NVL: Hoàn thiện':'K5',[G_BB641]:'641'};
    Object.entries(D).forEach(([g,k])=>{ if (cd[g]==null) cd[g]=k; }); fix.__nhomCD=1; n++; }
  // Đổi tên nhóm thành phẩm: "Thành phẩm dép / giày hoàn thiện" → "TP: Dép / Giày hoàn thiện" (đế: "TP: Đế hoàn thiện" qua NHOM_DOI)
  if (!fix.__tenTP) { const D={'Thành phẩm dép hoàn thiện':G_TPD, 'Thành phẩm giày hoàn thiện':G_TPG, 'Thành phẩm đế hoàn thiện':N_DE};
    state.items.forEach(i=>{ if (D[i.nhom]) { i.nhom=D[i.nhom]; n++; } }); (state.settings.nhomCT||[]).forEach(g=>{ if (D[g.ten]) { g.ten=D[g.ten]; n++; } if (D[g.loai]) g.loai=D[g.loai]; });
    ['nhomCD','khoNhom'].forEach(k=>{ const o=state.settings[k]; if (o) Object.keys(o).forEach(x=>{ if (D[x]) { o[D[x]]=o[x]; delete o[x]; } }); }); if (Array.isArray(state.settings.nhomAn)) state.settings.nhomAn=state.settings.nhomAn.map(x=>D[x]||x);
    fix.__tenTP=1; n++; }
  if (!fix.__cdThayThe) { const cd=state.settings.nhomCD||(state.settings.nhomCD={}); if (!cd[G_TT]) cd[G_TT]='KHAC'; fix.__cdThayThe=1; n++; }   // NVL thay thế: nhiều công đoạn
  if (!fix.__khoSCKho) { state.items.forEach(i=>{ if (i.khoSC==='152-CB' && i.kho!=='152-CB') { i.kho='152-CB'; n++; } }); fix.__khoSCKho=1; n++; }   // mã chuẩn bị NVL: Kho = 152-CB (bỏ cột Kho chuẩn bị NVL)
  // Keo dán KEDA_DE: đơn vị chính kg (hóa đơn ghi thùng → đổi ra kg, 1 thùng = 16 kg); định mức 1 kg ~22 đôi (đế DZ040, DZ051 giữ ~550 đôi/thùng)
  if (!fix.__kedaKg) { const it=itemMap()['KEDA_DE']; if (it) { if (khongDau(it.dvt).toLowerCase()==='thung') doiDVChinh('KEDA_DE', 16); Object.assign(it, {dvt:'kg', dvtDM:'Thùng', quyDoi:16, dvLon:''});
      state.bom.forEach(b=>{ if (b.maNVL!=='KEDA_DE') return; const d=num(b.slNVL)/(num(b.slTP)||1); const zin = Math.abs(d-16/550)<0.003; b.slNVL=round((num(b.slTP)||1)*(zin?16/550:1/22),9); b.ghiChu=String(b.ghiChu||'').replace(/1 thùng (16 kg )?(làm )?~?[\d\-– ]+ đôi \(lấy \d+\)|1 thùng ~[\d\-– ]+ đôi \(lấy \d+\)/, zin?'1 thùng 16 kg ~550 đôi':'1 kg ~22 đôi'); });
      it.ghiChu=''; it.ghiChu=gcQD(it)+' · 1 kg làm ~22 đôi (đế DZ040, DZ051: 1 thùng ~550 đôi)'; n++; }
    fix.__kedaKg=1; n++; }
  // Định mức / đôi làm tròn 3 số thập phân
  if (!fix.__dm3) { state.bom.forEach(b=>{ if ((b.loai||'DM')!=='DM' || num(b.slTP)!==1) return; const x=num(b.slNVL); const y=round(x,3); if (y>0 && y!==x) { b.slNVL=y; n++; } }); fix.__dm3=1; n++; }
  // Keo dán giày: 1 kg ~18 đôi (0,056 kg/đôi)
  if (!fix.__keoGiay) { const im=itemMap(); const giay=new Set(state.items.filter(i=>i.nhom===G_TPG || /^TP_G/.test(i.ma)).map(i=>tpChuoi(i.ma).btp).filter(Boolean));
    state.bom.forEach(b=>{ if (b.maNVL==='KEDA_DE' && giay.has(b.maTP)) { b.slNVL=round((num(b.slTP)||1)/18,3); b.ghiChu='Keo dán giày – 1 kg ~18 đôi'; n++; } });
    const it=im['KEDA_DE']; if (it) it.ghiChu=gcQD(it)+' · Dép: 1 kg ~22 đôi (đế DZ040, DZ051: 1 thùng ~550 đôi) · Giày: 1 kg ~18 đôi';
    fix.__keoGiay=1; n++; }
  if (!fix.__nc622Gop) { Object.values(state.costs||{}).forEach(c=>{ if (c && num(c.c622k2)) { c.c622=num(c.c622)+num(c.c622k2); delete c.c622k2; n++; } });   // nhân công nhập 1 số tổng: 50% dập, may quai – 50% hoàn thiện
    const L=state.settings.costCols; if (Array.isArray(L)) { const i=L.findIndex(c=>c.k==='c622k2'); if (i>=0) L.splice(i,1); const c=L.find(c=>c.k==='c622'); if (c) { c.t='622 Lương + BH công nhân sản xuất'; delete c.kh; c.pb={K2:50, K5:50}; } }
    fix.__nc622Gop=1; n++; }
  if (!fix.__dienK5) { const L=state.settings.costCols; if (Array.isArray(L)) { const c=L.find(c=>c.k==='dien'); if (c && c.pb && num(c.pb.K5)) { c.pb.K2=num(c.pb.K2)+num(c.pb.K5); c.pb.K5=0; n++; } } fix.__dienK5=1; n++; }   // hoàn thiện không dùng điện → khâu may (K2)
  if (!fix.__ccdc304030) { const L=state.settings.costCols; if (Array.isArray(L)) { L.filter(c=>c.k==='c6273'||c.k==='c6274').forEach(c=>{ c.pb={K1:30, K2:40, K5:30}; n++; }); } fix.__ccdc304030=1; n++; }   // CCDC, khấu hao: 30% K1 – 40% K2 – 30% K5
  if (!fix.__hocaDon) { const c=state.settings.bb641; if (c && c.dm) { const o=c.dm['HOCA']||(c.dm['HOCA']={}); if (o.dm===''||o.dm==null) { o.dm=1; o.theo='don'; o.kenh='Online'; o.ghiChu='1 hộp / đơn hàng online (1 hóa đơn = 1 đơn hàng)'; n++; } } fix.__hocaDon=1; n++; }   // 1 đơn hàng online = 1 hộp carton
  if (!fix.__khNgoai) { state.sales.forEach(r=>{ if (!kenhOf(r.kenh) && String(r.khach||'').trim()) { const k=kenhBan(r); if (k) { r.kenh=k; n++; } } }); fix.__khNgoai=1; n++; }   // theo tên khách: Shopee / TikTok = online, khách khác = bán ngoài
  if (!fix.__khOnline) { state.sales.forEach(r=>{ if (!kenhOf(r.kenh) && KH_ONLINE.test(String(r.khach||''))) { r.kenh=KENH[0]; n++; } }); fix.__khOnline=1; n++; }   // Shopee / TikTok = online
  if (!fix.__mcpeOnline) { const c=state.settings.bb641; if (c && c.dm) { const o=c.dm['MC_PE_A1720301000']||(c.dm['MC_PE_A1720301000']={kenh:'Online'}); if (o.dm===''||o.dm==null) { o.dm=2/2400; o.kenh=o.kenh||'Online'; o.ghiChu='2 cái/đôi; 1 cuộn = 2.400 cái – bọc hàng bán online'; n++; } const a=c.dm['MA_PE_810550']; if (a && /^2 cái\/đôi; 1 cuộn = 1\.000 cái → 0,002 cuộn\/đôi/.test(a.ghiChu||'')) a.ghiChu='2 miếng/đôi; 1 cuộn = 1.000 miếng – đơn hàng không online'; } fix.__mcpeOnline=1; n++; }   // màng co online: 2 cái/đôi
  if (!fix.__bbPhieu) { const c=state.settings.bb641; if (c && c.dm) Object.values(c.dm).forEach(o=>{ if ((o.dm===''||o.dm==null) && o.theo!=='phieu') { o.theo='phieu'; n++; } }); fix.__bbPhieu=1; n++; }   // băng keo, túi PE: xuất theo phiếu, hết xuất tiếp
  if (!fix.__gcDuyet) { state.gcp.forEach(g=>{ if (g.apDung!=='Áp dụng') { g.apDung='Áp dụng'; n++; } if (/^Chờ duyệt đơn giá \/ phân lệnh/.test(g.ghiChu||'')) g.ghiChu=g.ghiChu.replace(/^Chờ duyệt đơn giá \/ phân lệnh/,'Phân lệnh'); }); fix.__gcDuyet=1; n++; }   // đơn giá đã nhập = đã duyệt
  if (!fix.__boDD051) { const k=state.gcp.length; state.gcp=state.gcp.filter(g=>!(g.ma==='DD051' && /mặt dưới/i.test(g.khau||'')) && !(g.ma==='D040-1' && /dán đế/i.test(g.khau||''))); n+=k-state.gcp.length; fix.__boDD051=1; n++; }   // DZ051 (đế Zin) không có mặt dưới; D040-1 không gia công HKD
  if (!fix.__nhomTT) { r.nhomTT = vpNhomThayThe(); n += r.nhomTT.n; fix.__nhomTT=1; n++; }
  if (!fix.__ttGop) { const im=itemMap(); const list=Array.isArray(state.settings.nhomCT) ? state.settings.nhomCT : (state.settings.nhomCT=[]); const cu=list.filter(g=>/^NVL thay thế:/.test(g.ten));
    if (cu.length || state.items.some(i=>/^NVL thay thế:/.test(i.nhom||''))) { ttDamBaoNhom();
      state.items.forEach(i=>{ if (!/^NVL thay thế:/.test(i.nhom||'')) return; const g=list.find(x=>x.ten===i.nhom); let goc=ttGocCuaMa(i.ma); if (!goc && g && /thay thế cho nhóm\s+(.+)$/i.test(g.ghiChu||'')) goc=/thay thế cho nhóm\s+(.+)$/i.exec(g.ghiChu)[1]; if (!goc) goc='NVL: '+i.nhom.replace(/^NVL thay thế:\s*/,'');
        i.nhom=G_TT; if (!String(i.ghiChu||'').trim()) i.ghiChu='Thay thế cho nhóm '+goc; n++; });
      state.settings.nhomCT=list.filter(g=>!/^NVL thay thế:/.test(g.ten)); n++; }
    fix.__ttGop=1; n++; }
  if (n) calcCache=null; r.n=n; return r; }

// Đổi đơn vị chính của 1 mã sang đơn vị nhỏ hơn q lần (vd tấm → miếng, q=2500): số lượng × q, đơn giá ÷ q, thành tiền giữ nguyên
function doiDVChinh(ma, q){ q=num(q); if (!(q>0) || q===1) return; const X=v=>round(num(v)*q, q<1?12:6), D=v=>num(v)/q;
  state.bom.forEach(b=>{ if (b.maNVL===ma) b.slNVL=X(b.slNVL); if (b.maTP===ma) b.slTP=X(b.slTP); });
  state.purchases.forEach(p=>{ if (p.ma===ma) { p.sl=X(p.sl); if (num(p.donGia)) p.donGia=D(p.donGia); } });
  state.sales.forEach(p=>{ if (p.ma===ma) { p.sl=X(p.sl); if (num(p.donGia)) p.donGia=D(p.donGia); } });
  (state.returns||[]).forEach(p=>{ if (p.ma===ma) { p.sl=X(p.sl); if (num(p.donGia)) p.donGia=D(p.donGia); } });
  state.issues.forEach(x=>{ if (x.maVT===ma) x.sl=X(x.sl); });
  state.adjustments.forEach(x=>{ if (x.maVT===ma) x.dieuChinh=X(x.dieuChinh); });
  state.orders.forEach(o=>{ if (o.maTP===ma) { o.slKH=X(o.slKH); if (num(o.dieuChinhTP)) o.dieuChinhTP=X(o.dieuChinhTP); } });
  state.subs.forEach(s=>{ if (s.kieu!==KIEU_THIEU) return; if (s.maNVL===ma) s.tyLe=round((num(s.tyLe)||1)/q,9); if (s.maThayThe===ma) s.tyLe=round((num(s.tyLe)||1)*q,9); });
  const op=(state.opening||{}).rows||{}; if (op[ma]) op[ma].sl=X(op[ma].sl);
  const c=(state.settings.bb641||{}).dm||{}; if (c[ma] && num(c[ma].dm)>0) c[ma].dm=X(c[ma].dm);
  calcCache=null; }

// Ghi chú đánh dấu mã thuộc khâu chuẩn bị NVL
const GC_SC_QU='Khâu chuẩn bị NVL: dập quai (Cty dập theo lô 100–200, 622) → HKD may quai';
const gcSC = it => it.khoSC ? `Khâu chuẩn bị NVL: cắt ${it.dvt?it.dvt.toLowerCase():''} → ${it.dvtDM?it.dvtDM.toLowerCase():''} (1 ${it.dvt?it.dvt.toLowerCase():''} = ${fmtQ(num(it.quyDoi))} ${it.dvtDM?it.dvtDM.toLowerCase():''}), kho 152 → ${it.khoSC}` : (NB(it.nhom)===N_QU ? GC_SC_QU : '');
function ghiChuSC(){ let n=0; state.items.forEach(it=>{ const g=gcSC(it); if (!g) return; const cu=String(it.ghiChu||'').trim(); if (/^Khâu (sơ chế|chuẩn bị NVL):/.test(cu)) { const rest=cu.replace(/^Khâu (sơ chế|chuẩn bị NVL):[^·]*(·\s*)?/,'').trim(); const moi=rest?g+' · '+rest:g; if (moi!==cu) { it.ghiChu=moi; n++; } return; }
  const bo=/^(1 (tấm|cuộn) cắt [\d.]+ miếng( – cắt ra miếng nằm kho 152-CB)?)$/i; it.ghiChu = (cu && !bo.test(cu)) ? g+' · '+cu : g; n++; }); return n; }
const gcQD = it => (!it.khoSC && it.dvtDM && num(it.quyDoi)>0) ? `Nhập đầu vào quy đổi: hóa đơn ghi ${it.dvtDM} → đổi ra ${it.dvt} (${it.dvLon ? `1 ${it.dvt} = ${fmtQ(num(it.quyDoi))} ${it.dvtDM}` : `1 ${it.dvtDM} = ${fmtQ(num(it.quyDoi))} ${it.dvt}`})` : '';
function ghiChuQD(){ let n=0; state.items.forEach(it=>{ const g=gcQD(it); if (!g) return; let cu=String(it.ghiChu||'').trim().replace(/^Nhập đầu vào quy đổi:[^·]*(·\s*)?/,'').trim();
  if (/^1 (kg|tờ|thùng|cuộn|tấm) = [\d.,]+ (cái|kg|miếng)$/i.test(cu)) cu=''; const moi=cu?g+' · '+cu:g; if (moi!==it.ghiChu) { it.ghiChu=moi; n++; } }); return n; }
// ---- Mã qua chuẩn bị NVL (khoSC): tách tồn kho 152 (nguyên tấm / cuộn) và kho chuẩn bị NVL (miếng đã cắt) ----
// Mô phỏng theo ngày: mỗi lần xuất dùng mà miếng đã cắt không đủ → cắt thêm nguyên tấm / cuộn (chuyển kho 152 → kho chuẩn bị NVL).
function scSim(){ const c=calc(); if (scSim.c===c) return scSim.r; const im=itemMap(); const r={};
  state.items.filter(i=>i.khoSC && qdOf(i)).forEach(it=>{ const ma=it.ma; const ev=[];
    c.list.forEach(k=>{ const P=c.periods[k]; if (!P) return;
      P.lines.filter(l=>l.maVT===ma && l.tong>0).forEach(l=>ev.push({ngay:l.ngayXuatNVL, out:l.tong, ct:l.maLenh, nv:'Xuất sản xuất', dg:`${l.maTP} – ${(im[l.maTP]||{}).ten||''}`}));
      P.issues.filter(x=>x.ma===ma && x.sl>0).forEach(x=>ev.push({ngay:x.r.ngay, out:x.sl, ct:x.r.maPhieu||'', nv:x.auto?'Xuất bao bì bán hàng – tự tính (641)':x.loai==='627'?'Xuất dùng chung (627)':'Xuất bán hàng (641)', dg:x.r.lyDo||''}));
      (P.gcGui||[]).filter(x=>x.ma===ma).forEach(x=>ev.push({ngay:x.ngay, out:x.sl, ct:x.g.soCT||'', nv:'Xuất gia công', dg:''})); });
    ev.sort((a,b)=>String(a.ngay).localeCompare(String(b.ngay)));
    // Tổng tồn của mã (nguyên + đã cắt) theo ngày = tồn đầu + mua tới ngày đó − đã xuất. Chỉ cắt trong phạm vi nguyên tấm / cuộn đang có ở kho 152 (kho 152 không âm vì cắt);
    // miếng đã cắt không đủ thì kho chuẩn bị NVL thiếu (âm) → xử lý ở Cân đối NVL.
    const vao=state.purchases.filter(p=>p.ma===ma && p.ngayNhap && num(p.sl)).map(p=>({ngay:p.ngayNhap, sl:num(p.sl)})).sort((a,b)=>a.ngay.localeCompare(b.ngay));
    const P0=c.periods[c.list[0]]; let Tg=num(((P0&&P0.open||{})[ma]||{}).sl), iv=0; const gia=d=>{ const P=c.periods[kyOf(d)]; return P ? (num((P.pBQ||{})[ma]) || num((P.giaVon||{})[ma])) : 0; };
    let S=0, n=0; const cut=[]; let thieu=0; ev.forEach(e=>{ while (iv<vao.length && vao[iv].ngay<=e.ngay) Tg+=vao[iv++].sl;
      if (S < e.out-1e-9) { const can=Math.ceil(round(e.out-S,9)); const co=Math.max(0, Math.floor(round(Tg-S,9)+1e-9));   /* nguyên tấm đang có ở kho 152 = tổng tồn của mã − số đã cắt còn lại */ const c1=Math.min(can, co);
        if (c1>0) { n++; const g=gia(e.ngay); cut.push({ngay:e.ngay, sl:c1, dg:g, tt:c1*g, thieu:can-c1, ct:`CAT-${ma}-${String(n).padStart(3,'0')}`}); S+=c1; } if (can>c1) thieu+=1; }
      S=round(S-e.out,12); Tg=round(Tg-e.out,12); e.S=S; });
    r[ma]={ev, cut, thieu}; });
  scSim.c=c; scSim.r=r; return r; }
function selTu(){ return isRange(selKy) ? rangeOf(selKy).from : (selKy.length===4 ? selKy+'-01-01' : selKy+'-01'); }
// tách 1 dòng NXT của mã có kho chuẩn bị NVL thành 2 dòng: kho 152 (đơn vị chính) + kho chuẩn bị NVL (đơn vị quy đổi)
function scTachRows(rows){ const im=itemMap(); const sim=scSim(); const tu=selTu(), den=periodEnd(); const out=[];
  rows.forEach(x=>{ const it=im[x.ma]; const s=it && it.khoSC && sim[x.ma]; if (!s) { out.push(x); return; } const k=1/qdOf(it); const gv=num(x.gv);
    const S0=(()=>{ let S=0; s.ev.forEach(e=>{ if (e.ngay<tu) S=e.S; }); s.cut.forEach(()=>{}); return S; })();
    const cutK=sum(s.cut.filter(c=>c.ngay>=tu && c.ngay<=den), c=>c.sl), outK=sum(s.ev.filter(e=>e.ngay>=tu && e.ngay<=den), e=>e.out); const S1=round(S0+cutK-outK,12);
    const u0 = num(x.openSL) ? num(x.openTT)/num(x.openSL) : gv; const scOpenTT=S0*u0, scNhapTT=cutK*gv, scXuatTT=num(x.xuatSL) ? num(x.xuatTT)*outK/num(x.xuatSL) : outK*gv, scCloseTT=scOpenTT+scNhapTT-scXuatTT;
    out.push(Object.assign({}, x, {sc:'goc', kho:'152', openSL:x.openSL-S0, openTT:x.openTT-scOpenTT, xuatSL:cutK, xuatTT:scNhapTT, closeSL:x.closeSL-S1, closeTT:x.closeTT-scCloseTT, ghiChuKho:'Nguyên '+(it.dvt||'').toLowerCase()}));
    out.push(Object.assign({}, x, {sc:'sc', kho:it.khoSC, dvt:it.dvtDM, gv:gv/k, openSL:S0*k, openTT:scOpenTT, nhapSL:cutK*k, nhapTT:scNhapTT, xuatSL:outK*k, xuatTT:scXuatTT, closeSL:S1*k, closeTT:scCloseTT, ghiChuKho:'Đã cắt', pBQ:null, can15:0, canLay5:0, risk:'', status:''})); });
  return out; }

// ---- Đưa 1 NVL vào định mức của nhiều thành phẩm cùng lúc (theo công đoạn) ----
function bomNhieuSP(){ const im=itemMap(); const TP=state.items.filter(i=>isFinal(i) && NB(i.nhom)!==N_DE && tpChuoi(i.ma).btp).sort((a,b)=>a.ma.localeCompare(b.ma));
  const KH=[['K2','Khâu 2 – Quai (QU_)'],['K3','Khâu 3 – Dán đế (DAN_; giày: BTP_ trọn công đoạn)'],['K4','Khâu 4 – May đế (BTP_, chỉ dép)'],['K5','Khâu 5 – Hoàn thiện (TP_)']];
  const st={nvl:'', sl:'', k:'K5', loai:'dep', q:'', chk:new Set(), trung:'bo', tu:'', dm:{}};
  const maCD=(tp,k)=>{ const t=tpChuoi(tp); const giay=!t.dan; return k==='K2'?t.qu : k==='K3'?(giay?t.btp:t.dan) : k==='K4'?(giay?'':t.btp) : tp; };
  const draw=()=>{ const it=im[st.nvl]; const L=TP.filter(i=>(st.loai==='all' || (st.loai==='giay')===tpLaGiay(i)) && (!st.q || matchQ(st.q, i.ma+' '+i.ten)));
    const rows=L.map(i=>{ const cd=maCD(i.ma, st.k); const cu=cd && st.nvl && state.bom.find(b=>b.maTP===cd && b.maNVL===st.nvl); return {i, cd, cu}; });
    const nChk=rows.filter(r=>st.chk.has(r.i.ma) && r.cd).length;
    $('#bmBody').innerHTML=rows.map(r=>`<tr${r.cd?'':' style="opacity:.45"'}><td class="chk"><input type="checkbox" data-bm="${esc(r.i.ma)}" ${st.chk.has(r.i.ma)&&r.cd?'checked':''} ${r.cd?'':'disabled'}></td><td>${esc(r.i.ma)}</td><td>${esc(r.i.ten||'')}</td><td>${esc(r.cd||'– không có khâu này –')}</td><td style="width:120px">${r.cd?`<input class="ci n" data-bmd="${esc(r.i.ma)}" value="${st.dm[r.i.ma]!=null&&st.dm[r.i.ma]!==''?String(st.dm[r.i.ma]).replace('.',','):(st.sl!==''?String(st.sl).replace('.',','):'')}" style="width:100%;text-align:right${st.dm[r.i.ma]!=null&&st.dm[r.i.ma]!==''?';font-weight:600;color:#4338ca':''}">`:''}</td><td class="small">${r.cu?`<span style="color:#b45309">đã có: ${fmtQ(round(num(r.cu.slNVL)/(num(r.cu.slTP)||1),9))}</span>`:''}</td></tr>`).join('');
    $('#bmAll').checked = rows.filter(r=>r.cd).length>0 && rows.filter(r=>r.cd).every(r=>st.chk.has(r.i.ma));
    $('#bmInfo').innerHTML = it ? `${esc(it.ten||'')} · ĐVT chính: <b>${esc(it.dvt||'')}</b>${it.dvtDM&&num(it.quyDoi)?` · 1 ${esc(it.khoSC||it.dvLon?it.dvt:it.dvtDM)} = ${fmtQ(num(it.quyDoi))} ${esc(it.khoSC||it.dvLon?it.dvtDM:it.dvt)}`:''} · nhóm ${esc(it.nhom||'')}` : (st.nvl?'<span style="color:#b91c1c">⚠ mã chưa có trong danh mục</span>':'');
    $('#bmOk').textContent=`Thêm vào ${nChk} thành phẩm`; $('#bmOk').disabled=!nChk;
    $('#bmBody').querySelectorAll('[data-bm]').forEach(x=>x.onchange=()=>{ x.checked?st.chk.add(x.dataset.bm):st.chk.delete(x.dataset.bm); draw(); });
    $('#bmBody').querySelectorAll('[data-bmd]').forEach(x=>x.onchange=()=>{ const v=tpSo(x.value); if (v===''||v==null||num(v)===num(st.sl)) delete st.dm[x.dataset.bmd]; else st.dm[x.dataset.bmd]=v; if (v!=='' && v!=null) st.chk.add(x.dataset.bmd); draw(); });
    $('#bmAll').onchange=e=>{ rows.filter(r=>r.cd).forEach(r=>e.target.checked?st.chk.add(r.i.ma):st.chk.delete(r.i.ma)); draw(); }; };
  modal(`<h3>⊕ Thêm NVL cho nhiều thành phẩm</h3>
    <div class="grid2" style="gap:8px 14px"><div class="fld"><label>NVL <span class="rq">*</span></label><input class="ci" id="bmNvl" list="bmDL" placeholder="Mã NVL"><datalist id="bmDL">${state.items.filter(i=>!isFinal(i) && !PROD_NHOM.includes(NB(i.nhom))).map(i=>`<option value="${esc(i.ma)}">${esc((i.ten||'').slice(0,60))}</option>`).join('')}</datalist></div>
      <div class="fld"><label>Định mức / đôi chung (theo ĐVT chính) <span class="rq">*</span></label><input class="ci n" id="bmSl" style="text-align:right"></div>
      <div class="fld"><label>Đưa vào công đoạn</label><select class="ci" id="bmK">${KH.map(([k,t])=>`<option value="${k}" ${k===st.k?'selected':''}>${t}</option>`).join('')}</select></div>
      <div class="fld"><label>Hiệu lực từ ngày (để trống = áp dụng luôn)</label><input class="ci" id="bmTu" type="date"></div></div>
    <div class="small mut" id="bmInfo" style="margin:4px 0 8px"></div>
    <div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap;margin-bottom:6px"><label class="small"><input type="radio" name="bmL" value="dep" checked> Dép</label><label class="small"><input type="radio" name="bmL" value="giay"> Giày</label><label class="small"><input type="radio" name="bmL" value="all"> Tất cả</label>
      <input class="ci" id="bmQ" placeholder="Lọc mã / tên…" style="width:200px"><span class="small" style="margin-left:auto">Mã đã có NVL này: <select class="ci" id="bmTrung" style="width:auto"><option value="bo">Bỏ qua</option><option value="cap">Cập nhật định mức</option></select></span></div>
    <div class="tw" style="max-height:46vh"><table><thead><tr><th class="chk nofx"><input type="checkbox" id="bmAll"></th><th>Mã TP</th><th>Tên thành phẩm</th><th>Mã công đoạn sẽ thêm</th><th class="n">Định mức/đôi</th><th>Ghi chú</th></tr></thead><tbody id="bmBody"></tbody></table></div>
    <div style="text-align:right;margin-top:10px"><button class="btn" id="bmC">Đóng</button> <button class="btn p" id="bmOk" disabled>Thêm</button></div>`);
  $('#bmNvl').onchange=()=>{ const v=$('#bmNvl').value.trim(); const m=state.items.find(i=>i.ma.toLowerCase()===v.toLowerCase()); st.nvl=m?m.ma:v; $('#bmNvl').value=st.nvl; const cd=m&&cdNhom(m.nhom); if (['K2','K3','K4','K5'].includes(cd)) { st.k=cd; $('#bmK').value=cd; } draw(); };
  $('#bmSl').onchange=()=>{ st.sl=tpSo($('#bmSl').value); draw(); }; $('#bmK').onchange=()=>{ st.k=$('#bmK').value; draw(); }; $('#bmTu').onchange=()=>{ st.tu=$('#bmTu').value; };
  document.querySelectorAll('[name=bmL]').forEach(x=>x.onchange=()=>{ st.loai=x.value; draw(); }); $('#bmQ').oninput=()=>{ st.q=$('#bmQ').value.trim(); draw(); }; $('#bmTrung').onchange=()=>{ st.trung=$('#bmTrung').value; };
  $('#bmC').onclick=()=>closeModal();
  $('#bmOk').onclick=()=>{ st.sl=tpSo($('#bmSl').value); if (!im[st.nvl]) return toast('Chọn NVL có trong danh mục'); const dmOf=ma=>num(st.dm[ma]!=null&&st.dm[ma]!==''?st.dm[ma]:st.sl); const thieu=TP.filter(i=>st.chk.has(i.ma) && maCD(i.ma, st.k) && !(dmOf(i.ma)>0)); if (thieu.length) return toast(`Chưa có định mức cho ${thieu.length} mã: ${thieu.slice(0,5).map(i=>i.ma).join(', ')}${thieu.length>5?'…':''}`, 5000); if (st.k==='K4' && st.loai!=='dep' && false) return;
    let them=0, cap=0, bo=0; const ngay=new Date().toLocaleDateString('vi-VN');
    TP.filter(i=>st.chk.has(i.ma)).forEach(i=>{ const cd=maCD(i.ma, st.k); if (!cd) return; const cu=state.bom.find(b=>b.maTP===cd && b.maNVL===st.nvl);
      if (cu) { if (st.trung==='cap') { cu.slNVL=r3(dmOf(i.ma)*(num(cu.slTP)||1)); if (st.tu) cu.tuNgay=st.tu; cap++; } else bo++; return; }
      const b={_id:uid()}; F.bom.forEach(f=>b[f]=''); Object.assign(b, {loai:'DM', maTP:cd, maNVL:st.nvl, slTP:1, slNVL:r3(dmOf(i.ma)), tuNgay:st.tu||'', ghiChu:'Thêm hàng loạt '+ngay}); state.bom.push(b); them++; });
    calcCache=null; btpTuDan.k=null; closeModal(); changed(); render(); toast(`Đã thêm ${st.nvl} vào ${them} mã${cap?`, cập nhật ${cap} mã`:''}${bo?`, bỏ qua ${bo} mã đã có`:''}`, 6000); };
  draw(); }

// ---- Gộp mã hàng: chuyển mọi chứng từ / định mức / đơn giá của mã cũ sang mã giữ lại, rồi xóa mã cũ ----
// Định mức: nếu một mã cha đã có sẵn dòng của mã giữ lại thì bỏ dòng của mã cũ (giữ định mức của mã giữ lại), báo lại để kiểm tra.
function mergeMa(from, to){ const r={n:0, bomTrung:[]}; if (!from || !to || from===to) return r; const rep=(arr,fs)=>arr.forEach(x=>fs.forEach(f=>{ if (x[f]===from) { x[f]=to; r.n++; } }));
  rep(state.purchases,['ma']); rep(state.sales,['ma']); rep(state.issues,['maVT']); rep(state.adjustments,['maTP','maVT']); rep(state.orders,['maTP']); rep(state.plan,['maTP']); rep(state.caps,['maTP']);
  rep(state.subs,['maTP','maNVL','maThayThe']); rep(state.gc,['maGui','maNhan','maDV']); rep(state.gcp,['ma']); rep(state.hkdbk,['ma']);
  const keep=new Set(state.bom.filter(b=>b.maNVL===to).map(b=>b.maTP+'|'+(b.loai||'DM')));
  state.bom=state.bom.filter(b=>{ if (b.maNVL===from && keep.has(b.maTP+'|'+(b.loai||'DM'))) { r.bomTrung.push(b.maTP); r.n++; return false; } return true; });
  rep(state.bom,['maTP','maNVL']);
  const op=(state.opening||{}).rows||{}; if (op[from]) { const a=op[from], b=op[to]||(op[to]={sl:0,tt:0}); b.sl=num(b.sl)+num(a.sl); b.tt=num(b.tt)+num(a.tt); if (a.kho && !b.kho) b.kho=a.kho; delete op[from]; r.n++; }
  state.items=state.items.filter(i=>i.ma!==from); calcCache=null; return r; }
function mergeDialog(ids){ const L=state.items.filter(i=>ids.includes(i._id)); if (L.length<2) return toast('Tick chọn ít nhất 2 mã để gộp');
  modal(`<h3>Gộp mã hàng</h3><div class="small mut" style="margin-bottom:8px">Chọn mã giữ lại. Mua hàng, bán hàng, định mức, lệnh sản xuất, số dư đầu kỳ, đơn giá gia công… của các mã còn lại chuyển hết sang mã này, rồi các mã còn lại bị xóa khỏi danh mục.</div>
  ${L.map((i,k)=>`<label style="display:block;margin:4px 0"><input type="radio" name="mgTo" value="${esc(i.ma)}" ${k===0?'checked':''}> <b>${esc(i.ma)}</b> – ${esc(i.ten)} <span class="mut">(${esc(i.nhom||'')}, ${esc(i.dvt||'')}${itemUsage(i.ma).length?' · dùng ở: '+esc(itemUsage(i.ma).join(', ')):''})</span></label>`).join('')}
  ${new Set(L.map(i=>String(i.dvt||'').toLowerCase())).size>1?'<div class="warnbox">⚠ Các mã khác đơn vị tính – kiểm tra lại số lượng sau khi gộp.</div>':''}
  <div style="text-align:right;margin-top:12px"><button class="btn" id="mgC">Hủy</button> <button class="btn p" id="mgOk">Gộp</button></div>`);
  $('#mgC').onclick=()=>closeModal();
  $('#mgOk').onclick=()=>{ const to=(document.querySelector('input[name=mgTo]:checked')||{}).value; let n=0; const tr=[]; L.filter(i=>i.ma!==to).forEach(i=>{ const r=mergeMa(i.ma,to); n+=r.n; tr.push(...r.bomTrung); });
    gridSel.ids.clear(); closeModal(); changed(); render(); toast(`Đã gộp vào ${to}: chuyển ${n} dòng dữ liệu${tr.length?` · ${tr.length} mã có định mức trùng, giữ dòng của ${to}: ${tr.join(', ')}`:''}`, 8000); }; }

// ---- Bao bì bán hàng (641): nhóm "Bao bì bán hàng (641)"; mã có định mức (SL/đôi bán theo kênh) phần mềm tự xuất 641 theo số đôi bán; mã không định mức xuất theo phiếu thực tế ----
const BB0 = { 'BKT':{kenh:'Tất cả', dm:'', theo:'phieu', ghiChu:'Xuất dùng chung cho bán hàng'}, 'BKD':{kenh:'Tất cả', dm:'', theo:'phieu', ghiChu:'Xuất dùng chung cho bán hàng'}, 'BKT_200Y':{kenh:'Tất cả', dm:'', theo:'phieu', ghiChu:'Xuất dùng chung cho bán hàng'}, 'HOCA':{kenh:'Online', dm:'', theo:'phieu', ghiChu:'Xuất theo phiếu xuất kho từng ngày – đơn hàng online'},
  'MA_PE_810550':{kenh:'Bán ngoài', dm:0.002, ghiChu:'2 miếng/đôi; 1 cuộn = 1.000 miếng – đơn hàng không online'},
  'MC_PE_A1720301000':{kenh:'Online', dm:2/2400, ghiChu:'2 cái/đôi; 1 cuộn = 2.400 cái – bọc hàng bán online'}, 'TUI_PE_3565':{kenh:'Bán ngoài', dm:'', theo:'phieu', ghiChu:'Xuất dùng chung – hàng bán ngoài, không online'}, 'TUI_PE_4065':{kenh:'Tất cả', dm:'', theo:'phieu', ghiChu:'Xuất dùng chung cho bán hàng'} };
const KENH_BB = ['Tất cả', ...KENH];
const bbSC = it => !!it && it.kho==='152-CB' && it.dvtDM && num(it.quyDoi)>0;   // mã qua Chuẩn bị NVL: SL/đôi nhập theo đơn vị đã cắt (cái / miếng)
const bbHS = it => bbSC(it) ? 1/qdOf(it) : 1;   // 1 đơn vị chính = ? đơn vị hiển thị
function bbCfg(){ const s=state.settings; if (!s.bb641 || typeof s.bb641!=='object') s.bb641={}; const c=s.bb641; if (!c.dm) c.dm=JSON.parse(JSON.stringify(BB0)); if (!c.pct) c.pct={}; return c; }
const bbPct = ky => { const v=((state.settings.bb641||{}).pct||{})[ky]; return (v===''||v==null) ? null : Math.max(0, Math.min(100, num(v))); };
/* Số đôi bán thành phẩm theo kênh trong tháng (dòng bán SL > 0; trả lại không hoàn bao bì) và các dòng xuất 641 tự tính theo định mức */
function bbAutoIssues(ky){ const out={rows:[], chuaKenh:0, sl:{'Online':0,'Bán ngoài':0}}; const c=(state.settings||{}).bb641; const im=itemMap(); const pct=bbPct(ky);
  const day={}; state.sales.forEach(r=>{ if (kyOf(r.ngay)!==ky) return; const sl=num(r.sl); if (sl<=0 || !isFinal(im[r.ma])) return; const k=kenhBan(r); const d=day[r.ngay]||(day[r.ngay]={'Online':0,'Bán ngoài':0, o:{'Online':new Set(),'Bán ngoài':new Set(),'':new Set()}}); const hd=String(r.hoaDon||'').trim()||('#'+r._id);
    if (k) { d[k]+=sl; d.o[k].add(hd); } else if (pct!=null) { d['Online']+=sl*pct/100; d['Bán ngoài']+=sl*(100-pct)/100; d.o[''].add(hd); } else out.chuaKenh+=sl; });
  const donOf = (d, kn) => { const b=d.o[''].size, p=pct==null?0:pct/100; return kn==='Online' ? d.o['Online'].size+b*p : kn==='Bán ngoài' ? d.o['Bán ngoài'].size+b*(1-p) : d.o['Online'].size+d.o['Bán ngoài'].size+b; };
  out.don={'Online':0,'Bán ngoài':0}; Object.values(day).forEach(d=>{ out.sl['Online']+=d['Online']; out.sl['Bán ngoài']+=d['Bán ngoài']; out.don['Online']+=donOf(d,'Online'); out.don['Bán ngoài']+=donOf(d,'Bán ngoài'); });
  const dm = c && c.dm ? Object.entries(c.dm).filter(([ma,x])=>x.theo!=='phieu' && num(x.dm)>0 && im[ma]) : [];
  if (!dm.length) { out.chuaKenh=0; return out; }   /* không còn mã nào tự xuất theo kênh → không cần biết kênh bán */
  Object.keys(day).sort().forEach(ng=>{ const d=day[ng]; dm.forEach(([ma,x])=>{ const don = x.theo==='don'; const q = don ? donOf(d, x.kenh) : x.kenh==='Online' ? d['Online'] : x.kenh==='Bán ngoài' ? d['Bán ngoài'] : d['Online']+d['Bán ngoài']; const sl=round(q*num(x.dm),6); if (sl<=1e-9) return;
    out.rows.push({_id:'bb|'+ng+'|'+ma, auto:1, maPhieu:'Tự tính', ngay:ng, maVT:ma, sl, lyDo:`Tự tính: ${fmtQ(round(q,2))} ${don?'đơn hàng':'đôi bán'} ${x.kenh==='Tất cả'?'':x.kenh.toLowerCase()+' '}× ${fmtQ(round(num(x.dm)*bbHS(im[ma]),3))} ${(bbSC(im[ma])?im[ma].dvtDM:(im[ma]||{}).dvt)||''}/${don?'đơn':'đôi'}`, loai:ISSUE_TYPES[1], kho:(im[ma]||{}).kho||'152'}); }); });
  return out; }
/* Mặc định Loại xuất khi chọn mã ở Xuất dùng chung */
function issueLoaiMacDinh(ma){ const nh=(itemMap()[ma]||{}).nhom; return nh===G_BB641 ? ISSUE_TYPES[1] : nh===G_DCK1 ? ISSUE_TYPES[0] : ''; }
function bbNote(){ return `<button class="btn s" id="bbCfg" title="Định mức bao bì theo kênh bán, % online của tháng">⚙ Bao bì bán hàng</button> <button class="btn s" id="dcCfg" title="Tất cả NVL dùng chung cho sản xuất: tồn kho, đã xuất trong tháng, lập phiếu xuất (627)">⚙ Dùng chung cho sản xuất</button>`; }
function bbDialog(){ const c=bbCfg(); const im=itemMap(); const L=state.items.filter(i=>i.nhom===G_BB641 || (c.dm[i.ma] && num(c.dm[i.ma].dm)>0));
  vtXuatDialog({title:'⚙ Bao bì bán hàng (641)', items:L, loai:ISSUE_TYPES[1], tk:'641', lyDo:'Xuất bao bì bán hàng', tongLb:'Tổng 641 – Bán hàng', empty:'Chưa có mã nào thuộc nhóm '+esc(G_BB641),
    note:'<b>Xuất kho bao bì</b>: xuất ra dùng, hết thì xuất tiếp – phiếu <b>Xuất dùng chung</b> loại <b>Bán hàng (641)</b> (Nợ 641 / Có 152). Cột <b>Đã xuất</b> gồm cả phần phần mềm tự xuất theo định mức (HOCA, màng co, màng PE foam).',
    head:()=>`<div class="small mut" style="margin-bottom:8px">Mã có <b>Định mức</b> → phần mềm tự xuất kho, ghi chi phí bán hàng (Nợ 641 / Có 152) = số đôi bán (hoặc số <b>đơn hàng</b> – mỗi hóa đơn là 1 đơn) của kênh × định mức. Mã <b>Theo phiếu xuất</b> → không tính theo đôi bán: xuất ra dùng, hết thì lập phiếu xuất tiếp ở Xuất dùng chung (loại 641).</div>
  <div class="tw"><table><thead><tr><th>Mã</th><th>Tên</th><th>ĐVT</th><th>Dùng cho kênh</th><th>Tính theo</th><th class="n">Định mức</th><th>Ghi chú</th></tr></thead><tbody>${L.map(i=>{ const x=c.dm[i.ma]||{}; return `<tr><td>${esc(i.ma)}</td><td>${esc((i.ten||'').slice(0,40))}</td><td>${esc(bbSC(i)?i.dvtDM:(i.dvt||''))}</td><td><select data-bb="${esc(i.ma)}" data-f="kenh">${KENH_BB.map(k=>`<option ${ (x.kenh||'Tất cả')===k?'selected':''}>${k}</option>`).join('')}</select></td><td><select data-bb="${esc(i.ma)}" data-f="theo">${(()=>{ const t = (x.theo==='phieu' || x.dm===''||x.dm==null) ? 'phieu' : x.theo==='don' ? 'don' : 'doi'; return [['doi','Đôi bán'],['don','Đơn hàng'],['phieu','Theo phiếu xuất']].map(([v,l])=>`<option value="${v}" ${t===v?'selected':''}>${l}</option>`).join(''); })()}</select></td><td class="n"><input type="number" step="any" data-bb="${esc(i.ma)}" data-f="dm" value="${x.dm===''||x.dm==null?'':round(num(x.dm)*bbHS(i),3)}" ${x.theo==='phieu'||((x.dm===''||x.dm==null)&&x.theo!=='doi'&&x.theo!=='don')?'disabled':''} style="width:90px;text-align:right"></td><td><input data-bb="${esc(i.ma)}" data-f="ghiChu" value="${esc(x.ghiChu||'')}" style="width:280px"></td></tr>`; }).join('')||'<tr><td colspan="7" class="mut">Chưa có mã nào thuộc nhóm '+esc(G_BB641)+'</td></tr>'}</tbody></table></div>
  `,
    bindHead:()=>{ $('#modal').querySelectorAll('[data-bb]').forEach(el=>el.onchange=()=>{ const ma=el.dataset.bb, f=el.dataset.f; const o=c.dm[ma]||(c.dm[ma]={kenh:'Tất cả', dm:'', ghiChu:''}); const v=String(el.value).trim(); o[f] = f==='dm' ? (v===''?'':num(v)/bbHS(im[ma])) : v; if (f==='theo') { const inp=$('#modal').querySelector(`input[data-bb="${CSS.escape(ma)}"][data-f="dm"]`); if (v==='phieu') { o.dm=''; if (inp) { inp.value=''; inp.disabled=true; } } else if (inp) { inp.disabled=false; inp.focus(); } } calcCache=null; changed(); toast(`Đã lưu ${ma}`); }); } }); }

// ---- Hình ảnh đính kèm danh mục hàng hóa (lưu ở kho ảnh của phần mềm; cột anh giữ mã ảnh) ----
const anhIds = r => String((r&&r.anh)||'').split(',').map(x=>x.trim()).filter(Boolean);
const anhUrl = id => '/_blob/'+encodeURIComponent(id);
let assetsCap; async function assetsApi(){ if (assetsCap===undefined) { try { assetsCap = (window.claude && typeof claude.use==='function') ? ((await claude.use('assets')) || null) : null; } catch(e){ assetsCap=null; } } return assetsCap; }
function anhCell(r){ const L=anhIds(r); return `<span style="display:inline-flex;gap:4px;align-items:center;white-space:nowrap">${L.slice(0,3).map(id=>`<img src="${anhUrl(id)}" data-anhv="${r._id}" alt="" loading="lazy" style="width:34px;height:34px;object-fit:cover;border-radius:4px;border:1px solid #cbd5e1;cursor:zoom-in">`).join('')}${L.length>3?`<span class="small mut" data-anhv="${r._id}" style="cursor:pointer">+${L.length-3}</span>`:''}<button class="btn s ib" data-anh="${r._id}" title="Đính kèm hình ảnh">📎</button></span>`; }
/* thu nhỏ ảnh trước khi tải lên (cạnh dài tối đa 1600px, JPEG) */
function anhNen(file){ return new Promise(res=>{ if (!/^image\/(png|jpe?g|webp|bmp)$/i.test(file.type)) return res(file); const url=URL.createObjectURL(file); const img=new Image();
  img.onload=()=>{ const k=Math.min(1, 1600/Math.max(img.width,img.height)); if (k>=1 && file.size<600000) { URL.revokeObjectURL(url); return res(file); } const c=document.createElement('canvas'); c.width=Math.round(img.width*k); c.height=Math.round(img.height*k); c.getContext('2d').drawImage(img,0,0,c.width,c.height); URL.revokeObjectURL(url); c.toBlob(b=>res(b||file),'image/jpeg',0.85); };
  img.onerror=()=>{ URL.revokeObjectURL(url); res(file); }; img.src=url; }); }
async function anhUpload(id){ const r=state.items.find(x=>x._id===id); if (!r) return; const A=await assetsApi(); if (!A) return toast('Không tải ảnh lên được: chỉ người có quyền chỉnh sửa phần mềm mới đính kèm ảnh', 4000);
  const inp=document.createElement('input'); inp.type='file'; inp.accept='image/*'; inp.multiple=true;
  inp.onchange=async()=>{ const fs=[...inp.files]; if (!fs.length) return; toast(`Đang tải ${fs.length} ảnh…`); const ids=anhIds(r); let ok=0;
    for (const f of fs) { try { const b=await anhNen(f); const x=await A.upload(b); if (x && x.id) { ids.push(x.id); ok++; } } catch(e){ toast('Lỗi tải ảnh: '+(e.message||e), 4000); } }
    if (ok) { r.anh=ids.join(','); changed(); render(); toast(`Đã đính kèm ${ok} ảnh cho ${r.ma}`); } };
  inp.click(); }
function anhView(id){ const r=state.items.find(x=>x._id===id); if (!r) return; const L=anhIds(r);
  modal(`<h3>Hình ảnh – ${esc(r.ma)} · ${esc(r.ten||'')}</h3>${L.length?`<div style="display:flex;flex-wrap:wrap;gap:12px">${L.map((a,i)=>`<figure style="margin:0;text-align:center"><a href="${anhUrl(a)}" target="_blank" rel="noopener"><img src="${anhUrl(a)}" alt="" style="max-width:420px;max-height:420px;border-radius:6px;border:1px solid #cbd5e1"></a><figcaption><button class="btn s d" data-anhx="${i}">${IC.del}Gỡ ảnh</button></figcaption></figure>`).join('')}</div>`:'<div class="mut">Chưa có ảnh.</div>'}
  <div style="text-align:right;margin-top:12px"><button class="btn" id="anhAdd">📎 Thêm ảnh</button> <button class="btn p" id="mclose">Đóng</button></div>`);
  $('#modal').querySelectorAll('[data-anhx]').forEach(b=>b.onclick=()=>confirmBox(`Gỡ ảnh này khỏi mã <b>${esc(r.ma)}</b> và xóa hẳn khỏi kho ảnh?`, async()=>{ const L2=anhIds(r); const [aid]=L2.splice(+b.dataset.anhx,1); r.anh=L2.join(','); changed(); try { const A=await assetsApi(); if (A && aid) await A.delete(aid); } catch(e){} toast('Đã gỡ ảnh'); anhView(id); render(); }));
  $('#anhAdd').onclick=()=>{ closeModal(); anhUpload(id); }; $('#mclose').onclick=()=>closeModal(); }

// ---- Mã NVL thay thế → nhóm "NVL thay thế: <nhóm của NVL gốc>" (tính như nhóm gốc: cùng loại, cùng kho) ----
/* nhóm NVL gốc mà mã này thay cho (theo màn hình NVL thay thế) */
function ttGocCuaMa(ma){ const im=itemMap(); const x=state.subs.find(s=>s.maThayThe===ma && im[s.maNVL] && im[s.maNVL].nhom!==G_TT); return x ? im[x.maNVL].nhom : ''; }
function ttDamBaoNhom(){ const list=Array.isArray(state.settings.nhomCT) ? state.settings.nhomCT : (state.settings.nhomCT=[]); if (!list.some(g=>g.ten===G_TT)) list.push({ten:G_TT, loai:'Phụ liệu', kho:'152', ghiChu:'Mã dùng thay khi NVL gốc thiếu tồn – cột Ghi chú của từng mã ghi thay thế cho nhóm nào'}); }
function vpNhomThayThe(){ const im=itemMap(); const out={n:0, nhom:{}}; const list=Array.isArray(state.settings.nhomCT) ? state.settings.nhomCT : (state.settings.nhomCT=[]);
  const goc=new Set(state.subs.map(x=>x.maNVL));
  state.subs.forEach(x=>{ const t=im[x.maThayThe], g=im[x.maNVL]; if (!t || !g || goc.has(x.maThayThe) || isProd(t) || isFinal(t)) return; const gN = (String(g.nhom||'').startsWith('NVL thay thế') || g.nhom===G_TT) ? null : g.nhom; if (!gN) return;
    if (t.nhom===G_TT) return; ttDamBaoNhom(); t.nhom=G_TT; if (!String(t.ghiChu||'').trim()) t.ghiChu='Thay thế cho nhóm '+gN; (out.nhom[gN]=out.nhom[gN]||[]).push(t.ma); out.n++; });
  return out; }

// ---- Thêm thành phẩm → tạo luôn mã các công đoạn theo quy tắc: TP_x → BTP_x (đã may) ← DAN_x (đã dán) ← QU_x (quai) + mặt đế; giày: BTP_x (Lê Bảo Toàn trọn công đoạn) ← đế D001 + QU_x ----
function tpChuoi(ma){ const im=itemMap(); const con=(m,nh)=>{ const b=state.bom.find(x=>x.maTP===m && im[x.maNVL] && NB(im[x.maNVL].nhom)===nh); return b?b.maNVL:''; };
  const btp=con(ma,N_BTP); const dan=btp?con(btp,N_DAN):''; const qu=con(dan||btp,N_QU); return {tp:ma, btp, dan, qu}; }
const tpLaGiay = it => !!it && (it.nhom===G_TPG || /^TP_G/.test(it.ma||''));
function tpTenCD(ten, loai, giay){ const t=String(ten||'').trim(); const lo=t ? t.charAt(0).toLowerCase()+t.slice(1) : '';
  return loai==='qu' ? 'Quai '+lo : loai==='dan' ? t+' (đã dán)' : giay ? t+' (giày hoàn chỉnh – Lê Bảo Toàn)' : t+' (đã may)'; }
function tpCongDoanDialog(ma){ const im=itemMap(); const it=im[ma]; if (!it || !isFinal(it)) return; const sx=ma.replace(/^TP_/,'');
  const coBom=m=>state.bom.some(b=>b.maTP===m); const mau0=state.items.filter(i=>isFinal(i) && i.ma!==ma && tpChuoi(i.ma).btp).sort((a,b)=>a.ma.localeCompare(b.ma));
  let giay=tpLaGiay(it); const cur=tpChuoi(ma);
  const rowsOf = g => { const L=[{k:'K5', ma, ten:it.ten, nhom:it.nhom, co:true}, {k:g?'K3–4':'K4', ma:cur.btp||('BTP_'+sx), ten:tpTenCD(it.ten,'btp',g), nhom:N_BTP}];
    if (!g) L.push({k:'K3', ma:cur.dan||('DAN_'+sx), ten:tpTenCD(it.ten,'dan',g), nhom:N_DAN});
    L.push({k:'K2', ma:cur.qu||('QU_'+sx), ten:tpTenCD(it.ten,'qu',g), nhom:N_QU});
    L.forEach(x=>{ if (im[x.ma]) { x.co=true; x.ten=im[x.ma].ten; } }); return L; };
  const draw=()=>{ const L=rowsOf(giay); const mau=mau0.filter(i=>tpLaGiay(i)===giay);
    modal(`<div class="tcm-h"><h3>⛓ Mã các công đoạn – ${esc(ma)} · ${esc(it.ten||'')}</h3><button class="tcm-x" id="cdX" title="Đóng">${IC.x}</button></div>
    <div class="bar" style="margin:6px 0"><label><input type="radio" name="cdLoai" value="dep" ${giay?'':'checked'}> Dép: dán (khâu 3) + may (khâu 4) – HKD riêng</label> <label style="margin-left:14px"><input type="radio" name="cdLoai" value="giay" ${giay?'checked':''}> Giày: Lê Bảo Toàn làm trọn (khâu 3–4)</label></div>
    <div class="tw" style="max-height:none"><table><thead><tr><th>Khâu</th><th>Mã</th><th>Tên hàng</th><th>Nhóm</th><th>Kho</th><th></th></tr></thead><tbody>${L.map((x,i)=>`<tr><td>${x.k}</td><td><b>${esc(x.ma)}</b></td><td>${x.co?esc(x.ten):`<input class="ci" data-cdt="${i}" value="${esc(x.ten)}" style="width:340px">`}</td><td>${esc(x.nhom)}</td><td>${esc(im[x.ma]?im[x.ma].kho:(KHO_NHOM[x.nhom]||''))}</td><td class="small ${x.co?'mut':''}" style="${x.co?'':'color:#047857;font-weight:600'}">${x.co?(coBom(x.ma)?'đã có – có định mức':'đã có'):'tạo mới'}</td></tr>`).join('')}</tbody></table></div>
    <div class="ed" style="margin-top:10px"><label><b>Định mức làm giống mẫu</b> <span class="small mut">(sao định mức + đơn giá gia công từng công đoạn của mẫu, sau đó sửa vải / đế khác ở màn hình Định mức)</span></label>
      <select class="ci" id="cdMau"><option value="">– Không dùng mẫu: chỉ tạo khung nối các công đoạn –</option>${mau.map(i=>`<option value="${esc(i.ma)}">${esc(i.ma)} · ${esc(i.ten||'')}</option>`).join('')}</select></div>
    <div class="small mut" style="margin-top:8px">Mã đã có giữ nguyên; định mức chỉ tạo cho mã chưa có định mức.</div>
    <div class="frm-f"><button class="btn" id="cdC">Để sau</button><button class="btn p" id="cdOK">✔ Tạo mã & định mức</button></div>`);
    $('#modal .in').classList.add('frm-in');
    $('#modal').querySelectorAll('[name=cdLoai]').forEach(x=>x.onchange=()=>{ giay = x.value==='giay'; draw(); });
    $('#cdX').onclick=$('#cdC').onclick=()=>closeModal();
    $('#cdOK').onclick=()=>{ $('#modal').querySelectorAll('[data-cdt]').forEach(x=>{ L[+x.dataset.cdt].ten=x.value.trim()||L[+x.dataset.cdt].ten; });
      const r=tpTaoCongDoan(ma, L, $('#cdMau').value, giay); closeModal(); calcCache=null; changed(); render();
      toast(`Đã tạo ${r.ma} mã, ${r.bom} dòng định mức${r.gc?`, ${r.gc} đơn giá gia công`:''}${r.mau?` (giống ${r.mau})`:' (khung – bổ sung NVL ở Định mức)'}`, 7000); }; };
  draw(); }
function tpTaoCongDoan(ma, L, mau, giay){ const out={ma:0, bom:0, gc:0, mau:mau||''}; const im=itemMap();
  L.forEach(x=>{ if (im[x.ma]) return; const it={_id:uid()}; F.items.forEach(f=>it[f]=''); Object.assign(it, {ma:x.ma, ten:x.ten, nhom:x.nhom, dvt:'Đôi', kho:KHO_NHOM[x.nhom]||''}); state.items.push(it); im[x.ma]=it; out.ma++; });
  const tp=ma, btp=L[1].ma, dan=giay?'':(L.find(x=>x.nhom===N_DAN)||{}).ma, qu=L.find(x=>x.nhom===N_QU).ma;
  const add=(maTP, maNVL, sl, gc)=>{ const b={_id:uid()}; F.bom.forEach(f=>b[f]=''); Object.assign(b, {loai:'DM', maTP, maNVL, slTP:1, slNVL:r3(sl), ghiChu:gc||''}); state.bom.push(b); out.bom++; };
  const coBom=m=>state.bom.some(b=>b.maTP===m);
  if (mau) { const t=tpChuoi(mau); const map={[t.tp]:tp, [t.btp]:btp}; if (t.dan && dan) map[t.dan]=dan; if (t.qu) map[t.qu]=qu;
    Object.entries(map).forEach(([src,dst])=>{ if (!src || coBom(dst)) return; state.bom.filter(b=>b.maTP===src).map(b=>Object.assign({}, b)).forEach(b=>{ const nb=Object.assign({}, b, {_id:uid(), maTP:dst, maNVL:map[b.maNVL]||b.maNVL, ghiChu:('Sao từ '+src+(b.ghiChu?' · '+b.ghiChu:'')).slice(0,200)}); state.bom.push(nb); out.bom++; }); });
    // mẫu dép nhưng làm giày (hoặc ngược lại) → nối lại cho đúng chuỗi
    if (!coBom(btp)) add(btp, dan||qu, 1, 'Khung'); 
    state.gcp.filter(g=>map[g.ma] && g.ma!==t.tp && !state.gcp.some(h=>h.ma===map[g.ma] && h.khau===g.khau)).map(g=>Object.assign({}, g)).forEach(g=>{ state.gcp.push(Object.assign(g, {_id:uid(), ma:map[g.ma], ghiChu:('Sao từ '+g.ma+(g.ghiChu?' · '+g.ghiChu:'')).slice(0,200)})); out.gc++; });
  } else {
    if (!coBom(tp)) add(tp, btp, 1, 'Khung – thêm NVL hoàn thiện (túi, tem, pho…)');
    if (!coBom(btp)) add(btp, giay ? qu : dan, 1, giay ? 'Khung – thêm đế (D001…)' : 'Dép đã dán → may đế');
    if (!giay && dan && !coBom(dan)) add(dan, qu, 1, 'Khung – thêm mặt đế trên/dưới + keo dán');
    if (!coBom(qu)) { /* quai: chưa biết vải – để trống, cảnh báo "chưa có định mức" */ }
  }
  btpTuDan.k=null; return out; }

/* Thêm thành phẩm theo thông tin chuẩn của Việt Phước: Mã · Tên · Mã đế · Vải · Định mức/m · Công may quai · Công may đế · Công dán đế
   → tự tạo QU_ / DAN_ / BTP_ + định mức các khâu + đơn giá gia công HKD (may quai, dán đế, may đế; giày: trọn công đoạn) */
let tpForm=null;
const KHAU_MAYQ='May quai';
const tpSo = v => { const t=String(v==null?'':v).replace(/\s/g,''); if (!t) return ''; if (t.includes(',')) return vnNum(t); if (/^0\.\d+$/.test(t) || (/^\d*\.\d+$/.test(t) && !/^\d{1,3}(\.\d{3})+$/.test(t))) return parseFloat(t); return vnNum(t); };   // 0.3 / 0,3 → 0,3 ; 13.000 → 13000
const TP_PL0G=[['MLE',0.1]];   // giày: lót mouse lá EVA 2 cái/đôi (1 kg = 20 cái)
const TP_PL0=[['TUI_PP',1],['TEM_1226',2]];   // pho PHTA_600S chỉ dùng cho giày nam, giày nam may tay – lấy theo mã tương tự   // định mức theo đơn vị chính (cái; pho theo tấm = 2 miếng)   // định mức theo đơn vị chính (cái / miếng)   // pho: dùng miếng đã cắt (chuẩn bị NVL) nếu có mã
const r3 = v => { const x=round(num(v),3); return x>0 ? x : round(num(v),6); };   // định mức / đôi: làm tròn 3 số thập phân
const tpKeoDM = (ds, giay) => giay ? round(1/18,3) : ds.some(m=>/^DZ0(40|51)$/.test(m)) ? round(16/550,3) : round(1/22,3);   // giày: 1 kg ~18 đôi   // tính theo kg: 1 kg ~22 đôi; đế Zin 040/051 ~550 đôi/thùng 16 kg (~34 đôi/kg)
const khongDau = t => String(t||'').normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/đ/g,'d').replace(/Đ/g,'D').toLowerCase().trim();
/* "DP03 + DD03" hoặc "D03" (đế hoàn thiện → lấy mặt đế trên / dưới theo định mức đế) */
function tpDe(txt, giay){ const im=itemMap(); const out={ds:[], loi:''}; const tk=String(txt||'').split(/[+;,/&]|\s+và\s+|\s+/).map(x=>x.trim()).filter(Boolean);
  tk.forEach(t=>{ const it=im[t] || im[t.toUpperCase()]; if (!it) { out.loi=out.loi||`mã đế ${t} chưa có trong danh mục`; return; } const n=NB(it.nhom);
    if (n===N_MD) out.ds.push(it.ma); else if (n===N_DE) { const L=state.bom.filter(b=>b.maTP===it.ma && im[b.maNVL] && NB(im[b.maNVL].nhom)===N_MD).map(b=>b.maNVL); if (L.length) out.ds.push(...L); else out.loi=out.loi||`đế ${it.ma} chưa có định mức mặt đế`; }
    else out.loi=out.loi||`${it.ma} không phải mặt đế (nhóm BTP: Mặt đế)`; });
  out.ds=[...new Set(out.ds)]; if (!out.ds.length && !out.loi) out.loi='chưa nhập mã đế'; return out; }
/* Vải / da: theo mã, hoặc theo tên (vd "Da Bò" → DABO) */
function tpVai(txt){ const im=itemMap(); const t=String(txt||'').trim(); if (!t) return ''; if (im[t]) return t; if (im[t.toUpperCase()]) return t.toUpperCase();
  const k=khongDau(t); const L=state.items.filter(i=>!isFinal(i) && !isProd(i) && (khongDau(i.ten).startsWith(k) || khongDau(i.ma)===k)); if (!L.length) return '';
  L.sort((a,b)=>((NB(a.nhom)===N_VAI && a.nhom!==G_TT)?0:1)-((NB(b.nhom)===N_VAI && b.nhom!==G_TT)?0:1) || a.ten.length-b.ten.length); return L[0].ma; }
/* Ghép dữ liệu 1 thành phẩm → cấu trúc tạo mã */
/* Thành phẩm có sẵn giống nhất (cùng mặt đế > cùng vải > mã gần nhau) – lấy phần định mức không nhập: keo dán, NVL hoàn thiện (mác, khóa, túi, tem, pho…), vật tư phụ khâu dán / may */
function tpMauTuongTu(ma, deDs, vai, giay){ const im=itemMap(); const sx=String(ma||'').replace(/^TP_/,'').toUpperCase(); let best='', bs=-1;
  state.items.forEach(i=>{ if (!isFinal(i) || i.ma===ma || tpLaGiay(i)!==giay) return; const t=tpChuoi(i.ma); if (!t.btp) return;
    const deM=state.bom.filter(b=>b.maTP===(t.dan||t.btp) && im[b.maNVL] && NB(im[b.maNVL].nhom)===N_MD).map(b=>b.maNVL); const vM=(state.bom.find(b=>b.maTP===t.qu)||{}).maNVL;
    const s2=i.ma.replace(/^TP_/,'').toUpperCase(); let p=0; while (p<s2.length && p<sx.length && s2[p]===sx[p]) p++;
    const sc = deM.filter(m=>deDs.includes(m)).length*100 + (vai && vM===vai ? 50 : 0) + p;
    if (sc>bs) { bs=sc; best=i.ma; } }); return best; }
function tpDungF(x){ const giay=!!x.giay, ma=String(x.ma||'').trim(), sx=ma.replace(/^TP_/,''); const de=tpDe(x.de, giay); const vai=tpVai(x.vai);
  const ref = x.mau || tpMauTuongTu(ma, de.ds, vai, giay); const rt=ref?tpChuoi(ref):{}; const imR=itemMap(); const boR=new Set([rt.btp,rt.dan,rt.qu].filter(Boolean));
  const lnR=m=>m?state.bom.filter(b=>b.maTP===m && !boR.has(b.maNVL)).map(b=>({ma:b.maNVL, sl:round(num(b.slNVL)/(num(b.slTP)||1),9)})):[];
  const laDe=m=>[N_MD,N_DE].includes(NB((imR[m]||{}).nhom));
  const refPl=lnR(rt.tp), refKeo=(lnR(rt.dan||rt.btp).find(r=>r.ma==='KEDA_DE')||{}).sl, refDeDs=lnR(rt.dan||rt.btp).filter(r=>laDe(r.ma)).map(r=>r.ma);
  const phu3=lnR(rt.dan||(giay?rt.btp:'')).filter(r=>!laDe(r.ma) && r.ma!=='KEDA_DE'), phu4=giay?[]:lnR(rt.btp), phu2=lnR(rt.qu).slice(1);
  const L=[{k:'K5', ma, ten:x.ten, nhom:x.nhom||(giay?G_TPG:G_TPD)}, {k:giay?'K3–4':'K4', ma:'BTP_'+sx, ten:tpTenCD(x.ten,'btp',giay), nhom:N_BTP}];
  if (!giay) L.push({k:'K3', ma:'DAN_'+sx, ten:tpTenCD(x.ten,'dan',giay), nhom:N_DAN}); L.push({k:'K2', ma:'QU_'+sx, ten:tpTenCD(x.ten,'qu',giay), nhom:N_QU});
  (x.tenCD||[]).forEach(y=>{ const z=L.find(w=>w.k===y.k); if (z && y.ten) z.ten=y.ten; });
  const btp=L[1].ma, dan=giay?'':L[2].ma, qu=L[L.length-1].ma; const keo = !(x.keo===''||x.keo==null) ? num(x.keo) : (refKeo && refDeDs.some(m=>de.ds.includes(m)) ? refKeo : tpKeoDM(de.ds, giay));
  const S={K2: [vai ? {ma:vai, sl:x.dmVai} : {ma:String(x.vai||''), sl:x.dmVai}, ...phu2], K3:[], K4:phu4, K34:[], K5:(x.plSua ? x.pl : (refPl.length ? refPl : [...TP_PL0, ...(giay?TP_PL0G:[])].filter(([m])=>itemMap()[m] && !(m==='PHTA_600S' && itemMap()['SC_PHTA_600S'])).map(([ma,sl])=>({ma,sl}))))};
  const deL=[...de.ds.map(m=>({ma:m, sl:1})), ...(num(keo)>0 && itemMap()['KEDA_DE'] ? [{ma:'KEDA_DE', sl:keo}] : []), ...(!giay && num(keo)>0 && itemMap()['CXL'] && !phu3.some(r=>r.ma==='CXL') ? [{ma:'CXL', sl:0.008}] : []), ...phu3]; if (giay) S.K34=deL; else S.K3=deL;
  const ap=x.ap||'Áp dụng';
  return {ma, giay, L, S, btp, dan, qu, deLoi:de.loi, vaiMa:vai, ref, keo, gc:{mayq:{dg:x.mayq,ap}, dan:{dg:x.dan,ap}, may:{dg:x.may,ap}, giay:{dg:x.cgiay,ap,hkd:x.hkdGiay||'HKD Lê Bảo Toàn'}}}; }
/* Tạo mã + định mức + đơn giá gia công */
function tpTaoTuForm(ma, f){ const out={ma:0, bom:0, gc:0}; const im=itemMap();
  f.L.forEach(x=>{ if (im[x.ma]) return; const it={_id:uid()}; F.items.forEach(k=>it[k]=''); Object.assign(it, {ma:x.ma, ten:x.ten, nhom:x.nhom, dvt:'Đôi', kho:KHO_NHOM[x.nhom]||khoNhom(x.nhom)||'', ghiChu:NB(x.nhom)===N_QU?GC_SC_QU:''}); state.items.push(it); im[x.ma]=it; out.ma++; });
  const coBom=m=>state.bom.some(b=>b.maTP===m); const add=(maTP, maNVL, sl, gc)=>{ const b={_id:uid()}; F.bom.forEach(k=>b[k]=''); Object.assign(b, {loai:'DM', maTP, maNVL, slTP:1, slNVL:r3(sl), ghiChu:gc||''}); state.bom.push(b); out.bom++; };
  const nap=(maTP, auto, L)=>{ if (coBom(maTP)) return; if (auto) add(maTP, auto, 1, ''); L.filter(x=>x.ma && num(x.sl)>0).forEach(x=>add(maTP, x.ma, num(x.sl), '')); };
  nap(ma, f.btp, f.S.K5); nap(f.qu, '', f.S.K2);
  if (f.giay) nap(f.btp, f.qu, f.S.K34); else { nap(f.dan, f.qu, f.S.K3); nap(f.btp, f.dan, f.S.K4); }
  const gcp=(khau, m, g, hkd)=>{ if (!(num(g.dg)>0) || state.gcp.some(x=>x.ma===m && x.khau===khau)) return; state.gcp.push({_id:uid(), khau, ma:m, hkd:hkd||'', donGia:num(g.dg), tuNgay:'', denNgay:'', apDung:g.ap||'Áp dụng', ghiChu:'Nhập khi thêm '+ma}); out.gc++; };
  gcp(KHAU_MAYQ, f.qu, f.gc.mayq);
  if (f.giay) gcp(KHAU_GIAY, f.btp, f.gc.giay, f.gc.giay.hkd); else { gcp('Dán đế + quai', f.dan, f.gc.dan); gcp('May đế', f.btp, f.gc.may); }
  btpTuDan.k=null; return out; }
/* Đế hoàn thiện (đế bán): định mức = mặt đế trên + mặt đế dưới; KHÔNG qua khâu dán (giao khách bộ mặt trên + mặt dưới) */
function deKiemTra(f){ const im=itemMap(); if (!f.ma) return 'chưa có mã đế'; const L=f.S.K3.filter(r=>r.ma);
  if (!L.some(r=>im[r.ma] && MD_LOAI.includes(im[r.ma].nhom))) return 'nhập đế nguyên khối hoặc mặt đế trên / dưới';
  const sai=L.find(r=>!im[r.ma]); if (sai) return `mã ${sai.ma} chưa có trong danh mục`; const thieu=L.find(r=>!(num(r.sl)>0)); if (thieu) return `chưa có định mức cho ${thieu.ma}`; return ''; }
function deLuu(ma, f){ const truoc=state.bom.filter(b=>b.maTP===ma).length; state.bom=state.bom.filter(b=>b.maTP!==ma); let bom=0;
  { const imD=itemMap(); const laMD=m=>{ const it=imD[m]; return !!it && [N_MD, ...MD_LOAI].includes(it.nhom); };   /* đế bán: chỉ lưu mặt đế trên / dưới, không lưu keo dán, chất xử lý */
  f.S.K3.filter(r=>r.ma && num(r.sl)>0 && laMD(r.ma)).forEach(r=>{ const b={_id:uid()}; F.bom.forEach(k=>b[k]=''); Object.assign(b, {loai:'DM', maTP:ma, maNVL:r.ma, slTP:1, slNVL:r3(r.sl), ghiChu:''}); state.bom.push(b); bom++; }); }
  let gc=0; const dg=num((f.gc.dan||{}).dg); if (dg>0) { const L=state.gcp.filter(x=>x.ma===ma && x.khau==='Dán đế + quai'); const x=L[L.length-1]; if (x) { if (num(x.donGia)!==dg || x.apDung!=='Áp dụng') { x.donGia=dg; x.apDung='Áp dụng'; gc++; } } else { state.gcp.push({_id:uid(), khau:'Dán đế + quai', ma, hkd:'', donGia:dg, tuNgay:'', denNgay:'', apDung:'Áp dụng', ghiChu:'Nhập khi '+(f.sua?'sửa':'thêm')+' '+ma}); gc++; } }
  calcCache=null; return {bom, bomCu:truoc, gc}; }
/* Sửa thành phẩm có sẵn: ghi lại định mức từng công đoạn + đơn giá gia công + tên mã công đoạn */
function tpCapNhat(ma, f){ const ds=[ma, f.qu, f.dan, f.btp].filter(Boolean); const truoc=state.bom.filter(b=>ds.includes(b.maTP)).length;
  state.bom=state.bom.filter(b=>!ds.includes(b.maTP)); const im=itemMap(); f.L.forEach(x=>{ const it=im[x.ma]; if (it && x.ten && it.ma!==ma) it.ten=x.ten; });
  const out=tpTaoTuForm(ma, f); let gcSua=0;
  const capGia=(khau, m, g, hkd)=>{ if (!m) return; const L=state.gcp.filter(x=>x.ma===m && x.khau===khau); const x=L[L.length-1]; if (!x) return; if (!(num(g.dg)>0)) { if (num(x.donGia)>0) { x.donGia=0; gcSua++; } return; }   /* để trống công = sản phẩm không có công khâu này */ if (num(x.donGia)!==num(g.dg) || (hkd!=null && hkd!==x.hkd && khau===KHAU_GIAY)) { x.donGia=num(g.dg); if (khau===KHAU_GIAY && hkd!=null) x.hkd=hkd; gcSua++; } };
  capGia(KHAU_MAYQ, f.qu, f.gc.mayq); if (f.giay) capGia(KHAU_GIAY, f.btp, f.gc.giay, f.gc.giay.hkd); else { capGia('Dán đế + quai', f.dan, f.gc.dan); capGia('May đế', f.btp, f.gc.may); }
  btpTuDan.k=null; calcCache=null; return {bomCu:truoc, bom:out.bom, gcMoi:out.gc, gcSua, maMoi:out.ma}; }
/* Điền sẵn theo mẫu: đọc ngược từ định mức + đơn giá của 1 thành phẩm có sẵn */
function tpDocMau(mau){ const t=tpChuoi(mau); const im=itemMap(); const gc=(m,k)=>{ const g=m && state.gcp.find(x=>x.ma===m && x.khau===k); return g?num(g.donGia):''; };
  const bo=new Set([t.btp,t.dan,t.qu].filter(Boolean)); const ln=m=>m?state.bom.filter(b=>b.maTP===m && !bo.has(b.maNVL)):[];
  const deL=ln(t.dan||t.btp).filter(b=>im[b.maNVL] && [N_MD,N_DE].includes(NB(im[b.maNVL].nhom))).map(b=>b.maNVL); const keo=ln(t.dan).find(b=>b.maNVL==='KEDA_DE'); const v=ln(t.qu)[0];
  return {de:deL.join(' + '), vai:v?v.maNVL:'', dmVai:v?round(num(v.slNVL)/(num(v.slTP)||1),9):'', keo:keo?round(num(keo.slNVL),9):'', pl:ln(t.tp).map(b=>({ma:b.maNVL, sl:round(num(b.slNVL)/(num(b.slTP)||1),9)})),
    mayq:gc(t.qu,KHAU_MAYQ), dan:gc(t.dan,'Dán đế + quai'), may:gc(t.btp,'May đế'), cgiay:gc(t.btp,KHAU_GIAY)}; }
/* Hộp Thêm mã hàng – chọn nhóm Thành phẩm dép / giày: chia theo từng công đoạn, mỗi công đoạn có mã hàng của công đoạn đó + NVL & định mức (SL/đôi) + đơn giá gia công.
   Bạn nhập: mặt đế, vải + định mức, công từng khâu. Phần còn lại (keo dán, NVL hoàn thiện) tự lấy giống thành phẩm tương tự – sửa được. */
// Công đoạn của nhóm hàng (Nhóm hàng → cột Công đoạn): NVL các nhóm gắn khâu 3 / 5 hiện sẵn trong hộp Thêm thành phẩm
const nvlCuaKhau = k => state.items.filter(i=>cdNhom(i.nhom)===k).sort((a,b)=>a.ma.localeCompare(b.ma));
// Form danh mục: hàng do Cty sản xuất (dép, giày, quai, mặt đế, BTP…) luôn tính theo đôi – ẩn đơn vị quy đổi / quy đổi / kho chuẩn bị NVL
const laSPDoi = nh => { const b=NB(nh); return PROD_NHOM.includes(b) && b!==N_KEO && b!==N_SC; };
function itemFormDV(inn){ const box=k=>{ let e=inn.querySelector(`.ed[data-k="${k}"]`); while (e && e.parentElement && !e.parentElement.classList.contains('frm-g')) e=e.parentElement; return e; };
  const iNhom=inn.querySelector('.ed[data-k="nhom"] .ci'), iDvt=inn.querySelector('.ed[data-k="dvt"] .ci'); if (!iNhom) return;
  const ap=()=>{ const nh=iNhom.value, sp=PROD_NHOM.includes(NB(nh)); ['dvtDM','quyDoi'].forEach(k=>{ const b=box(k); if (b) b.style.display=sp?'none':''; });
    if (laSPDoi(nh) && iDvt && !iDvt.disabled && iDvt.value!=='Đôi') { iDvt.value='Đôi'; iDvt.dispatchEvent(new Event('input',{bubbles:true})); iDvt.dispatchEvent(new Event('change',{bubbles:true})); } };
  iNhom.addEventListener('change', ap); ap(); }
function tpFormHook(inn, sua){ const q=k=>inn.querySelector(`.ed[data-k="${k}"] .ci`); const iMa=q('ma'), iTen=q('ten'), iNhom=q('nhom'), iDvt=q('dvt'), iKho=q('kho'); if (!iMa || !iNhom) return;
  let khoTu=true; if (iKho) iKho.addEventListener('input', ()=>{ khoTu=!iKho.value; });
  const khoTheoNhom=()=>{ if (iKho && (khoTu || !iKho.value)) { const k=khoNhom(iNhom.value)||''; if (k) { iKho.value=k; khoTu=true; iKho.dispatchEvent(new Event('change')); } } }; iNhom.addEventListener('change', khoTheoNhom); khoTheoNhom();
  const box=document.createElement('div'); box.id='tpPrev'; box.style.cssText='grid-column:1/-1;margin-top:6px'; if (inn.closest('#modal') && document.querySelector('#frmE')) box.classList.add('ro'); inn.querySelector('.frm-g').insertAdjacentElement('afterend', box);
  const im=itemMap(); const ap0='Áp dụng';
  const v={giay:null, mau:'', K2:[], K3:[], deT:'', deD:'', K4:[], K5:null, K5x:null, c3:{}, c5:{}, keo:'', ten:{}, gc:{mayq:'', dan:'', may:'', giay:'', hkd:'HKD Lê Bảo Toàn', ap:ap0}};
  const laDe=m=>[N_MD,N_DE].includes(NB((im[m]||{}).nhom));
  if (sua && NB((im[sua]||{}).nhom)===N_DE) { const L3=state.bom.filter(b=>b.maTP===sua).map(b=>({ma:b.maNVL, sl:round(num(b.slNVL)/(num(b.slTP)||1),12)})); const s3=new Set(nvlCuaKhau('K3').map(i=>i.ma));
    v.sua=sua; v.deT=(L3.find(r=>im[r.ma] && [G_MDT,G_DNK].includes(im[r.ma].nhom))||{}).ma||''; v.deD=(L3.find(r=>im[r.ma] && im[r.ma].nhom===G_MDD)||{}).ma||'';
    v.K3=L3.filter(r=>r.ma!==v.deT && r.ma!==v.deD && !s3.has(r.ma)); const k=L3.find(r=>r.ma==='KEDA_DE'); v.keo=k?k.sl:''; const g=state.gcp.filter(x=>x.ma===sua && x.khau==='Dán đế + quai').pop(); v.gc.dan=g&&num(g.donGia)?num(g.donGia):''; sua=null; }
  if (sua) { const t=tpChuoi(sua); const bo=new Set([t.btp,t.dan,t.qu].filter(Boolean)); const ln=m=>m?state.bom.filter(b=>b.maTP===m && !bo.has(b.maNVL)).map(b=>({ma:b.maNVL, sl:round(num(b.slNVL)/(num(b.slTP)||1),12)})):[];
    const gc=(m,k)=>{ const g=m && state.gcp.filter(x=>x.ma===m && x.khau===k).pop(); return g?num(g.donGia):''; };
    v.sua=sua; v.mau=sua; v.giay = !t.dan && !!t.btp ? true : (iNhom.value===G_TPG); v.C={qu:t.qu, dan:t.dan, btp:t.btp};
    v.K2=ln(t.qu); const L3=ln(v.giay?t.btp:t.dan); const s3=new Set(nvlCuaKhau('K3').map(i=>i.ma));
    v.deT=(L3.find(r=>im[r.ma] && ([G_MDT,G_DNK].includes(im[r.ma].nhom) || NB(im[r.ma].nhom)===N_DE))||{}).ma||''; v.deD=(L3.find(r=>im[r.ma] && im[r.ma].nhom===G_MDD)||{}).ma||'';
    const dr=L3.filter(r=>laDe(r.ma) && r.ma!==v.deT && r.ma!==v.deD); if (!v.deD && dr.length) v.deD=dr[0].ma;
    v.K3=L3.filter(r=>r.ma!==v.deT && r.ma!==v.deD && !s3.has(r.ma)); const k=L3.find(r=>r.ma==='KEDA_DE'); v.keo=k?k.sl:''; v.K4=v.giay?[]:ln(t.btp);
    v.gc.mayq=gc(t.qu,KHAU_MAYQ); v.gc.dan=gc(t.dan,'Dán đế + quai'); v.gc.may=gc(t.btp,'May đế'); v.gc.giay=gc(t.btp,KHAU_GIAY); { const g=t.btp && state.gcp.filter(x=>x.ma===t.btp && x.khau===KHAU_GIAY).pop(); if (g && g.hkd) v.gc.hkd=g.hkd; } }
  const dlAll=`<datalist id="tpDLa">${state.items.filter(i=>!isFinal(i)).map(i=>`<option value="${esc(i.ma)}">${esc((i.ten||'').slice(0,60))} · ${esc(i.nhom||'')}</option>`).join('')}</datalist><datalist id="tpHk">${hkdList().map(h=>`<option value="${esc(h)}">`).join('')}</datalist>`;
  const napMau=(mau, giay)=>{ const t=tpChuoi(mau); const bo=new Set([t.btp,t.dan,t.qu].filter(Boolean)); const ln=m=>m?state.bom.filter(b=>b.maTP===m && !bo.has(b.maNVL)).map(b=>({ma:b.maNVL, sl:round(num(b.slNVL)/(num(b.slTP)||1),9)})):[];
    const gc=(m,k)=>{ const g=m && state.gcp.find(x=>x.ma===m && x.khau===k); return g?num(g.donGia):''; };
    v.K2=ln(t.qu); const L3=ln(giay?t.btp:t.dan); v.K3=L3.filter(r=>r.ma!=='KEDA_DE'); const k=L3.find(r=>r.ma==='KEDA_DE'); v.keo=k?k.sl:''; v.K4=giay?[]:ln(t.btp); v.K5=ln(t.tp);
    v.gc.mayq=gc(t.qu,'May quai'); v.gc.dan=gc(t.dan,'Dán đế + quai'); v.gc.may=gc(t.btp,'May đế'); v.gc.giay=gc(t.btp,KHAU_GIAY); };
  const draw=()=>{ const nh=iNhom.value, ma=iMa.value.trim(), ten=iTen?iTen.value.trim():''; const laDeHT = NB(nh)===N_DE; if (MD_LOAI.includes(nh)) { if (iDvt && !iDvt.value.trim()) iDvt.value='Đôi'; return mdFormVe(box, v, nh, ma, sua, draw); } if (!isFinal({nhom:nh}) && !laDeHT) { box.innerHTML=''; tpForm=null; return; }
    if (iDvt && !iDvt.value.trim()) iDvt.value='Đôi';
    const giay = laDeHT ? false : v.giay!=null ? v.giay : (nh===G_TPG || /^TP_G/.test(ma)); const sx=ma.replace(/^TP_/,'') || '…';
    const C = v.C ? {qu:v.C.qu||'QU_'+sx, dan:giay?'':(v.C.dan||'DAN_'+sx), btp:v.C.btp||'BTP_'+sx} : {qu:'QU_'+sx, dan:giay?'':'DAN_'+sx, btp:'BTP_'+sx}; const tenCD=(k,loai)=>v.ten[k]!=null ? v.ten[k] : (im[C[k]] ? im[C[k]].ten : tpTenCD(ten||'…', loai, giay));
    const deDs=[v.deT, v.deD].filter(Boolean), vai=(v.K2.find(r=>r.ma)||{}).ma||'';
    const ref = v.mau || tpMauTuongTu(ma, deDs, vai, giay); const rt=ref?tpChuoi(ref):{}; const boR=new Set([rt.btp,rt.dan,rt.qu].filter(Boolean));
    const lnR=m=>m?state.bom.filter(b=>b.maTP===m && !boR.has(b.maNVL)).map(b=>({ma:b.maNVL, sl:round(num(b.slNVL)/(num(b.slTP)||1),9)})):[];
    const K5 = v.K5 || (ref ? lnR(rt.tp) : [...TP_PL0, ...(giay?TP_PL0G:[])].filter(([m])=>im[m] && !(m==='PHTA_600S' && im['SC_PHTA_600S'])).map(([ma,sl])=>({ma,sl})));
    const keoRef=(lnR(rt.dan||rt.btp).find(r=>r.ma==='KEDA_DE')||{}).sl; const keoAuto = (keoRef && lnR(rt.dan||rt.btp).some(r=>deDs.includes(r.ma))) ? keoRef : tpKeoDM(deDs, giay); const keo = v.keo===''||v.keo==null ? keoAuto : num(v.keo);
    const G3=nvlCuaKhau('K3'), G5=nvlCuaKhau('K5'), s3=new Set(G3.map(i=>i.ma)), s5=new Set(G5.map(i=>i.ma)); const ref3 = laDeHT && v.sua ? state.bom.filter(b=>b.maTP===v.sua).map(b=>({ma:b.maNVL, sl:round(num(b.slNVL)/(num(b.slTP)||1),12)})) : lnR(rt.dan||rt.btp);
    const L3g=G3.map(it=>{ const o=v.c3[it.ma]||{}; if (it.ma==='KEDA_DE') return {ma:it.ma, on:o.on!=null?o.on:true, sl:keo, it}; const rr=ref3.find(r=>r.ma===it.ma); const def=rr?rr.sl:(!v.sua && it.ma==='CXL' && !giay ? 0.008 : ''); return {ma:it.ma, on:o.on!=null?o.on:(def!==''), sl:o.sl!=null?o.sl:def, it}; });
    const L5g=G5.map(it=>{ const o=v.c5[it.ma]||{}; const rr=K5.find(r=>r.ma===it.ma); const def=rr?rr.sl:''; return {ma:it.ma, on:o.on!=null?o.on:!!rr, sl:o.sl!=null?o.sl:def, it}; });
    const K5x = v.K5x || K5.filter(r=>!s5.has(r.ma)); const K3x=v.K3.filter(r=>!s3.has(r.ma)); const deRows=deDs.map(m=>({ma:m, sl:1}));
    const deRow=(k,nhan,ma1,dl)=>`<tr><td style="width:170px"><input class="ci" list="${dl}" data-tde="${k}" value="${esc(ma1)}" placeholder="${nhan}…" style="width:100%"></td><td class="small ${ma1&&!im[ma1]?'':'mut'}">${ma1?(im[ma1]?esc((im[ma1].ten||'').slice(0,55)):'<span style="color:#b91c1c">⚠ mã chưa có trong danh mục</span>'):''}</td><td class="small" style="text-align:center">${ma1?'Đôi':''}</td><td style="width:150px;text-align:right">${ma1?1:''}</td><td>${ma1?`<button class="btn s ib d" data-tdx="${k}" title="Xóa dòng" style="padding:2px 4px;min-width:0">${IC.del}</button>`:''}</td></tr>`;
    const dlDe=`<datalist id="tpDLt">${state.items.filter(i=>[G_MDT,G_DNK].includes(i.nhom) || NB(i.nhom)===N_DE).map(i=>`<option value="${esc(i.ma)}">${esc((i.ten||'').slice(0,50))}</option>`).join('')}</datalist><datalist id="tpDLd">${state.items.filter(i=>i.nhom===G_MDD).map(i=>`<option value="${esc(i.ma)}">${esc((i.ten||'').slice(0,50))}</option>`).join('')}</datalist>`;
    const deHtml=deRow('T','Mặt đế trên / đế nguyên khối',v.deT,'tpDLt')+deRow('D','Mặt đế dưới',v.deD,'tpDLd');
    const sel3=L3g.filter(r=>r.on).map(r=>({ma:r.ma, sl:r.sl})), sel5=L5g.filter(r=>r.on).map(r=>({ma:r.ma, sl:r.sl}));
    const ckRow=(K,r)=>{ const it=r.it, qd=it.khoSC&&qdOf(it); const inp = r.ma==='KEDA_DE' ? `<input class="ci n" data-tk="1" value="${String(r3(r.sl)).replace('.',',')}" style="width:100%;text-align:right">`
        : qd ? `<input class="ci n" data-cq="${K}|${esc(r.ma)}" value="${r.sl===''||r.sl==null?'':String(round(num(r.sl)/qdOf(it),3)).replace('.',',')}" style="width:100%;text-align:right">`
        : `<input class="ci n" data-cs="${K}|${esc(r.ma)}" value="${r.sl===''||r.sl==null?'':String(r3(r.sl)).replace('.',',')}" style="width:100%;text-align:right">`;
      const auto = r.ma==='KEDA_DE' && (v.keo===''||v.keo==null) ? ` <i>– tự tính ${ref&&keoRef&&keo===keoRef?'theo '+esc(ref):(giay?'giày (1 kg ~18 đôi)':'theo đế (1 kg ~'+(keo<0.035?34:22)+' đôi)')}</i>` : '';
      return `<tr style="${r.on?'':'opacity:.5'}"><td style="width:170px"><label style="display:flex;gap:6px;align-items:center;cursor:pointer"><input type="checkbox" data-ck="${K}|${esc(r.ma)}" ${r.on?'checked':''}><b>${esc(r.ma)}</b></label></td><td class="small mut" title="${esc(it.ten||'')}">${esc(it.ten||'')}${qd&&r.on&&num(r.sl)?` <i>(= ${String(r3(r.sl)).replace('.',',')} ${esc(it.dvt||'')})</i>`:''}${auto}</td><td class="small" style="text-align:center">${esc(qd?it.dvtDM:(it.dvt||''))}</td><td style="width:150px">${r.on?inp:''}</td><td><button class="btn s ib d" data-ckx="${K}|${esc(r.ma)}" title="Xóa dòng – không dùng cho thành phẩm này" style="padding:2px 4px;min-width:0">${IC.del}</button></td></tr>`; };
    const nhomHd=(K,L)=>{ const an=L.filter(r=>((K==='K3'?v.c3:v.c5)[r.ma]||{}).an).length; return L.length?`<tr><td colspan="5" class="small" style="padding-top:6px;color:#4338ca"><b>NVL nhóm ${esc([...new Set(L.map(r=>r.it.nhom))].join(', '))}</b> – tích chọn mã dùng cho thành phẩm này${an?` · <a href="#" data-cka="${K}">↺ hiện lại ${an} mã đã xóa</a>`:''}</td></tr>`:`<tr><td colspan="5" class="small mut">Chưa có nhóm NVL nào gắn với khâu này (Nhóm hàng → cột Công đoạn).</td></tr>`; };
    const mauL=state.items.filter(i=>isFinal(i) && tpLaGiay(i)===giay && tpChuoi(i.ma).btp).sort((a,b)=>a.ma.localeCompare(b.ma));
    const row=(k,i,r)=>`<tr><td style="width:170px"><input class="ci" list="tpDLa" data-tl="${k}|${i}|ma" value="${esc(r.ma)}" style="width:100%"></td><td class="small ${im[r.ma]?'mut':''}">${r.ma?(im[r.ma]?esc(im[r.ma].ten||'')+(qdOf(im[r.ma])&&num(r.sl)?' <i>(= '+esc(im[r.ma].khoSC?String(r3(r.sl)).replace('.',',')+' '+im[r.ma].dvt:dmQD(im[r.ma], num(r.sl)))+')</i>':''):'<span style="color:#b91c1c">⚠ mã chưa có trong danh mục</span>'):''}</td><td class="small" style="text-align:center">${r.ma&&im[r.ma]?esc(im[r.ma].khoSC&&qdOf(im[r.ma])?im[r.ma].dvtDM:(im[r.ma].dvt||'')):''}</td><td style="width:150px">${im[r.ma]&&im[r.ma].khoSC&&qdOf(im[r.ma]) ? `<input class="ci n" data-tlq="${k}|${i}" value="${r.sl===''||r.sl==null?'':String(round(num(r.sl)/qdOf(im[r.ma]),3)).replace('.',',')}" style="width:100%;text-align:right">` : `<input class="ci n" data-tl="${k}|${i}|sl" value="${r.sl===''||r.sl==null?'':String(r3(r.sl)).replace('.',',')}" style="width:100%;text-align:right">`}</td><td style="width:30px"><button class="btn s ib d" data-tx="${k}|${i}" title="Xóa dòng" style="padding:2px 4px;min-width:0">${IC.del}</button></td></tr>`;
    const truoc=(m,k)=>`<tr><td><b>${esc(m)}</b></td><td class="small mut">${esc(((im[m]||{}).ten) || (k ? tenCD(k, k) : '') || 'mã công đoạn trước – tự nối')}</td><td class="small" style="text-align:center">Đôi</td><td style="text-align:right">1</td><td></td></tr>`;
    const gcI=(key, nhan, rq, extra)=>({lb:`<span class="small" style="white-space:nowrap">${nhan}${rq?'<span class="rq">*</span>':''}</span>`, inp:`<input class="ci n" data-tg="${key}" value="${v.gc[key]===''||v.gc[key]==null?'':fmtN(v.gc[key])}" style="width:100%;text-align:right">`, extra:extra||''});
    const sec=(so, tieu, k, ma1, nhom1, body, gc, addK)=>`<table class="tpT"><colgroup><col style="width:180px"><col><col style="width:70px"><col style="width:130px"><col style="width:40px"></colgroup>
      <thead><tr><th colspan="5" class="tpCap"><div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><span style="background:#4f46e5;color:#fff;border-radius:4px;padding:1px 7px;font-size:12px;font-weight:600">${so}</span><b>${tieu}</b><span class="small mut">Mã:</span><b>${esc(ma1)}</b>${k?(im[ma1] && !v.sua?`<span class="small mut">${esc(im[ma1].ten)} – đã có</span>`:`<input class="ci" data-tcd="${k}" value="${esc(tenCD(k, k==='qu'?'qu':k==='dan'?'dan':'btp'))}" style="flex:1;min-width:220px">`):`<span class="small mut">${esc(ten||'')}</span>`}<span class="small mut" style="margin-left:auto">${esc(nhom1)} · ${esc(KHO_NHOM[nhom1]||khoNhom(nhom1)||'')}</span></div></th></tr>
      <tr><th style="text-align:left">NVL / bán thành phẩm</th><th style="text-align:left">Tên</th><th>ĐVT</th><th style="text-align:right">Định mức/đôi</th><th></th></tr></thead><tbody>${body}</tbody>
      <tfoot><tr><td>${k===null?'':`<button class="btn s" data-ta="${addK||(k==='qu'?'K2':k==='dan'?'K3':k==='btp'?(giay?'K3':'K4'):k)}">+ Thêm NVL</button>`}</td><td colspan="2" style="text-align:right">${gc?`<span style="display:inline-flex;gap:6px;align-items:center;justify-content:flex-end">${gc.extra||''}${gc.lb}</span>`:''}</td><td>${gc?gc.inp:''}</td><td></td></tr></tfoot></table>`;
    const kRow=`<tr><td><b>KEDA_DE</b></td><td class="small mut">Keo dán đế + quai (Cty xuất) · ${esc((im['KEDA_DE']||{}).dvt||'thùng')} ${v.keo===''||v.keo==null?`<i>– tự tính ${ref&&keoRef&&keo===keoRef?'theo '+esc(ref):(giay?'giày (1 kg ~18 đôi)':'theo đế (1 kg ~'+(keo<0.035?34:22)+' đôi)')}</i>`:''}</td><td><input class="ci n" data-tk="1" value="${String(round(keo,9)).replace('.',',')}" style="width:100%;text-align:right"></td><td></td></tr>`;
    box.innerHTML=`${dlAll}${dlDe}<style>#tpPrev .ci{border:none!important;box-shadow:none!important;background:#f3f5fb;border-radius:4px}#tpPrev .ci:focus{outline:2px solid #a5b4fc;background:#fff}#tpPrev.ro input,#tpPrev.ro button,#tpPrev.ro select,#tpPrev.ro a{pointer-events:none}#tpPrev.ro .ci{background:transparent}#tpPrev.ro button{opacity:.45}#tpPrev table.tpT{width:100%;border-collapse:collapse;margin-top:10px;background:#fff;font-size:var(--fs-s);table-layout:fixed}#tpPrev table.tpT td,#tpPrev table.tpT th{border:1px solid #dfe5f1!important;padding:4px 6px;position:static}#tpPrev table.tpT th{background:#e9eefb!important;color:#334a7d!important;font-weight:600}#tpPrev table.tpT th.tpCap{background:#f5f7ff!important;color:inherit!important;font-weight:400;text-align:left;padding:6px 8px}#tpPrev table.tpT tfoot td{background:#fafbfe}#tpPrev table.tpT td .ci{width:100%}#tpPrev table.tpT td:last-child{text-align:center;padding:2px}#tpPrev table.tpT td{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#tpPrev table.tpT tfoot td,#tpPrev table.tpT th.tpCap{white-space:normal}</style><div style="border:1px solid #c7d2fe;background:#f5f7ff;border-radius:8px;padding:10px">
      <div style="display:flex;gap:14px;align-items:center;flex-wrap:wrap"><b>⛓ Mã & định mức theo công đoạn</b><label class="small"><input type="radio" name="tpL" value="dep" ${giay?'':'checked'} ${v.sua?'disabled':''}> Dép (dán + may riêng)</label><label class="small"><input type="radio" name="tpL" value="giay" ${giay?'checked':''} ${v.sua?'disabled':''}> Giày (trọn công đoạn)</label>
</div>
      ${sec('Khâu 2','Quai','qu',C.qu,N_QU, v.K2.map((r,i)=>row('K2',i,r)).join(''), giay ? '' : gcI('mayq','Công may quai',0))}
      ${giay ? sec('Khâu 3–4','Giày trọn công đoạn (dán + may)','btp',C.btp,N_BTP, truoc(C.qu,'qu')+deHtml+nhomHd('K3',L3g)+L3g.filter(r=>!(v.c3[r.ma]||{}).an).map(r=>ckRow('K3',r)).join('')+(K3x.length?`<tr><td colspan="5" class="small mut" style="padding-top:6px">NVL khác</td></tr>`:'')+K3x.map(r=>row('K3',v.K3.indexOf(r),r)).join(''), gcI('giay','Công giày trọn công đoạn',0,` <span class="small">Hộ</span> <input class="ci" list="tpHk" data-tgh="1" value="${esc(v.gc.hkd||'')}" style="width:170px">`))
             : sec('Khâu 3','Dán đế + quai','dan',C.dan,N_DAN, truoc(C.qu,'qu')+deHtml+nhomHd('K3',L3g)+L3g.filter(r=>!(v.c3[r.ma]||{}).an).map(r=>ckRow('K3',r)).join('')+(K3x.length?`<tr><td colspan="5" class="small mut" style="padding-top:6px">NVL khác</td></tr>`:'')+K3x.map(r=>row('K3',v.K3.indexOf(r),r)).join(''), gcI('dan','Công dán đế',0))
               + sec('Khâu 4','May đế','btp',C.btp,N_BTP, truoc(C.dan,'dan')+v.K4.map((r,i)=>row('K4',i,r)).join(''), gcI('may','Công may đế',0))}
      ${sec('Khâu 5','Hoàn thiện','',ma||'TP_…',nh, truoc(C.btp,'btp')+nhomHd('K5',L5g)+L5g.filter(r=>!(v.c5[r.ma]||{}).an).map(r=>ckRow('K5',r)).join('')+(K5x.length?`<tr><td colspan="5" class="small mut" style="padding-top:6px">NVL khác</td></tr>`:'')+K5x.map((r,i)=>row('K5x',i,r)).join('')+(Object.keys(v.c5).length||v.K5x?`<tr><td colspan="5" class="small"><a href="#" id="tpPlReset">↺ lấy lại định mức hoàn thiện gợi ý</a></td></tr>`:''), '', 'K5x')}
</div>`;
    if (laDeHT) { const st=(box.querySelector('style')||{}).outerHTML||''; box.innerHTML=`${dlAll}${dlDe}${st}<div style="border:1px solid #c7d2fe;border-radius:10px;padding:10px;background:#f8faff"><b>⛓ Định mức đế hoàn thiện</b>
      ${sec('Đế bán','Bộ mặt đế trên + mặt đế dưới (không dán)',null,ma||'D…',nh, deHtml, '', '')}</div>`; }
    const gcObj=x=>({dg:x, ap:v.gc.ap});
    const keoL = num(keo)>0 && im['KEDA_DE'] ? [{ma:'KEDA_DE', sl:keo}] : [];
    tpForm={ma, sua:!!v.sua, giay, mau:v.mau, ref, btp:C.btp, dan:C.dan, qu:C.qu, deLoi:'', vaiMa:vai,
      L:[{k:'K5', ma, ten, nhom:nh}, {k:giay?'K3–4':'K4', ma:C.btp, ten:tenCD('btp','btp'), nhom:N_BTP}, ...(giay?[]:[{k:'K3', ma:C.dan, ten:tenCD('dan','dan'), nhom:N_DAN}]), {k:'K2', ma:C.qu, ten:tenCD('qu','qu'), nhom:N_QU}],
      S:{K2:v.K2, K3:giay?[]:[...deRows, ...K3x, ...sel3], K34:giay?[...deRows, ...K3x, ...sel3]:[], K4:giay?[]:v.K4, K5:[...sel5, ...K5x]}, gc:{mayq:gcObj(v.gc.mayq), dan:gcObj(v.gc.dan), may:gcObj(v.gc.may), giay:{dg:v.gc.giay, ap:v.gc.ap, hkd:v.gc.hkd}}};
    if (laDeHT) tpForm={kind:'de', ma, sua:!!v.sua, deLoi:'', S:{K3:[...deRows, ...K3x, ...sel3]}, gc:{dan:gcObj(v.gc.dan)}};
    // sự kiện
    box.querySelectorAll('[name=tpL]').forEach(x=>x.onchange=()=>{ v.giay = x.value==='giay'; draw(); });
    box.querySelectorAll('[data-tcd]').forEach(x=>x.oninput=()=>{ v.ten[x.dataset.tcd]=x.value; const y=tpForm.L.find(z=>z.ma===C[x.dataset.tcd]); if (y) y.ten=x.value.trim()||y.ten; });
    const lst=k=>{ if (k==='K5x' && !v.K5x) v.K5x=K5x.map(r=>Object.assign({}, r)); return v[k]; };
    box.querySelectorAll('[data-tl]').forEach(x=>{ const [k,i,f]=x.dataset.tl.split('|'); x.onchange=()=>{ const L=lst(k); const r=L[+i]; if (!r) return; if (f==='ma') r.ma=x.value.trim(); else r.sl=tpSo(x.value); draw(); }; });
    box.querySelectorAll('[data-tlq]').forEach(x=>{ const [k,i]=x.dataset.tlq.split('|'); x.onchange=()=>{ const L=lst(k); const r=L[+i]; if (!r) return; const q=qdOf(im[r.ma]); r.sl = q ? round(num(tpSo(x.value))*q, 12) : tpSo(x.value); draw(); }; });
    box.querySelectorAll('[data-tx]').forEach(b=>b.onclick=e=>{ e.preventDefault(); const [k,i]=b.dataset.tx.split('|'); lst(k).splice(+i,1); draw(); });
    box.querySelectorAll('[data-ta]').forEach(b=>b.onclick=e=>{ e.preventDefault(); const k=b.dataset.ta; lst(k).push({ma:'', sl:k==='K3'?1:''}); draw(); const L2=box.querySelectorAll(`[data-tl^="${k}|"][data-tl$="|ma"]`); if (L2.length) L2[L2.length-1].focus(); });
    box.querySelectorAll('[data-tg]').forEach(x=>x.onchange=()=>{ v.gc[x.dataset.tg]=tpSo(x.value); draw(); });
    { const x=box.querySelector('[data-tgh]'); if (x) x.onchange=()=>{ v.gc.hkd=x.value.trim(); tpForm.gc.giay.hkd=v.gc.hkd; }; }
    
    { const x=box.querySelector('[data-tk]'); if (x) x.onchange=()=>{ v.keo=tpSo(x.value); draw(); }; }
    const cO=K=>K==='K3'?v.c3:v.c5, cL=K=>K==='K3'?L3g:L5g;
    box.querySelectorAll('[data-ck]').forEach(x=>x.onchange=()=>{ const [K,ma]=x.dataset.ck.split('|'); const o=cO(K); const r=cL(K).find(z=>z.ma===ma)||{}; o[ma]=Object.assign({}, o[ma]||{}, {on:x.checked}); if (x.checked && (r.sl===''||r.sl==null) && o[ma].sl==null) o[ma].sl=''; draw(); });
    box.querySelectorAll('[data-cs]').forEach(x=>x.onchange=()=>{ const [K,ma]=x.dataset.cs.split('|'); const o=cO(K); o[ma]=Object.assign({on:true}, o[ma]||{}, {sl:tpSo(x.value)}); draw(); });
    box.querySelectorAll('[data-cq]').forEach(x=>x.onchange=()=>{ const [K,ma]=x.dataset.cq.split('|'); const q=qdOf(im[ma]); const o=cO(K); o[ma]=Object.assign({on:true}, o[ma]||{}, {sl:q?round(num(tpSo(x.value))*q,12):tpSo(x.value)}); draw(); });
    box.querySelectorAll('[data-tdx]').forEach(b=>b.onclick=e=>{ e.preventDefault(); if (b.dataset.tdx==='T') v.deT=''; else v.deD=''; draw(); });
    box.querySelectorAll('[data-ckx]').forEach(b=>b.onclick=e=>{ e.preventDefault(); const [K,ma]=b.dataset.ckx.split('|'); const o=K==='K3'?v.c3:v.c5; o[ma]=Object.assign({}, o[ma]||{}, {on:false, an:true}); draw(); });
    box.querySelectorAll('[data-cka]').forEach(a=>a.onclick=e=>{ e.preventDefault(); const o=a.dataset.cka==='K3'?v.c3:v.c5; Object.values(o).forEach(x=>{ if (x.an) delete x.an; }); draw(); });
    box.querySelectorAll('[data-tde]').forEach(x=>x.onchange=()=>{ const val=x.value.trim(); const m=state.items.find(i=>i.ma.toLowerCase()===val.toLowerCase()); if (x.dataset.tde==='T') v.deT=m?m.ma:val; else v.deD=m?m.ma:val; draw(); });
    { const x=box.querySelector('#tpPlReset'); if (x) x.onclick=e=>{ e.preventDefault(); v.K5=null; v.K5x=null; v.c5={}; draw(); }; } };
  [iMa, iTen, iNhom].filter(Boolean).forEach(x=>{ x.addEventListener('change', draw); x.addEventListener('input', ()=>{ if (x!==iNhom) { clearTimeout(draw.t); draw.t=setTimeout(draw, 300); } }); });
  draw(); }
/* Kiểm tra bắt buộc (hộp Thêm theo công đoạn và thêm theo bảng) */
function tpKiemTra(f){ const im=itemMap(); if (!f.ma) return 'chưa có mã thành phẩm'; if (f.deLoi) return 'Mã đế: '+f.deLoi;
  const ten={K2:'Khâu 2 – Quai', K3:'Khâu 3 – Dán đế', K34:'Khâu 3–4 – Giày', K4:'Khâu 4 – May đế', K5:'Khâu 5 – Hoàn thiện'};
  for (const k of Object.keys(f.S)) { const bad=(f.S[k]||[]).find(x=>(x.ma && !im[x.ma]) || (x.ma && !(num(x.sl)>0)) || (!x.ma && num(x.sl)>0 && k!=='K3')); if (bad) return `${ten[k]}: ${bad.ma?(!im[bad.ma]?`mã ${bad.ma} chưa có trong danh mục`:`${bad.ma} chưa nhập định mức`):'dòng chưa chọn mã NVL'}`; }
  if (!(f.S.K2||[]).some(x=>x.ma && num(x.sl)>0)) return 'Khâu 2 – Quai: nhập vải / da và định mức (m/đôi)';
  const coDe=L=>(L||[]).some(x=>x.ma && num(x.sl)>0 && [N_MD,N_DE].includes(NB((im[x.ma]||{}).nhom)));
  if (f.giay) { if (!coDe(f.S.K34)) return 'Khâu 3–4 giày: nhập đế nguyên khối hoặc mặt đế trên / dưới'; }
  else { if (!coDe(f.S.K3)) return 'Khâu 3 – Dán: nhập đế nguyên khối hoặc mặt đế trên / dưới'; }
  return ''; }
/* ===== Form MẶT ĐẾ TRÊN / DƯỚI: nhập liền định mức (keo, mực… / đôi) và gia công (hộ đổ đế, đơn giá đổ đế, đơn giá sơn đế) ===== */
const mdKhauDo = nh => nh===G_MDD ? 'Đổ đế mặt dưới' : 'Đổ đế mặt trên';
function mdFormVe(box, v, nh, ma, sua, veLai){ const im=itemMap(); const kDo=mdKhauDo(nh);
  if (!v.md || v.md.nh!==nh) { const M={nh, rows:[], dg:'', hkd:'', son:'', coSan:false};
    if (sua && im[sua]) { M.rows=state.bom.filter(b=>b.maTP===sua && (!b.loai || b.loai==='DM')).map(b=>({ma:b.maNVL, sl:round(num(b.slNVL)/(num(b.slTP)||1),9)})); const g=state.gcp.find(x=>x.ma===sua && x.khau===kDo && x.hkd!==DV_VINHTHUAN); const sn=state.gcp.find(x=>x.ma===sua && x.khau==='Sơn đế' && x.hkd!==DV_VINHTHUAN); M.dg=g?num(g.donGia)||'':''; M.hkd=(g&&g.hkd)||(sn&&sn.hkd)||''; M.son=sn?num(sn.donGia)||'':''; M.coSan=true; }
    else { M.rows=[{ma:'', sl:''}]; M.dg = nh===G_MDD ? 1000 : 2000; }
    v.md=M; }
  const M=v.md; const dl=`<datalist id="mdDL">${state.items.filter(i=>!isFinal(i) && ![...MD_LOAI,N_MD,N_DE,N_BTP,N_DAN,N_QU].includes(i.nhom)).sort((a,b)=>(NB(a.nhom)===N_KEO?0:1)-(NB(b.nhom)===N_KEO?0:1) || a.ma.localeCompare(b.ma)).map(i=>`<option value="${esc(i.ma)}">${esc((i.ten||'').slice(0,60))} · ${esc(i.nhom||'')}</option>`).join('')}</datalist>`;
  const dong=(r,i)=>{ const it=im[r.ma]; return `<tr><td><input class="ci" list="mdDL" data-mdm="${i}" value="${esc(r.ma||'')}" placeholder="Mã keo / mực / NVL…" style="width:100%"></td><td class="small">${r.ma ? (it ? esc(it.ten||'') : '<span style="color:#b91c1c">⚠ mã chưa có trong danh mục</span>') : ''}</td><td>${esc((it||{}).dvt||'')}</td><td><input class="ci n" data-mds="${i}" value="${r.sl===''||r.sl==null?'':fmtQ4(r.sl)}" style="width:100%;text-align:right"></td><td><button class="btn s d" data-mdx="${i}" title="Xóa dòng">🗑</button></td></tr>`; };
  box.innerHTML = dl+`<div class="box" style="margin:0"><h3 style="margin:0 0 8px">⛓ Định mức & gia công ${nh===G_MDD?'mặt đế dưới':nh===G_DNK?'đế nguyên khối':'mặt đế trên'} <span class="small mut" style="font-weight:400">· Mã: <b>${esc(ma||'D…')}</b></span></h3>
    <table class="tpT"><colgroup><col style="width:190px"><col><col style="width:70px"><col style="width:130px"><col style="width:40px"></colgroup>
      <thead><tr><th>NVL (keo pha, mực…)</th><th>Tên</th><th>ĐVT</th><th class="n">Định mức/đôi</th><th></th></tr></thead>
      <tbody>${M.rows.map(dong).join('') || '<tr><td colspan="5" class="mut">Chưa có dòng định mức</td></tr>'}</tbody>
      <tfoot><tr><td colspan="5"><button class="btn s" id="mdThem">+ Thêm NVL</button> <span class="small mut">Định mức tính cho 1 đôi – ví dụ 300 g keo nhập 0,3 (kg).</span></td></tr></tfoot></table>
    <table class="tpT" style="margin-top:10px"><colgroup><col style="width:190px"><col><col style="width:200px"></colgroup>
      <thead><tr><th>Gia công</th><th>Hộ kinh doanh làm</th><th class="n">Đơn giá (đ/đôi)</th></tr></thead>
      <tbody><tr><td>${esc(kDo)}</td><td rowspan="2" style="vertical-align:middle"><select class="ci" id="mdHkd" style="width:100%"><option value="">– Cty tự làm / chưa có hộ –</option>${hkdList().filter(h=>h!==DV_VINHTHUAN).map(h=>`<option ${M.hkd===h?'selected':''}>${esc(h)}</option>`).join('')}</select></td><td><input class="ci n" id="mdDg" value="${M.dg===''?'':fmtN(M.dg)}" style="width:100%;text-align:right"></td></tr>
      <tr><td>Sơn đế <span class="small mut">(nếu có)</span></td><td><input class="ci n" id="mdSon" value="${M.son===''?'':fmtN(M.son)}" placeholder="để trống nếu không sơn" style="width:100%;text-align:right"></td></tr></tbody></table>
    <div class="small mut" style="margin-top:6px">Công không bắt buộc: để trống đơn giá nếu mã này Cty tự làm. Đơn giá chỉ được dùng cho lệnh HKD theo khoản trả.</div></div>`;
  const dat=()=>{ tpForm={kind:'md', ma, nh, sua:!!sua, S:{md:M.rows.map(r=>({ma:String(r.ma||'').trim(), sl:r.sl}))}, gc:{dg:M.dg, hkd:M.hkd, son:M.son}}; };
  const so=x=>{ const n=tpSo(x); return num(n)>0 ? num(n) : ''; };
  box.querySelectorAll('[data-mdm]').forEach(x=>x.onchange=()=>{ M.rows[+x.dataset.mdm].ma=x.value.trim(); veLai(); });
  box.querySelectorAll('[data-mds]').forEach(x=>x.oninput=()=>{ M.rows[+x.dataset.mds].sl=so(x.value); dat(); });
  box.querySelectorAll('[data-mdx]').forEach(x=>x.onclick=e=>{ e.preventDefault(); M.rows.splice(+x.dataset.mdx,1); veLai(); });
  box.querySelector('#mdThem').onclick=e=>{ e.preventDefault(); M.rows.push({ma:'', sl:''}); veLai(); };
  box.querySelector('#mdHkd').onchange=e=>{ M.hkd=e.target.value; dat(); }; box.querySelector('#mdDg').oninput=e=>{ M.dg=so(e.target.value); dat(); }; box.querySelector('#mdSon').oninput=e=>{ M.son=so(e.target.value); dat(); };
  dat(); }
function mdKiemTra(f){ const im=itemMap(); if (!f.ma) return 'chưa có mã mặt đế'; const L=f.S.md.filter(r=>r.ma || num(r.sl)>0); if (!L.length) return 'nhập ít nhất 1 dòng định mức (keo pha)';
  const sai=L.find(r=>!r.ma); if (sai) return 'có dòng định mức chưa chọn mã NVL'; const la=L.find(r=>!im[r.ma]); if (la) return `mã ${la.ma} chưa có trong danh mục`; const thieu=L.find(r=>!(num(r.sl)>0)); if (thieu) return `chưa nhập định mức cho ${thieu.ma}`;
  if (new Set(L.map(r=>r.ma)).size!==L.length) return 'một mã NVL bị nhập 2 dòng'; if ((num(f.gc.dg)>0 || num(f.gc.son)>0) && !f.gc.hkd) return 'có đơn giá gia công thì chọn hộ kinh doanh làm'; return ''; }
function mdLuu(ma, f){ const kDo=mdKhauDo(f.nh); const truoc=state.bom.filter(b=>b.maTP===ma && (!b.loai || b.loai==='DM')).length; const cu={}; state.bom.forEach(b=>{ if (b.maTP===ma && (!b.loai || b.loai==='DM')) cu[b.maNVL]=b; }); state.bom=state.bom.filter(b=>!(b.maTP===ma && (!b.loai || b.loai==='DM'))); let bom=0, gc=0;
  f.S.md.filter(r=>r.ma && num(r.sl)>0).forEach(r=>{ const b={_id:uid()}; F.bom.forEach(k=>b[k]=''); const c=cu[r.ma]||{}; Object.assign(b, {loai:'DM', maTP:ma, maNVL:r.ma, slTP:1, slNVL:round(num(r.sl),6), tuNgay:c.tuNgay||'', denNgay:c.denNgay||'', ghiChu:c.ghiChu||''}); state.bom.push(b); bom++; });   /* giữ Từ ngày / Đến ngày đã đặt ở Định mức */
  const dat=(khau, dg)=>{ const x=state.gcp.find(g=>g.ma===ma && g.khau===khau && g.hkd!==DV_VINHTHUAN); const v=num(dg)>0 ? num(dg) : 0;
    if (x) { if (num(x.donGia)!==v || (v>0 && x.hkd!==f.gc.hkd)) { x.donGia=v; if (v>0) x.hkd=f.gc.hkd; x.apDung='Áp dụng'; gc++; } }
    else if (v>0) { state.gcp.push({_id:uid(), khau, ma, hkd:f.gc.hkd, donGia:v, tuNgay:'', denNgay:'', apDung:'Áp dụng', ghiChu:'Nhập khi '+(f.sua?'sửa':'thêm')+' '+ma}); gc++; } };
  dat(kDo, f.gc.dg); dat('Sơn đế', f.gc.son); calcCache=null; return {bom, bomCu:truoc, gc}; }
/* Thêm nhiều thành phẩm theo bảng (dán từ Excel hoặc chọn file): STT · Mã · Hàng thành phẩm · Mã đế · Vải · Định mức/m · Công may quai · Công may đế · Công dán đế
   Dòng nhóm "Dép" / "Giày" (cột Mã) đổi loại cho các dòng sau; giày: cột "Công giày" nếu có, không thì = công may đế + công dán đế */
const TPB_COT=['STT','Mã','Hàng thành phẩm','Mã đế','Vải','Định mức/m','Công may quai','Công may đế','Công dán đế'];
function tpBangDoc(aoa){ const R=(aoa||[]).map(r=>(r||[]).map(c=>c==null?'':String(c instanceof Date?'':c).trim())).filter(r=>r.some(Boolean)); if (!R.length) return [];
  let h=R.findIndex(r=>r.some(c=>khongDau(c)==='ma')); const ix={}; const map={stt:'stt', ma:'ma', 'hang thanh pham':'ten', 'ten hang':'ten', 'ten':'ten', 'ma de':'de', 'vai':'vai', 'dinh muc/m':'dm', 'dinh muc':'dm', 'dinh muc/m (m/doi)':'dm', 'cong may quai':'mayq', 'cong may de':'may', 'cong dan de':'dan', 'cong giay':'cgiay', 'loai':'loai'};
  if (h>=0) R[h].forEach((c,i)=>{ const k=map[khongDau(c)] || (khongDau(c).startsWith('dinh muc')?'dm':''); if (k && ix[k]==null) ix[k]=i; }); else { h=-1; ['stt','ma','ten','de','vai','dm','mayq','may','dan'].forEach((k,i)=>ix[k]=i); }
  let loai='dep'; const out=[];
  R.slice(h+1).forEach(r=>{ const g=k=>ix[k]!=null ? (r[ix[k]]||'') : ''; const ma=g('ma'), ten=g('ten');
    const nhom=khongDau(ma||ten); if (!/^tp_/i.test(ma) && /^(dep|giay)/.test(nhom) && !g('de')) { loai = nhom.startsWith('giay') ? 'giay' : 'dep'; return; }
    if (!ma) return; const giay = g('loai') ? khongDau(g('loai')).startsWith('giay') : (loai==='giay' || /^TP_G/i.test(ma));
    const may=tpSo(g('may')), dan=tpSo(g('dan')); const cg = g('cgiay') ? tpSo(g('cgiay')) : (giay && (num(may)+num(dan))>0 ? num(may)+num(dan) : '');
    out.push({ma:ma.toUpperCase().startsWith('TP_')?'TP_'+ma.slice(3):ma, ten, giay, de:g('de'), vai:g('vai'), dmVai:tpSo(g('dm')), mayq:tpSo(g('mayq')), may, dan, cgiay:cg}); });
  return out; }
function tpBangDialog(){ let rows=[];
  const chk=()=>{ const im=itemMap(); rows.forEach(x=>{ const it=im[x.ma]; x.f=tpDungF(Object.assign({}, x, {nhom: it && isFinal(it) ? it.nhom : (x.giay?G_TPG:G_TPD), ten: x.ten || (it&&it.ten) || x.ma}));
    x.loi = !x.ten && !it ? 'thiếu tên thành phẩm' : (it && !isFinal(it)) ? `${x.ma} đã có nhưng không phải thành phẩm` : (it && state.bom.some(b=>b.maTP===x.ma)) ? '' : tpKiemTra(x.f);
    x.tt = (it && state.bom.some(b=>b.maTP===x.ma)) ? 'bo' : x.loi ? 'loi' : it ? 'bs' : 'moi'; }); };
  const draw=()=>{ chk(); const im=itemMap(); const nOK=rows.filter(x=>x.tt==='moi'||x.tt==='bs').length;
    modal(`<div class="tcm-h"><h3>⛓ Thêm thành phẩm theo bảng</h3><button class="tcm-x" id="tbX">${IC.x}</button></div>
    <div class="small mut" style="margin-bottom:6px">Dán bảng từ Excel (có dòng tiêu đề) hoặc chọn file. Cột: <b>${TPB_COT.join(' · ')}</b>. Dòng "Dép" / "Giày" ở cột Mã đổi loại cho các dòng bên dưới. Mã đế: mặt trên + mặt dưới, vd <i>DP03 + DD03</i> (giày: <i>DP01 + DD001</i>). Vải: mã (VD_270) hoặc tên ("Da Bò").</div>
    <textarea id="tbTxt" rows="5" style="width:100%;font-family:monospace;font-size:12px" placeholder="STT	Mã	Hàng Thành Phẩm	Mã Đế	Vải	Định mức/m	Công May Quai	Công May Đế	Công Dán Đế"></textarea>
    <div class="bar" style="margin:6px 0"><button class="btn" id="tbDoc">↻ Đọc bảng đã dán</button><label class="btn">📂 Chọn file Excel<input type="file" id="tbFile" accept=".xlsx,.xls,.csv" style="display:none"></label><button class="btn" id="tbMau">⬇ File mẫu</button><span class="small mut" style="margin-left:auto">${rows.length?`${rows.length} dòng · <b style="color:#047857">${nOK} tạo được</b> · ${rows.filter(x=>x.tt==='loi').length} lỗi · ${rows.filter(x=>x.tt==='bo').length} đã có (bỏ qua)`:''}</span></div>
    ${rows.length?`<div class="tw" style="max-height:45vh"><table><thead><tr><th>Mã</th><th>Tên</th><th>Loại</th><th>Đế</th><th>Vải</th><th class="n">ĐM/m</th><th class="n">May quai</th><th class="n">May đế</th><th class="n">Dán đế</th><th>Kết quả</th></tr></thead><tbody>${rows.map(x=>`<tr style="${x.tt==='loi'?'background:#fef2f2':x.tt==='bo'?'color:#94a3b8':''}"><td>${esc(x.ma)}</td><td>${esc(x.ten||(im[x.ma]||{}).ten||'')}</td><td>${x.giay?'Giày':'Dép'}</td><td>${esc(x.de)}</td><td>${esc(x.vai)}${x.f.vaiMa&&x.f.vaiMa!==x.vai?` <span class="mut small">→ ${esc(x.f.vaiMa)}</span>`:''}</td><td class="n">${x.dmVai===''?'':fmtQ(x.dmVai)}</td><td class="n">${x.mayq===''?'':fmtN(x.mayq)}</td><td class="n">${x.giay?(x.cgiay===''?'':'trọn '+fmtN(x.cgiay)):(x.may===''?'':fmtN(x.may))}</td><td class="n">${x.giay?'':(x.dan===''?'':fmtN(x.dan))}</td><td class="small">${x.tt==='moi'?'<span style="color:#047857">✔ tạo mới</span>':x.tt==='bs'?'<span style="color:#047857">✔ bổ sung công đoạn</span>':x.tt==='bo'?'đã có định mức – bỏ qua':'⚠ '+esc(x.loi)}</td></tr>`).join('')}</tbody></table></div>`:''}
    <div class="frm-f"><span style="margin-right:auto"></span><input type="hidden" id="tbAp" value="Áp dụng"><button class="btn" id="tbC">Đóng</button><button class="btn p" id="tbOK" ${nOK?'':'disabled'}>✔ Tạo ${nOK} thành phẩm</button></div>`);
    $('#modal .in').classList.add('frm-in'); $('#modal .in').style.maxWidth='1100px';
    $('#tbX').onclick=$('#tbC').onclick=()=>closeModal();
    $('#tbDoc').onclick=()=>{ const t=$('#tbTxt').value; rows=tpBangDoc(t.split(/\r?\n/).map(l=>l.split('\t'))); if (!rows.length) return toast('Không đọc được dòng thành phẩm nào – kiểm tra lại bảng dán'); draw(); };
    $('#tbFile').onchange=async e=>{ const f=e.target.files[0]; if (!f) return; try { const wb=XLSX.read(await f.arrayBuffer(), {type:'array'}); const ws=wb.Sheets[wb.SheetNames[0]]; rows=tpBangDoc(XLSX.utils.sheet_to_json(ws, {header:1, raw:false, defval:''})); draw(); } catch(err){ toast('Không đọc được file: '+err.message, 5000); } };
    $('#tbMau').onclick=()=>exportSheet('MauThemThanhPham.xlsx','ThanhPham',[{'STT':0,'Mã':'Dép'}, {'STT':1,'Mã':'TP_DN-110','Hàng thành phẩm':'Dép da nam DN-110','Mã đế':'DP03 + DD03','Vải':'Da Bò','Định mức/m':0.3,'Công may quai':6000,'Công may đế':13000,'Công dán đế':10000}, {'STT':0,'Mã':'Giày'}, {'STT':1,'Mã':'TP_GXXX','Hàng thành phẩm':'Giày nam mẫu mới','Mã đế':'DP01 + DD001','Vải':'VD_CQ04','Định mức/m':0.5,'Công may quai':'','Công may đế':54000,'Công dán đế':''}]);
    $('#tbOK').onclick=()=>{ const ap=$('#tbAp').value; const im=itemMap(); let nTP=0, nMa=0, nB=0, nG=0;
      rows.filter(x=>x.tt==='moi'||x.tt==='bs').forEach(x=>{ if (!im[x.ma]) { const it={_id:uid()}; F.items.forEach(k=>it[k]=''); Object.assign(it, {ma:x.ma, ten:x.ten, nhom:x.giay?G_TPG:G_TPD, dvt:'Đôi', kho:'155-TP'}); state.items.push(it); im[x.ma]=it; nTP++; }
        const f=tpDungF(Object.assign({}, x, {ap, nhom:im[x.ma].nhom, ten:im[x.ma].ten})); const r=tpTaoTuForm(x.ma, f); nMa+=r.ma; nB+=r.bom; nG+=r.gc; });
      closeModal(); calcCache=null; changed(); render(); toast(`Đã thêm ${nTP} thành phẩm mới, ${nMa} mã công đoạn, ${nB} dòng định mức, ${nG} đơn giá gia công`, 8000); }; };
  draw(); }
// Định mức → Thêm: mở cùng hộp thiết lập theo khâu như Danh mục hàng hóa (lưu / hủy xong quay lại Định mức)
function bomMoTP(ma){ guardEdit(()=>{ closeModal(); const m=$('#main'); docBack={view, selKy, nt:m.dataset.nt||''}; view='d_items'; m.dataset.dmt='hh';
  if (ma) { const it=state.items.find(i=>i.ma===ma); if (!it) { docBack=null; return toast('Không tìm thấy mã '+ma); } editRow=it._id; formEditId=it._id; render(); setTimeout(()=>{ const e=$('#frmE'); if (e) e.click(); }, 160); }
  else { render(); setTimeout(()=>{ const a=$('#add'); if (a) a.click(); }, 0); } }); }
function bomThemTP(themLe){ const L=state.items.filter(i=>(isFinal(i) && tpChuoi(i.ma).btp) || NB(i.nhom)===N_DE);
  { const O=(typeof nhomAll==='function'?nhomAll():[]).map(x=>typeof x==='string'?x:x.ten); const ix=n=>{ const k=O.indexOf(n); return k<0?999:k; }; L.sort((a,b)=>ix(a.nhom)-ix(b.nhom) || a.ma.localeCompare(b.ma)); }
  const st={q:''};
  const list=()=>{ const R=L.filter(i=>!st.q || matchQ(st.q, i.ma+' '+i.ten+' '+i.nhom)); let nh='';
    return R.length ? R.map(i=>{ const h=i.nhom!==nh ? `<tr class="bt-g"><td colspan="3" style="background:#f8fafc;font-weight:600;color:#475569">${esc(i.nhom)}</td></tr>` : ''; nh=i.nhom;
      const n=state.bom.filter(b=>{ const t=tpChuoi(i.ma); return [i.ma,t.qu,t.dan,t.btp].filter(Boolean).includes(b.maTP); }).length;
      return h+`<tr data-tp="${esc(i.ma)}" style="cursor:pointer"><td><b>${esc(i.ma)}</b></td><td>${esc(i.ten||'')}</td><td class="r mut">${n} dòng ĐM</td></tr>`; }).join('') : `<tr><td colspan="3" class="mut">Không có mã phù hợp</td></tr>`; };
  modal(`<h3>Thêm / thiết lập định mức thành phẩm</h3>
    <div class="small mut" style="margin-bottom:8px">Mở hộp thiết lập theo từng khâu giống Danh mục hàng hóa. Lưu xong định mức cập nhật ngay vào màn hình này.</div>
    <div style="display:flex;gap:8px;align-items:center;margin-bottom:8px"><input id="btQ" placeholder="" style="flex:1" autocomplete="off"><button class="btn p" id="btMoi">${IC.add}Thành phẩm mới</button></div>
    <div style="max-height:56vh;overflow:auto"><table class="tbl" style="width:100%"><thead><tr><th>Mã thành phẩm</th><th>Tên</th><th class="r">Định mức</th></tr></thead><tbody id="btL">${list()}</tbody></table></div>
    <div style="display:flex;justify-content:space-between;align-items:center;margin-top:12px"><a href="#" id="btLe" class="small" title="Thêm 1 dòng định mức trực tiếp vào bảng (dùng cho mã bán thành phẩm / trường hợp đặc biệt)">+ Thêm 1 dòng định mức lẻ</a><button class="btn" id="btX">Đóng</button></div>`);
  const md=$('#modal .modal'); if (md) md.style.maxWidth='760px';
  const bind=()=>$('#btL').querySelectorAll('[data-tp]').forEach(r=>r.onclick=()=>bomMoTP(r.dataset.tp));
  bind(); const q=$('#btQ'); q.oninput=()=>{ st.q=q.value.trim(); $('#btL').innerHTML=list(); bind(); }; setTimeout(()=>q.focus(),0);
  $('#btMoi').onclick=()=>bomMoTP('');
  $('#btX').onclick=()=>closeModal();
  $('#btLe').onclick=e=>{ e.preventDefault(); closeModal(); themLe(); }; }
// Định mức – cột Tỷ trọng NVL (chỉ để xem và xếp thứ tự, không dùng khi tính giá thành) = SL/SP × (1 + hao hụt) × đơn giá ÷ tổng của định mức đó (cùng Mã TP + Loại ĐM, cùng thời gian hiệu lực).
// Đơn giá: NVL = giá mua BQ năm đang xem; đế / BTP = giá thành BQ trong năm; chưa có thì lấy giá mua các năm khác, tồn đầu kỳ, hoặc cộng từ định mức.
/* tỷ trọng chỉ để xem: làm tròn, không số lẻ; phần dưới 0,5% ghi <1% (thứ tự vẫn xếp theo số chưa làm tròn) */
const fmtTyTrong = t => t==null || isNaN(t) ? '' : t>0 && t<0.005 ? '<1%' : Math.round(t*100)+'%';
let bomPct = new Map(); // tính lại mỗi lần vẽ bảng Định mức
function giaNVLNam(){ const pe=periodEnd(), nam=pe.slice(0,4), it=itemMap(); const A={}, B={}, BT={}; const add=(o,k,sl,tt)=>{ const x=o[k]||(o[k]=[0,0]); x[0]+=sl; x[1]+=tt; }; const q=x=>x&&x[0]>0?x[1]/x[0]:0;
  state.purchases.forEach(r=>{ const sl=num(r.sl), tt=num(r.tt); if (!r.ma || sl<=0 || tt<=0) return; add(B,r.ma,sl,tt); if (String(r.ngayMua||r.ngayNhap||'').slice(0,4)===nam) add(A,r.ma,sl,tt); });
  try { const c=calc(); c.list.filter(k=>k.slice(0,4)===nam).forEach(k=>((c.periods[k]||{}).orders||[]).forEach(o=>{ if (num(o.slTH)>0 && num(o.c154)>0) add(BT,o.maTP,num(o.slTH),num(o.c154)); })); } catch(e){ console.warn(e); }
  const ix=new Map(); state.bom.forEach(b=>{ if (!b.maTP || !b.maNVL) return; const k=b.maTP+'\u0001'+(b.loai||'DM'); const L=ix.get(k); if (L) L.push(b); else ix.set(k,[b]); });
  const dm=(ma,loai,d)=>(ix.get(ma+'\u0001'+(loai||'DM'))||[]).filter(b=>(!b.tuNgay || d>=b.tuNgay) && (!b.denNgay || d<=b.denNgay));
  const memo={}; const gia=(ma,sau)=>{ if (ma in memo) return memo[ma]; let g=q(BT[ma])||q(A[ma])||q(B[ma]); if (!g) { const o=((state.opening||{}).rows||{})[ma]; if (o && num(o.sl)>0) g=num(o.tt)/num(o.sl); }
    if (!g && it[ma] && isProd(it[ma]) && sau<8) g=sum(dm(ma,'DM',pe), b=>v(b,sau+1)); if (sau===0) memo[ma]=g; return g; };
  const v=(b,sau)=>num(b.slTP)?num(b.slNVL)/num(b.slTP)*(1+num(b.haoHut))*gia(b.maNVL,sau||0):0;
  return {gia:ma=>gia(ma,0), v, dm, pe}; }
function bomTyTrong(){ const {v, dm, pe}=giaNVLNam();
  const out=new Map(), T={}; state.bom.forEach(b=>{ if (!b.maTP || !b.maNVL) return; const x=v(b); if (!(x>0)) return;
    const d = b.denNgay && b.denNgay<pe ? b.denNgay : b.tuNgay && b.tuNgay>pe ? b.tuNgay : pe; /* dòng hết / chưa hiệu lực: so với định mức lúc dòng đó còn áp dụng */
    const k=b.maTP+'|'+(b.loai||'DM')+'|'+d; const t = k in T ? T[k] : (T[k]=sum(dm(b.maTP,b.loai,d), y=>v(y))); if (t>0) out.set(b, x/t); }); return out; }
// Định mức: sắp theo thành phẩm → công đoạn trước sau (Quai → Dán đế → May đế / giày → Hoàn thiện)
const bomTT = {t:0, M:null};
function bomSortKey(r){ const t=Date.now();
  if (!bomTT.M || t-bomTT.t>500) { const im=itemMap(); const O=nhomAll(); const ix=n=>{ const k=O.indexOf(n); return k<0?99:k; };
    const M={}; const roots=state.items.filter(i=>isFinal(i) || NB(i.nhom)===N_DE).sort((a,b)=>ix(a.nhom)-ix(b.nhom) || a.ma.localeCompare(b.ma));
    roots.forEach((i,n)=>{ const c=tpChuoi(i.ma); const R=String(n).padStart(4,'0')+i.ma; [[c.qu,1],[c.dan,2],[c.btp,3],[i.ma,4]].forEach(([m,s])=>{ if (m && !M[m]) M[m]=R+'|'+s; }); });
    bomTT.M=M; bomTT.ix=ix; bomTT.im=im; bomTT.t=t; }
  const nv=bomTT.im[r.maNVL]; const ng=bomTT.M[r.maNVL] ? 0 : nv && /^(BTP|TP)/.test(String(nv.nhom)) ? 1 : nv ? 2 : 3;
  const k=bomTT.M[r.maTP] || ('9999'+r.maTP+'|9');
  return k+'|'+(r.loai||'')+'|'+(r.tuNgay||'')+'|'+String(Math.round((1-(bomPct.get(r)||0))*1e7)).padStart(8,'0')+'|'+ng+String(nv?bomTT.ix(nv.nhom):99).padStart(3,'0')+'|'+String(state.bom.indexOf(r)).padStart(5,'0'); }

// Nạp 1 lần dữ liệu mua vào 2026 (data/mua-2026.js). Không nhân đôi: dòng nào đã có (cùng ngày nhập, số HĐ, mã, SL, thành tiền) thì bỏ qua.
async function vpNapMua2026(){ const fx=(state.settings.nhomFix=state.settings.nhomFix||{}); if (store.readOnly || fx.__mua2026) return 0;
  await loadScriptOnce('data/mua-2026.js'); const A=window.VP_MUA_2026; if (!Array.isArray(A) || !A.length) return 0;
  const key=r=>[r.ngayNhap, String(r.hoaDon||'').replace(/^0+/,''), r.ma, round(num(r.sl),6), Math.round(num(r.tt))].join('|');
  const co={}; state.purchases.forEach(r=>{ const k=key(r); co[k]=(co[k]||0)+1; });
  let n=0; arrToRows(A, F.purchases).forEach(r=>{ const k=key(r); if (co[k]>0) { co[k]--; return; } r._id=r._id||uid(); state.purchases.push(r); n++; });
  fx.__mua2026=1; calcCache=null; if (n) setTimeout(()=>toast(`Đã nạp ${n} dòng mua vào năm 2026 (file purchases_2026.xlsx)`, 6000), 800); return n+1; }

// ---- NVL dùng chung cho sản xuất: xuất ra dùng, hết thì xuất tiếp (phiếu Xuất dùng chung, loại 627) ----
const laDungChungSX = it => !!it && (cdNhom(it.nhom)==='K1C' || /dùng chung/i.test(it.nhom||''));
// Bảng xuất vật tư theo phiếu (dùng chung SX 627 / bao bì bán hàng 641): tồn đầu – nhập – đã xuất – tồn cuối, lập phiếu Xuất dùng chung
function vtXuatDialog(o){ const im=itemMap(); const O=nhomAll();
  const L=o.items.slice().sort((a,b)=>O.indexOf(a.nhom)-O.indexOf(b.nhom) || a.ma.localeCompare(b.ma));
  const st={ky: selKy && selKy.length===7 ? selKy : todayKy(), ngay:'', sl:{}};
  const draw=()=>{ const P=(calc().periods||{})[st.ky]; const nx={}; ((P&&P.nxt)||[]).forEach(x=>nx[x.ma]=x); const lk=isLocked(st.ky);
    if (!st.ngay || kyOf(st.ngay)!==st.ky) st.ngay = kyOf(todayD())===st.ky ? todayD() : `${st.ky}-${String(daysInMonth(st.ky)).padStart(2,'0')}`;
    const ks=[...new Set([...state.purchases.map(r=>kyOf(r.ngayNhap)), ...state.issues.map(r=>kyOf(r.ngay)), ...state.sales.map(r=>kyOf(r.ngay)), todayKy()].filter(Boolean))].sort();
    st.dg={}; const T={}; const tot=(k,x)=>{ const t=T[k]||(T[k]={dau:0,nhap:0,xuat:0,ton:0}); t.dau+=num(x.openTT); t.nhap+=num(x.nhapTT); t.xuat+=num(x.xuatTT); t.ton+=num(x.closeTT); };
    const nhs=[...new Set(L.map(i=>i.nhom))]; const totRow=(lb,t)=>`<tr class="tot"><td colspan="3">${lb}</td><td class="n">${fmtN(Math.round(t.dau))}</td><td class="n">${fmtN(Math.round(t.nhap))}</td><td class="n">${fmtN(Math.round(t.xuat))}</td><td class="n">${fmtN(Math.round(t.ton))}</td><td></td><td></td></tr>`;
    let nh=''; const rows=L.map((i,idx)=>{ const x=nx[i.ma]||{}; st.dg[i.ma]=num((P&&P.pBQ||{})[i.ma]) || (num(x.closeSL)?num(x.closeTT)/num(x.closeSL):0); tot(i.nhom,x); tot('',x);
      const h=i.nhom!==nh?`<tr><td colspan="9" style="background:#f8fafc;font-weight:600;color:#475569">${esc(i.nhom)}${o.grpNote?` <span class="small mut" style="font-weight:400">· ${esc(o.grpNote(i.nhom))}</span>`:''}</td></tr>`:''; nh=i.nhom;
      const ton=num(x.closeSL); const last=!L[idx+1] || L[idx+1].nhom!==i.nhom;
      return h+`<tr><td><b>${esc(i.ma)}</b></td><td style="white-space:normal;min-width:180px" title="${esc(i.ten||'')}">${esc((i.ten||'').length>48?(i.ten||'').slice(0,46)+'…':(i.ten||''))}</td><td>${esc(i.dvt||'')}</td><td class="n">${fmtQ(round(num(x.openSL),3))}</td><td class="n">${fmtQ(round(num(x.nhapSL),3))}</td><td class="n">${fmtQ(round(num(x.xuatSL),3))}</td><td class="n" style="${ton<0?'color:#dc2626;font-weight:600':''}">${fmtQ(round(ton,3))}</td><td class="n"><input type="number" step="any" min="0" data-dc="${esc(i.ma)}" value="${st.sl[i.ma]||''}" style="width:90px;text-align:right" ${lk?'disabled':''}></td><td>${ton>0?`<a href="#" data-het="${esc(i.ma)}" data-v="${round(ton,6)}" class="small" title="Điền SL xuất = toàn bộ tồn cuối">Hết tồn</a>`:''}</td></tr>`
        + (last && nhs.length>1 ? totRow(`Tổng ${esc(i.nhom)} (đồng)`, T[i.nhom]) : ''); }).join('') + (L.length ? totRow(`${o.tongLb} (${fmtKy(st.ky)}, đồng)`, T['']) : '');
    modal(`<h3>${o.title}</h3>${o.head?o.head():''}
    <div class="small mut" style="margin:${o.head?'14px':'0'} 0 8px">${o.note}</div>
    <div class="bar" style="gap:8px;margin-bottom:8px"><span>Tháng</span><select id="dcKy">${ks.map(k=>`<option value="${k}" ${k===st.ky?'selected':''}>${fmtKy(k)}</option>`).join('')}</select><span>Ngày xuất</span><input type="date" id="dcNg" value="${st.ngay}" ${lk?'disabled':''}>${lk?'<span class="pill warn">Tháng đã khóa – chỉ xem</span>':''}</div>
    <div class="tw" style="max-height:${o.head?'40vh':'58vh'}"><table data-xl="1" id="dcTbl" style="width:100%"><thead><tr><th>Mã</th><th>Tên</th><th>ĐVT</th><th class="n">Tồn đầu</th><th class="n">Nhập</th><th class="n">Đã xuất</th><th class="n">Tồn cuối</th><th class="n">SL xuất</th><th></th></tr></thead><tbody>${rows||`<tr><td colspan="9" class="mut">${o.empty}</td></tr>`}</tbody></table></div>
    <div style="display:flex;justify-content:space-between;align-items:center;margin-top:12px"><span class="small mut" id="dcN"></span><span><button class="btn" id="dcX">Đóng</button> <button class="btn p" id="dcOK" ${lk?'disabled':''}>✔ Lập phiếu xuất (${o.tk})</button></span></div>`);
    const md=$('#modal .modal'); if (md) md.style.maxWidth='1200px';
    { const tw=$('#dcTbl').parentElement; tw.scrollLeft=0; }
    if (o.bindHead) o.bindHead(draw);
    const cnt=()=>{ const ds=Object.entries(st.sl).filter(([,v])=>num(v)>0); const tt=ds.reduce((a,[m,v])=>a+num(v)*(st.dg[m]||0),0); $('#dcN').innerHTML = ds.length ? `<b>${ds.length}</b> mã sẽ xuất · trị giá ước tính <b>${fmtN(Math.round(tt))} đ</b> (theo đơn giá bình quân tháng)` : '<span class="mut">Dòng tổng: trị giá (đồng) – số lượng mỗi mã một đơn vị nên không cộng</span>'; };
    $('#modal').querySelectorAll('[data-dc]').forEach(el=>el.oninput=()=>{ st.sl[el.dataset.dc]=el.value; cnt(); });
    $('#modal').querySelectorAll('[data-het]').forEach(a=>a.onclick=e=>{ e.preventDefault(); st.sl[a.dataset.het]=a.dataset.v; const el=$('#modal').querySelector(`[data-dc="${CSS.escape(a.dataset.het)}"]`); if (el) el.value=a.dataset.v; cnt(); });
    $('#dcKy').onchange=()=>{ st.ky=$('#dcKy').value; st.ngay=''; draw(); };
    if ($('#dcNg')) $('#dcNg').onchange=()=>{ const v=$('#dcNg').value; if (v && kyOf(v)!==st.ky) { st.ky=kyOf(v); st.ngay=v; draw(); } else st.ngay=v; };
    $('#dcX').onclick=()=>closeModal();
    $('#dcOK').onclick=()=>{ const ds=Object.entries(st.sl).filter(([,v])=>num(v)>0); if (!ds.length) return toast('Nhập SL xuất cho ít nhất 1 mã'); if (!st.ngay) return toast('Chọn ngày xuất'); if (isLocked(kyOf(st.ngay))) return toast(`Tháng ${fmtKy(kyOf(st.ngay))} đã khóa`);
      const mp=genMaPhieu(st.ngay); ds.forEach(([ma,v])=>state.issues.push({_id:uid(), maPhieu:mp, ngay:st.ngay, loai:o.loai, maVT:ma, sl:round(num(v),6), kho:(im[ma]||{}).kho||'152', lyDo:o.lyDo}));
      st.sl={}; calcCache=null; changed(); toast(`Đã lập phiếu ${mp}: ${ds.length} mã, loại ${o.loai}`, 5000); closeModal(); render(); }; cnt(); };
  draw(); }
function dcDialog(){ const cdT = n => { const c=cdNhom(n); const x=CONG_DOAN.find(z=>z[0]===c); return x ? x[1] : 'Chi phí sản xuất chung (627)'; };
  vtXuatDialog({title:'⚙ NVL dùng chung cho sản xuất', items:state.items.filter(laDungChungSX), loai:ISSUE_TYPES[0], tk:'627', lyDo:'Xuất dùng chung cho sản xuất', tongLb:'Tổng 627 – Chi phí sản xuất chung', grpNote:n=>'phân bổ: '+cdT(n), empty:'Chưa có mã nào thuộc nhóm dùng chung cho sản xuất',
    note:'Vật tư không tính theo định mức: xuất ra dùng, hết thì xuất tiếp. Phiếu lập ở đây là phiếu <b>Xuất dùng chung</b> loại <b>Chi phí sản xuất (627)</b> (Nợ 627 / Có 152) và được phân bổ vào giá thành theo công đoạn của nhóm hàng.'}); }

/* Nạp một lần các khoản trả HKD 10/10–17/11/2026 – bỏ qua khoản đã có (cùng ngày chi, hộ, số tiền) */
async function vpNapHKDTT2026B(){ const fx=(state.settings.nhomFix=state.settings.nhomFix||{}); if (store.readOnly || fx.__hkdtt2026b) return 0;
  await loadScriptOnce('data/hkdtt-2026b.js'); const A=window.VP_HKDTT_2026B; if (!Array.isArray(A) || !A.length) return 0;
  const key=r=>[r.ngay, r.hkd, Math.round(num(r.soTien))].join('|'); const co={}; state.hkdtt.forEach(r=>{ const k=key(r); co[k]=(co[k]||0)+1; });
  let n=0; arrToRows(A, F.hkdtt).forEach(r=>{ const k=key(r); if (co[k]>0) { co[k]--; return; } r._id=r._id||uid(); state.hkdtt.push(r); n++; });
  fx.__hkdtt2026b=1; calcCache=null; if (n) setTimeout(()=>toast(`Đã nạp ${n} khoản trả HKD (10/10 – 17/11/2026)`, 6000), 1200); return n+1; }

/* Khoản 20.000.000 đ chi 17/11/2026 cho HKD Tô Say Bình là tiền ứng, không phải tiền gia công → bỏ khỏi Thanh toán HKD (một lần) */
function vpBoUngTSB(){ const fx=(state.settings.nhomFix=state.settings.nhomFix||{}); if (store.readOnly || fx.__boUngTSB) return 0; fx.__boUngTSB=1;
  const i=state.hkdtt.findIndex(r=>r.ngay==='2026-11-17' && /Tô Say Bình/i.test(r.hkd||'') && Math.round(num(r.soTien))===20000000); if (i<0) return 1;
  const k=hkdKhoa(state.hkdtt[i]); state.hkdtt.splice(i,1); state.orders=state.orders.filter(o=>o.thamChieu!==k); if (state.settings.hkdDC) delete state.settings.hkdDC[k]; calcCache=null; return 2; }

/* Gia công phun sơn đế PVC 040 / 051 – Cty Vĩnh Thuận, tháng 4–7/2026 (trước khi có HKD đổ đế): số đôi sơn = sản lượng đế từng ngày.
   Nạp một lần: đơn giá 7.500 đ/đôi, 4 khoản thanh toán theo bảng công nợ tháng, số đôi từng ngày giữ đúng như bảng công nợ. */
const VP_VINHTHUAN = [{"ngay":"2026-04-30","tu":"2026-04-01","den":"2026-04-29","tien":253987500,"gc":"Bảng công nợ T4/2026 – chưa thấy hóa đơn trong sổ mua hàng","rows":[["2026-04-01","DZ040",1506],["2026-04-02","DZ040",2388],["2026-04-03","DZ040",2926],["2026-04-04","DZ040",1500],["2026-04-06","DZ040",1411],["2026-04-07","DZ040",1248],["2026-04-13","DZ040",1084],["2026-04-14","DZ040",1715],["2026-04-15","DZ040",880],["2026-04-16","DZ040",680],["2026-04-17","DZ040",870],["2026-04-18","DZ040",2421],["2026-04-20","DZ040",2163],["2026-04-21","DZ040",1175],["2026-04-22","DZ040",734],["2026-04-23","DZ040",2801],["2026-04-24","DZ040",1266],["2026-04-25","DZ040",1612],["2026-04-27","DZ040",2343],["2026-04-29","DZ040",3142]]},{"ngay":"2026-06-02","tu":"2026-05-04","den":"2026-05-30","tien":190822500,"gc":"Bảng công nợ T5/2026 – HĐ 00000013","rows":[["2026-05-04","DZ040",736],["2026-05-05","DZ040",996],["2026-05-07","DZ040",810],["2026-05-06","DZ040",1010],["2026-05-08","DZ040",613],["2026-05-08","DZ040",496],["2026-05-09","DZ040",1350],["2026-05-11","DZ040",1312],["2026-05-12","DZ040",839],["2026-05-13","DZ040",1069],["2026-05-14","DZ040",1858],["2026-05-15","DZ040",1270],["2026-05-16","DZ040",1577],["2026-05-18","DZ040",1789],["2026-05-20","DZ040",1400],["2026-05-21","DZ040",1723],["2026-05-22","DZ040",970],["2026-05-27","DZ040",3264],["2026-05-29","DZ040",871],["2026-05-30","DZ040",1490]]},{"ngay":"2026-06-22","tu":"2026-06-03","den":"2026-06-19","tien":88672500,"gc":"Bảng công nợ T6/2026 – HĐ 00000014, 15, 17, 18, 19, 20","rows":[["2026-06-03","DZ040",1573],["2026-06-08","DZ040",3970],["2026-06-11","DZ040",2100],["2026-06-16","DZ040",1390],["2026-06-17","DZ040",1200],["2026-06-19","DZ040",1110],["2026-06-19","DZ051",480]]},{"ngay":"2026-07-12","tu":"2026-07-01","den":"2026-07-11","tien":37500000,"gc":"Bảng công nợ T7/2026 – HĐ 00000028 (không ghi ngày làm – chia đều 10 ngày)","rows":[["2026-07-01","DZ040",500],["2026-07-02","DZ040",500],["2026-07-03","DZ040",500],["2026-07-04","DZ040",500],["2026-07-06","DZ040",500],["2026-07-07","DZ040",500],["2026-07-08","DZ040",500],["2026-07-09","DZ040",500],["2026-07-10","DZ040",500],["2026-07-11","DZ040",500]]}];
function vpNapVinhThuan(){ const fx=(state.settings.nhomFix=state.settings.nhomFix||{}); if (store.readOnly || fx.__vinhThuan) return 0; fx.__vinhThuan=1; const H=DV_VINHTHUAN, K='Sơn đế'; let n=0;
  ['DZ040'].forEach(ma=>{ if (!state.gcp.some(g=>g.ma===ma && g.hkd===H)) state.gcp.push({_id:uid(), khau:K, ma, hkd:H, donGia:7500, tuNgay:'2026-04-01', denNgay:'2026-07-31', apDung:'Áp dụng', ghiChu:'Gia công phun sơn – bên gia công lo vật tư sơn'}); });
  const DC=(state.settings.hkdDC=state.settings.hkdDC||{});
  VP_VINHTHUAN.forEach(x=>{ if (state.hkdtt.some(t=>t.hkd===H && t.ngay===x.ngay && Math.round(num(t.soTien))===x.tien)) return; const t={_id:uid(), ngay:x.ngay, hkd:H, khau:K, tuNgay:x.tu, denNgay:x.den, soTien:x.tien, ghiChu:x.gc}; state.hkdtt.push(t); DC[hkdKhoa(t)]={rows:x.rows.map(r=>({ngay:r[0], ma:r[1], sl:r[2], gia:7500}))}; n++; });
  calcCache=null; if (n) setTimeout(()=>toast(`Đã nạp ${n} bảng công nợ gia công sơn đế của Cty Vĩnh Thuận (tháng 4–7/2026). Chạy lại bước 1 để lập lệnh đế.`, 8000), 1600); return n+1; }

/* Vĩnh Thuận – chỉnh theo thực tế: tháng 6–7 ngày xuất hóa đơn = ngày bàn giao (nhập kho đế); tháng 4 hóa đơn xuất trong tháng 5 */
function vpVinhThuan2(){ const fx=(state.settings.nhomFix=state.settings.nhomFix||{}); if (store.readOnly || fx.__vinhThuan2) return 0; fx.__vinhThuan2=1; const H=DV_VINHTHUAN; const DC=(state.settings.hkdDC=state.settings.hkdDC||{}); let n=0;
  const doi=(ngay, tien, f)=>{ const t=state.hkdtt.find(x=>x.hkd===H && x.ngay===ngay && Math.round(num(x.soTien))===tien); if (!t) return; const k0=hkdKhoa(t); const rows=f(t); const k1=hkdKhoa(t); if (rows) { delete DC[k0]; DC[k1]={rows:rows.map(r=>({ngay:r[0], ma:r[1], sl:r[2], gia:7500}))}; } else if (k1!==k0 && DC[k0]) { DC[k1]=DC[k0]; delete DC[k0]; }
    if (k1!==k0) state.orders.forEach(o=>{ if (o.thamChieu===k0) o.thamChieu=k1; }); n++; };
  doi('2026-04-30', 253987500, t=>{ t.ghiChu='Bảng công nợ T4/2026 – hóa đơn xuất trong tháng 5/2026'; });
  doi('2026-06-22', 88672500, t=>{ t.tuNgay='2026-06-03'; t.denNgay='2026-06-22'; t.ghiChu='Bảng công nợ T6/2026 – HĐ 00000014, 15, 17, 18, 19, 20 · nhập kho theo ngày hóa đơn (ngày bàn giao)'; return [['2026-06-08','DZ040',1573],['2026-06-09','DZ040',3970],['2026-06-11','DZ040',2100],['2026-06-17','DZ040',1390],['2026-06-17','DZ040',1200],['2026-06-22','DZ040',1110],['2026-06-22','DZ040',480]]; });
  doi('2026-07-12', 37500000, t=>{ t.tuNgay='2026-07-01'; t.denNgay='2026-07-12'; t.ghiChu='Bảng công nợ T7/2026 – HĐ 00000028 · bàn giao 12/07/2026'; return [['2026-07-12','DZ040',5000]]; });
  if (n) calcCache=null; return n+1; }

/* Đế bán không có khâu dán: bỏ đơn giá "Dán đế + quai" của mã đế bán, bỏ keo dán / chất xử lý khỏi định mức (chỉ giữ mặt đế), bỏ hộ trên lệnh tự sinh (một lần) */
function vpDeBanKhongDan(){ const fx=(state.settings.nhomFix=state.settings.nhomFix||{}); if (store.readOnly || fx.__deBanKhongDan) return 0; fx.__deBanKhongDan=1; const im=itemMap(); const DE=new Set(state.items.filter(i=>i.nhom===N_DE).map(i=>i.ma)); if (!DE.size) return 1;
  const laMatDe=ma=>{ const it=im[ma]; return !!it && [N_MD, ...MD_LOAI].includes(it.nhom); }; const bo=[];
  const g0=state.gcp.length; state.gcp=state.gcp.filter(g=>!(DE.has(g.ma) && g.khau==='Dán đế + quai'));
  state.bom=state.bom.filter(b=>{ if (!DE.has(b.maTP) || laMatDe(b.maNVL) || !state.bom.some(c=>c.maTP===b.maTP && laMatDe(c.maNVL))) return true; bo.push(b.maTP+' ← '+b.maNVL); return false; });
  state.orders.forEach(o=>{ if (DE.has(o.maTP) && o.nguon==='Khau' && !isLocked(kyOf(o.ngayXuatNVL||o.ngaySX))) { o.hkd=''; o.hkd2=''; } });
  state.settings.deBanBoBom=bo; calcCache=null; if (bo.length || g0!==state.gcp.length) setTimeout(()=>toast(`Đế bán không qua khâu dán: đã bỏ ${g0-state.gcp.length} dòng đơn giá dán${bo.length?` và ${bo.length} dòng keo dán / vật tư dán trong định mức đế bán (${bo.slice(0,4).join('; ')}${bo.length>4?'…':''})`:''}`, 10000), 2000); return 2; }

/* Danh mục có mã bị trùng dòng (thêm 2 lần): giữ dòng đầy đủ thông tin hơn, bỏ dòng trùng – chạy mỗi lần mở */
function vpBoMaTrung(){ if (store.readOnly) return 0; const g={}; state.items.forEach(i=>{ (g[i.ma]=g[i.ma]||[]).push(i); }); const bo=new Set(); const ten=[];
  Object.entries(g).forEach(([ma,L])=>{ if (!ma || L.length<2) return; const diem=i=>Object.values(i).filter(v=>v!=='' && v!=null && v!==0).length; const giu=L.slice().sort((a,b)=>diem(b)-diem(a))[0]; L.forEach(i=>{ if (i!==giu) bo.add(i._id); }); ten.push(ma); });
  if (!bo.size) return 0; state.items=state.items.filter(i=>!bo.has(i._id)); calcCache=null; setTimeout(()=>toast(`Danh mục có ${ten.length} mã bị nhập trùng (${ten.slice(0,5).join(', ')}${ten.length>5?'…':''}) – đã bỏ dòng trùng, giữ một dòng.`, 9000), 2400); return bo.size; }

/* Gỡ đánh dấu "đã điều chỉnh tay" của 2 khoản HKD Đinh Minh Hiền (chi 08/08 và 05/10/2026) – người dùng không chủ ý chỉnh, đã bấm Bỏ điều chỉnh nhiều lần (một lần) */
function vpGoDC0808(){ const fx=(state.settings.nhomFix=state.settings.nhomFix||{}); if (store.readOnly || fx.__goDC0808) return 0; fx.__goDC0808=1; const DC=state.settings.hkdDC||{}; let n=0;
  Object.keys(DC).forEach(k=>{ if (/HKD Đinh Minh Hiền/.test(k) && (k.startsWith('Trả HKD 08/08/2026') || k.startsWith('Trả HKD 05/10/2026'))) { delete DC[k]; n++; } });
  if (n) setTimeout(()=>toast(`Đã gỡ đánh dấu điều chỉnh tay của ${n} khoản trả HKD Đinh Minh Hiền (08/08, 05/10). Chạy lại bước 1 để phần mềm chia lại.`, 9000), 2800); return n+1; }

/* Nạp một lần (có hỏi) kết quả đã tính sẵn ngày 24/11/2026 trên bản sao lưu 20:13 của người dùng: lệnh HKD theo khoản trả, lệnh hoàn thiện, chuyển ngày nhập kho, cân đối NVL, bảng kê mua HKD */
function vpNapKQ1124(){ const fx=(state.settings.nhomFix=state.settings.nhomFix||{}); if (store.readOnly || fx.__kq1124 || $('#modal .modal, #modal h3')) return;
  const cur={'Danh mục':state.items.length, 'Định mức':state.bom.length, 'Đơn giá gia công':state.gcp.length, 'Thanh toán HKD':state.hkdtt.length, 'Mua hàng':state.purchases.length, 'Bán hàng':state.sales.length, 'NVL thay thế':state.subs.length};
  const goc={'Danh mục':[513,516], 'Định mức':[1098], 'Đơn giá gia công':[248], 'Thanh toán HKD':[116], 'Mua hàng':[331], 'Bán hàng':[4020], 'NVL thay thế':[89]};
  const khac=Object.keys(goc).filter(k=>!goc[k].includes(cur[k])).map(k=>`${k}: hiện ${fmtQ(cur[k])} dòng, bản 20:13 có ${fmtQ(goc[k][goc[k].length-1])}`);
  confirmBox(`<b>Nạp kết quả đã tính sẵn (24/11/2026)?</b><div class="small" style="line-height:1.7;margin-top:6px">Gồm: 4.300 lệnh HKD theo 116 khoản trả (khớp tiền), 1.672 lệnh hoàn thiện, chuyển ngày nhập kho (137 phiếu), 3.805 dòng cân đối NVL, 4.432 dòng bảng kê mua HKD.<br>Dữ liệu nền lấy từ bản sao lưu lúc 20:13 ngày 24/11. Bấm <b>Đồng ý</b> sẽ <b>thay toàn bộ dữ liệu hiện tại</b> bằng bản đó cộng kết quả tính.<br>${khac.length ? `<span style="color:#b91c1c"><b>⚠ Dữ liệu hiện tại KHÁC bản 20:13</b> – ${esc(khac.join('; '))}. Nếu bạn đã nhập thêm sau 20:13 thì bấm Hủy, sao lưu và gửi lại tệp mới.</span>` : '<span style="color:#15803d">Dữ liệu nền hiện tại trùng số dòng với bản 20:13 – nạp không làm mất dữ liệu đã nhập.</span>'}</div>`, async ()=>{
    try { toast('Đang nạp kết quả…', 4000); await loadScriptOnce('data/kq-2026-11-24.js'); const d=window.VP_KQ_1124; if (!d || !d.settings) return toast('Chưa tải được tệp kết quả – thử tải lại trang.', 8000);
      fromDocs(JSON.parse(JSON.stringify(d))); (state.settings.nhomFix=state.settings.nhomFix||{}).__kq1124=1; changed(); calcDirty=false; selKy=''; render();
      toast(`Đã nạp kết quả: ${fmtQ(state.orders.length)} lệnh sản xuất, ${fmtQ(state.adjustments.length)} dòng cân đối NVL, ${fmtQ(state.hkdbk.length)} dòng bảng kê. Chờ góc trạng thái hiện “✔ Đã lưu” rồi xem Giá thành, NXT.`, 12000); } catch(e){ console.error(e); toast('Nạp kết quả bị lỗi: '+(e.message||e), 9000); } });
  const mc=$('#mc'); if (mc) mc.addEventListener('click', ()=>{ fx.__kq1124='bo'; store.schedule(); toast('Đã bỏ qua. Muốn nạp sau: Thiết lập & sao lưu → Phục hồi từ file .json, chọn tệp VietPhuoc_DaTinh_2026-11-24.json.', 9000); }); }

/* ＋ Thêm HKD: khai tên hộ kinh doanh / đơn vị gia công mới để chọn được ở Đơn giá gia công, Thanh toán HKD, Bảng kê */
function hkdNutThem(){ const m=$('#main'); const xl=m && m.querySelector('#xl'); if (!xl || m.querySelector('#hkdThem')) return; const b=document.createElement('button'); b.className='btn'; b.id='hkdThem'; b.textContent='＋ Thêm HKD'; b.title='Khai tên hộ kinh doanh mới để chọn được ở cột Hộ kinh doanh'; xl.before(b); b.onclick=()=>guardEdit(hkdThemDialog); }
function hkdThemDialog(){ const L=hkdList(); modal(`<h3>＋ Thêm hộ kinh doanh gia công</h3>
  <div class="small mut" style="margin-bottom:8px">Nhập tên hộ đúng như trên chứng từ (ví dụ <b>HKD Nguyễn Văn A</b>). Sau khi thêm, tên hộ chọn được ở Đơn giá gia công, Thanh toán HKD và Bảng kê mua HKD.</div>
  <div class="fld"><label>Tên hộ kinh doanh</label><input type="text" id="hkTen" placeholder="HKD …" style="width:100%"></div>
  <div class="small" style="margin-top:10px"><b>Đang có ${L.length} hộ / đơn vị:</b> ${L.map(esc).join(' · ')||'—'}</div>
  <div style="text-align:right;margin-top:14px"><button class="btn" id="hkX">Hủy</button> <button class="btn p" id="hkOK">${IC.save}Thêm</button></div>`);
  $('#hkX').onclick=closeModal; const ok=()=>{ const t=$('#hkTen').value.replace(/\s+/g,' ').trim(); if (!t) return toast('Nhập tên hộ kinh doanh'); if (L.some(h=>h.toLowerCase()===t.toLowerCase())) return toast('Hộ này đã có trong danh sách');
    (state.settings.hkds=Array.isArray(state.settings.hkds)?state.settings.hkds:[]).push(t); changed(); closeModal(); render(); toast(`Đã thêm ${t}. Bước tiếp: nhập Đơn giá gia công cho các mã hộ này làm (nếu giá riêng), rồi nhập khoản trả ở Thanh toán HKD.`, 9000); };
  $('#hkOK').onclick=ok; $('#hkTen').onkeydown=e=>{ if (e.key==='Enter') ok(); }; setTimeout(()=>{ try { $('#hkTen').focus(); } catch(e){} }, 50); }

/* Bổ sung đơn giá đổ đế cho 6 mã mặt đế còn thiếu, theo giá đang áp dụng (mặt trên 2.000 đ, mặt dưới 1.000 đ) – hộ theo dòng đế cùng loại: đế phao → Đinh Minh Hiền, đế PU → Đinh Công Hiến (một lần) */
function vpGiaDe6(){ const fx=(state.settings.nhomFix=state.settings.nhomFix||{}); if (store.readOnly || fx.__giaDe6) return 0; fx.__giaDe6=1; const im=itemMap(); const MH='HKD Đinh Minh Hiền', CH='HKD Đinh Công Hiến'; const them=[];
  [['Đổ đế mặt trên','DP14',MH,2000],['Đổ đế mặt trên','DPU010',CH,2000],['Đổ đế mặt trên','DPU045',CH,2000],['Đổ đế mặt dưới','DD010',CH,1000],['Đổ đế mặt dưới','DD011',MH,1000],['Đổ đế mặt dưới','DD045',CH,1000]].forEach(([khau,ma,hkd,gia])=>{
    if (!im[ma]) return; const x=state.gcp.find(g=>g.ma===ma && g.khau===khau); if (x) { if (!(num(x.donGia)>0)) { x.donGia=gia; if (!x.hkd) x.hkd=hkd; x.apDung='Áp dụng'; them.push(ma); } return; }
    state.gcp.push({_id:uid(), khau, ma, hkd, donGia:gia, tuNgay:'', denNgay:'', apDung:'Áp dụng', ghiChu:'Bổ sung 24/11/2026 theo đơn giá mặt đế đang áp dụng'}); them.push(ma); });
  if (them.length) { calcCache=null; setTimeout(()=>toast(`Đã thêm đơn giá đổ đế cho ${them.length} mã mặt đế: ${them.join(', ')} (mặt trên 2.000 đ, mặt dưới 1.000 đ). Chạy lại bước 1 để đưa vào khoản trả.`, 10000), 3200); } return them.length+1; }

/* DD049: hộ đổ đế đúng theo bảng định mức đế của Cty là Đinh Minh Hiền (dữ liệu cũ ghi Đinh Công Hiến) – một lần */
function vpHoDD049(){ const fx=(state.settings.nhomFix=state.settings.nhomFix||{}); if (store.readOnly || fx.__hoDD049) return 0; fx.__hoDD049=1; let n=0;
  state.gcp.forEach(g=>{ if (g.ma==='DD049' && g.khau==='Đổ đế mặt dưới' && g.hkd==='HKD Đinh Công Hiến') { g.hkd='HKD Đinh Minh Hiền'; n++; } });
  if (n) { calcCache=null; setTimeout(()=>toast('Đã sửa hộ đổ đế của DD049 thành HKD Đinh Minh Hiền theo bảng định mức đế. Chạy lại bước 1 để áp dụng.', 9000), 3600); } return n+1; }

/* Định mức keo theo bảng định mức đế của Cty: DPU042 = 220 g Keo PU / đôi, DD042 = 280 g Keo PVC / đôi (dữ liệu cũ 110 g và 150 g) – một lần */
function vpDmDe042(){ const fx=(state.settings.nhomFix=state.settings.nhomFix||{}); if (store.readOnly || fx.__dmDe042) return 0; fx.__dmDe042=1; const S=[];
  [['DPU042','KEO_PU',0.22],['DD042','KEO_PVC',0.28]].forEach(([ma,keo,kg])=>{ state.bom.forEach(b=>{ if (b.maTP!==ma || b.maNVL!==keo || (b.loai && b.loai!=='DM')) return; const tp=num(b.slTP)||1; const moi=round(kg*tp,6); if (Math.abs(num(b.slNVL)-moi)>1e-9) { S.push(`${ma}: ${fmtQ(round(num(b.slNVL)/tp*1000,1))} g → ${fmtQ(kg*1000)} g ${keo}`); b.slNVL=moi; } }); });
  if (S.length) { calcCache=null; setTimeout(()=>toast('Đã sửa định mức keo theo bảng định mức đế – '+S.join('; ')+'. Bấm ▶ Tính giá thành để tính lại.', 10000), 4000); } return S.length+1; }

/* Bỏ mã DP046 (Đế phao 046): đế 046 dùng mặt trên DP01 theo bảng định mức đế; DP046 không nằm trong định mức của mã nào (một lần) */
function vpBoDP046(){ const fx=(state.settings.nhomFix=state.settings.nhomFix||{}); if (store.readOnly || fx.__boDP046) return 0; fx.__boDP046=1; const MA='DP046';
  if (state.bom.some(b=>b.maNVL===MA) || state.purchases.some(r=>r.ma===MA) || state.sales.some(r=>r.ma===MA) || (state.opening.rows||{})[MA]) { setTimeout(()=>toast('Chưa bỏ được DP046: mã này còn được dùng trong định mức / mua / bán / số dư đầu kỳ. Báo lại để kiểm tra.', 9000), 4400); return 1; }
  const n0=[state.items.length, state.bom.length, state.gcp.length, state.orders.length];
  state.items=state.items.filter(i=>i.ma!==MA); state.bom=state.bom.filter(b=>b.maTP!==MA); state.gcp=state.gcp.filter(g=>g.ma!==MA); state.orders=state.orders.filter(o=>!(o.maTP===MA && !isLocked(kyOf(o.ngayXuatNVL||o.ngaySX))));
  const n=[state.items.length, state.bom.length, state.gcp.length, state.orders.length]; calcCache=null;
  setTimeout(()=>toast(`Đã bỏ mã DP046: ${n0[0]-n[0]} dòng danh mục, ${n0[1]-n[1]} dòng định mức, ${n0[2]-n[2]} dòng đơn giá gia công${n0[3]-n[3]?`, ${n0[3]-n[3]} lệnh`:''}.`, 9000), 4400); return 2; }

/* Bỏ 3 loại ghi chú tự sinh trong Định mức: "Dán cùng lúc với quai…", "Sơn khi tạo mặt đế…", "Theo ĐM đế, dòng…" (một lần) */
function vpBoGhiChuDM(){ const fx=(state.settings.nhomFix=state.settings.nhomFix||{}); if (store.readOnly || fx.__boGhiChuDM) return 0; fx.__boGhiChuDM=1; let n=0;
  state.bom.forEach(b=>{ const g=String(b.ghiChu||'').trim(); if (/^(Dán cùng lúc với quai|Sơn khi tạo mặt đế|Theo ĐM đế)/i.test(g)) { b.ghiChu=''; n++; } });
  if (n) setTimeout(()=>toast(`Đã bỏ ghi chú ở ${fmtQ(n)} dòng định mức.`, 7000), 4800); return n+1; }

/* Bỏ thêm ghi chú "Keo dán đế + quai cùng lúc, đế D…" trong Định mức (một lần) */
function vpBoGhiChuDM2(){ const fx=(state.settings.nhomFix=state.settings.nhomFix||{}); if (store.readOnly || fx.__boGhiChuDM2) return 0; fx.__boGhiChuDM2=1; let n=0;
  state.bom.forEach(b=>{ if (/^Keo dán đế \+ quai cùng lúc/i.test(String(b.ghiChu||'').trim())) { b.ghiChu=''; n++; } });
  if (n) setTimeout(()=>toast(`Đã bỏ ghi chú "Keo dán đế + quai cùng lúc…" ở ${fmtQ(n)} dòng định mức.`, 7000), 5200); return n+1; }

/* Bỏ thêm ghi chú "Công đoạn trước" trong Định mức (một lần) */
function vpBoGhiChuDM3(){ const fx=(state.settings.nhomFix=state.settings.nhomFix||{}); if (store.readOnly || fx.__boGhiChuDM3) return 0; fx.__boGhiChuDM3=1; let n=0;
  state.bom.forEach(b=>{ if (/^Công đoạn trước/i.test(String(b.ghiChu||'').trim())) { b.ghiChu=''; n++; } });
  if (n) setTimeout(()=>toast(`Đã bỏ ghi chú "Công đoạn trước" ở ${fmtQ(n)} dòng định mức.`, 7000), 5600); return n+1; }

/* Định mức: dòng nào mà mã NVL đã có ghi chú bên Danh mục (quy đổi, cách dùng…) thì bỏ ghi chú ở dòng định mức để khỏi lặp (một lần) */
function vpBoGhiChuDM4(){ const fx=(state.settings.nhomFix=state.settings.nhomFix||{}); if (store.readOnly || fx.__boGhiChuDM4) return 0; fx.__boGhiChuDM4=1; const im=itemMap(); let n=0; const ma={};
  state.bom.forEach(b=>{ if (!String(b.ghiChu||'').trim()) return; const it=im[b.maNVL]; if (it && String(it.ghiChu||'').trim()) { b.ghiChu=''; n++; ma[b.maNVL]=1; } });
  if (n) setTimeout(()=>toast(`Đã bỏ ghi chú ở ${fmtQ(n)} dòng định mức vì ${Object.keys(ma).length} mã NVL đã có ghi chú bên Danh mục.`, 8000), 6000); return n+1; }

/* Bỏ ghi chú "Dép đã dán (khâu 3) → may đế (khâu 4)" trong Định mức (một lần) */
function vpBoGhiChuDM5(){ const fx=(state.settings.nhomFix=state.settings.nhomFix||{}); if (store.readOnly || fx.__boGhiChuDM5) return 0; fx.__boGhiChuDM5=1; let n=0;
  state.bom.forEach(b=>{ if (/^Dép đã dán \(khâu 3\)/i.test(String(b.ghiChu||'').trim())) { b.ghiChu=''; n++; } });
  if (n) setTimeout(()=>toast(`Đã bỏ ghi chú "Dép đã dán (khâu 3) → may đế (khâu 4)" ở ${fmtQ(n)} dòng định mức.`, 7000), 6400); return n+1; }

/* Bỏ ghi chú "Từ đế D…" trong Định mức (một lần) */
function vpBoGhiChuDM6(){ const fx=(state.settings.nhomFix=state.settings.nhomFix||{}); if (store.readOnly || fx.__boGhiChuDM6) return 0; fx.__boGhiChuDM6=1; let n=0;
  state.bom.forEach(b=>{ if (/^Từ đế /i.test(String(b.ghiChu||'').trim())) { b.ghiChu=''; n++; } });
  if (n) setTimeout(()=>toast(`Đã bỏ ghi chú "Từ đế D…" ở ${fmtQ(n)} dòng định mức.`, 7000), 6800); return n+1; }

/* Màng co (MC_PE_A1720301000) và màng PE foam (MA_PE_810550) dùng để ĐỠ QUAI DÉP ở khâu hoàn thiện – không còn là bao bì bán hàng (một lần):
   - mã chính: màng co (mua nhiều hơn), mã thay thế khi thiếu: màng PE foam, 1 cái = 1 miếng;
   - đưa vào định mức khâu hoàn thiện của mọi dép: 2 cái / đôi; chuyển nhóm sang NVL hoàn thiện; bỏ khỏi thiết lập Bao bì bán hàng (641). */
function vpMangDoQuai(){ const fx=(state.settings.nhomFix=state.settings.nhomFix||{}); if (store.readOnly || fx.__mangDoQuai) return 0; fx.__mangDoQuai=1; const im=itemMap(); const MC='MC_PE_A1720301000', MA='MA_PE_810550'; const c=im[MC], a=im[MA]; if (!c || !a) return 1;
  const qc=num(c.quyDoi)||1, qa=num(a.quyDoi)||1; const nhHT=(im['TUI_PP']||{}).nhom || (im['TEM_1226']||{}).nhom || c.nhom; let nBom=0, nNhom=0;
  [c,a].forEach(it=>{ if (it.nhom!==nhHT) { it.nhom=nhHT; nNhom++; } const g='Đỡ quai dép – khâu hoàn thiện, 2 '+(it.dvtDM||'cái').toLowerCase()+'/đôi'; if (!String(it.ghiChu||'').includes('Đỡ quai dép')) it.ghiChu = it.ghiChu ? it.ghiChu+' · '+g : g; });
  const bb=state.settings.bb641; if (bb && bb.dm) { delete bb.dm[MC]; delete bb.dm[MA]; }
  const coBom=new Set(state.bom.map(b=>b.maTP)); const dm=round(2/qc,9);
  state.items.forEach(it=>{ if (!isFinal(it) || it.nhom===G_TPG || NB(it.nhom)===N_DE || !coBom.has(it.ma)) return; if (state.bom.some(b=>b.maTP===it.ma && (b.maNVL===MC || b.maNVL===MA))) return;
    const b={_id:uid()}; F.bom.forEach(k=>b[k]=''); Object.assign(b, {loai:'DM', maTP:it.ma, maNVL:MC, slTP:1, slNVL:dm, ghiChu:''}); state.bom.push(b); nBom++; });
  if (!state.subs.some(s=>s.maNVL===MC && s.maThayThe===MA)) state.subs.push({_id:uid(), maTP:'', maNVL:MC, maThayThe:MA, tuNgay:'', denNgay:'', tyLe:round(qc/qa,9), ghiChu:'Dùng khi màng co thiếu – đỡ quai dép, 1 cái màng co = 1 miếng màng PE foam', kieu:KIEU_THIEU});
  calcCache=null; setTimeout(()=>toast(`Màng co / màng PE foam chuyển sang khâu hoàn thiện (đỡ quai dép): thêm định mức 2 cái/đôi cho ${nBom} mã dép, màng co là mã chính, màng PE foam thay thế khi thiếu; đã bỏ khỏi Bao bì bán hàng. Bấm ▶ Tính giá thành để tính lại.`, 12000), 7200); return nBom+2; }

/* Hộp carton HOCA: không tự xuất theo số đơn online nữa – kế toán tự lập phiếu xuất kho từng ngày ở Xuất dùng chung (một lần) */
function vpHocaPhieu(){ const fx=(state.settings.nhomFix=state.settings.nhomFix||{}); if (store.readOnly || fx.__hocaPhieu) return 0; fx.__hocaPhieu=1; delete state.settings.kenhNgay; const x=(bbCfg().dm||{})['HOCA']; if (x) { x.theo='phieu'; x.dm=''; x.ghiChu='Xuất theo phiếu xuất kho từng ngày – đơn hàng online'; } changed(); return 1; }

/* Đổi mã kho 152-SC → 152-CB (kho NVL đã chuẩn bị) trong toàn bộ dữ liệu: danh mục, số dư, phiếu, lệnh, thiết lập. Chạy sau mỗi lần nạp dữ liệu (kể cả phục hồi từ bản sao lưu cũ) */
const KHO_CB_CU='152-'+'SC', KHO_CB='152-CB';
function vpDoiKhoCB(){ let n=0; const seen=new Set(); const sua=v=>{ n++; return v.split(KHO_CB_CU).join(KHO_CB); };
  const di=o=>{ if (!o || typeof o!=='object' || seen.has(o)) return; seen.add(o);
    if (Array.isArray(o)) { for (let i=0;i<o.length;i++) { const v=o[i]; if (typeof v==='string') { if (v.includes(KHO_CB_CU)) o[i]=sua(v); } else di(v); } return; }
    Object.keys(o).forEach(k=>{ let v=o[k]; if (typeof v==='string') { if (v.includes(KHO_CB_CU)) o[k]=v=sua(v); } else di(v); if (k.includes(KHO_CB_CU)) { const k2=sua(k); if (!(k2 in o)) o[k2]=v; delete o[k]; } }); };
  try { di(state); } catch(e){ console.error(e); } if (n) { try { calcCache=null; calcDirty=true; } catch(e){} } return n; }
{ const goc=fromDocs; fromDocs=function(){ const r=goc.apply(this, arguments); try { if (vpDoiKhoCB() && !store.readOnly) store.schedule(); } catch(e){ console.error(e); } return r; }; }

/* Kho của nhóm Keo pha: 154 → 155-KEO (không còn kho 154). Chạy sau mỗi lần nạp dữ liệu */
function vpDoiKhoKeo(){ let n=0; const CU='154', MOI='155-KEO'; const keo=new Set(); state.items.forEach(i=>{ if (NB(i.nhom)===N_KEO) { keo.add(i.ma); if (i.kho===CU || !i.kho) { i.kho=MOI; n++; } } });
  const S=state.settings||{}; (S.nhomCT||[]).forEach(g=>{ if (g.kho===CU) { g.kho=MOI; n++; } }); if (S.khoNhom) Object.keys(S.khoNhom).forEach(k=>{ if (S.khoNhom[k]===CU) { S.khoNhom[k]=MOI; n++; } });
  Object.entries((state.opening||{}).rows||{}).forEach(([m,o])=>{ if (o && o.kho===CU && keo.has(m)) { o.kho=MOI; n++; } });
  ['issues','sales','purchases','adjustments'].forEach(e=>(state[e]||[]).forEach(x=>{ if (x.kho===CU && keo.has(x.ma||x.maVT)) { x.kho=MOI; n++; } }));
  if (n) { try { calcCache=null; calcDirty=true; } catch(e){} } return n; }
{ const goc=fromDocs; fromDocs=function(){ const r=goc.apply(this, arguments); try { if (vpDoiKhoKeo() && !store.readOnly) store.schedule(); } catch(e){ console.error(e); } return r; }; }

/* Bao bì bán hàng (641): kho 152 → 153-BH (TK 153). Chạy sau mỗi lần nạp dữ liệu */
const KHO_BH='153-BH';
function vpDoiKhoBH(){ let n=0; const bb=new Set(); state.items.forEach(i=>{ if (i.nhom===G_BB641 && (i.kho==='152' || !i.kho || i.kho===KHO_BH)) { bb.add(i.ma); if (i.kho!==KHO_BH) { i.kho=KHO_BH; n++; } } });   /* mã đang ở kho 152-CB (qua khâu chuẩn bị) giữ nguyên */
  (state.settings.nhomCT||[]).forEach(g=>{ if (g.ten===G_BB641 && g.kho!==KHO_BH) { g.kho=KHO_BH; n++; } });
  const doi=(x,ma)=>{ if (x && bb.has(ma) && (x.kho==='152' || !x.kho)) { x.kho=KHO_BH; n++; } };
  Object.entries((state.opening||{}).rows||{}).forEach(([m,o])=>doi(o,m)); ['issues','sales','purchases','adjustments'].forEach(e=>(state[e]||[]).forEach(x=>doi(x, x.ma||x.maVT)));
  if (n) { try { calcCache=null; calcDirty=true; } catch(e){} } return n; }
{ const goc=fromDocs; fromDocs=function(){ const r=goc.apply(this, arguments); try { if (vpDoiKhoBH() && !store.readOnly) store.schedule(); } catch(e){ console.error(e); } return r; }; }

/* Sổ khuôn: nạp 12 bộ khuôn mua năm 2026 theo Sổ chi tiết mua hàng (một lần). Chưa điền mã đế, SL định mức, ngày bắt đầu ép → chưa phân bổ cho tới khi kế toán bổ sung. */
function vpKhuon2026(){ const fx=(state.settings.nhomFix=state.settings.nhomFix||{}); if (store.readOnly || fx.__khuon2026) return 0; fx.__khuon2026=1; const L=state.settings.khuon||(state.settings.khuon=[]); if (L.length) return 0;
  const TM='CÔNG TY TNHH KHUÔN MẪU THÀNH MINH', HD='CÔNG TY TNHH HỮU ĐỈNH';
  [['2026-05-16','00000001',TM,'W_KD_PN-016','Khuôn đế PN-016',1,8000000,''],['2026-05-16','00000001',TM,'W_KD_PN-040','Khuôn đế PN-040',4,32000000,''],
   ['2026-06-06','00000002',TM,'KH_PN-048','Khuôn TPR PN-048',3,25500000,''],['2026-06-06','00000002',TM,'W_KD_PN-049','Khuôn đúc PVC PN-049',4,48000000,''],
   ['2026-06-06','00000002',TM,'KH_PN-050','Khuôn TPR PN-050',3,28500000,''],['2026-06-06','00000002',TM,'KH_C-116','Khuôn phao C-116',3,24000000,''],
   ['2026-06-09','00000003',TM,'KH_PN-051','Khuôn nhôm PN-051',7,89600000,''],['2026-06-13','5',HD,'KH_TD-129','Khuôn thổi hơi TD-129 tăng khuôn',14,175000000,''],
   ['2026-09-07','00000010',TM,'W_KD_PN-02','Khuôn đế PN-02',6,72000000,''],['2026-09-07','00000010',TM,'W_KD_PN-017','Khuôn đế PN-017',3,36000000,''],
   ['2026-09-08','00000011',TM,'W_KD_D023','Khuôn đế D023',5,64000000,''],['2026-09-24','00000012',TM,'W_KD_PN-053','Khuôn đế PN-053',3,25500000,'']
  ].forEach(([ngay,soHD,ncc,ma,ten,sl,tt,gc])=>L.push({id:'kh'+ma.replace(/[^A-Za-z0-9]/g,''), ten, maDe:[], dm1:'', tuNgay:'', denNgay:'', pb0:'', sl0:'', ghiChu:gc, dong:[{ngay,soHD,ncc,ma,ten,sl,tt}]}));
  changed(); return L.length; }

/* Sổ khuôn: bỏ các dòng "Gợi ý mã đế: …" đã nạp sẵn ở cột Ghi chú (một lần) */
function vpKhuonBoGoiY(){ const fx=(state.settings.nhomFix=state.settings.nhomFix||{}); if (store.readOnly || fx.__khuonBoGoiY) return 0; fx.__khuonBoGoiY=1; let n=0; (state.settings.khuon||[]).forEach(b=>{ if (/^Gợi ý mã đế:/.test(b.ghiChu||'')) { b.ghiChu=''; n++; } }); if (n) changed(); return n; }

/* Bảng định mức đế Cty gửi 27/11/2026 (file De.xlsx, 36 đế): chỉnh mặt đế trên / dưới, định mức keo, hộ đổ đế, tên đế thành phẩm theo bảng; bỏ các mã mặt đế không có trong bảng (một lần).
   Mỗi dòng mặt đế: [mã, tên, keo, gam/đôi, hộ đổ đế (M = Đinh Minh Hiền, C = Đinh Công Hiến), có sơn tại Cty]. Keo '' = giữ loại keo đang có (bảng ghi "Keo đen", danh mục chưa có mã keo này). */
const DE1127_TREN=[['DP01','Đế phao 01','KEO_PHE',300,'M',0],['DP03','Đế phao 03','KEO_PHE',300,'M',0],['DPU09','Đế PU 09','KEO_PU',160,'C',1],
  ['DPU013','Đế PU 013','KEO_PU',300,'C',1],['DPU015','Đế PU 015','KEO_PU',170,'C',1],['DPU016','Đế PU 016','KEO_PU',190,'C',0],['DPU017','Đế PU 017','KEO_PU',190,'C',1],['DPU021','Đế PU 021','KEO_PU',200,'C',1],['DPU023','Đế PU 023','KEO_PU',200,'C',1],
  ['DPU026','Đế PU 026','KEO_PU',200,'C',1],['DPU038','Đế PU 038','KEO_PU',220,'C',0],['DZ040','Đế Zin 040','KEO_ZIN',370,'M',1],['DZ051','Đế Zin 051','KEO_PVC',400,'M',1],['DPU042','Đế PU 042','KEO_PU',220,'C',1],['DPU010','Đế PU 010','KEO_PU',200,'C',1],
  ['DPU045','Đế PU 045','KEO_PU',165,'C',1],['DPU048','Đế PU 048','KEO_PU',180,'C',0],['DPU050','Đế PU 050','KEO_PU',215,'C',0],['DP030','Đế phao 030','KEO_PHE',323,'M',0]];
const DE1127_DUOI=[['DD01','Đế dưới 01','KEO_ZIN',350,'M',0],['DD02','Đế dưới 02','KEO_ZIN',240,'M',0],['DD03','Đế dưới 03','KEO_ZIN',100,'M',0],['DD05','Đế dưới 05','KEO_ZIN',200,'M',0],['DD09','Đế dưới 09','KEO_ZIN',200,'C',1],['DD011','Đế dưới 011','KEO_PVC',523,'M',0],
  ['DD013','Đế dưới 013','KEO_PU',220,'C',1],['DD015','Đế dưới 015','KEO_ZIN',350,'C',1],['DD016','Đế dưới 016','KEO_ZIN',220,'C',0],['DD017','Đế dưới 017','KEO_ZIN',250,'C',1],['DD023','Đế dưới 023','KEO_ZIN',230,'C',1],['DD026','Đế dưới 026','KEO_ZIN',250,'C',1],
  ['DD038','Đế dưới 038','KEO_ZIN',280,'C',0],['DD040-1','Đế dưới 040','KEO_PHE',450,'M',0],['DD049','Đế dưới 049','KEO_ZIN',260,'C',0],['DD001','Đế dưới 001','KEO_ZIN',340,'M',0],['DD035','Đế dưới 035','',214,'M',0],['DD014','Đế dưới 014','',318,'M',0],
  ['DD0TPR','Đế dưới TPR','KEO_ZIN',350,'M',0],['DD0VP01','Đế dưới VP 01','KEO_ZIN',300,'M',0],['DD012','Đế dưới 012','KEO_TPR',350,'M',0],['DD022','Đế dưới 022','KEO_PVC',300,'C',1],['DD046','Đế dưới 046','KEO_PVC',270,'M',0],['DD042','Đế dưới 042','KEO_PVC',280,'C',1],
  ['DD010','Đế dưới 010','KEO_PVC',200,'C',1],['DD045','Đế dưới 045','KEO_PVC',260,'C',1],['DD019','Đế dưới 019','KEO_TPR',200,'C',0],['DD048','Đế dưới 048','KEO_TPR',220,'C',0],['DD050','Đế dưới 050','KEO_TPR',220,'C',0],['DD053','Đế dưới 053','KEO_TPR',240,'C',0],
  ['DD030','Đế dưới 030','KEO_PVC',261,'M',0],['DD025','Đế dưới 025','KEO_PVC',336,'M',0],['DD027','Đế dưới 027','KEO_PVC',300,'M',0]];
/* Đế thành phẩm: [mã, tên, mặt trên, mặt dưới] */
const DE1127_TP=[['D01','Đế 01','DP01','DD01'],['D02','Đế 02','DP01','DD02'],['D03','Đế 03','DP03','DD03'],['D05','Đế 05','','DD05'],['D09','Đế 09','DPU09','DD09'],['D011','Đế 011','DP01','DD011'],['D013','Đế 013','DPU013','DD013'],['D015','Đế 015','DPU015','DD015'],
  ['D016','Đế 016','DPU016','DD016'],['D017','Đế 017','DPU017','DD017'],['D021','Đế 021','DPU021',''],['D023','Đế 023','DPU023','DD023'],['D026','Đế 026','DPU026','DD026'],['D038','Đế 038','DPU038','DD038'],['D040-1','Đế 040 (Gia công bên ngoài)','DP01','DD040-1'],['D040','Đế 040','DZ040',''],
  ['D049','Đế 049','DP01','DD049'],['D001','Đế 001','DP01','DD001'],['D035','Đế 035','DP01','DD035'],['D014','Đế 014','DP01','DD014'],['D0TPR','Đế TPR','DP01','DD0TPR'],['D0VP01','Đế VP 01','DP01','DD0VP01'],['D012','Đế 012','DP01','DD012'],['D022','Đế 022','','DD022'],['D051','Đế 051','DZ051',''],
  ['D046','Đế 046','DP01','DD046'],['D042','Đế 042','DPU042','DD042'],['D010','Đế 010','DPU010','DD010'],['D045','Đế 045','DPU045','DD045'],['D019','Đế 019','','DD019'],['D048','Đế 048','DPU048','DD048'],['D050','Đế 050','DPU050','DD050'],['D053','Đế 053','','DD053'],['D030','Đế 030','DP030','DD030'],['D025','Đế 025','DP01','DD025'],['D027','Đế 027','DP01','DD027']];
function vpDe1127(){ const fx=(state.settings.nhomFix=state.settings.nhomFix||{}); if (store.readOnly || fx.__de1127) return 0; fx.__de1127=1;
  const HO={M:'HKD Đinh Minh Hiền', C:'HKD Đinh Công Hiến'}; const R={them:[], dm:[], son:[], ho:[], ten:[], bo:[], giu:[], tp:[]}; const laDM=b=>!b.loai || b.loai==='DM';
  const mau=state.items.find(i=>i.nhom===G_MDT) || {}; const moiItem=(ma,ten,nhom)=>{ const o={}; Object.keys(mau).forEach(k=>{ o[k]=''; }); return Object.assign(o, {_id:uid(), ma, ten, nhom, dvt:'Đôi', kho:'155-MD'}); };
  const lam=(L, nhom, khau, gia)=>L.forEach(([ma,ten,keo,gam,ho,son])=>{ let it=state.items.find(i=>i.ma===ma);
    if (!it) { it=moiItem(ma,ten,nhom); state.items.push(it); R.them.push(ma); } else { if (it.ten!==ten) { R.ten.push(`${ma}: "${it.ten}" → "${ten}"`); it.ten=ten; } if (it.nhom!==nhom) it.nhom=nhom; if (it.kho!=='155-MD') { R.ten.push(`${ma}: kho ${it.kho||'(trống)'} → 155-MD`); it.kho='155-MD'; } }
    /* keo: đúng 1 dòng, đúng loại, đúng gam */
    const B=state.bom.filter(b=>b.maTP===ma && laDM(b)); const K=B.filter(b=>/^KEO_/.test(b.maNVL)); const kg=round(gam/1000,6); const loai = keo || (K[0] && K[0].maNVL) || 'KEO_PVC';
    let giu=K.find(b=>b.maNVL===loai) || K[0];
    if (!giu) { giu={_id:uid(), loai:'DM', maTP:ma, maNVL:loai, slTP:1, slNVL:kg, lanNgay:'', haoHut:'', maThayThe:'', tuNgay:'', denNgay:'', tyLe:'', ghiChu:''}; state.bom.push(giu); if (!R.them.includes(ma)) R.dm.push(`${ma}: thêm ${gam} g ${loai}`); }
    else { const cu=round(num(giu.slNVL)/(num(giu.slTP)||1)*1000,1); if (giu.maNVL!==loai || Math.abs(cu-gam)>0.05) { R.dm.push(`${ma}: ${fmtQ(cu)} g ${giu.maNVL} → ${gam} g ${loai}`); giu.maNVL=loai; giu.slTP=1; giu.slNVL=kg; } }
    K.filter(b=>b!==giu).forEach(b=>{ R.dm.push(`${ma}: bỏ dòng keo thừa ${b.maNVL}`); state.bom=state.bom.filter(x=>x!==b); });
    /* mực sơn: theo cột Sơn của bảng */
    const M=state.bom.filter(b=>b.maTP===ma && laDM(b) && /^MUC/.test(b.maNVL));
    if (!son && M.length) { state.bom=state.bom.filter(b=>!M.includes(b)); R.son.push(`${ma}: bỏ mực sơn (bảng không ghi sơn)`); }
    if (son && !M.length) { state.bom.push({_id:uid(), loai:'DM', maTP:ma, maNVL:'MUC_PU', slTP:1, slNVL:0.025, lanNgay:'', haoHut:'', maThayThe:'', tuNgay:'', denNgay:'', tyLe:'', ghiChu:''}); R.son.push(`${ma}: thêm mực sơn MUC_PU 25 g (bảng ghi sơn tại Cty)`); }
    /* đơn giá đổ đế + hộ */
    const g=state.gcp.find(x=>x.ma===ma && x.khau===khau); if (!g) state.gcp.push({_id:uid(), khau, ma, hkd:HO[ho], donGia:gia, tuNgay:'', denNgay:'', apDung:'Áp dụng', ghiChu:''}); else if (g.hkd!==HO[ho]) { R.ho.push(`${ma}: ${g.hkd||'(trống)'} → ${HO[ho]}`); g.hkd=HO[ho]; } });
  lam(DE1127_TREN, G_MDT, 'Đổ đế mặt trên', 2000); lam(DE1127_DUOI, G_MDD, 'Đổ đế mặt dưới', 1000);
  /* bỏ mã mặt đế không có trong bảng */
  const CO=new Set([...DE1127_TREN, ...DE1127_DUOI].map(x=>x[0])); const op=(state.opening||{}).rows||{};
  state.items.filter(i=>NB(i.nhom)===N_MD && !CO.has(i.ma)).map(i=>i.ma).forEach(ma=>{
    if (state.purchases.some(r=>r.ma===ma) || state.sales.some(r=>r.ma===ma) || op[ma]) { R.giu.push(ma); return; }
    const dung=[...new Set(state.bom.filter(b=>b.maNVL===ma).map(b=>b.maTP))]; const nL=state.orders.filter(o=>o.maTP===ma && !isLocked(kyOf(o.ngayXuatNVL||o.ngaySX))).length;
    state.items=state.items.filter(i=>i.ma!==ma); state.bom=state.bom.filter(b=>b.maTP!==ma && b.maNVL!==ma); state.gcp=state.gcp.filter(g=>g.ma!==ma); state.subs=(state.subs||[]).filter(x=>x.maNVL!==ma && x.maThayThe!==ma);
    state.orders=state.orders.filter(o=>!(o.maTP===ma && !isLocked(kyOf(o.ngayXuatNVL||o.ngaySX)))); Object.values(state.settings.hkdDC||{}).forEach(d=>{ if (d && Array.isArray(d.rows)) d.rows=d.rows.filter(r=>r.ma!==ma); });
    (state.settings.khuon||[]).forEach(b=>{ b.maDe=(b.maDe||[]).filter(x=>x!==ma); });
    R.bo.push(`${ma}${dung.length?` (gỡ khỏi định mức của ${dung.length} mã: ${dung.join(', ')})`:''}${nL?` – xóa ${nL} lệnh`:''}`); });
  /* đế thành phẩm đang có trong danh mục: tên và 2 mặt đế theo bảng */
  DE1127_TP.forEach(([ma,ten,tr,du])=>{ const it=state.items.find(i=>i.ma===ma && NB(i.nhom)===N_DE); if (!it) return; if (it.ten!==ten) { R.tp.push(`${ma}: tên "${it.ten}" → "${ten}"`); it.ten=ten; }
    const can=[tr,du].filter(Boolean); const B=state.bom.filter(b=>b.maTP===ma && laDM(b) && NB((state.items.find(i=>i.ma===b.maNVL)||{}).nhom)===N_MD); const co=B.map(b=>b.maNVL);
    B.filter(b=>!can.includes(b.maNVL)).forEach(b=>{ state.bom=state.bom.filter(x=>x!==b); R.tp.push(`${ma}: bỏ ${b.maNVL}`); });
    can.filter(m=>!co.includes(m)).forEach(m=>{ state.bom.push({_id:uid(), loai:'DM', maTP:ma, maNVL:m, slTP:1, slNVL:1, lanNgay:'', haoHut:'', maThayThe:'', tuNgay:'', denNgay:'', tyLe:'', ghiChu:''}); R.tp.push(`${ma}: thêm ${m}`); }); });
  calcCache=null; changed(); state.settings.de1127=R;
  const n=R.them.length+R.dm.length+R.son.length+R.ho.length+R.ten.length+R.bo.length+R.tp.length;
  setTimeout(()=>toast(`Đã chỉnh mặt đế theo bảng định mức đế 27/11: thêm ${R.them.length} mã, sửa ${R.dm.length+R.son.length} định mức, ${R.ho.length} hộ đổ đế, bỏ ${R.bo.length} mã không có trong bảng. Chạy lại bước 1 và ▶ Tính giá thành.`, 12000), 3000); return n+1; }

/* Bổ sung bảng định mức đế 27/11 theo trả lời của Cty (một lần):
   – DP02, DP011 trong bảng là ghi nhầm mã: mặt trên đúng là DP01 → gộp DP02, DP011 vào DP01 (định mức, lệnh, điều chỉnh khoản trả, số dư) rồi bỏ 2 mã.
   – Chỉ đế ghi "Sơn tại Cty" mới có sơn, đơn giá sơn 1.000 đ/đôi: bổ sung đơn giá Sơn đế cho D010, D045, D022; bỏ đơn giá sơn ở mã không ghi sơn. */
function vpDe1127b(){ const fx=(state.settings.nhomFix=state.settings.nhomFix||{}); if (store.readOnly || fx.__de1127b) return 0; fx.__de1127b=1; const R={gop:[], son:[]}; const DICH='DP01';
  if (state.items.some(i=>i.ma===DICH)) ['DP02','DP011'].forEach(ma=>{ if (!state.items.some(i=>i.ma===ma)) return; let nB=0, nL=0;
    state.bom.forEach(b=>{ if (b.maNVL===ma) { b.maNVL=DICH; nB++; } }); state.bom=state.bom.filter(b=>b.maTP!==ma);
    const seen=new Set(); state.bom=state.bom.filter(b=>{ if (b.maNVL!==DICH) return true; const k=(b.loai||'DM')+'|'+b.maTP; if (seen.has(k)) return false; seen.add(k); return true; });   /* mã nào đã có sẵn DP01 thì không để 2 dòng */
    state.orders.forEach(o=>{ if (o.maTP===ma && !isLocked(kyOf(o.ngayXuatNVL||o.ngaySX))) { o.maTP=DICH; nL++; } });
    Object.values(state.settings.hkdDC||{}).forEach(d=>{ if (d && Array.isArray(d.rows)) d.rows.forEach(r=>{ if (r.ma===ma) r.ma=DICH; }); });
    ['purchases','sales','issues','adjustments'].forEach(e=>(state[e]||[]).forEach(x=>{ if (x.ma===ma) x.ma=DICH; if (x.maVT===ma) x.maVT=DICH; }));
    const op=(state.opening||{}).rows||{}; if (op[ma]) { const a=op[DICH]||(op[DICH]={sl:0, gt:0}); Object.keys(op[ma]).forEach(k=>{ if (typeof op[ma][k]==='number' || /^-?[\d.]+$/.test(String(op[ma][k]))) a[k]=num(a[k])+num(op[ma][k]); }); delete op[ma]; }
    (state.settings.khuon||[]).forEach(b=>{ if ((b.maDe||[]).includes(ma)) b.maDe=[...new Set(b.maDe.map(x=>x===ma?DICH:x))]; });
    state.subs=(state.subs||[]).filter(x=>x.maNVL!==ma && x.maThayThe!==ma); state.gcp=state.gcp.filter(g=>g.ma!==ma); state.items=state.items.filter(i=>i.ma!==ma);
    R.gop.push(`${ma} → DP01: ${nB} dòng định mức, ${nL} lệnh`); });
  /* đơn giá sơn: đúng các mã có sơn theo bảng */
  const HO={M:'HKD Đinh Minh Hiền', C:'HKD Đinh Công Hiến'}; const coSon=new Set(), ho={}; DE1127_TREN.forEach(x=>{ ho[x[0]]=x[4]; if (x[5]) coSon.add(x[0]); });
  DE1127_TP.forEach(([ma,ten,tr,du])=>{ const d=DE1127_DUOI.find(x=>x[0]===du); if (!tr && d && d[5]) { coSon.add(du); ho[du]=d[4]; } });   /* đế chỉ có mặt dưới mà có sơn (D022) → tính sơn vào mặt dưới */
  const laMD=new Set([...DE1127_TREN, ...DE1127_DUOI].map(x=>x[0]));
  coSon.forEach(ma=>{ if (!state.items.some(i=>i.ma===ma)) return; if (!state.gcp.some(g=>g.ma===ma && g.khau==='Sơn đế' && g.hkd!==DV_VINHTHUAN)) { state.gcp.push({_id:uid(), khau:'Sơn đế', ma, hkd:HO[ho[ma]], donGia:1000, tuNgay:'', denNgay:'', apDung:'Áp dụng', ghiChu:''}); R.son.push(`${ma}: thêm đơn giá sơn 1.000 đ`); } });
  state.gcp=state.gcp.filter(g=>{ if (g.khau==='Sơn đế' && g.hkd!==DV_VINHTHUAN && laMD.has(g.ma) && !coSon.has(g.ma)) { R.son.push(`${g.ma}: bỏ đơn giá sơn (bảng không ghi sơn)`); return false; } return true; });
  calcCache=null; changed(); state.settings.de1127b=R;
  if (R.gop.length || R.son.length) setTimeout(()=>toast(`Đã gộp mặt trên DP02, DP011 vào DP01 và chỉnh đơn giá sơn đế theo bảng (${R.gop.length} mã gộp, ${R.son.length} dòng đơn giá sơn). Chạy lại bước 1 và ▶ Tính giá thành.`, 12000), 3400); return R.gop.length+R.son.length+1; }

/* Cty Vĩnh Thuận chỉ sơn đế 040: chuyển phần đã ghi cho DZ051 sang DZ040 (bảng công nợ, lệnh), bỏ đơn giá Vĩnh Thuận của DZ051 (một lần) */
function vpVinhThuan040(){ const fx=(state.settings.nhomFix=state.settings.nhomFix||{}); if (store.readOnly || fx.__vinhThuan040) return 0; fx.__vinhThuan040=1; const H=DV_VINHTHUAN, CU='DZ051', MOI='DZ040'; let sl=0, nL=0;
  const KH=new Set(state.hkdtt.filter(t=>t.hkd===H).map(hkdKhoa));
  Object.entries(state.settings.hkdDC||{}).forEach(([k,d])=>{ if (!KH.has(k) || !d || !Array.isArray(d.rows)) return; const out=[]; d.rows.forEach(r=>{ if (r.ma===CU) { sl+=num(r.sl); const c=out.find(x=>x.ma===MOI && x.ngay===r.ngay && num(x.gia)===num(r.gia)) || d.rows.find(x=>x!==r && x.ma===MOI && x.ngay===r.ngay && num(x.gia)===num(r.gia)); if (c) { c.sl=num(c.sl)+num(r.sl); return; } r.ma=MOI; } out.push(r); }); d.rows=out; });
  state.orders.forEach(o=>{ if (o.maTP===CU && (o.hkd===H || o.hkd2===H || KH.has(o.thamChieu)) && !isLocked(kyOf(o.ngayXuatNVL||o.ngaySX))) { o.maTP=MOI; nL++; } });
  const n0=state.gcp.length; state.gcp=state.gcp.filter(g=>!(g.ma===CU && g.hkd===H)); calcCache=null; changed();
  if (sl || nL || n0!==state.gcp.length) setTimeout(()=>toast(`Cty Vĩnh Thuận chỉ sơn đế 040: đã chuyển ${fmtQ(sl)} đôi từ DZ051 sang DZ040 và bỏ đơn giá Vĩnh Thuận của DZ051. Chạy lại bước 1 và ▶ Tính giá thành.`, 10000), 3800); return sl+nL+1; }

/* Bảng định mức thành phẩm Cty gửi 27/11/2026 (file TP.xlsx, 91 dép + 7 giày): sửa các chỗ khác bảng (một lần).
   Vải, định mức vải, giá gia công giày đều đã khớp. Cột "Công May Quai" chưa đưa vào đơn giá HKD vì hiện chưa có HKD may quai (Cty tự may). */
function vpTP1127(){ const fx=(state.settings.nhomFix=state.settings.nhomFix||{}); if (store.readOnly || fx.__tp1127) return 0; fx.__tp1127=1; const R=[]; const co=ma=>state.items.some(i=>i.ma===ma); const laDM=b=>!b.loai || b.loai==='DM';
  /* 1. Dép da nam DN-110…122: mặt dưới đúng là DD019 (đang ghi DD03) */
  if (co('DD019')) ['110','112','114','115','116','122'].forEach(n=>{ const tp='DAN_DN-'+n; const b=state.bom.find(x=>x.maTP===tp && x.maNVL==='DD03' && laDM(x)); if (!b) return; if (state.bom.some(x=>x.maTP===tp && x.maNVL==='DD019' && laDM(x))) state.bom=state.bom.filter(x=>x!==b); else b.maNVL='DD019'; R.push(`${tp}: mặt dưới DD03 → DD019`); });
  /* 2. Đơn giá gia công khác bảng */
  [['May đế','BTP_DBDMV',13000],['Dán đế + quai','DAN_DBDMV',7000],['Dán đế + quai','DAN_DBMV',8000],['Dán đế + quai','DAN_DNVP02',7000],['Dán đế + quai','DAN_DNVP04',7000],['Dán đế + quai','DAN_DNVP12',17000]].forEach(([khau,ma,gia])=>{
    state.gcp.filter(g=>g.khau===khau && g.ma===ma).forEach(g=>{ if (num(g.donGia)!==gia) { R.push(`${ma} – ${khau.toLowerCase()}: ${fmtN(num(g.donGia))} → ${fmtN(gia)} đ`); g.donGia=gia; } }); });
  /* 3. Phụ kiện, mác */
  if (co('TP_DN-132') && co('KMQGD') && !state.bom.some(b=>b.maTP==='TP_DN-132' && b.maNVL==='KMQGD' && laDM(b))) { state.bom.push({_id:uid(), loai:'DM', maTP:'TP_DN-132', maNVL:'KMQGD', slTP:1, slNVL:2, lanNgay:'', haoHut:'', maThayThe:'', tuNgay:'', denNgay:'', tyLe:'', ghiChu:''}); R.push('TP_DN-132: thêm phụ kiện khóa 2 chiếc'); }
  { const n0=state.bom.length; state.bom=state.bom.filter(b=>!(b.maTP==='TP_DN_CKNK' && b.maNVL==='MAC_MS671' && laDM(b))); if (n0!==state.bom.length) R.push('TP_DN_CKNK: bỏ mác MS671 (bảng không ghi)'); }
  calcCache=null; changed(); state.settings.tp1127=R;
  if (R.length) setTimeout(()=>toast(`Đã chỉnh ${R.length} chỗ theo bảng định mức thành phẩm 27/11 (mặt đế DN-110…122, đơn giá dán / may đế, phụ kiện). Chạy lại bước 1 và ▶ Tính giá thành.`, 12000), 4200); return R.length+1; }

/* Dép VP-12…VP-17 dùng đế 050 (DPU050 + DD050) – bảng thành phẩm ghi thiếu số 0 thành "DPU05 + DD05" (một lần) */
function vpVP12De050(){ const fx=(state.settings.nhomFix=state.settings.nhomFix||{}); if (store.readOnly || fx.__vp12De050) return 0; fx.__vp12De050=1; const co=ma=>state.items.some(i=>i.ma===ma); if (!co('DPU050') || !co('DD050')) return 0; const R=[]; const laDM=b=>!b.loai || b.loai==='DM';
  ['12','13','14','15','16','17'].forEach(n=>{ const tp='DAN_DNVP'+n; if (!co(tp)) return; const B=()=>state.bom.filter(b=>b.maTP===tp && laDM(b));
    state.bom=state.bom.filter(b=>!(b.maTP===tp && laDM(b) && ['DD05','DPU05'].includes(b.maNVL)));
    ['DPU050','DD050'].forEach(m=>{ if (!B().some(b=>b.maNVL===m)) state.bom.push({_id:uid(), loai:'DM', maTP:tp, maNVL:m, slTP:1, slNVL:1, lanNgay:'', haoHut:'', maThayThe:'', tuNgay:'', denNgay:'', tyLe:'', ghiChu:''}); }); R.push(tp); });
  calcCache=null; changed(); if (R.length) setTimeout(()=>toast(`Đã đổi đế của dép VP-12 đến VP-17 sang DPU050 + DD050 (${R.length} mã). Chạy lại bước 1 và ▶ Tính giá thành.`, 10000), 4600); return R.length+1; }

/* Định mức đế KT chốt 26/12/2026 (một lần):
   – D03, D05, D013 chỉ có MẶT TRÊN: DP03 (0,3 kg keo phế), DP05 (0,331 kg keo phế – mã mới), DZ013 (0,3 kg keo PU, tên cũ DPU013); mực PU đế 013 dồn vào mặt trên 0,05 kg/đôi như đế 040, 051. D050 chỉ có MẶT DƯỚI: DD050.
   – Dép VP-12…VP-17: DP03 + DD030.
   Mã không còn dùng (DD03, DD05, DD013) được xóa khi không còn lệnh / tồn / phát sinh nào – với DD013 là sau khi chạy lại toàn bộ (vpDonDeCu). DPU050 giữ mã vì có tồn đầu kỳ, bỏ đơn giá đổ đế để không lập lệnh mới. */
const DE_BO_2612 = ['DD03','DD05','DD013'];
function vpDonDeCu(){ if (store.readOnly || !(state.settings.nhomFix||{}).__de2612) return 0; let n=0; const op=(state.opening||{}).rows||{};
  DE_BO_2612.forEach(ma=>{ if (!state.items.some(i=>i.ma===ma)) return; const lien=state.bom.some(b=>b.maNVL===ma) || !!op[ma] || state.orders.some(o=>o.maTP===ma) || state.hkdbk.some(r=>r.ma===ma) || ['purchases','sales','issues','adjustments'].some(e=>(state[e]||[]).some(x=>x.ma===ma||x.maVT===ma||x.maTP===ma)); if (lien) return;
    state.items=state.items.filter(i=>i.ma!==ma); state.bom=state.bom.filter(b=>b.maTP!==ma); state.gcp=state.gcp.filter(g=>g.ma!==ma); state.subs=(state.subs||[]).filter(x=>x.maNVL!==ma && x.maThayThe!==ma); n++; });
  if (n) calcCache=null; return n; }
function vpDe2612(){ const fx=(state.settings.nhomFix=state.settings.nhomFix||{}); if (store.readOnly || fx.__de2612) return 0; const it=ma=>state.items.find(i=>i.ma===ma); if (!it('KEO_PHE') || !it('KEO_PU')) return 0; fx.__de2612=1; const R=[]; const laDM=b=>!b.loai || b.loai==='DM';
  const dm=(tp,nvl,sl)=>{ const L=state.bom.filter(b=>b.maTP===tp && b.maNVL===nvl && laDM(b)); if (L.length) { L[0].slTP=1; L[0].slNVL=sl; } else state.bom.push({_id:uid(), loai:'DM', maTP:tp, maNVL:nvl, slTP:1, slNVL:sl, lanNgay:'', haoHut:'', maThayThe:'', tuNgay:'', denNgay:'', tyLe:'', ghiChu:''}); };
  /* 1. DPU013 → DZ013 (đổi mã ở mọi nơi, giữ nguyên số liệu) */
  if (it('DPU013') && !it('DZ013')) { const C='DPU013', M='DZ013'; const i=it(C); i.ma=M; i.ten='Đế Zin 013';
    ['bom','subs','orders','gcp','hkdbk','purchases','sales','issues','adjustments'].forEach(e=>(state[e]||[]).forEach(x=>['ma','maTP','maNVL','maVT','maThayThe'].forEach(k=>{ if (x[k]===C) x[k]=M; })));
    Object.values(state.settings.hkdDC||{}).forEach(d=>{ if (d && Array.isArray(d.rows)) d.rows.forEach(r=>{ if (r.ma===C) r.ma=M; }); }); (state.settings.khuon||[]).forEach(b=>{ if ((b.maDe||[]).includes(C)) b.maDe=b.maDe.map(x=>x===C?M:x); });
    const op=(state.opening||{}).rows||{}; if (op[C]) { op[M]=op[C]; delete op[C]; } R.push('DPU013 → DZ013'); }
  if (it('DZ013')) { dm('DZ013','KEO_PU',0.3); if (it('MUC_PU')) dm('DZ013','MUC_PU',0.05); }
  /* 2. D013 bỏ mặt dưới; đơn giá đổ các mặt dưới không còn dùng */
  state.bom=state.bom.filter(b=>!(b.maTP==='D013' && b.maNVL==='DD013' && laDM(b))); state.gcp=state.gcp.filter(g=>!DE_BO_2612.includes(g.ma) && g.ma!=='DPU050'); R.push('D013 chỉ còn mặt trên');
  /* 3. DP05 – mặt trên của D05 */
  if (!it('DP05')) { const mau=it('DP03')||it('DP01')||{}; const o={}; Object.keys(mau).forEach(k=>{ o[k]=''; }); state.items.push(Object.assign(o, {_id:uid(), ma:'DP05', ten:'Đế phao 05', nhom:mau.nhom||G_MDT, dvt:'Đôi', kho:mau.kho||'155-MD'})); R.push('thêm DP05'); }
  dm('DP05','KEO_PHE',0.331); if (!state.gcp.some(g=>g.ma==='DP05')) { const g=state.gcp.find(x=>x.ma==='DP03' && x.khau==='Đổ đế mặt trên'); if (g) state.gcp.push({...g, _id:uid(), ma:'DP05'}); }
  /* 4. VP-12…VP-17: DP03 + DD030 */
  if (it('DP03') && it('DD030')) { let n=0; ['12','13','14','15','16','17'].forEach(x=>{ const tp='DAN_DNVP'+x; if (!it(tp)) return; state.bom=state.bom.filter(b=>!(b.maTP===tp && laDM(b) && [G_MDT,G_MDD].includes((it(b.maNVL)||{}).nhom) && !['DP03','DD030'].includes(b.maNVL))); dm(tp,'DP03',1); dm(tp,'DD030',1); n++; }); if (n) R.push(`VP-12 đến VP-17 dùng DP03 + DD030 (${n} mã)`); }
  vpDonDeCu(); fx.__chay1127=0; calcCache=null; changed(); setTimeout(()=>toast(`Định mức đế 26/12: ${R.join(' · ')}. Bấm Đồng ý ở hộp "Chạy lại toàn bộ" để tính lại giá thành.`, 12000), 4000); return 1; }

/* Bảng định mức KT gửi 28/12/2026 (một lần):
   – Mặt đế có 3 loại: đế nguyên khối (DZ013, DZ040, DZ051), mặt trên, mặt dưới.
   – Sơn: chỉ mặt trên có sơn, nhận trọn 0,05 kg mực/đôi (trước chia 0,025 mỗi mặt); đế nguyên khối cao hơn 50% = 0,075 kg/đôi; mặt dưới không sơn (bỏ mực và đơn giá sơn).
   – Đế 022 = DPU017 + DD022 (DKMLV, DNLQD, DNLQN, DNVP01). Sapo mọi (TP_SPM): đế D001 như các mã giày, vải 0,5 m, gia công trọn gói 48.000 đ. */
function vpDe2812(){ const fx=(state.settings.nhomFix=state.settings.nhomFix||{}); if (store.readOnly || fx.__de2812 || !fx.__de2612) return 0; fx.__de2812=1; const R=[]; const it=ma=>state.items.find(i=>i.ma===ma); const laDM=b=>!b.loai || b.loai==='DM';
  const dong=(tp,nvl)=>state.bom.filter(b=>b.maTP===tp && b.maNVL===nvl && laDM(b)); const bo=(tp,nvl)=>{ state.bom=state.bom.filter(b=>!(b.maTP===tp && b.maNVL===nvl && laDM(b))); };
  const dm=(tp,nvl,sl)=>{ const L=dong(tp,nvl); if (L.length) { L[0].slTP=1; L[0].slNVL=sl; } else state.bom.push({_id:uid(), loai:'DM', maTP:tp, maNVL:nvl, slTP:1, slNVL:sl, lanNgay:'', haoHut:'', maThayThe:'', tuNgay:'', denNgay:'', tyLe:'', ghiChu:''}); };
  const ct=state.settings.nhomCT=Array.isArray(state.settings.nhomCT)?state.settings.nhomCT:[]; if (!ct.some(g=>g.ten===G_DNK)) { const i=ct.findIndex(g=>g.ten===G_MDT); ct.splice(i<0?ct.length:i, 0, {ten:G_DNK, loai:N_MD, kho:'155-MD', ghiChu:'Gia công: Đổ đế mặt trên (đế một mặt, không có mặt dưới)'}); }
  [['DZ013','Đế NK PU 013'],['DZ040','Đế NK Zin 040'],['DZ051','Đế NK Zin 051']].forEach(([ma,ten])=>{ const i=it(ma); if (i) { i.nhom=G_DNK; i.ten=ten; } }); R.push('thêm loại Đế nguyên khối');
  const muc=ma=>state.bom.find(b=>b.maTP===ma && laDM(b) && /^MUC_/.test(b.maNVL)); const datMuc=(ma,sl)=>{ if (it(ma)) dm(ma, (muc(ma)||{}).maNVL||'MUC_PU', sl); };
  ['DZ013','DZ040','DZ051'].forEach(ma=>datMuc(ma,0.075)); ['DPU09','DPU010','DPU015','DPU017','DPU021','DPU023','DPU026','DPU042','DPU045'].forEach(ma=>datMuc(ma,0.05));
  /* mực PVC chỉ có hóa đơn từ 28/07/2026 → định mức mực PVC áp dụng từ ngày đó; mực PU có tồn đầu năm 2026 (hóa đơn 2025) nên áp dụng cả năm */
  const hdPVC=state.purchases.filter(r=>r.ma==='MUC_PVC' && num(r.sl)>0).map(r=>r.ngayNhap).filter(Boolean).sort()[0]; if (hdPVC) state.bom.forEach(b=>{ if (laDM(b) && b.maNVL==='MUC_PVC' && !b.tuNgay) b.tuNgay=hdPVC; });
  const duoi=new Set(state.items.filter(i=>i.nhom===G_MDD).map(i=>i.ma)); state.bom=state.bom.filter(b=>!(duoi.has(b.maTP) && laDM(b) && /^MUC_/.test(b.maNVL))); state.gcp=state.gcp.filter(g=>!(g.khau==='Sơn đế' && duoi.has(g.ma))); R.push('mực sơn chuyển về mặt trên');
  if (it('DPU017')) { ['DKMLV','DNLQD','DNLQN','DNVP01'].forEach(x=>{ if (it('DAN_'+x)) dm('DAN_'+x,'DPU017',1); }); R.push('đế 022 = DPU017 + DD022'); }
  if (it('BTP_SPM') && it('DP01') && it('DD001')) { ['DPU042','DD042','CXL'].forEach(n=>bo('BTP_SPM',n)); dm('BTP_SPM','DP01',1); dm('BTP_SPM','DD001',1); dm('BTP_SPM','KEDA_DE',0.056); if (it('QU_SPM')) dm('QU_SPM','VD_GS02',0.5); state.gcp.forEach(g=>{ if (g.ma==='BTP_SPM' && num(g.donGia)===50000) g.donGia=48000; }); R.push('Sapo mọi theo đế D001'); }
  /* D0TPR, TP_DTN_SQT: giữ mã vì đã bán, ngừng bán từ nay → không làm thêm */
  state.settings.ngungBan=[...new Set([...(state.settings.ngungBan||[]),'D0TPR','TP_DTN_SQT'])]; ['D0TPR','TP_DTN_SQT','DD0TPR','DD012'].forEach(ma=>{ const i=it(ma); if (i && !/ngừng bán/i.test(i.ghiChu||'')) i.ghiChu=[i.ghiChu,'Ngừng bán'].filter(Boolean).join(' · '); }); R.push('D0TPR, TP_DTN_SQT ngừng bán');
  fx.__chay1127=0; calcCache=null; changed(); setTimeout(()=>toast(`Định mức 28/12: ${R.join(' · ')}. Bấm Đồng ý ở hộp "Chạy lại toàn bộ" để tính lại giá thành.`, 12000), 4400); return 1; }

/* Sổ khuôn: mỗi đôi khuôn ước lượng ép được 10.000 đôi đế – điền cho các bộ khuôn chưa có sản lượng định mức (một lần) */
function vpKhuonDM10k(){ const fx=(state.settings.nhomFix=state.settings.nhomFix||{}); if (store.readOnly || fx.__khuonDM10k) return 0; fx.__khuonDM10k=1; let n=0; (state.settings.khuon||[]).forEach(b=>{ if (!(num(b.dm1)>0)) { b.dm1=10000; n++; } });
  if (n) { calcCache=null; changed(); setTimeout(()=>toast(`Sổ khuôn: đã điền sản lượng định mức 10.000 đôi đế / 1 đôi khuôn cho ${n} bộ khuôn.`, 8000), 5000); } return n; }

/* Sổ khuôn: gắn mã đế cho 7 bộ khuôn theo đúng số mẫu (016, 017, 023, 048, 049, 050, 053) – một lần.
   Mỗi mẫu đếm sản lượng theo MẶT DƯỚI (mỗi đôi đế có đúng 1 đôi mặt dưới) để sản lượng = số đôi đế, không bị đếm hai lần.
   Ngày bắt đầu ép để trống: phần mềm tự lấy ngày có lệnh đổ đế đầu tiên kể từ ngày mua khuôn. */
function vpKhuonMaDe(){ const fx=(state.settings.nhomFix=state.settings.nhomFix||{}); if (store.readOnly || fx.__khuonMaDe) return 0; fx.__khuonMaDe=1; const R=[];
  [['PN-016','DD016'],['PN-017','DD017'],['D023','DD023'],['PN-048','DD048'],['PN-049','DD049'],['PN-050','DD050'],['PN-053','DD053']].forEach(([kh,ma])=>{
    const b=(state.settings.khuon||[]).find(x=>(x.dong||[]).some(d=>String(d.ma||'').endsWith(kh)) || String(x.ten||'').endsWith(kh)); if (!b || !state.items.some(i=>i.ma===ma)) return;
    if (!(b.maDe||[]).length) b.maDe=[ma]; const mua=((b.dong||[]).map(d=>d.ngay).filter(Boolean).sort()[0])||'';
    R.push(`${b.ten}: ${b.maDe.join(', ')}`); });
  if (R.length) { calcCache=null; changed(); setTimeout(()=>toast(`Sổ khuôn: đã gắn mã đế cho ${R.length} bộ khuôn. Bấm ▶ Tính giá thành để phân bổ.`, 9000), 5400); } return R.length; }

/* Sổ khuôn: bộ khuôn PN-02 ép đế 02 → gắn mặt dưới DD02 (một lần) */
function vpKhuonDe02(){ const fx=(state.settings.nhomFix=state.settings.nhomFix||{}); if (store.readOnly || fx.__khuonDe02) return 0; fx.__khuonDe02=1; if (!state.items.some(i=>i.ma==='DD02')) return 0;
  const b=(state.settings.khuon||[]).find(x=>(x.dong||[]).some(d=>String(d.ma||'').endsWith('PN-02')) || String(x.ten||'').endsWith('PN-02')); if (!b || (b.maDe||[]).length) return 0; b.maDe=['DD02']; calcCache=null; changed();
  setTimeout(()=>toast('Sổ khuôn: đã gắn bộ khuôn PN-02 với mã đế DD02. Bấm ▶ Tính giá thành để phân bổ.', 8000), 5800); return 1; }

/* Sổ khuôn: bộ khuôn PN-040 ép đế 040 (DZ040), PN-051 ép đế 051 (DZ051) – hai đế này chỉ có một mặt (một lần) */
function vpKhuonDe040051(){ const fx=(state.settings.nhomFix=state.settings.nhomFix||{}); if (store.readOnly || fx.__khuonDe040051) return 0; fx.__khuonDe040051=1; let n=0;
  [['PN-040','DZ040'],['PN-051','DZ051']].forEach(([kh,ma])=>{ if (!state.items.some(i=>i.ma===ma)) return; const b=(state.settings.khuon||[]).find(x=>(x.dong||[]).some(d=>String(d.ma||'').endsWith(kh)) || String(x.ten||'').endsWith(kh)); if (!b || (b.maDe||[]).length) return; b.maDe=[ma]; n++; });
  if (n) { calcCache=null; changed(); setTimeout(()=>toast(`Sổ khuôn: đã gắn mã đế cho ${n} bộ khuôn (PN-040 → DZ040, PN-051 → DZ051). Bấm ▶ Tính giá thành để phân bổ.`, 8000), 6200); } return n; }

/* Sổ khuôn: sản lượng định mức đổi từ 10.000 thành 15.000 đôi đế / 1 đôi khuôn – áp cho các bộ đang để 10.000 hoặc chưa nhập (một lần) */
function vpKhuonDM15k(){ const fx=(state.settings.nhomFix=state.settings.nhomFix||{}); if (store.readOnly || fx.__khuonDM15k) return 0; fx.__khuonDM15k=1; let n=0; (state.settings.khuon||[]).forEach(b=>{ if (!(num(b.dm1)>0) || num(b.dm1)===10000) { b.dm1=15000; n++; } });
  if (n) { calcCache=null; changed(); setTimeout(()=>toast(`Sổ khuôn: đã đổi sản lượng định mức thành 15.000 đôi đế / 1 đôi khuôn cho ${n} bộ khuôn. Bấm ▶ Tính giá thành để tính lại.`, 8000), 6600); } return n; }

/* Định mức NVL có hiệu lực từ ngày NVL có trong kho (KT chốt 28/12/2026: đầu năm 2026 dùng nhưng chưa lấy được hóa đơn).
   Ngày có = 01 ngày đầu năm nếu có tồn đầu kỳ, không thì ngày nhập kho đầu tiên theo hóa đơn của mã đó hoặc của mã thay thế khi thiếu tồn (mực: chỉ xét chính mã đó).
   Không áp cho NVL chính (chiếm từ một nửa giá trị định mức trở lên: vải, hạt nhựa…) để không có lệnh nào thiếu hẳn NVL chính.
   Dòng do phần mềm đặt ngày ghi trong settings.dmTuHD {Mã TP|Mã NVL: ngày}; thêm hóa đơn sớm hơn rồi Chạy lại toàn bộ thì ngày tự dời. Ngày KT nhập tay giữ nguyên. */
function vpDMTheoHD(){ if (store.readOnly) return []; const im=itemMap(); const nho=state.settings.dmTuHD||{}, moi={}; const op=(state.opening||{}).rows||{}; const dau={}; state.purchases.forEach(r=>{ if (num(r.sl)>0 && r.ngayNhap && (!dau[r.ma] || r.ngayNhap<dau[r.ma])) dau[r.ma]=r.ngayNhap; });
  const co=m=> num((op[m]||{}).sl)>0 ? '0' : (dau[m]||''); const thay={}; (state.subs||[]).forEach(x=>{ if (x.kieu===KIEU_THIEU && x.maNVL && x.maThayThe) (thay[x.maNVL]=thay[x.maNVL]||[]).push(x.maThayThe); });
  const ngay=m=>{ const L=[co(m), ...(/^MUC_/.test(m)?[]:(thay[m]||[]).map(co))].filter(Boolean).sort(); return L.length && L[0]!=='0' ? L[0] : ''; };
  const tt=bomTyTrong(), R={};
  state.bom.forEach(b=>{ if (b.loai && b.loai!=='DM') return; const i=im[b.maNVL]; if (!i || isProd(i) || isFinal(i)) return; const kh=b.maTP+'|'+b.maNVL; const cu=nho[kh]; const tay=!!b.tuNgay && b.tuNgay!==cu; if (tay && !(b.maNVL==='MUC_PVC')) return; let d = (tt.get(b)||0)>=0.5 ? '' : ngay(b.maNVL);
    if (d && b.denNgay && d>b.denNgay) d=''; if ((b.tuNgay||'')!==d) { b.tuNgay=d; } if (d) { moi[kh]=d; (R[b.maNVL]=R[b.maNVL]||{ma:b.maNVL, tu:d, n:0}).n++; } });
  state.settings.dmTuHD=moi; calcCache=null; return Object.values(R).sort((a,b)=>a.tu.localeCompare(b.tu)); }

/* 28/12/2026: định mức theo ngày có hóa đơn + sửa cân đối NVL trừ trùng khi 2 HKD cùng làm một mã trong ngày → mời chạy lại (một lần) */
function vpHD2812(){ const fx=(state.settings.nhomFix=state.settings.nhomFix||{}); if (store.readOnly || fx.__hd2812 || !fx.__de2812) return 0; fx.__hd2812=1; fx.__chay1127=0; calcCache=null; changed(); return 1; }

/* Chạy lại toàn bộ trên dữ liệu đang có: bước 1 (chốt theo khoản trả HKD) → bước 2 (hoàn thiện) → chuyển ngày nhập kho → cân đối NVL → lập bảng kê mua HKD.
   Dùng sau khi đổi định mức / đơn giá hàng loạt. Tháng đã khóa không bị thay đổi. Trả về bảng tóm tắt. */
async function vpChayLaiTatCa(){ const W=ms=>new Promise(r=>setTimeout(r,ms)); const B={}; const q=v=>num(v&&v.sl!==undefined?v.sl:v); const buoc=async t=>{ try { showBusy(t); } catch(e){} await W(60); };
  const amList=()=>{ const C=calc(); const im=itemMap(); let nvl=0, tp=0; const ma=new Set(); Object.keys(C.periods).forEach(k=>Object.entries(C.periods[k].close||{}).forEach(([m,v])=>{ if (q(v)<-0.5) { ma.add(m); } })); ma.forEach(m=>{ if (/^NVL|Bao bì|thay thế/i.test((im[m]||{}).nhom||'')) nvl++; else tp++; }); return {nvl, tp}; };
  const ky0=selKy;
  try {
    await buoc('Bước 1/5 – chốt lệnh theo khoản trả HKD…'); vpBoMaTrung(); B.dmHD=vpDMTheoHD(); hkdChotLap('',''); calcCache=null;
    await buoc('Bước 2/5 – lập lệnh hoàn thiện, tính giá thành…'); hkdHoanThien(); calcCache=null; B.am0=amList();
    await buoc('Bước 3/5 – chuyển ngày nhập kho…'); const ks=Object.keys(calc().periods).sort(); let mv=0;
    for (let v=0; v<4; v++) { let n=0; for (const k of ks) { if (!kyXong(k) || isLocked(k)) continue; const P=buildMoveProposal(k); if (!P.rows.length) continue; applyMoveCore(P.rows); n+=P.rows.length; calcCache=null; } mv+=n; if (!n) break; await W(10); }
    genSubOrders(); hkdGanHoDan(); calcCache=null; B.chuyen=mv; B.am1=amList();
    await buoc('Bước 4/5 – cân đối NVL…'); let dc=0; { const n0=state.adjustments.length; state.adjustments=state.adjustments.filter(a=>{ const ka=kyOf(a.ngaySX); return !(a.nguon==='PM' && !kyXong(ka) && !isLocked(ka)); }); if (state.adjustments.length!==n0) calcCache=null; }   /* tháng chưa kết thúc: không cân đối NVL, bỏ cả dòng cân đối PM cũ của tháng đó */
    B.kyChuaXong=ks.filter(k=>!kyXong(k)); for (const k of ks) { if (isLocked(k) || !kyXong(k)) continue; calcCache=null; const p=calc().periods[k]; const a=buildAdjProposal(p); if (!a.rows.length) continue; dc+=applyAdjCore({rows:a.rows}); } calcCache=null; B.canDoi=dc; { const b0=vpBoBTP0(); B.boBTP0=b0.bo; B.cdBTP=b0.cd; } B.am2=amList();
    await buoc('Bước 5/5 – lập bảng kê mua HKD…'); selKy=String(workYear()); const bk=hkdBangKeLap(); selKy=ky0; B.bangKe=bk.n; vpDonDeCu();
    const D=hkdTheoLanTra(); B.khoan=D.rows.length; B.lech=D.rows.filter(x=>Math.abs(x.lech)>=1).length; B.lenh=state.orders.length;
    state.settings.chayLai={luc:new Date().toISOString(), ...B}; calcCache=null; changed();
  } finally { selKy=ky0; try { hideBusy(); } catch(e){} }
  return B; }
function vpChayLaiHoi(){ const fx=(state.settings.nhomFix=state.settings.nhomFix||{}); if (store.readOnly || fx.__chay1127 || $('#modal .modal, #modal h3')) return;
  confirmBox(`<b>Chạy lại toàn bộ?</b><div class="small" style="line-height:1.7;margin-top:6px">Dữ liệu hoặc định mức vừa thay đổi. Bấm <b>Đồng ý</b>, phần mềm tự chạy trên toàn bộ dữ liệu hiện có (từ kỳ bắt đầu đến nay):<br>1. Chốt lệnh theo khoản trả HKD (bước 1) · 2. Lập lệnh hoàn thiện và tính giá thành · 3. Chuyển ngày nhập kho · 4. Cân đối NVL (chỉ các tháng đã kết thúc) · 5. Lập lại bảng kê mua HKD.<br>Lệnh và dòng cân đối NVL cũ ở các tháng chưa khóa sẽ được lập lại (kể cả lệnh nhập tay); các khoản trả đã điều chỉnh tay được giữ. Mất khoảng 1–2 phút, đừng đóng trang.</div>`, async ()=>{
    fx.__chay1127=1; try { const B=await vpChayLaiTatCa(); render();
      modal(`<h3>Đã chạy lại xong</h3><table class="tb" data-noenh="1" style="width:100%"><tbody>
        <tr><td>Lệnh sản xuất</td><td style="text-align:right"><b>${fmtQ(B.lenh)}</b></td></tr>
        <tr><td>Khoản trả HKD khớp tiền</td><td style="text-align:right"><b>${fmtQ(B.khoan-B.lech)} / ${fmtQ(B.khoan)}</b>${B.lech?` – còn ${fmtQ(B.lech)} khoản lệch`:''}</td></tr>
        <tr><td>Phiếu mua chuyển ngày nhập kho</td><td style="text-align:right"><b>${fmtQ(B.chuyen)}</b></td></tr>
        <tr><td>Dòng cân đối NVL</td><td style="text-align:right"><b>${fmtQ(B.canDoi)}</b></td></tr>${B.boBTP0!=null?`<tr><td>Lệnh BTP giá trị 0 không nhập kho · dòng cân đối BTP ở công đoạn sau</td><td style="text-align:right"><b>${fmtQ(B.boBTP0)}</b> · <b>${fmtQ(B.cdBTP)}</b></td></tr>`:''}
        ${(B.dmHD||[]).length?`<tr><td colspan="2" class="small"><b>Định mức áp dụng từ ngày có hóa đơn</b> (${B.dmHD.length} NVL): ${B.dmHD.map(x=>esc(x.ma)+' từ '+fmtD(x.tu)).join(' · ')}</td></tr>`:''}
        <tr><td>Dòng bảng kê mua HKD</td><td style="text-align:right"><b>${fmtQ(B.bangKe)}</b></td></tr>
        <tr><td>Mã còn tồn âm sau khi chạy</td><td style="text-align:right"><b>${fmtQ(B.am2.nvl)}</b> NVL · <b>${fmtQ(B.am2.tp)}</b> BTP / thành phẩm</td></tr>${(B.kyChuaXong||[]).length?`<tr><td colspan="2" class="small mut">Tháng ${B.kyChuaXong.map(k=>fmtKy(k)).join(', ')} chưa kết thúc nên chưa cân đối NVL – tồn âm (nếu có) nằm ở tháng này.</td></tr>`:''}</tbody></table>
        <div class="small mut" style="margin-top:8px">${B.lech?'Khoản lệch: vào Đề xuất sản xuất → tab ① Khoản trả HKD, tick "Chỉ hiện khoản trả bị lệch" để chỉnh. ':''}Chờ góc trên hiện "Đã lưu dữ liệu" rồi xem Giá thành, Nhập – Xuất – Tồn.</div>
        <div style="text-align:right;margin-top:12px"><button class="btn p" id="clDong">Đóng</button></div>`); $('#clDong').onclick=closeModal;
    } catch(e){ console.error(e); fx.__chay1127=0; toast('Chạy lại bị lỗi: '+(e.message||e)+' – báo lại để kiểm tra.', 12000); } });
  const mc=$('#mc'); if (mc) mc.addEventListener('click', ()=>{ fx.__chay1127='bo'; store.schedule(); toast('Đã bỏ qua. Muốn chạy sau: Đề xuất sản xuất → nút "Chạy lại toàn bộ".', 9000); }); }

/* Vải chính thay thế lẫn nhau khi thiếu tồn (xưởng dùng lẫn các loại vải giả da khổ 1m4): thêm dòng NVL thay thế kiểu "Khi NVL gốc thiếu tồn", tỷ lệ 1:1,
   xếp SAU các mã nhóm NVL thay thế đang có (dùng hết mã thay thế riêng trước, rồi mới lấy vải chính khác). Một lần. */
const VAI_CHINH_THAY=['VD_A11','VD_SH','VD_CQ04','VD_CQ07','VD_GS02','VD_GS11','VD_LUXI','VD_270','VD_GS01'];
function vpVaiThayNhau(){ const fx=(state.settings.nhomFix=state.settings.nhomFix||{}); if (store.readOnly || fx.__vaiThayNhau) return 0; fx.__vaiThayNhau=1; const co=new Set(state.items.map(i=>i.ma)); const V=VAI_CHINH_THAY.filter(m=>co.has(m)); let n=0;
  const mau=state.subs.find(x=>x.kieu===KIEU_THIEU) || {};
  V.forEach(goc=>V.forEach(thay=>{ if (goc===thay || state.subs.some(x=>x.maNVL===goc && x.maThayThe===thay && x.kieu===KIEU_THIEU)) return; const o={}; Object.keys(mau).forEach(k=>{ o[k]=''; });
    state.subs.push(Object.assign(o, {_id:uid(), maNVL:goc, maThayThe:thay, tyLe:1, kieu:KIEU_THIEU, ghiChu:'Vải chính dùng lẫn khi thiếu tồn'})); n++; }));
  if (n) { fx.__chay1127=0; calcCache=null; changed(); setTimeout(()=>toast(`Đã khai ${n} dòng thay thế giữa các vải chính (1:1, khi vải gốc thiếu tồn). Chạy lại toàn bộ để áp dụng.`, 10000), 5000); } return n; }

/* Năm 2025 (Cty mới thành lập, bắt đầu mua hàng 17/06/2025, bán từ 15/07/2025; không có gia công ngoài – toàn bộ Cty tự làm):
   nạp mua hàng, bán hàng, chi phí 622/627 năm 2025 từ data/nam-2025.js; lùi Kỳ bắt đầu về 06/2025; thêm mã đế bán D05 và mặt đế DP14 (có bán trong 2025). Một lần. */
async function vpNap2025(){ const fx=(state.settings.nhomFix=state.settings.nhomFix||{}); if (store.readOnly || fx.__nam2025) return 0; 
  try { await loadScriptOnce('data/nam-2025.js'); } catch(e){ console.error(e); return 0; } const D=window.VP_2025; if (!D || !D.mua || !D.ban) return 0; fx.__nam2025=1; const R={mua:0, ban:0, cp:0, ma:[]};
  const im=()=>itemMap(); const laDM=b=>!b.loai || b.loai==='DM'; const dm=(tp,nvl,sl)=>{ if (!state.bom.some(b=>b.maTP===tp && b.maNVL===nvl && laDM(b))) state.bom.push({_id:uid(), loai:'DM', maTP:tp, maNVL:nvl, slTP:1, slNVL:sl, lanNgay:'', haoHut:'', maThayThe:'', tuNgay:'', denNgay:'', tyLe:'', ghiChu:''}); };
  const them=(ma,ten,nhom,kho,mauNhom)=>{ if (im()[ma]) return false; const mau=state.items.find(i=>i.nhom===mauNhom) || state.items[0] || {}; const o={}; Object.keys(mau).forEach(k=>{ o[k]=''; }); state.items.push(Object.assign(o, {_id:uid(), ma, ten, nhom, dvt:'Đôi', kho})); R.ma.push(ma); return true; };
  if (im()['DD05']) { them('D05','Đế 05',N_DE,'155-DE',N_DE); dm('D05','DD05',1); }
  if (them('DP14','Đế phao đen 014',G_MDT,'155-MD',G_MDT) || !state.bom.some(b=>b.maTP==='DP14')) { if (im()['KEO_PHE']) dm('DP14','KEO_PHE',0.3); }
  if (!state.purchases.some(p=>String(p.ngayNhap||'')<'2026')) D.mua.forEach(([nk,nm,hd,ma,sl,dg,tt])=>{ if (!im()[ma]) { R.ma.push('?'+ma); return; } state.purchases.push({_id:uid(), ngayNhap:nk, ngayMua:nm, hoaDon:hd, ncc:'', ma, sl, donGia:dg, tt, kho:(im()[ma].kho||'152'), ghiChu:'', thueSuat:'', thueGTGT:'', ngayGoc:'', tachTu:'', mauSo:'', kyHieu:'', maNCC:''}); R.mua++; });
  if (!state.sales.some(x=>String(x.ngay||'')<'2026')) D.ban.forEach(([ng,hd,ma,sl,dg,ds])=>{ if (!im()[ma]) { R.ma.push('?'+ma); return; } state.sales.push({_id:uid(), ngay:ng, ma, sl, donGia:dg, doanhSo:ds, ghiChu:'', hoaDon:hd, khach:'', kho:(im()[ma].kho||''), kenh:''}); R.ban++; });
  Object.entries(D.cp||{}).forEach(([k,v])=>{ const c=state.costs[k]||(state.costs[k]={}); if (!num(c.c622) && v.c622) { c.c622=v.c622; R.cp++; } if (!num(c.dien) && v.dien) c.dien=v.dien; });
  if (!state.settings.startKy || state.settings.startKy>'2025-06') { state.settings.startKy='2025-06'; if (state.opening) state.opening.ky='2025-06'; }
  fx.__chay1127=0; calcCache=null; changed(); state.settings.nam2025=R; render();
  toast(`Đã nạp dữ liệu năm 2025: ${R.mua} dòng mua hàng, ${R.ban} dòng bán hàng, chi phí 622/627 của ${R.cp} tháng. Kỳ bắt đầu: 06/2025.`, 10000);
  setTimeout(()=>{ try { vpChayLaiHoi(); } catch(e){ console.error(e); } }, 1500); return R.mua+R.ban; }

/* Không giữ dữ liệu năm 2025 trong phần mềm (năm 2025 chỉ lập file Excel riêng): nếu máy đã nạp thì gỡ ra và trả Kỳ bắt đầu về 01/2026; nếu chưa nạp thì đánh dấu để không nạp. Một lần. */
function vpBo2025(){ const fx=(state.settings.nhomFix=state.settings.nhomFix||{}); if (store.readOnly || fx.__bo2025) return 0; fx.__bo2025=1; const daNap = fx.__nam2025===1; fx.__nam2025='bo'; if (!daNap) return 0;
  const cu=d=>String(d||'')<'2026'; const n0=[state.purchases.length, state.sales.length, state.orders.length, state.adjustments.length];
  state.purchases=state.purchases.filter(p=>!cu(p.ngayNhap)); state.sales=state.sales.filter(x=>!cu(x.ngay)); state.orders=state.orders.filter(o=>!cu(o.ngayXuatNVL||o.ngaySX)); state.adjustments=state.adjustments.filter(a=>!cu(a.ngaySX));
  state.issues=(state.issues||[]).filter(x=>!cu(x.ngay)); state.hkdbk=(state.hkdbk||[]).filter(r=>!cu(r.ngay)); Object.keys(state.costs||{}).forEach(k=>{ if (k<'2026') delete state.costs[k]; });
  ['D05','DP14'].forEach(ma=>{ if (state.sales.some(x=>x.ma===ma) || state.bom.some(b=>b.maNVL===ma)) return; state.items=state.items.filter(i=>i.ma!==ma); state.bom=state.bom.filter(b=>b.maTP!==ma); state.gcp=state.gcp.filter(g=>g.ma!==ma); state.orders=state.orders.filter(o=>o.maTP!==ma); });
  if (state.settings.startKy && state.settings.startKy<'2026-01') { state.settings.startKy='2026-01'; if (state.opening) state.opening.ky='2026-01'; }
  if (state.settings.workYear==='2025') state.settings.workYear='2026'; if (Array.isArray(state.settings.daDeXuat)) state.settings.daDeXuat=state.settings.daDeXuat.filter(k=>k>='2026'); if (state.settings.dxSig) Object.keys(state.settings.dxSig).forEach(k=>{ if (k<'2026') delete state.settings.dxSig[k]; });
  delete state.settings.nam2025; fx.__chay1127=0; calcCache=null; changed();
  setTimeout(()=>toast(`Đã gỡ dữ liệu năm 2025 khỏi phần mềm (${n0[0]-state.purchases.length} dòng mua, ${n0[1]-state.sales.length} dòng bán, ${n0[2]-state.orders.length} lệnh). Kỳ bắt đầu: 01/2026. Chạy lại toàn bộ để tính lại năm 2026.`, 12000), 2500); return 1; }

/* Số dư đầu kỳ 2026 = tồn cuối năm 2025 theo bảng giá thành 2025 (NVL, mặt đế, đế và dép thành phẩm làm trước) – nạp một lần */
const TON_DAU_2026 = [['BN_A',220.5371,15110875],['BN_PVC_DD',158.9929,2753117],['D016',1849,44757396],['DD001',23,177527],['DD016',1,6315],['DP01',1,8361],['DPU016',1,12865],['DPU017',100,1606760],['DPU038',608,8297725],['DPU050',30,400683],['DZ051',1,16431],['KEDA_DE',797.467,39871808],['MUC_PU',483.775,67728500],['NH_PU',2967.8,46297680],['PU_A_DT',1171.62,62095860],['PU_B_DT',1069.7182,56695065],['PU_C2_DT',81.3549,12203235],['PU_C3_DT',89.5967,19711274],['TP_DB',4,147971],['TP_DBDMV',10,420427],['TP_DBLM',88,3850704],['TP_DBMC',10,497179],['TP_DBMV',10,421761],['TP_DHQMC',75,2608872],['TP_DHQMV',68,2466212],['TP_DKHQ',50,2318397],['TP_DKMLV',10,384875],['TP_DKTT',10,388261],['TP_DN',59,2360042],['TP_DN-110',135,5508078],['TP_DN-112',10,408006],['TP_DN-114',10,408006],['TP_DN-115',25,1018625],['TP_DN-122',6,267064],['TP_SD',28,1396715],['TP_SDMC',10,498827],['TP_TCDM',10,476781],['VD_DD01',46,3762800]];
function vpTonDau2026(){ const fx=(state.settings.nhomFix=state.settings.nhomFix||{}); if (fx.__tonDau2026 || store.readOnly) return false;
  const im=itemMap(); if (!state.opening.ky) state.opening.ky = state.settings.startKy || '2026-01'; if (!state.settings.startKy) state.settings.startKy = state.opening.ky;
  const thieu=[]; TON_DAU_2026.forEach(([ma,sl,tt])=>{ if (!im[ma]) thieu.push(ma); state.opening.rows[ma]={sl, tt, kho:(im[ma]||{}).kho||''}; });
  fx.__tonDau2026=1; fx.__chay1127=0; state.settings.tonDau2026={n:TON_DAU_2026.length, tt:TON_DAU_2026.reduce((a,x)=>a+x[2],0), thieu}; calcCache=null; changed();
  if (thieu.length) setTimeout(()=>toast('Số dư đầu kỳ 2026: '+thieu.length+' mã chưa có trong danh mục: '+thieu.join(', '), 15000), 3000);
  return true; }

/* Nhựa PU cuộn xốp (NH_PU, kg – tồn từ 2025) thay cho màng co MC_PE khi màng co thiếu: 200 miếng/kg → 1 cuộn màng co (2.400 cái) = 12 kg; ưu tiên trước màng PE foam */
function vpNhuaPUThay(){ const fx=(state.settings.nhomFix=state.settings.nhomFix||{}); if (fx.__nhPUThayMC || store.readOnly) return false; const GOC='MC_PE_A1720301000', THAY='NH_PU'; const im=itemMap(); if (!im[GOC] || !im[THAY]) return false;
  fx.__nhPUThayMC=1; if (state.subs.some(x=>x.maNVL===GOC && x.maThayThe===THAY)) return false;
  const mau=state.subs.find(x=>x.kieu===KIEU_THIEU) || {}; const o={}; Object.keys(mau).forEach(k=>{ o[k]=''; });
  Object.assign(o, {_id:uid(), maTP:'', maNVL:GOC, maThayThe:THAY, tuNgay:'', denNgay:'', tyLe:12, kieu:KIEU_THIEU, ghiChu:'Dùng khi màng co thiếu – ưu tiên 1: nhựa PU cuộn xốp cắt miếng đỡ quai, 200 miếng/kg (1 cuộn màng co = 12 kg)'});
  const i=state.subs.findIndex(x=>x.maNVL===GOC && x.kieu===KIEU_THIEU); if (i>=0) state.subs.splice(i,0,o); else state.subs.push(o);
  fx.__chay1127=0; calcCache=null; changed(); return true; }

/* Tháng chưa kết thúc không cân đối NVL: hỏi chạy lại một lần để bỏ các dòng cân đối đã lập cho tháng đang làm */
function vpBoCD11(){ const fx=(state.settings.nhomFix=state.settings.nhomFix||{}); if (fx.__boCDThangDo || store.readOnly) return false; fx.__boCDThangDo=1;
  const co=state.adjustments.some(a=>a.nguon==='PM' && !kyXong(kyOf(a.ngaySX)) && !isLocked(kyOf(a.ngaySX))); if (co) fx.__chay1127=0; changed(); return true; }

/* Giày (HKD Lê Bảo Toàn làm trọn đến hoàn thiện): số HKD giao nhập thẳng thành phẩm – hỏi chạy lại một lần để áp dụng */
function vpGiayTronGoi(){ const fx=(state.settings.nhomFix=state.settings.nhomFix||{}); if (fx.__giayTronGoi || store.readOnly) return false; fx.__giayTronGoi=1; fx.__chay1127=0; changed(); return true; }

/* Ngưỡng tồn kho 29/11: thành phẩm + BTP cảnh báo 6 tháng (rủi ro 12 tháng), NVL cảnh báo 3 tháng (rủi ro 6 tháng), keo pha không tồn qua ngày – áp vào danh sách đã lưu (nếu có) */
function vpNguong1129(){ const fx=(state.settings.nhomFix=state.settings.nhomFix||{}); if (fx.__nguong1129 || store.readOnly) return false; fx.__nguong1129=1;
  const L=state.settings.nguong; if (Array.isArray(L) && L.length) { const D={}; NGUONG0.forEach(x=>{ D[x.key]=x; }); L.forEach(x=>{ const d=D[x.key]; if (d) { x.max=d.max; x.ghiChu=d.ghiChu; } else if (/^NVL|^Bao bì/.test(x.key||'')) x.max=180; else if (/^TP|^BTP/.test(x.key||'') && x.key!=='BTP: Keo pha') x.max=360; }); NGUONG0.forEach(d=>{ if (!L.some(x=>x.key===d.key)) L.push(Object.assign({},d)); }); }
  calcCache=null; changed(); return true; }

/* Tồn tối thiểu cho NVL chính (29/11): keo PU, keo zin, keo phế, mực, keo dán đế 7 ngày; vải 15 ngày – áp vào danh sách đã lưu (nếu có) */
function vpNguongMin1129(){ const fx=(state.settings.nhomFix=state.settings.nhomFix||{}); if (fx.__nguongMin1129 || store.readOnly) return false; fx.__nguongMin1129=1;
  const L=state.settings.nguong; if (Array.isArray(L) && L.length) { const keys=['NVL: Keo PU','NVL: Keo Zin','NVL: Keo phế','NVL: Keo PVC','NVL: Keo TPR','NVL: Mực','NVL: Dán đế','NVL: Vải']; const iN=L.findIndex(x=>x.key==='NVL');
    keys.forEach(k=>{ const d=NGUONG0.find(x=>x.key===k); const x=L.find(x=>x.key===k); if (x) { x.min=d.min; x.ghiChu=d.ghiChu; } else { const at=L.findIndex(x=>x.key==='NVL'); if (at>=0) L.splice(at,0,Object.assign({},d)); else L.push(Object.assign({},d)); } }); }
  calcCache=null; changed(); return true; }

/* Hạt nhựa đổ đế thay nhau 1:1 khi mã gốc thiếu (29/11): ưu tiên mã đang dư nhiều (hạt PVC màu), rồi các mã còn lại; nhựa phế liệu thiếu thì bù bằng hạt PVC màu, hạt PVC */
const KEO_THAY = {HN_PVC:['HN_PVC_MAU','HN_TPR'], HN_TPR:['HN_PVC_MAU','HN_PVC'], HN_PVC_MAU:['HN_PVC','HN_TPR'], DN_PL:['HN_PVC_MAU','HN_PVC']};
function vpKeoThayNhau(){ const fx=(state.settings.nhomFix=state.settings.nhomFix||{}); if (fx.__keoThayNhau || store.readOnly) return false; fx.__keoThayNhau=1; const co=new Set(state.items.map(i=>i.ma)); const mau=state.subs.find(x=>x.kieu===KIEU_THIEU)||{}; let n=0;
  Object.entries(KEO_THAY).forEach(([g,ds])=>{ if (!co.has(g)) return; ds.forEach(t=>{ if (!co.has(t) || state.subs.some(x=>x.maNVL===g && x.maThayThe===t && !x.maTP)) return; const o={}; Object.keys(mau).forEach(k=>{ o[k]=''; }); Object.assign(o,{_id:uid(), maTP:'', maNVL:g, maThayThe:t, tuNgay:'', denNgay:'', tyLe:1, kieu:KIEU_THIEU, ghiChu:'Hạt nhựa đổ đế thay nhau 1:1 khi mã gốc thiếu'}); state.subs.push(o); n++; }); });
  if (!(state.settings.vpDX||{}).loQuaiTu) { state.settings.vpDX=Object.assign({}, state.settings.vpDX||{}, {loQuaiTu:'2026-07-01'}); }
  fx.__chay1127=0; calcCache=null; changed(); return true; }

/* Quai không có giá (vải bị cân đối hết): lấy bớt một chút vải của các lệnh quai khác cùng tháng, xuất trước hoặc cùng ngày, chia cho lệnh này.
   Mỗi lệnh quai không có giá nhận vải = định mức × tỷ lệ vải thực có của tháng; tổng vải xuất trong tháng không đổi. Chỉ làm cho tháng đã kết thúc, chưa khóa. */
function vpQuaiChiaVai(){ const items=itemMap(); const laVai=m=>NB((items[m]||{}).nhom)===N_VAI; const out={lenh:0, m:0}; const LD='Chia vải cho quai không có giá', LG='Chia bớt vải cho quai khác cùng tháng';
  state.adjustments=state.adjustments.filter(a=>!(a.nguon==='PM' && (a.lyDo===LD || a.lyDo===LG) && !isLocked(kyOf(a.ngaySX)))); calcCache=null; const c=calc();
  Object.keys(c.periods).sort().forEach(k=>{ if (!kyXong(k) || isLocked(k)) return; const P=c.periods[k];
    const Q=P.orders.filter(o=>NB((items[o.maTP]||{}).nhom)===N_QU && o.slTH>0).map(o=>({o, L:(o.lines||[]).filter(l=>laVai(l.maVT))})).filter(x=>x.L.length);
    const dm=sum(Q, x=>sum(x.L, l=>num(l.slDM))), co=sum(Q, x=>sum(x.L, l=>num(l.tong))); if (!(dm>0) || !(co>0)) return; const f=Math.min(1, co/dm);
    const Z=Q.filter(x=>!(x.o.c154>0)).sort((a,b)=>a.o.ngayXuatNVL.localeCompare(b.o.ngayXuatNVL)); if (!Z.length) return;
    const D=[]; Q.filter(x=>x.o.c154>0).forEach(x=>x.L.forEach(l=>{ if (num(l.tong)>1e-6) D.push({o:x.o, ma:l.maVT, con:num(l.tong), d:x.o.ngayXuatNVL}); }));
    Z.forEach(z=>{ const goc=z.L.filter(l=>!l.thayThe); if (!goc.length) return; const can=new Set(); goc.forEach(l=>{ can.add(l.maVT); subThieu(l.maVT, z.o.maTP, z.o.ngayXuatNVL).forEach(s=>can.add(s.maThayThe)); });
      const q0=sum(goc, l=>num(l.slDM)); let r=round(q0*f, 4); const E=D.filter(x=>x.d<=z.o.ngayXuatNVL && can.has(x.ma) && x.con>1e-6); const tot=sum(E, x=>x.con); if (!(tot>0) || !(r>0)) return; r=Math.min(r, tot*0.5);
      E.forEach(x=>{ const g=round(r*x.con/tot, 6); if (g<=1e-6) return; x.con-=g; state.adjustments.push({_id:uid(), ngaySX:x.o.ngaySX, maTP:x.o.maTP, maVT:x.ma, dieuChinh:-g, lyDo:LG, nguon:'PM'}); });
      const ma=goc.map(l=>l.maVT); state.adjustments=state.adjustments.filter(a=>!(a.nguon==='PM' && a.ngaySX===z.o.ngaySX && a.maTP===z.o.maTP && laVai(a.maVT)));
      goc.forEach(l=>{ const q=num(l.slDM); const nhan=round(r*q/q0, 6); if (q-nhan>1e-6) state.adjustments.push({_id:uid(), ngaySX:z.o.ngaySX, maTP:z.o.maTP, maVT:l.maVT, dieuChinh:-round(q-nhan,6), lyDo:LD, nguon:'PM'}); });
      out.lenh++; }); out.m++; });
  calcCache=null; return out; }

/* Bán thành phẩm nhập kho giá trị = 0 (NVL bị cân đối hết, khâu không có phí gia công HKD): không lập lệnh / không nhập kho.
   Công đoạn sau thiếu BTP đó → cân đối giảm lượng BTP xuất dùng (dòng xuất sau cùng giảm trước). Lặp đến khi không còn lệnh BTP giá trị 0.
   Chỉ tháng đã kết thúc, chưa khóa; không đụng lệnh nhập tay. */
function vpBoBTP0(){ const items=itemMap(); const LD='Giảm BTP: lệnh BTP giá trị 0 không nhập kho'; const out={bo:0, cd:0, vong:0}; const laBTP=m=>/^BTP/.test((items[m]||{}).nhom||'') && !isFinal(items[m]);
  state.adjustments=state.adjustments.filter(a=>!(a.nguon==='PM' && a.lyDo===LD && !isLocked(kyOf(a.ngaySX))));
  const GC=new Set(state.gcp.filter(g=>num(g.donGia)>0).map(g=>g.ma)); const coGC=m=>GC.has(m);
  for (let v=0; v<6; v++) { out.vong=v+1; calcCache=null; let c=calc(); const ks=Object.keys(c.periods).sort();
    const bo=[]; ks.forEach(k=>{ if (!kyXong(k) || isLocked(k)) return; c.periods[k].orders.forEach(o=>{ if (laBTP(o.maTP) && o.slTH>0 && !(o.c154>0) && o.o && o.o.nguon!=='Tay' && !((o.o.hkd || o.o.hkd2) && coGC(o.maTP)) /* lệnh HKD có đơn giá gia công giữ lại – khớp khoản trả */ && !(num(o.cGC)>0)) bo.push(o.o); }); });
    if (bo.length) { const B=new Set(bo); state.orders=state.orders.filter(o=>!B.has(o)); out.bo+=bo.length; const con=new Set(state.orders.map(o=>o.ngaySX+'|'+o.maTP));
      state.adjustments=state.adjustments.filter(a=>!(a.nguon==='PM' && bo.some(o=>o.ngaySX===a.ngaySX && o.maTP===a.maTP) && !con.has(a.ngaySX+'|'+a.maTP))); calcCache=null; c=calc(); }
    /* cân đối BTP âm theo ngày */
    const ev={}; const add=(m,e)=>{ (ev[m]=ev[m]||[]).push(e); }; const k0=ks[0]; Object.entries(c.periods[k0].open||{}).forEach(([m,x])=>{ if (laBTP(m) && num(x.sl)) add(m,{d:'0000', q:num(x.sl)}); });
    ks.forEach(k=>{ const P=c.periods[k]; P.orders.forEach(o=>{ if (laBTP(o.maTP) && o.slTH) add(o.maTP,{d:o.ngaySX, q:o.slTH, t:0}); }); P.lines.forEach(l=>{ if (laBTP(l.maVT) && num(l.tong)>0) add(l.maVT,{d:l.ngayXuatNVL, q:-num(l.tong), t:1, l, k:kyOf(l.ngayXuatNVL)}); }); });
    /* điều chỉnh theo khóa (ngày nhập kho | mã | vật tư) áp cho MỖI lệnh cùng khóa → gom phần cần giảm theo khóa rồi chia đều cho số lệnh cùng khóa */
    const TL={}; ks.forEach(k=>c.periods[k].lines.forEach(l=>{ if (!laBTP(l.maVT)) return; const kk=l.ngaySX+'|'+l.maTP+'|'+l.maVT; (TL[kk]=TL[kk]||[]).push(Math.max(0,num(l.tong))); }));
    const mucGiam=(T,R)=>{ const a=T.slice().sort((x,y)=>x-y); const tot=a.reduce((x,y)=>x+y,0); if (R>=tot-1e-9) return a[a.length-1]||0; let con=R, prev=0; for (let i=0;i<a.length;i++) { const nC=a.length-i, step=(a[i]-prev)*nC; if (step>=con) return prev+con/nC; con-=step; prev=a[i]; } return prev; };   /* mức giảm d chung cho các lệnh cùng khóa: Σ min(tồn dòng, d) = R */
    const can={}; Object.entries(ev).forEach(([m,L])=>{ L.sort((a,b)=>a.d.localeCompare(b.d) || (a.t||0)-(b.t||0)); let bal=0; L.forEach(e=>{ bal+=e.q; if (bal<-1e-6 && e.l) { if (!kyXong(e.k) || isLocked(e.k)) return; const g=round(Math.min(-bal, -e.q), 6); if (g<=1e-6) return; const kk=e.l.ngaySX+'|'+e.l.maTP+'|'+m; can[kk]=(can[kk]||0)+g; bal+=g; } }); });
    let n=0; Object.entries(can).forEach(([kk,R])=>{ const [ngaySX,maTP,maVT]=kk.split('|'); const d=round(mucGiam(TL[kk]||[], R), 6); if (d<=1e-6) return; state.adjustments.push({_id:uid(), ngaySX, maTP, maVT, dieuChinh:-d, lyDo:LD, nguon:'PM'}); n++; });
    out.cd+=n; if (!bo.length && !n) break; }
  calcCache=null; return out; }

function vpBTP0Hoi(){ const fx=(state.settings.nhomFix=state.settings.nhomFix||{}); if (fx.__btp0Hoi || store.readOnly) return false; fx.__btp0Hoi=1; fx.__chay1127=0; changed(); return true; }

/* Sapo mọi (TP_SPM) là giày: chuyển sang nhóm TP: Giày hoàn thiện (cách làm theo khâu giữ nguyên) – 02/12 */
function vpSapoGiay(){ const fx=(state.settings.nhomFix=state.settings.nhomFix||{}); if (fx.__sapoGiay || store.readOnly) return false; fx.__sapoGiay=1; fx.__chay1127=0;   /* hỏi chạy lại giá thành */
  const it=state.items.find(i=>i.ma==='TP_SPM'); if (it && it.nhom!=='TP: Giày hoàn thiện') { it.nhom='TP: Giày hoàn thiện'; calcCache=null; } changed(); return true; }

/* Sapo mọi là giày gia công trọn gói HKD Lê Bảo Toàn (như Giày Mọi) – 02/12:
   BTP_SPM = quai + đế + keo (bỏ khâu dán DAN_SPM), giá trọn gói 50.000 đ/đôi; hoàn thiện như Giày Mọi (túi, 2 tem, miếng lót 0,1, phụ liệu 0,04). */
function vpSapoGiay2(){ const fx=(state.settings.nhomFix=state.settings.nhomFix||{}); if (fx.__sapoGiay2 || store.readOnly) return false; fx.__sapoGiay2=1;
  const im=itemMap(); if (!im.TP_SPM || !im.BTP_SPM) return false; const cp=(b,o)=>Object.assign({}, b, {_id:uid()}, o);
  const dan=state.bom.filter(b=>b.maTP==='DAN_SPM' && (b.loai==='DM'||!b.loai)); const btp=state.bom.filter(b=>b.maTP==='BTP_SPM');
  if (dan.length && btp.some(b=>b.maNVL==='DAN_SPM')) { const mau=btp.find(b=>b.maNVL==='DAN_SPM'); state.bom=state.bom.filter(b=>!(b.maTP==='BTP_SPM' && b.maNVL==='DAN_SPM')); dan.forEach(b=>state.bom.push(cp(b,{maTP:'BTP_SPM', loai:mau.loai||b.loai}))); }
  const gm=state.bom.filter(b=>b.maTP==='TP_GM'); if (gm.length) { state.bom=state.bom.filter(b=>b.maTP!=='TP_SPM'); gm.forEach(b=>state.bom.push(cp(b,{maTP:'TP_SPM', maNVL:b.maNVL==='BTP_GM'?'BTP_SPM':b.maNVL}))); }
  const g0=state.gcp.find(g=>g.ma==='BTP_GM' && g.khau===KHAU_GIAY); state.gcp=state.gcp.filter(g=>!['QU_SPM','DAN_SPM','BTP_SPM'].includes(g.ma));
  state.gcp.push(Object.assign({}, g0||{}, {_id:uid(), khau:KHAU_GIAY, ma:'BTP_SPM', hkd:'HKD Lê Bảo Toàn', donGia:50000, tuNgay:'', denNgay:'', apDung:'Áp dụng', ghiChu:'Giá trọn gói – không cộng công dán / may đế'}));
  const it=state.items.find(i=>i.ma==='BTP_SPM'); if (it) it.ten='Sapo mọi (giày hoàn chỉnh – Lê Bảo Toàn)';
  fx.__chay1127=0; calcCache=null; changed(); return true; }

/* 04/12/2026 – Nhập 622 / 6277 điện năm 2026 từ sổ chi tiết TK 622, 6277 (MISA, T01–T11). Theo ngày hạch toán.
   Không nhập "Gia công phun sơn đế" Vĩnh Thuận (6277): đã có ở Thanh toán HKD gia công (khâu Sơn đế) – nhập nữa sẽ tính trùng.
   Chỉ điền tháng còn trống, không ghi đè số người dùng đã nhập. */
function vpCP2026(){ const fx=(state.settings.nhomFix=state.settings.nhomFix||{}); if (fx.__cp2026 || store.readOnly) return false; fx.__cp2026=1;
  const C622={'2026-01':51291500,'2026-02':36439000,'2026-03':39008000,'2026-04':44778000,'2026-05':104701000,'2026-06':98561000,'2026-07':77763000,'2026-08':77974000,'2026-09':75096000,'2026-10':68125000,'2026-11':78315000};
  const DIEN={'2026-01':13867230,'2026-02':4500197,'2026-03':7160883,'2026-04':6790017,'2026-05':6107173,'2026-06':78657602,'2026-07':76342690,'2026-08':62018342,'2026-09':74807743,'2026-10':83909855};
  let n=0; Object.keys({...C622, ...DIEN}).forEach(k=>{ const c=state.costs[k]||(state.costs[k]={}); if (C622[k] && !num(c.c622)) { c.c622=C622[k]; n++; } if (DIEN[k] && !num(c.dien)) { c.dien=DIEN[k]; n++; } });
  if (n) { fx.__chay1127=0; calcCache=null; setTimeout(()=>toast(`Đã nhập chi phí 622 (T01–T11) và 6277 điện (T01–T10) năm 2026 từ sổ chi tiết TK. Bấm Chạy lại toàn bộ để tính lại giá thành.`, 10000), 1500); }
  return true; }

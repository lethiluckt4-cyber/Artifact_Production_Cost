/* Khởi động phần mềm */
'use strict';
// ---------- Khởi động ----------
// ---- Giữ nguyên chỗ đang xem / đang sửa khi trang tải lại (cập nhật phần mềm, F5) ----
const UIKEY='vp_ui'; let uiReady=false, uiT=null;
function captureDraft(){ if (!editRow || !gridEnt) return null; const m=$('#main'); const vals={}; if (curForm && curForm.id===editRow) curForm.el.querySelectorAll(`.ed[data-id="${editRow}"][data-k]`).forEach(d=>{ const x=d.querySelector('.ci'); if (x) vals[d.dataset.k]=x.value; }); m.querySelectorAll(`[data-id="${editRow}"][data-k]`).forEach(el=>{ const k=el.dataset.k; if (el.tagName==='TD' && el.querySelector('select')) return; vals[k] = (el.tagName==='SELECT'||el.tagName==='INPUT') ? el.value : el.textContent; }); const r=(state[gridEnt]||[]).find(x=>x._id===editRow); return {ent:gridEnt, id:editRow, isNew:!!(r&&r._new), sig: r ? rowSig(gridEnt, r) : '', vals}; }
const rowSig = (ent, r) => JSON.stringify((F[ent]||Object.keys(r).filter(k=>k[0]!=='_')).map(k=>r[k]==null?'':String(r[k])));
function uiSnap(){ if (!uiReady) return; try { const m=$('#main'); const ds={}; ['ktab','tab','ptab','hsh','cbt','tlt','xdt','nhom','khDetail','kho','nt','dmt'].forEach(k=>{ if (m.dataset[k]!=null) ds[k]=m.dataset[k]; }); const o={view, selKy, kv:kyByView, search, showAllKy, ds, y:Math.round(window.scrollY), tws:[...m.querySelectorAll('.tw')].map(t=>[t.scrollTop,t.scrollLeft]), t:Date.now(), draft:captureDraft()}; const j=JSON.stringify(o); try { sessionStorage.setItem(UIKEY,j); } catch(e){} try { localStorage.setItem(UIKEY,j); } catch(e){} } catch(e){} }
const uiSnapLater = ()=>{ clearTimeout(uiT); uiT=setTimeout(uiSnap, 250); };
function uiLoad(){ let j=null; try { j=sessionStorage.getItem(UIKEY); } catch(e){} if (!j) { try { j=localStorage.getItem(UIKEY); } catch(e){} } try { const o=JSON.parse(j||'null'); return o && (Date.now()-o.t < 7*864e5) ? o : null; } catch(e){ return null; } }
function uiApply(o){ if (!o) return; if (o.view) view=o.view; if (o.selKy) selKy=o.selKy; if (o.kv && typeof o.kv==='object') kyByView=o.kv; search=o.search||''; showAllKy=!!o.showAllKy; const m=$('#main'); Object.entries(o.ds||{}).forEach(([k,v])=>m.dataset[k]=v); if (o.view==='tongquan') lastView='tongquan'; if (o.view && o.view!=='tongquan') lastView=o.view;
  const d=o.draft; if (d && state[d.ent]) { let r=state[d.ent].find(x=>x._id===d.id) || (d.sig && !d.isNew ? state[d.ent].find(x=>rowSig(d.ent,x)===d.sig) : null); if (r) d.id=r._id; if (!r && d.isNew) { r={_id:d.id, _new:true}; ((GRID[d.ent]||{}).cols||[]).forEach(c=>r[c.k]=''); state[d.ent].unshift(r); } if (r) editRow=d.id; } }
function uiAfter(o){ if (!o) return; const m=$('#main'); const d=o.draft; if (d && editRow===d.id) { Object.entries(d.vals||{}).forEach(([k,v])=>{ const el=m.querySelector(`td[data-id="${d.id}"][data-k="${k}"]`) || m.querySelector(`select[data-id="${d.id}"][data-k="${k}"]`) || document.querySelector(`#modal .ed[data-id="${d.id}"][data-k="${k}"] .ci`); if (!el) return; if (el.tagName==='SELECT'||el.tagName==='INPUT') el.value=v; else el.textContent=v; }); }
  const tws=[...m.querySelectorAll('.tw')]; (o.tws||[]).forEach(([a,b],i)=>{ if (tws[i]) { tws[i].scrollTop=a; tws[i].scrollLeft=b; } }); window.scrollTo(0, o.y||0); setTimeout(()=>{ window.scrollTo(0, o.y||0); (o.tws||[]).forEach(([a,b],i)=>{ if (tws[i]) { tws[i].scrollTop=a; tws[i].scrollLeft=b; } }); if (d && editRow===d.id) toast('Đã mở lại đúng chỗ bạn đang xem – dòng đang sửa vẫn giữ nội dung, bấm Lưu để lưu', 4000); }, 80); }
window.addEventListener('scroll', uiSnapLater, {passive:true}); document.addEventListener('input', uiSnapLater, true); document.addEventListener('change', uiSnapLater, true); document.addEventListener('scroll', e=>{ if (e.target && e.target.classList && e.target.classList.contains('tw')) uiSnapLater(); }, true);
document.addEventListener('visibilitychange', ()=>{ if (document.visibilityState==='hidden') uiSnap(); }); window.addEventListener('pagehide', uiSnap); window.addEventListener('beforeunload', uiSnap);
window.app = { state, calc, napImport, autoGcLots, importDocs: d=>{ fromDocs(d); changed(); selKy=''; render(); }, importAOA, toDocs, render, setKy: k=>{ state.settings.workYear=k.slice(0,4); selKy=k; calcCache=null; render();} };
(async function(){
  $('#main').innerHTML = '<div class="note">Đang tải dữ liệu…</div>';
  try { await store.init(); }
  catch(e){ console.error(e); window.__bootBox && window.__bootBox('<b>⚠ Không tải được dữ liệu.</b> Dữ liệu trên tài khoản không bị ảnh hưởng. Hãy tải lại trang (F5).<br><small>'+esc(e&&e.message||e)+'</small>'); return; }
  window.__bootStep = 'hiển thị';
  // Lần mở đầu tiên, kho dữ liệu còn trống: tự nạp dữ liệu bán hàng 2026 của Việt Phước
  let migLo=null;
  let autoSeeded=false; try { if (!store.readOnly && !Object.keys(store.lastSaved||{}).length && !state.items.length && hasSeed()) { fromDocs(JSON.parse($('#seed').textContent)); state.settings.workYear='2026'; selKy='2026'; calcDirty=false; store.schedule(); autoSeeded=true; } } catch(e){ console.error(e); }
  // Chuyển mã kho cũ (155 / 152) sang mã kho kế toán Việt Phước: 155-TP (thành phẩm), 155-DE (đế), 152, 153
  try { if (!store.readOnly && !state.settings.khoVP) { const im={}; state.items.forEach(i=>{ const b=NB(i.nhom), k=String(i.kho||''); if (['155','1551',''].includes(k) && PROD_NHOM.includes(b)) i.kho='155-TP'; else if (['152','155','1551',''].includes(k) && b==='Bán thành phẩm') i.kho='155-DE'; im[i.ma]=i; });
    const fx=(r,f)=>{ const it=im[r[f]]; if (it && it.kho && ['152','155','1551'].includes(String(r.kho||'')) && String(r.kho)!==it.kho) r.kho=it.kho; };
    [['purchases','ma'],['sales','ma'],['issues','maVT']].forEach(([e,f])=>(state[e]||[]).forEach(r=>fx(r,f)));
    Object.entries((state.opening||{}).rows||{}).forEach(([ma,o])=>{ const it=im[ma]; if (it && it.kho && ['152','155','1551'].includes(String(o.kho||'')) && String(o.kho)!==it.kho) o.kho=it.kho; });
    state.settings.khoVP=1; calcCache=null; store.schedule(); } } catch(e){ console.error(e); }
  let vpSetup=null; try { vpSetup = await vpSetupBoot(); } catch(e){ console.error(e); }
  try { if (!store.readOnly) { const r=vpNhomV2(); if (r.n) store.schedule(); } } catch(e){ console.error(e); }
  try { if (typeof vpNapMua2026==='function' && await vpNapMua2026()) store.schedule(); } catch(e){ console.error(e); }
  try { if (typeof vpNapHKDTT2026B==='function' && await vpNapHKDTT2026B()) store.schedule(); } catch(e){ console.error(e); }
  try { if (typeof vpBoUngTSB==='function' && vpBoUngTSB()) store.schedule(); } catch(e){ console.error(e); }
  try { if (typeof vpNapVinhThuan==='function' && vpNapVinhThuan()) store.schedule(); } catch(e){ console.error(e); }
  try { if (typeof vpVinhThuan2==='function' && vpVinhThuan2()) store.schedule(); } catch(e){ console.error(e); }
  try { if (typeof vpDeBanKhongDan==='function' && vpDeBanKhongDan()) store.schedule(); } catch(e){ console.error(e); }
  try { if (typeof vpBoMaTrung==='function' && vpBoMaTrung()) store.schedule(); } catch(e){ console.error(e); }
  try { if (typeof vpGoDC0808==='function' && vpGoDC0808()) store.schedule(); } catch(e){ console.error(e); }
  try { if (typeof vpGiaDe6==='function' && vpGiaDe6()) store.schedule(); } catch(e){ console.error(e); }
  try { if (typeof vpHoDD049==='function' && vpHoDD049()) store.schedule(); } catch(e){ console.error(e); }
  try { if (typeof vpDmDe042==='function' && vpDmDe042()) store.schedule(); } catch(e){ console.error(e); }
  try { if (typeof vpBoDP046==='function' && vpBoDP046()) store.schedule(); } catch(e){ console.error(e); }
  try { if (typeof vpBoGhiChuDM==='function' && vpBoGhiChuDM()) store.schedule(); } catch(e){ console.error(e); }
  try { if (typeof vpBoGhiChuDM2==='function' && vpBoGhiChuDM2()) store.schedule(); } catch(e){ console.error(e); }
  try { if (typeof vpBoGhiChuDM3==='function' && vpBoGhiChuDM3()) store.schedule(); } catch(e){ console.error(e); }
  try { if (typeof vpBoGhiChuDM4==='function' && vpBoGhiChuDM4()) store.schedule(); } catch(e){ console.error(e); }
  try { if (typeof vpBoGhiChuDM5==='function' && vpBoGhiChuDM5()) store.schedule(); } catch(e){ console.error(e); }
  try { if (typeof vpBoGhiChuDM6==='function' && vpBoGhiChuDM6()) store.schedule(); } catch(e){ console.error(e); }
  try { if (typeof vpMangDoQuai==='function' && vpMangDoQuai()) store.schedule(); } catch(e){ console.error(e); }
  try { if (typeof vpHocaPhieu==='function' && vpHocaPhieu()) store.schedule(); } catch(e){ console.error(e); }
  try { if (typeof vpDoiKhoCB==='function' && vpDoiKhoCB() && !store.readOnly) store.schedule(); } catch(e){ console.error(e); }
  try { if (typeof vpDoiKhoKeo==='function' && vpDoiKhoKeo() && !store.readOnly) store.schedule(); } catch(e){ console.error(e); }
  try { if (typeof vpDoiKhoBH==='function' && vpDoiKhoBH() && !store.readOnly) store.schedule(); } catch(e){ console.error(e); }
  try { if (typeof vpKhuon2026==='function' && vpKhuon2026()) { store.schedule(); toast('Đã nạp 12 bộ khuôn vào Sổ khuôn (CCDC) – bổ sung mã đế, sản lượng định mức và ngày bắt đầu ép để phần mềm phân bổ', 9000); } } catch(e){ console.error(e); }
  try { if (typeof vpKhuonBoGoiY==='function' && vpKhuonBoGoiY()) store.schedule(); } catch(e){ console.error(e); }
  try { if (typeof vpKhuonDM10k==='function' && vpKhuonDM10k()) store.schedule(); } catch(e){ console.error(e); }
  try { if (typeof vpVinhThuan040==='function' && vpVinhThuan040()) store.schedule(); } catch(e){ console.error(e); }
  try { if (typeof vpDe1127b==='function' && vpDe1127b()) store.schedule(); } catch(e){ console.error(e); }
  try { if (typeof vpDe1127==='function' && vpDe1127()) store.schedule(); } catch(e){ console.error(e); }
  try { if (typeof vpTP1127==='function' && vpTP1127()) store.schedule(); } catch(e){ console.error(e); }
  try { if (typeof vpVP12De050==='function' && vpVP12De050()) store.schedule(); } catch(e){ console.error(e); }
  try { if (typeof vpKhuonMaDe==='function' && vpKhuonMaDe()) store.schedule(); } catch(e){ console.error(e); }
  try { if (typeof vpDe2612==='function' && vpDe2612()) store.schedule(); } catch(e){ console.error(e); }
  try { if (typeof vpDe2812==='function' && vpDe2812()) store.schedule(); } catch(e){ console.error(e); }
  try { if (typeof vpHD2812==='function' && vpHD2812()) store.schedule(); } catch(e){ console.error(e); }
  try { if (typeof vpKhuonDe02==='function' && vpKhuonDe02()) store.schedule(); } catch(e){ console.error(e); }
  try { if (typeof vpKhuonDe040051==='function' && vpKhuonDe040051()) store.schedule(); } catch(e){ console.error(e); }
  try { if (typeof vpKhuonDM15k==='function' && vpKhuonDM15k()) store.schedule(); } catch(e){ console.error(e); }
  try { if (typeof vpVaiThayNhau==='function' && vpVaiThayNhau()) store.schedule(); } catch(e){ console.error(e); }
  try { if (typeof vpNapKQ1124==='function') setTimeout(()=>{ try { vpNapKQ1124(); } catch(e){ console.error(e); } }, 3500); } catch(e){ console.error(e); }
  try { if (typeof vpBo2025==='function' && vpBo2025()) store.schedule(); } catch(e){ console.error(e); }
  try { if (typeof vpTonDau2026==='function' && vpTonDau2026()) store.schedule(); } catch(e){ console.error(e); }
  try { if (typeof vpNhuaPUThay==='function' && vpNhuaPUThay()) store.schedule(); } catch(e){ console.error(e); }
  try { if (typeof vpBoCD11==='function' && vpBoCD11()) store.schedule(); } catch(e){ console.error(e); }
  try { if (typeof vpGiayTronGoi==='function' && vpGiayTronGoi()) store.schedule(); } catch(e){ console.error(e); }
  try { if (typeof vpNguong1129==='function' && vpNguong1129()) store.schedule(); } catch(e){ console.error(e); }
  try { if (typeof vpNguongMin1129==='function' && vpNguongMin1129()) store.schedule(); } catch(e){ console.error(e); }
  try { if (typeof vpKeoThayNhau==='function' && vpKeoThayNhau()) store.schedule(); } catch(e){ console.error(e); }
  try { if (typeof vpBTP0Hoi==='function' && vpBTP0Hoi()) store.schedule(); } catch(e){ console.error(e); }
  try { if (typeof vpSapoGiay==='function' && vpSapoGiay()) store.schedule(); } catch(e){ console.error(e); }
  try { if (typeof vpSapoGiay2==='function' && vpSapoGiay2()) store.schedule(); } catch(e){ console.error(e); }
  try { if (typeof vpCP2026==='function' && vpCP2026()) store.schedule(); } catch(e){ console.error(e); }
  try { if (typeof vpChayLaiHoi==='function') setTimeout(()=>{ try { vpChayLaiHoi(); } catch(e){ console.error(e); } }, 7000); } catch(e){ console.error(e); }
  try { if (fillKhoAll()) store.schedule(); } catch(e){}
  try { const a=state.settings.alloc; if (a && Array.isArray(a.cds) && a.cds.length>1) { const ts=a.cds[0].ts||'QD'; const ok=a.cds.every(c=>(c.ts||'QD')===ts) && Math.abs(sum(a.cds,c=>num(c.t622))-1)<1e-6 && Math.abs(sum(a.cds,c=>num(c.t627))-1)<1e-6; if (ok) { const may=a.cds.find(c=>/may/i.test(String(c.ten||''))); const pp=state.settings.planPrm||(state.settings.planPrm={}); if (may && !(num(pp.tyLeMay)>0) && Math.abs(num(may.t622)-0.75)>1e-9) pp.tyLeMay=num(may.t622); state.settings.alloc={cds:[{ten:'Sản xuất',t622:1,t627:1,ts}]}; store.schedule(); } } } catch(e){}
  try { if (!state.settings.cdV2) { const pp=state.settings.planPrm; if (pp && num(pp.canDoi)===1) pp.canDoi=2; state.settings.cdV2=1; calcCache=null; soCTFixed++; } } catch(e){}
  try { if (!store.readOnly) { migLo=migrateLoCat(); if (migLo || soCTFixed) store.schedule(); } } catch(e){ console.error(e); }
  /* Lần mở trước bị treo / bị dừng khi đang vẽ màn hình → lần này không mở lại màn hình cũ (tránh treo lặp lại), về Tổng quan */
  let bootTreo=false; try { bootTreo = localStorage.getItem('vp_boot_dang')==='1'; localStorage.setItem('vp_boot_dang','1'); } catch(e){}
  let uiSaved=null; try { if (!autoSeeded && !bootTreo) { uiSaved=routeBoot(uiLoad()); uiApply(uiSaved); } } catch(e){ console.error(e); } try { routeStart(); } catch(e){ console.error(e); }
  try { startNegPaint(); } catch(e){ console.error(e); }
  try { render(); try { uiAfter(uiSaved); } catch(e){ console.error(e); } uiReady=true; window.__booted = true; setTimeout(()=>{ try { localStorage.removeItem('vp_boot_dang'); } catch(e){} }, 5000); if (bootTreo) setTimeout(()=>toast('Lần mở trước phần mềm bị treo – đã mở về màn hình Tổng quan thay vì màn hình đang xem dở.', 8000), 800); if (vpSetup) setTimeout(()=>toast(`Đã nạp thiết lập 5 khâu Việt Phước: ${vpSetup.items} mã hàng các khâu, ${fmtN(vpSetup.bom)} dòng định mức, ${vpSetup.gcp} đơn giá gia công, ${vpSetup.hkdtt} khoản thanh toán HKD`, 9000), 600); if (migLo && !migLo.skip) setTimeout(()=>toast(`Đã đề xuất lại từ đầu năm theo cách tính mới: DDH đúng SL đơn, ngày cắt lùi theo năng lực; SX cắt ${fmtN(num(planPrm().loMax))} SP/lần khi tồn không đủ bán – đề xuất lại ${migLo.thang.length} tháng (${migLo.xoa} lệnh cũ → ${migLo.moi} lệnh mới). Bấm ▶ Tính giá thành để cập nhật giá thành.`, 9000), autoSeeded?5500:0); if (autoSeeded) toast('Đã nạp dữ liệu bán hàng 2026 của Việt Phước (98 mã, 2.965 dòng bán, 1.055 dòng trả hàng) – Tổng quan đang xem cả năm', 6000); }
  catch(e){ console.error(e); window.__booted = true; try { localStorage.removeItem('vp_boot_dang'); } catch(_){} const m=$('#main'); m.innerHTML = `<div class="note" style="background:#fef2f2;border:1px solid #fca5a5;color:#991b1b"><b>⚠ Màn hình này bị lỗi khi hiển thị</b> (dữ liệu vẫn còn: ${state.items.length} mã hàng, ${state.purchases.length} dòng mua, ${state.orders.length} lệnh SX). Hãy chọn màn hình khác ở menu bên trái và chụp màn hình lỗi gửi lại.<br><small>${esc(e&&e.message||e)}</small></div>`; try{ renderNav(); }catch(_){}} 
})();

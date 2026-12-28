/* [B] Tính giá thành nhiều khâu (Việt Phước): 621 + BTP khâu trước + gia công HKD + 622/627 → 154, NXT, cảnh báo giá mua – bán */
'use strict';
// ---------- Tính toán ----------
function itemMap(){ const m={}; state.items.forEach(i=>m[i.ma]=i); return m; }
function allKys(){
  const s = new Set();
  const add = v => { const k=kyOf(v); if (k && /^\d{4}-\d{2}$/.test(k)) s.add(k); };
  state.purchases.forEach(r=>add(r.ngayNhap)); state.sales.forEach(r=>add(r.ngay)); state.plan.forEach(r=>add(r.ngaySX)); state.orders.forEach(r=>{add(r.ngayXuatNVL); add(r.ngaySX);}); state.issues.forEach(r=>add(r.ngay)); state.gc.forEach(r=>{ add(r.ngayGui); add(r.ngayNhan); });
  Object.keys(state.costs).forEach(k=>add(k));
  if (state.settings.startKy) s.add(state.settings.startKy);
  return [...s].sort();
}
function periodList(){
  let ks = allKys();
  if (!ks.length) { const y=workYear(); if (isRange(selKy)) { const r=rangeOf(selKy); ks=[r.from.slice(0,7), r.to.slice(0,7)]; } else if (selKy && selKy.length===7) ks=[selKy]; else ks=[`${y}-01`,`${y}-12`]; if (state.settings.startKy && state.settings.startKy<ks[0]) ks.unshift(state.settings.startKy); }
  let start = state.settings.startKy || ks[0]; const selEnd = isRange(selKy) ? rangeOf(selKy).to.slice(0,7) : (selKy||''); const end = ks[ks.length-1] > selEnd ? ks[ks.length-1] : (selEnd || ks[ks.length-1]);
  const out=[]; let k=start; let guard=0; while (k <= end && guard++<600) { out.push(k); k=nextKy(k); }
  return out;
}
const isRange = k => typeof k==='string' && k.startsWith('R:');
const rangeOf = k => { const [,a,b]=k.split(':'); return {from:a, to:b}; };
function selHas(d){ if(!d) return false; if (isRange(selKy)) { const r=rangeOf(selKy); return d>=r.from && d<=r.to; } return selKy.length===4 ? d.startsWith(selKy) : d.startsWith(selKy); }
function selKyHas(ky){ if(!ky) return false; if (isRange(selKy)) { const r=rangeOf(selKy); return ky>=r.from.slice(0,7) && ky<=r.to.slice(0,7); } return selKy.length===4 ? ky.startsWith(selKy) : ky===selKy; }
function periodEnd(){ if (!selKy) return '9999-12-31'; if (isRange(selKy)) return rangeOf(selKy).to; return selKy.length===4 ? `${selKy}-12-31` : `${selKy}-${String(daysInMonth(selKy)).padStart(2,'0')}`; }
function bomFor(maTP, loai, date){ const d = date || periodEnd(); return state.bom.filter(b=>b.maTP===maTP && (b.loai||'DM')===(loai||'DM') && (!b.tuNgay || d>=b.tuNgay) && (!b.denNgay || d<=b.denNgay)); }
function subThieu(ma, maTP, d){ const L=state.subs.filter(s=>s.kieu===KIEU_THIEU && s.maNVL===ma && s.maThayThe && (!s.maTP || s.maTP===maTP) && (!s.tuNgay || d>=s.tuNgay) && (!s.denNgay || d<=s.denNgay)); return [...L.filter(s=>s.maTP), ...L.filter(s=>!s.maTP)]; }
function expandBom(maTP, loai, ngaySX){
  // trả về các dòng NVL sau khi áp dụng thay thế (giống công thức Gia thanh)
  const lines=[]; const rows = bomFor(maTP, loai, ngaySX);
  rows.forEach(b=>{
    const cand = state.subs.filter(s=>s.kieu!==KIEU_THIEU && s.maNVL===b.maNVL && s.maThayThe && s.tuNgay && ngaySX>=s.tuNgay && ngaySX<=(s.denNgay||'9999-12-31') && (!s.maTP || s.maTP===maTP));
    const rule = cand.find(s=>s.maTP===maTP) || cand[0] || null;
    const src = rule || b;
    let rr = num(src.tyLe); if (rr>1) rr = rr/100; if (!rr) rr = 1;
    const tu = src.tuNgay, den = src.denNgay || '9999-12-31';
    const act = src.maThayThe && tu && ngaySX >= tu && ngaySX <= den;
    b = Object.assign({}, b, {maThayThe: src.maThayThe, tyLe: src.tyLe});
    if (!act) lines.push({maVT:b.maNVL, dm:num(b.slNVL), haoHut:num(b.haoHut), bom:b});
    else if (rr>=1) lines.push({maVT:b.maThayThe, dm:num(b.slNVL), haoHut:num(b.haoHut), bom:b, thayThe:true});
    else { lines.push({maVT:b.maNVL, dm:num(b.slNVL)*(1-rr), haoHut:num(b.haoHut), bom:b}); lines.push({maVT:b.maThayThe, dm:num(b.slNVL)*rr, haoHut:num(b.haoHut), bom:b, thayThe:true}); }
  });
  return {lines, slTP: rows.length ? num(rows[0].slTP) : 0, lanNgay: rows.length ? num(rows[0].lanNgay) : 0};
}
// ---- [B] Tính giá thành – Công ty Việt Phước (giày dép, 5 khâu: pha keo/đổ đế → quai → dán đế + quai → may đế → hoàn thiện) ----
// Cấp sản xuất: NVL mua = 0; hàng tự sản xuất = 1 + cấp cao nhất của các mã trong định mức (keo 1 → mặt đế 2 → dép đã may 3 → thành phẩm 4…)
function prodLevels(){
  const lv = {}; const tps = [...new Set(state.bom.map(b=>b.maTP))];
  const get = (ma, depth=0) => { if (lv[ma]!=null) return lv[ma]; if (depth>20) return 0; const rows=state.bom.filter(b=>b.maTP===ma); if (!rows.length) return (lv[ma]=0); let m=0; rows.forEach(b=>{ m=Math.max(m, get(b.maNVL, depth+1)); if (b.maThayThe) m=Math.max(m, get(b.maThayThe, depth+1)); }); return (lv[ma]=m+1); };
  tps.forEach(t=>get(t)); return lv;
}
// Cỡ mẻ: định mức có "SL thành phẩm/lần làm" > 1 → sản xuất theo mẻ (định mức cho 1 SP thì không theo mẻ)
function batchSize(maTP, date){ const rows=bomFor(maTP, 'DM', date); const s=rows.length?num(rows[0].slTP):0; return s>1 ? s : 0; }
// Định mức cho 1 đơn vị sản phẩm (Số lượng/SP = SL NVL/lần ÷ SL TP/lần)
function dmPerUnit(maTP, maNVL, date){ return sum(bomFor(maTP,'DM',date).filter(b=>b.maNVL===maNVL), b=>num(b.slTP)?num(b.slNVL)/num(b.slTP):0); }
// Sắp xếp lệnh như sheet Lệnh SX: ngày SX → cấp sản phẩm → thứ tự mã lệnh
function sortedOrders(lv){ lv=lv||prodLevels(); return state.orders.slice().sort((a,b)=>(a.ngaySX||'').localeCompare(b.ngaySX||'') || ((lv[a.maTP]||0)-(lv[b.maTP]||0)) || String(a.maLenh).localeCompare(String(b.maLenh))); }
// SL thực hiện (cột M sheet Lệnh SX): TP = SL kế hoạch + điều chỉnh thùng; BTP = lũy kế kế hoạch + phần điều chỉnh TP quy đổi (làm tròn xuống theo mẻ) − đã thực hiện trước đó
function computeSLTH(){
  const items=itemMap(); const lv=prodLevels(); const ords=sortedOrders(lv); const res={};
  const finals = [...new Set(state.orders.filter(o=>isFinal(items[o.maTP])).map(o=>o.maTP))];
  const manualTP = o => (o.nguon==='Tay'||o.nguon==='PM+tay'||o.nguon==='Excel+tay') ? num(o.slKH)-num(o.slDX) : 0; // thùng sửa tay / thêm tay so với đề xuất → bán thành phẩm tự tính lại
  const adjTP = {}; finals.forEach(f=>adjTP[f]=state.orders.filter(o=>o.maTP===f && (num(o.dieuChinhTP)||manualTP(o))).map(o=>[o.ngaySX, num(o.dieuChinhTP)+manualTP(o)]));
  const cumAdj = (f, d) => sum((adjTP[f]||[]).filter(x=>x[0]<=d), x=>x[1]);
  const consumers = ma => [...new Set(state.bom.filter(b=>b.maNVL===ma).map(b=>b.maTP))];
  const chenh = (ma, d, depth=0) => { if (depth>10) return 0; let raw=0; consumers(ma).forEach(c=>{ const q=dmPerUnit(c, ma, d); if (!q) return; raw += isFinal(items[c]) ? cumAdj(c,d)*q : chenh(c,d,depth+1)*q; }); const bs=batchSize(ma, d); return bs ? Math.trunc(raw/bs)*bs : raw; };
  const hasAdj = finals.some(f=>(adjTP[f]||[]).length);
  const cumKH = {}; const kh = {}; state.orders.forEach(o=>{ (kh[o.maTP]=kh[o.maTP]||[]).push([o.ngaySX, num(o.slKH)]); });
  const done = {};
  ords.forEach(o=>{
    let sl;
    if (true) sl = Math.max(0, num(o.slKH) + num(o.dieuChinhTP)); /* Việt Phước: lệnh của mọi khâu làm đúng SL lệnh + điều chỉnh */
    else { const k = sum((kh[o.maTP]||[]).filter(x=>x[0]<=o.ngaySX), x=>x[1]); const dich = Math.max(0, k + (hasAdj ? chenh(o.maTP, o.ngaySX) : 0)); sl = Math.max(0, round(dich - (done[o.maTP]||0), 9)); }
    done[o.maTP] = (done[o.maTP]||0) + sl;
    const bs = batchSize(o.maTP, o.ngaySX);
    res[o._id] = {slTH: sl, soMeTH: bs ? sl/bs : 0, soMeKH: bs ? num(o.slKH)/bs : 0, bs, cd: (lv[o.maTP]||0) && !isFinal(items[o.maTP]) ? 'BT' : 'TP'};
  });
  return res;
}
// Ngày làm việc (Thứ 2–Thứ 7, trừ ngày nghỉ lễ/chờ việc; Chủ nhật tăng ca được tính)
function calSets(){ const n=new Set(), t=new Set(); state.cal.forEach(r=>{ if(!r.ngay) return; if ((r.loai||'').startsWith('Tăng ca')) t.add(r.ngay); else n.add(r.ngay); }); return {nghi:n, tangCa:t}; }
const dow = d => new Date(d+'T00:00:00').getDay();
const addDays = (d, k) => { const x=new Date(d+'T00:00:00'); x.setDate(x.getDate()+k); return `${x.getFullYear()}-${String(x.getMonth()+1).padStart(2,'0')}-${String(x.getDate()).padStart(2,'0')}`; };
// NETWORKDAYS.INTL(đầu tháng, ngày cuối, chỉ nghỉ Chủ nhật) như file Excel
function netDays(from, to){ if (!from || !to || to<from) return 0; let n=0, d=from, g=0; while (d<=to && g++<800) { if (dow(d)!==0) n++; d=addDays(d,1); } return n; }
const MUCTON0 = [{ngay:365, nd:'Tồn sử dụng trên 1 năm - không mua thêm (NVL quá dư)', pl:'RỦI RO CAO'},{ngay:180, nd:'Tồn sử dụng trên 6 tháng - rủi ro tồn lâu', pl:'RỦI RO CAO'},{ngay:90, nd:'Tồn sử dụng trên 3 tháng - không mua thêm (NVL quá dư)', pl:'CẢNH BÁO'}];
function mucTonList(){ const m=state.settings.mucTon; return (Array.isArray(m)&&m.length?m:MUCTON0).filter(x=>num(x.ngay)>0).slice().sort((a,b)=>num(b.ngay)-num(a.ngay)); }
const ngayLbl = n => { n=+n; if (n>=182 && n<=183) return '6 tháng'; if (n>=365 && n%365===0) return `${n/365} năm`; if (n>=30 && n%30===0) return `${n/30} tháng`; return `${fmtQ(n)} ngày`; };
function nguongFor(it){   /* thứ tự tìm: mã → đúng tên nhóm → nhóm gốc → khóa là phần đầu tên nhóm (vd 'NVL' cho mọi nhóm NVL) → 'Thành phẩm' */
  const L = nguongList(); const f = k => L.find(x=>x.key===k); const nh=String(it.nhom||''); const pre = () => L.filter(x=>x.key && nh.startsWith(x.key)).sort((a,b)=>b.key.length-a.key.length)[0];
  const r = f(it.ma+' (Ngày)') || f(it.ma) || f(nh) || f(NB(nh)) || pre() || (isFinal(it) ? (f('Thành phẩm') || f(dongOf(it)==='DDH' ? 'Thành phẩm theo đơn (DDH)' : 'Thành phẩm may sẵn (SX)')) : null) || {};
  return {max: num(r.max)||null, min: num(r.min)||null};
}
// ---- Lịch làm việc (như sheet Lich của Excel): làm Thứ 2–Thứ 7, nghỉ Chủ nhật và ngày ở Lịch nghỉ; Chủ nhật "Tăng ca" được tính ----
function wdCal(){ const c=calc._wd; if (c && c.n===state.cal.length && c.sig===calSig()) return c; const {nghi, tangCa}=calSets(); const isW=d=>(dow(d)!==0 || tangCa.has(d)) && !nghi.has(d); const o={n:state.cal.length, sig:calSig(), isW, memo:{}}; calc._wd=o; return o; }
function calSig(){ return state.cal.map(r=>r.ngay+r.loai).join('|'); }
const isWorkDay = d => wdCal().isW(d);
// Ngày làm việc gần nhất ≤ d (Excel: INDEX(L_Ngay, MATCH(INDEX(L_LK, d), L_LK, 0)))
function lastWD(d){ let x=d, g=0; while (!isWorkDay(x) && g++<60) x=addDays(x,-1); return x; }
function firstWD(y){ let x=`${y}-01-01`, g=0; while (!isWorkDay(x) && g++<60) x=addDays(x,1); return x; }
function wdOfMonth(ky){ const out=[]; const n=daysInMonth(ky); for (let i=1;i<=n;i++){ const d=`${ky}-${String(i).padStart(2,'0')}`; if (isWorkDay(d)) out.push(d); } return out; }
// Xếp lịch nhập kho thành phẩm theo năng lực ngày: mỗi lệnh (1 lần cắt) may song song; mỗi ngày làm việc năng lực (bộ chuẩn) chia cho các lô
// đang may – lô có ngày cần hàng (Ngày nhập kho TP của lệnh) sớm hơn làm trước; cuối ngày may xong bao nhiêu nhập kho bấy nhiêu.
// Tháng chưa nhập số công nhân (không biết năng lực) → lệnh nhập kho 1 lần vào Ngày nhập kho TP như cũ.
function scheduleTP(TH, items){ const R={}; const L=state.orders.filter(o=>o.ngaySX).map(o=>{ const sl=num((TH[o._id]||{}).slTH); const st0=o.ngayXuatNVL||o.ngaySX; return {o, sl, hs:heSoOf(items[o.maTP])||1, rem:sl, st: st0<=o.ngaySX?st0:o.ngaySX, due:o.ngaySX, out:[]}; }).filter(x=>x.sl>1e-9);
  const capOn = false; /* Việt Phước: nhập kho đúng Ngày nhập kho của lệnh (các khâu do HKD / tổ nội bộ làm, không xếp theo năng lực may) */
  if (!capOn || !L.length) { L.forEach(x=>R[x.o._id]=[{d:x.due, sl:x.sl}]); return {R, on:false}; }
  const cls=x=>x.o.loaiLenh==='MT'?1:0; // lệnh gắn với bán hàng (DDH, SX, tay) làm trước; may tồn kho (MT) lấp phần năng lực còn dư
  L.sort((a,b)=>cls(a)-cls(b) || a.due.localeCompare(b.due) || a.st.localeCompare(b.st) || String(a.o.maLenh||'').localeCompare(String(b.o.maLenh||'')));
  const cc={}; const capOf=ky=>cc[ky]||(cc[ky]=capMonth(ky)); let d=L.reduce((m,x)=>x.st<m?x.st:m, L[0].st); const last=addDays(L.reduce((m,x)=>x.due>m?x.due:m, L[0].due), 120); let g=0;
  // Tăng ca tự động: lệnh gắn với bán hàng phải may xong trước ngày cần hàng – thiếu năng lực thì tăng ca, chia đều các ngày làm việc trước hạn
  const D0=d, idx={}, cum=[0], cwd=[0]; { let x=D0, i=0; while (x<=last && i<1200) { idx[x]=i; const w=isWorkDay(x); const pd=w?(capOf(kyOf(x)).perDay||0):0; cum.push(cum[i]+pd); cwd.push(cwd[i]+(w&&pd>0?1:0)); x=addDays(x,1); i++; } }
  const OT={};
  while (d<=last && g++<1000) { const cm=capOf(kyOf(d)); const act=L.filter(x=>x.rem>1e-9 && x.st<=d);
    if (act.length) { if (cm.perDay>0) { if (isWorkDay(d)) { let cap=cm.perDay;
        { const i0=idx[d]; let W=0, ot=0; for (const x of act) { if (cls(x)) continue; W+=x.rem*x.hs; const i1=idx[x.due<d?d:x.due]; if (i1==null) continue; const n=Math.max(1, cwd[i1+1]-cwd[i0]); const C=cum[i1+1]-cum[i0]; const need=(W-C)/n; if (need>ot) ot=need; } if (ot>1e-9) { ot=Math.ceil(ot-1e-9); cap+=ot; OT[d]=ot; } }
        for (const x of act) { if (cap<=1e-9) break; let q=Math.min(x.rem, cap/x.hs); if (x.rem-q>1e-9) q=Math.floor(q+1e-9); if (q<=1e-9) continue; x.out.push({d, sl:q}); x.rem=round(x.rem-q,9); cap-=q*x.hs; } } }
      else act.filter(x=>x.due<=d).forEach(x=>{ x.out.push({d, sl:x.rem}); x.rem=0; });
      act.filter(x=>x.rem>1e-9 && addDays(x.due,90)<=d).forEach(x=>{ x.out.push({d, sl:x.rem}); x.rem=0; }); }
    if (!L.some(x=>x.rem>1e-9)) break; d=addDays(d,1); }
  L.forEach(x=>{ if (x.rem>1e-9) x.out.push({d:x.due>d?x.due:d, sl:x.rem}); R[x.o._id]=x.out.length?x.out:[{d:x.due, sl:x.sl}]; });
  return {R, on:true, OT}; }
// Đơn giá gia công ngoài (HKD) của một mã tại một ngày: mỗi khâu gia công 1 dòng. Ưu tiên dòng đúng HKD ghi trên lệnh, rồi dòng không ghi HKD, rồi dòng đầu tiên.
// Đơn giá đã nhập là đã duyệt – luôn tính vào giá thành.
const DV_VINHTHUAN='Cty Vĩnh Thuận'; const hoTuLoSon = o => !!o && (state.settings.hoTuLoSon||[DV_VINHTHUAN]).includes(o.hkd);   // gia công phun sơn trọn gói: bên gia công lo mực sơn
const KHAU_DE_HKD=['Đổ đế mặt trên','Đổ đế mặt dưới','Sơn đế'];
// Ngày HKD bắt đầu nhận đổ đế / sơn đế = đầu kỳ gia công sớm nhất trong Thanh toán HKD. Trước ngày đó nhân công Cty tự làm (chi phí qua 622/627), không tính công HKD
function hkdDoDeTu(){ return hkdTuKhau('Sơn đế'); }
// Ngày HKD bắt đầu nhận từng khâu (đổ đế + sơn đế / dán đế + quai / may đế / giày trọn công đoạn) = đầu kỳ gia công sớm nhất của khâu đó trong Thanh toán HKD; '' = chưa có khoản trả nào
function hkdTuKhau(khau){ const nh=k=>/đổ đế|sơn đế/i.test(k||'') ? 'DODE' : String(k||'').trim(); const n=nh(khau); const c=hkdTuKhau.c; const sig=state.hkdtt.length+'|'+(state.hkdtt[state.hkdtt.length-1]||{})._id; if (!c || c.sig!==sig || c.ref!==state.hkdtt) { const m={}; state.hkdtt.forEach(t=>{ if (!t.hkd || t.hkd===DV_VINHTHUAN) return; const k=nh(t.khau); const d=t.tuNgay||t.denNgay||t.ngay; if (d && (!m[k] || d<m[k])) m[k]=d; }); hkdTuKhau.c={sig, ref:state.hkdtt, m}; } return hkdTuKhau.c.m[n]||''; }
function gcDonGia(ma, date, ord){ if (ord && ((ord.o||ord).nguon==='Khau')) return []; const d=date||'9999-12-31'; const by={}; state.gcp.forEach(g=>{ if (g.ma!==ma || (g.tuNgay && d<g.tuNgay) || (g.denNgay && d>g.denNgay)) return; if (g.hkd!==DV_VINHTHUAN) { const tuHKD=hkdTuKhau(g.khau); if (tuHKD && d<tuHKD) return; } (by[g.khau]=by[g.khau]||[]).push(g); });
  return Object.keys(by).sort((a,b)=>KHAU_GC.indexOf(a)-KHAU_GC.indexOf(b)).map(khau=>{ const Lg=by[khau]; const want = khau==='May đế' ? (ord&&(ord.hkd2||ord.hkd)) : (ord&&ord.hkd); const g = Lg.find(x=>want && x.hkd===want) || Lg.find(x=>!x.hkd) || (want && state.gcp.some(x=>x.ma===ma && x.hkd===want) ? null : Lg[0]); if (!g) return null; const cho=false; return {khau, hkd: want || g.hkd || '', donGia: cho?0:num(g.donGia), cho, giaCho:num(g.donGia)}; }).filter(Boolean); }
function calc(){
  if (calcCache) return calcCache;
  state.items.forEach(it=>{ const k = it.kho==='152-CB' ? '152-CB' : ''; if ((it.khoSC||'')!==k) it.khoSC=k; });   // mã chuẩn bị NVL: kho 152-CB (nguyên tấm / cuộn tồn ở 152, đã cắt ở 152-CB)
  const items = itemMap(); const periods = periodList(); const res = {periods:{}, list:periods, warnings:[]};
  const lv = prodLevels(); const TH = computeSLTH(); const A = allocCfg(); const prm = planPrm(); const SCH = scheduleTP(TH, items); res.schedOn = SCH.on; res.OT = SCH.OT||{}; res.otKy = {}; Object.entries(res.OT).forEach(([dd,q])=>{ const k=kyOf(dd); res.otKy[k]=(res.otKy[k]||0)+q; }); res.rcvAll = [];
  const adjMap = {}; state.adjustments.forEach(a=>{ const k=a.ngaySX+'|'+a.maTP+'|'+a.maVT; adjMap[k]=(adjMap[k]||0)+num(a.dieuChinh); });
  state.adjustments.forEach(a=>{ if(!state.orders.some(o=>o.ngaySX===a.ngaySX && o.maTP===a.maTP)) res.warnings.push({loai:'Cân đối NVL', ma:a.maVT, nd:`Cân đối ${a.maVT} ngày ${fmtD(a.ngaySX)} cho ${a.maTP}: không có lệnh SX tương ứng (ngày nhập kho + mã thành phẩm)`}); });
  let prevClose = null; const pendingTP = {}; const gcVal = {}; const lastPrice = {}; const lastGV = {}; const KHUON = (typeof khuonKhoiTao==='function') ? khuonKhoiTao() : {}; // giá BQ gần nhất > 0 – để định giá phần NVL thiếu khi tháng xuất không còn tồn
  const allCodes = new Set([...Object.keys(items)]);
  const gcLots = state.gc.filter(g=>g.maGui && (g.ngayGui||g.ngayNhan));
  gcLots.forEach(g=>{ if (g.ngayNhan && g.ngayGui && g.ngayNhan<g.ngayGui) res.warnings.push({loai:'Gia công ngoài', ma:g.maGui, nd:`Lô ${g.soCT||''}: ngày nhận (${fmtD(g.ngayNhan)}) trước ngày gửi (${fmtD(g.ngayGui)}) – tính như gửi cùng ngày nhận`}); });
  periods.forEach(ky=>{
    const P = {ky, open:{}, nhap:{}, xuat:{}, close:{}, giaVon:{}, pBQ:{}, unitCost:{}, nhapSX:{}, xuatSX:{}, xuatBan:{}, xuatChung:{}, xuatGC:{}, nhapGC:{}, orders:[], lines:[], sales:[], issues:[], gcGui:[], gcNhan:[], cost: state.costs[ky]||{}, rates:{r622:0,r627:0}, sum621:0, sum622:0, sum627:0, sum154:0, sumGC:0, sumBTP:0, gcRows:[], slSX:0, slNK:0, qdNK:0, c154NK:0, slXuat:0, qdXuat:0, ddDK:0, ddCK:0, gcDD:0, thieuTT:0, dmTT:0, doanhSo:0, lai:0, nxt:[], chung:0, cp:{}, unalloc622:0, unalloc627:0};
    if (prevClose===null) { const op = (state.opening.ky===ky) ? state.opening.rows : {}; for (const ma in op) P.open[ma]={sl:op[ma].sl, tt:op[ma].tt}; if (state.opening.ky && state.opening.ky!==ky && ky===periods[0]) res.warnings.push({loai:'Tồn đầu', ma:'', nd:`Kỳ tồn đầu (${fmtKy(state.opening.ky)}) khác kỳ bắt đầu (${fmtKy(ky)})`}); }
    else for (const ma in prevClose) P.open[ma]={sl:prevClose[ma].sl, tt:prevClose[ma].tt};
    const O = ma => P.open[ma] || {sl:0, tt:0};
    const addNhap = (ma, sl, tt) => { const x=P.nhap[ma]||(P.nhap[ma]={sl:0,tt:0}); x.sl+=sl; x.tt+=tt; allCodes.add(ma); };
    const addXuat = (ma, sl) => { P.xuat[ma]=(P.xuat[ma]||0)+sl; allCodes.add(ma); };
    // 1. Mua hàng → Giá BQ mua của tháng (dùng cho NVL, dịch vụ gia công, xuất dùng chung)
    const mua = {};
    state.purchases.filter(r=>kyOf(r.ngayNhap)===ky).forEach(r=>{ addNhap(r.ma, num(r.sl), num(r.tt)); const x=mua[r.ma]||(mua[r.ma]={sl:0,tt:0}); x.sl+=num(r.sl); x.tt+=num(r.tt); if(!items[r.ma]) res.warnings.push({loai:'Mua hàng', ma:r.ma, nd:`Mã ${r.ma} chưa có trong danh mục (ngày ${fmtD(r.ngayNhap)})`}); });
    /* Giá BQ tháng: tồn đầu âm / giá trị âm làm (đầu + mua)/(SL) ra số âm hoặc sai lệch → lấy giá BQ dương gần nhất (hoặc giá mua trong tháng) */
    const bqOK = (tt,sl) => sl>1e-9 && tt>0 ? tt/sl : null;
    allCodes.forEach(ma=>{ const o=O(ma), m=mua[ma]||{sl:0,tt:0}; const den=o.sl+m.sl; let g = (o.sl>=-1e-9 && o.tt>=-0.5) ? (den ? (o.tt+m.tt)/den : 0) : null; if (g==null || g<0 || den<=1e-9) g = bqOK(m.tt,m.sl) ?? lastPrice[ma] ?? bqOK(o.tt,o.sl) ?? 0; P.pBQ[ma] = g; }); /* tháng không có hàng (tồn đầu 0, không nhập) → giá BQ gần nhất */
    /* Tồn đầu âm (đã xuất trước khi có hàng): phần giá trị còn thiếu U = SL âm × giá tháng này + giá trị tồn đầu → tính vào 621 tháng này (bù cho lượng đã xuất trước) */
    P.uAdj = {}; allCodes.forEach(ma=>{ const it=items[ma]; if (isProd(it)||isFinal(it)) return; const o=O(ma); if (o.sl<-1e-9 && P.pBQ[ma]>0) { const U=-o.sl*P.pBQ[ma]+o.tt; if (Math.abs(U)>0.5) P.uAdj[ma]=U; } });
    // 2. Gia công ngoài: gửi đi (xuất vải thô theo giá BQ tháng gửi) → nhận về (nhập vải in = vải gửi + phí gia công theo giá BQ dịch vụ tháng nhận)
    gcLots.forEach(g=>{ const dGui=gcGuiDate(g); if (kyOf(dGui)!==ky) return; const sl=num(g.slGui), dg=P.pBQ[g.maGui]||0, v=sl*dg; gcVal[g._id]=v; addXuat(g.maGui, sl); P.xuatGC[g.maGui]=(P.xuatGC[g.maGui]||0)+sl; P.gcGui.push({g, ma:g.maGui, ngay:dGui, sl, dg, tt:v}); if (!items[g.maGui]) res.warnings.push({loai:'Gia công ngoài', ma:g.maGui, nd:`Mã gửi ${g.maGui} chưa có trong danh mục`}); if (sl>0 && !dg) res.warnings.push({loai:'Gia công ngoài', ma:g.maGui, nd:`Lô ${g.soCT||''} gửi ${fmtD(dGui)}: ${g.maGui} chưa có giá (không tồn đầu, không mua)`}); });
    const gcN = {};
    gcLots.filter(g=>g.ngayNhan && kyOf(g.ngayNhan)===ky).forEach(g=>{ const slDV=num(g.slDV); const dgDV = g.maDV ? (P.pBQ[g.maDV]||0) : 0; const vDV = slDV*dgDV; if (g.maDV && slDV) { addXuat(g.maDV, slDV); P.xuatGC[g.maDV]=(P.xuatGC[g.maDV]||0)+slDV; }
      const vG = gcVal[g._id]||0; const v = vG+vDV; const sl=num(g.slNhan); addNhap(g.maNhan, sl, v); const x=gcN[g.maNhan]||(gcN[g.maNhan]={sl:0,tt:0}); x.sl+=sl; x.tt+=v; P.nhapGC[g.maNhan]=(P.nhapGC[g.maNhan]||0)+sl;
      P.gcNhan.push({g, ma:g.maNhan, ngay:g.ngayNhan, sl, vGui:vG, dgDV, vDV, tt:v, dg: sl? v/sl : 0}); if (!items[g.maNhan]) res.warnings.push({loai:'Gia công ngoài', ma:g.maNhan, nd:`Mã nhận về ${g.maNhan} chưa có trong danh mục`}); });
    for (const ma in gcN) { const o=O(ma), m=mua[ma]||{sl:0,tt:0}, x=gcN[ma]; const den=o.sl+m.sl+x.sl; let g = den ? (o.tt+m.tt+x.tt)/den : 0; if (g<0 || (o.sl<-1e-9)) g = bqOK(m.tt+x.tt, m.sl+x.sl) ?? lastPrice[ma] ?? 0; P.pBQ[ma] = g; }
    for (const ma in P.pBQ) if (P.pBQ[ma]>0) lastPrice[ma]=P.pBQ[ma];
    P.gcDD = sum(gcLots.filter(g=>kyOf(gcGuiDate(g))<=ky && (!g.ngayNhan || kyOf(g.ngayNhan)>ky)), g=>gcVal[g._id]||0);
    // Lệnh xuất NVL tháng trước, nhập kho tháng này (dở dang đầu kỳ chuyển thành thành phẩm)
    P.ddDK = sum(Object.keys(pendingTP).filter(k=>k>=ky), k=>sum(pendingTP[k], x=>x.tt)); P.rcv = [...(pendingTP[ky]||[])];
    if (pendingTP[ky]) pendingTP[ky].forEach(x=>{ addNhap(x.ma, x.sl, x.tt); const y=P.nhapSX[x.ma]||(P.nhapSX[x.ma]={sl:0,tt:0}); y.sl+=x.sl; y.tt+=x.tt; if (x.fin) { P.slNK+=x.sl; P.qdNK+=x.qd; } P.c154NK+=x.tt; });
    // 3. Xuất dùng chung: loại 627 → cộng vào 627 của tháng; loại 641 chỉ trừ kho
    //    + bao bì bán hàng tự tính theo định mức × số đôi bán của kênh (Xuất dùng chung → ⚙ Bao bì bán hàng); vật tư nhóm "Dùng chung SX: PB công đoạn 1" → 627 phân bổ riêng cho khâu 1
    const bbA = bbAutoIssues(ky); P.bbAuto = bbA;
    P.chungK1 = 0;
    [...state.issues.filter(r=>kyOf(r.ngay)===ky), ...bbA.rows].forEach(r=>{ const dg=P.pBQ[r.maVT]||0; const v=num(r.sl)*dg; const c627=is627(r); const k1 = c627 && (items[r.maVT]||{}).nhom===G_DCK1; if (k1) P.chungK1+=v; else if (c627) P.chung+=v; else P.chi641=(P.chi641||0)+v; P.issues.push({r, ma:r.maVT, sl:num(r.sl), dg, tt:v, loai:c627?'627':'641', k1, auto:!!r.auto}); });
    if (bbA.chuaKenh>0) res.warnings.push({loai:'Bao bì bán hàng', ma:ky, nd:`Tháng ${fmtKy(ky)}: ${fmtQ(bbA.chuaKenh)} đôi bán chưa rõ kênh (thiếu tên khách hàng / Kênh bán) – chưa tự tính bao bì theo kênh; bổ sung tên khách (Shopee, TikTok = online) hoặc cột Kênh bán ở dữ liệu bán hàng`});
    const c622 = costSum(P.cost,'622'), c627 = costSum(P.cost,'627') + P.chung + P.chungK1;
    P.cp = {c622, c627, gas:P.chung+P.chungK1, gasK1:P.chungK1};
    // Tồn theo ngày để cân đối NVL tự động (không xuất vượt tồn tại ngày xuất – như Excel, Thông số "Cân đối NVL tự động")
    const evD = {}; const pushE=(ma,d,q)=>{ if(!ma||!d) return; (evD[ma]=evD[ma]||[]).push([d,q]); };
    state.purchases.filter(r=>kyOf(r.ngayNhap)===ky).forEach(r=>pushE(r.ma, r.ngayNhap, num(r.sl)));
    P.gcNhan.forEach(x=>{ pushE(x.ma, x.ngay, x.sl); if (x.g.maDV && num(x.g.slDV)) pushE(x.g.maDV, x.ngay, -num(x.g.slDV)); });
    P.gcGui.forEach(x=>pushE(x.ma, x.ngay, -x.sl));
    state.sales.filter(r=>kyOf(r.ngay)===ky).forEach(r=>pushE(r.ma, r.ngay, -num(r.sl)));
    P.issues.forEach(x=>pushE(x.ma, x.r.ngay, -x.sl));
    const used = {}; const availAt = (ma, d) => O(ma).sl + sum((evD[ma]||[]).filter(e=>e[0]<=d), e=>e[1]) - (used[ma]||0);
    const cdMode = num(prm.canDoi); const isVaiNVL = it => !!it && (NBit(it)===N_VAI || NB(it.nhom)==='Bán thành phẩm'); // 2 = chỉ vải & vải in không âm (phụ liệu được âm), 1 = mọi NVL, 0 = tắt
    // 4. Lệnh SX xuất NVL trong kỳ (theo ngày xuất NVL), mọi khâu. Tính theo CẤP: khâu trước tính xong, nhập kho, rồi khâu sau lấy giá bình quân tháng của khâu trước
    const ords = state.orders.filter(o=>kyOf(o.ngayXuatNVL||o.ngaySX)===ky).sort((a,b)=>(a.ngayXuatNVL||a.ngaySX||'').localeCompare(b.ngayXuatNVL||b.ngaySX||'') || String(a.maLenh).localeCompare(String(b.maLenh)));
    const levels = [...new Set(ords.map(o=>lv[o.maTP]||0))].sort((a,b)=>a-b);
    const mkOrd = o => { const t=TH[o._id]||{slTH:0,soMeTH:0,soMeKH:0,bs:0,cd:'TP'}; const it=items[o.maTP]; const kh=khauOf(it)||{}; return {o, maLenh:o.maLenh, ngaySX:o.ngaySX, ngayXuatNVL:o.ngayXuatNVL||o.ngaySX, maTP:o.maTP, loaiDM:o.loaiDM||'DM', loaiLenh:o.loaiLenh||'', dong:dongOf(it), khau:kh.k||'', khauT:kh.t||'', noiBo:!!kh.nb, fin:isFinal(it), hkd:o.hkd||'', hkd2:o.hkd2||'', heSo:heSoOf(it), slKH:num(o.slKH), dieuChinhTP:num(o.dieuChinhTP), slTH:t.slTH, qd:t.slTH*heSoOf(it), soMe:t.soMeTH, soMeKH:t.soMeKH, slTP:t.bs||1, bs:t.bs, cd:t.cd, c621:0, cBTP:0, cGC:0, c622:0, c627:0, c154:0, thieu:0, pb:{}, gc:[], lines:[], status:'Đủ', doDang:false}; };
    const all = [];
    // 4a. Số lượng xuất theo định mức của từng lệnh (chưa cần giá)
    levels.forEach(L=>{
      const cur = ords.filter(o=>(lv[o.maTP]||0)===L).map(mkOrd);
      cur.forEach(ord=>{
        const ex = expandBom(ord.maTP, ord.loaiDM, ord.ngayXuatNVL); if (hoTuLoSon(ord.o)) ex.lines = ex.lines.filter(l=>!/^MUC/i.test(l.maVT||''));
        if (!ex.lines.length) ord.status='Thiếu định mức';
        const slTP = ex.slTP || 1;
        ex.lines.forEach(l0=>{
          let q0;
          if (ord.bs) q0 = ord.soMe * l0.dm;
          else q0 = round(ord.slTH*(1+num(l0.haoHut))*l0.dm/slTP, 4);
          // NVL thay thế "khi NVL gốc thiếu tồn": phần gốc không đủ tồn tại ngày xuất chuyển sang mã thay thế theo thứ tự ưu tiên (quy đổi theo Tỷ lệ), trong phạm vi tồn của mã thay thế
          const parts=[{l:l0, q:q0}]; const sT = l0.thayThe ? [] : subThieu(l0.maVT, ord.maTP, ord.ngayXuatNVL);
          if (sT.length) { let short = round(q0 + (adjMap[ord.ngaySX+'|'+ord.maTP+'|'+l0.maVT]||0) - Math.max(0, availAt(l0.maVT, ord.ngayXuatNVL)), 9);
            sT.forEach(s=>{ if (short<=1e-9) return; const r=num(s.tyLe)>0?num(s.tyLe):1; const av=Math.max(0, round(availAt(s.maThayThe, ord.ngayXuatNVL),9) - sum(parts.filter(p=>p.l.maVT===s.maThayThe),p=>p.q)); const take=Math.min(short*r, av);
              if (take>1e-9) { parts.push({l:Object.assign({}, l0, {maVT:s.maThayThe, dm:l0.dm*r, thayThe:true}), q:round(take,6)}); parts[0].q=round(parts[0].q-take/r, 6); short-=take/r; } }); }
          parts.forEach(({l,q})=>{
          const dc = adjMap[ord.ngaySX+'|'+ord.maTP+'|'+l.maVT]||0; const tong0 = q+dc;
          const prod = isProd(items[l.maVT]);
          const ton0 = round(availAt(l.maVT, ord.ngayXuatNVL), 9);
          const tong = (!prod && (cdMode===1 || (cdMode===2 && isVaiNVL(items[l.maVT])))) ? Math.min(tong0, Math.max(0, ton0)) : (dc<0 && tong0<0 && q>=0 ? 0 : tong0);   /* giảm theo cân đối không làm lượng xuất của lệnh xuống dưới 0 (BTP và NVL) */
          used[l.maVT] = (used[l.maVT]||0) + tong;
          const thieuSL = round(tong0-tong, 9);
          ord.lines.push({maLenh:ord.maLenh, ngayXuatNVL:ord.ngayXuatNVL, ngaySX:ord.ngaySX, maTP:ord.maTP, maVT:l.maVT, dm:l.dm/(ord.bs?1:slTP), soMe:ord.bs?ord.soMe:ord.slTH, slDM:q, dcTay:dc, dcAuto:-thieuSL, dc:dc-thieuSL, tong, dg:0, tt:0, tonTruoc:ton0, tonSau:round(ton0-tong,6), thieuSL, thieuTT:0, dmTT:0, thayThe:!!l.thayThe, prod, haoHut:num(l.haoHut), bomRef:l.bom});
          if (!items[l.maVT]) ord.status = 'Thiếu mã NVL';
          });
        });
      });
      all.push(...cur);
    });
    // Tồn đầu âm của NVL mua: phần giá trị còn thiếu chia cho các dòng xuất NVL đó trong tháng (theo số lượng)
    P.uUsed = {}; for (const ma in P.uAdj) { const ls=[]; all.forEach(x=>x.lines.forEach(ln=>{ if (ln.maVT===ma && ln.tong>0) ls.push(ln); })); const tq=sum(ls, z=>z.tong); if (!tq) continue; const U=P.uAdj[ma]; ls.forEach(ln=>{ ln.uAdj=U*ln.tong/tq; }); P.uUsed[ma]=U; }
    // 5. Phân bổ 622 / 627 cho các khâu NỘI BỘ theo % từng cột chi phí (⚙ Cột chi phí & phân bổ); trong khâu chia theo SỐ ĐÔI của lệnh (khâu 1: kg keo pha) – không theo nhân công
    const k1Keo = all.filter(x=>x.khau==='K1' && NB((items[x.maTP]||{}).nhom)===N_KEO), k1Md = all.filter(x=>x.khau==='K1' && NB((items[x.maTP]||{}).nhom)!==N_KEO);
    // Lệnh do nhân viên Cty làm: khâu hoàn thiện; quai; mặt đế / dán / may không phải lệnh HKD có tiền công (trước khi có HKD, ngoài khoản trả, đế Cty đổ – Vĩnh Thuận chỉ sơn). Không tính keo pha (kg), chuẩn bị NVL, đế bán (chỉ ghép bộ)
    const ctyLam = x => { const nh=NB((items[x.maTP]||{}).nhom); if (!['K1','K2','K3','K3-4','K4','K5'].includes(x.khau) || nh===N_KEO || nh===N_DE) return false; if (x.khau==='K5') return true; const o=x.o||{}; if (!o.hkd || o.hkd===DV_VINHTHUAN) return true; if (x.khau==='K2') return false; return !(num(o.giaGC)>0) && !gcDonGia(x.maTP, x.ngaySX||x.ngayXuatNVL, x).some(g=>g.donGia>0); };
    const PBK = {DE:{ten:'Đổ đế (điện, dùng chung khâu 1)', v622:0, v627:P.chungK1, L:k1Md}, NB:{ten:'Hoàn thiện (622, 627)', v622:0, v627:P.chung, L:all.filter(x=>x.khau==='K5' || (state.settings.pbDeBan && NB((items[x.maTP]||{}).nhom)===N_DE) || (state.settings.pbMatDe && NB((items[x.maTP]||{}).nhom)===N_MD))}};   /* lệnh hoàn thiện; bật settings.pbDeBan thì đế bán cũng nhận */   /* 622 + 627 của Cty: chia theo số đôi HOÀN THIỆN (lệnh khâu 5) */
    if (!sum(PBK.NB.L,x=>x.slTH)) PBK.NB.L=all.filter(ctyLam);   /* tháng không có lệnh hoàn thiện → chia cho các lệnh Cty tự làm ở khâu khác */
    costCols().forEach(cc=>{ const v=num(P.cost[cc.k]); if (!v) return; const r=costPB(cc); KHAU_PB.forEach(([k])=>{ PBK[k]['v'+cc.g]+=v*r[k]; }); });
    { const b=PBK.DE; if (!sum(b.L,x=>x.slTH) && (b.v622||b.v627)) { PBK.NB.v622+=b.v622; PBK.NB.v627+=b.v627; b.chuyen={v622:b.v622, v627:b.v627}; b.v622=0; b.v627=0; } }   // tháng không có lệnh mặt đế → dồn cho các khâu Cty tự làm
    P.pbKhau = PBK;
    const HS_PB = state.settings.pbHeSo || null;   /* hệ số phân bổ theo mã (chỉ dùng khi lập riêng, mặc định không có → chia theo số đôi) */
    Object.values(PBK).forEach(pl=>{ const wOf = x => x.slTH * ((HS_PB && pl===PBK.NB && HS_PB[x.maTP]!=null) ? num(HS_PB[x.maTP]) : 1); const den=sum(pl.L, wOf);
      const N2 = (pl===PBK.NB && num(state.settings.pbTyLeDe)>0) ? num(state.settings.pbTyLeDe) : 0;   /* lập riêng: tách 622 thành 2 nhóm (đế thành phẩm / dép giày thành phẩm) theo tỷ lệ, trong nhóm chia đều theo đôi */
      const laDe = x => NB((items[x.maTP]||{}).nhom)===N_DE; const dDe = N2 ? sum(pl.L.filter(laDe), x=>x.slTH) : 0, dKh = N2 ? den-dDe : 0; const tDe = !N2 ? 0 : (dDe && dKh ? N2 : (dDe ? 1 : 0)); if (N2) pl.nhom2={dDe, dKh, v622De:pl.v622*tDe, v622Kh:pl.v622*(1-tDe)};
      pl.L.forEach(x=>{ const w=wOf(x); const v622 = !den ? 0 : (N2 ? (laDe(x) ? pl.v622*tDe*x.slTH/dDe : pl.v622*(1-tDe)*x.slTH/dKh) : pl.v622*w/den), v627 = den ? pl.v627*w/den : 0; x.c622+=v622; x.c627+=v627; x.pb[pl.ten]={c622:v622, c627:v627, w}; }); pl.soDoi=den; });
    // 5a. Khuôn ép đế (CCDC, Sổ khuôn): phân bổ theo sản lượng vào đúng các lệnh đổ đế của mã dùng khuôn – cộng vào 627 của lệnh
    P.khuon = (typeof khuonThang==='function') ? khuonThang(ky, KHUON, all, items) : {rows:[], tong:0}; P.cp.c627 += P.khuon.tong; P.cp.khuon = P.khuon.tong;
    // 5b. Định giá từng cấp: NVL mua = giá BQ tháng; hàng khâu trước = giá bình quân tháng (tồn đầu + nhập kho trong tháng); cộng tiền gia công HKD, 622, 627 → 154 → nhập kho
    const avgNow = ma => { const o=O(ma), n=P.nhap[ma]||{sl:0,tt:0}; const den=o.sl+n.sl; const g = (den>1e-9 && o.sl>=-1e-9) ? (o.tt+n.tt)/den : (n.sl>1e-9 ? n.tt/n.sl : 0); return g>0 ? g : (lastGV[ma]||0); };
    P.gcRows = []; let nCho=0;
    levels.forEach(L=>{
      all.filter(x=>(lv[x.maTP]||0)===L).forEach(ord=>{
        ord.lines.forEach(ln=>{ let dg = ln.prod ? avgNow(ln.maVT) : (P.pBQ[ln.maVT] ?? 0); if (!dg && !ln.prod) dg = P.pBQ[ln.maVT] || lastPrice[ln.maVT] || 0;
          ln.tt = ln.tong*dg + (ln.uAdj||0); ln.dg = ln.tong ? ln.tt/ln.tong : dg; ln.thieuTT = ln.thieuSL*dg; ln.dmTT = ln.slDM*dg;
          if (ln.tong>0 && !dg) ord.status = ord.status==='Đủ' ? (ln.prod ? `Chưa có giá thành ${ln.maVT}` : (ln.tonTruoc>1e-9 ? 'Thiếu giá vốn NVL' : ord.status)) : ord.status;
          ord.c621 += ln.tt; if (ln.prod) ord.cBTP += ln.tt; ord.thieu += ln.thieuTT; P.thieuTT += ln.thieuTT; P.dmTT += ln.dmTT; });
        // tiền gia công HKD của lệnh = SL thực hiện × đơn giá các khâu gia công của mã (đơn giá "Chờ duyệt" chưa tính)
        ord.gc = gcDonGia(ord.maTP, ord.ngaySX||ord.ngayXuatNVL, ord).map(g=>({...g, sl:ord.slTH, tt:ord.slTH*g.donGia}));
        { const gt=num(ord.o && ord.o.giaGC); if (gt>0) { const t0=sum(ord.gc, g=>g.donGia); if (ord.gc.length && t0>0) ord.gc=ord.gc.map(g=>{ const dg=g.donGia*gt/t0; return {...g, donGia:dg, tt:ord.slTH*dg, giaSua:1}; }); else ord.gc=[{khau:(ord.gc[0]||{}).khau||'Gia công', hkd:ord.hkd||'', donGia:gt, cho:false, giaCho:gt, sl:ord.slTH, tt:ord.slTH*gt, giaSua:1}]; } }   // đơn giá thực trả sửa ở hộp điều chỉnh khoản trả → vào giá thành thay cho đơn giá mặc định
        ord.cGC = sum(ord.gc, g=>g.tt); if (ord.gc.some(g=>g.cho)) { ord.gcCho=true; nCho++; }
        ord.gc.forEach(g=>P.gcRows.push({maLenh:ord.maLenh, ngay:ord.ngaySX||ord.ngayXuatNVL, ma:ord.maTP, khau:g.khau, hkd:g.hkd, sl:g.sl, donGia:g.donGia, tt:g.tt, cho:g.cho, giaCho:g.giaCho}));
        ord.c154 = ord.c621+ord.cGC+ord.c622+ord.c627; const r = ord.c621 ? 1/ord.c621 : 0; ord.lines.forEach(ln=>{ ln.c622=ord.c622*ln.tt*r; ln.c627=ord.c627*ln.tt*r; ln.cGC=ord.cGC*ln.tt*r; ln.c154=ln.tt+ln.c622+ln.c627+ln.cGC; });
        // 6. Nhập kho theo Ngày nhập kho của lệnh; nhập kho tháng sau = dở dang 154 cuối kỳ
        if (kyOf(ord.ngaySX)<ky) res.warnings.push({loai:'Lệnh SX', ma:ord.maLenh, nd:`${ord.maLenh}: ngày nhập kho (${fmtD(ord.ngaySX)}) trước ngày xuất NVL (${fmtD(ord.ngayXuatNVL)})`});
        const rc = (SCH.R[ord.o._id] && ord.slTH>0) ? SCH.R[ord.o._id] : [{d:ord.ngaySX, sl:ord.slTH}]; const tot=sum(rc,r=>r.sl)||1; let acc=0; ord.nhapLich=[];
        rc.forEach((r,i)=>{ const tt = i===rc.length-1 ? ord.c154-acc : ord.c154*r.sl/tot; acc+=tt; const rec={o:ord, ma:ord.maTP, d:r.d, sl:r.sl*(ord.slTH/tot), qd:r.sl*(ord.slTH/tot)*ord.heSo, tt, maLenh:ord.maLenh, fin:ord.fin}; ord.nhapLich.push(rec); res.rcvAll.push(rec); const k=kyOf(r.d)||ky;
          if (k<=ky) { addNhap(ord.maTP, rec.sl, rec.tt); const x=P.nhapSX[ord.maTP]||(P.nhapSX[ord.maTP]={sl:0,tt:0}); x.sl+=rec.sl; x.tt+=rec.tt; if (rec.fin) { P.slNK+=rec.sl; P.qdNK+=rec.qd; } P.c154NK+=rec.tt; P.rcv.push(rec); }
          else { ord.doDang=true; (pendingTP[k]=pendingTP[k]||[]).push(rec); } });
        ord.ngayHT = ord.nhapLich.length ? ord.nhapLich[ord.nhapLich.length-1].d : ord.ngaySX; ord.tre = false;
      });
    });
    if (nCho) res.warnings.push({loai:'Đơn giá gia công', ma:ky, nd:`Tháng ${fmtKy(ky)}: ${nCho} lệnh có đơn giá gia công đang "Chờ duyệt" – CHƯA tính vào giá thành (Dữ liệu nền → Đơn giá gia công, đổi sang "Áp dụng" khi đã duyệt)`});
    { const g={}; all.forEach(x=>{ const y=g[x.maTP]||(g[x.maTP]={sl:0,tt:0}); y.sl+=x.slTH; y.tt+=x.c154; }); for (const p in g) P.unitCost[p] = g[p].sl ? g[p].tt/g[p].sl : 0; }
    P.unalloc622 = c622 - sum(all,x=>x.c622); P.unalloc627 = c627 + P.khuon.tong - sum(all,x=>x.c627);
    if (Math.abs(P.unalloc622)>1 || Math.abs(P.unalloc627)>1) res.warnings.push({loai:'Phân bổ 622/627', ma:ky, nd:`Tháng ${fmtKy(ky)}: còn ${fmtN(P.unalloc622)} (622) và ${fmtN(P.unalloc627)} (627) chưa phân bổ – tháng không có lệnh khâu 1 (keo pha / mặt đế), khâu 2 (quai) hoặc khâu 5 (hoàn thiện) để nhận chi phí`});
    const lines = []; all.forEach(x=>lines.push(...x.lines));
    P.ddCK = sum(Object.keys(pendingTP).filter(k=>k>ky), k=>sum(pendingTP[k], x=>x.tt));
    P.orders = all; P.lines = lines;
    // 621 = NVL mua ngoài xuất cho sản xuất; BTP khâu trước chuyển sang khâu sau theo dõi riêng (không phải chi phí phát sinh mới); 154 = tổng giá thành các lệnh của mọi khâu
    P.sumBTP = sum(all,x=>x.cBTP); P.sum621 = sum(all,x=>x.c621) - P.sumBTP; P.sumGC = sum(all,x=>x.cGC); P.sum622 = sum(all,x=>x.c622); P.sum627 = sum(all,x=>x.c627); P.sum154 = sum(all,x=>x.c154);
    P.slXuat = sum(all.filter(x=>x.fin),x=>x.slTH); P.qdXuat = sum(all.filter(x=>x.fin),x=>x.qd); P.slSX = P.slNK; P.slBTP = 0;
    P.rates.r622 = P.sum621 ? P.sum622/P.sum621 : 0; P.rates.r627 = P.sum621 ? P.sum627/P.sum621 : 0;
    all.forEach(ord=>{ if (ord.status!=='Đủ') res.warnings.push({loai:'Lệnh SX', ma:ord.maLenh, nd:`${ord.maLenh} (${ord.maTP}, xuất NVL ${fmtD(ord.ngayXuatNVL)}): ${ord.status}`}); });
    // 7. Giá vốn bình quân tháng = (tồn đầu + nhập) ÷ (SL tồn đầu + SL nhập)
    allCodes.forEach(ma=>{ const o=O(ma), n=P.nhap[ma]||{sl:0,tt:0}; const den=o.sl+n.sl; const it=items[ma]; const mk = isProd(it) || isFinal(it);
      let g = den ? (o.tt+n.tt)/den : 0;
      if (!mk && P.pBQ[ma]!=null) g = P.pBQ[ma]; /* NVL / hàng hóa / dịch vụ: giá xuất kho = giá BQ dùng cho 621 → NXT khớp 621 */
      else if (o.sl<-1e-9 || g<0 || den<=1e-9) g = bqOK(n.tt,n.sl) ?? lastGV[ma] ?? 0; /* thành phẩm tồn đầu âm / bán khi chưa có hàng → giá thành nhập trong tháng hoặc giá vốn gần nhất */
      P.giaVon[ma] = g; if (g>0) lastGV[ma]=g; if (mk && o.sl<-1e-9 && g>0) { const U=-o.sl*g+o.tt; if (Math.abs(U)>0.5) P.uAdj[ma]=U; } });
    // 7b. Xuất bán hàng (641) hàng tự làm (foam đã cắt – chuẩn bị NVL): tính theo giá vốn bình quân tháng vừa tính
    P.issues.forEach(x=>{ if (x.loai==='641' && !(x.tt>0) && isProd(items[x.ma])) { x.dg=P.giaVon[x.ma]||0; x.tt=x.sl*x.dg; P.chi641=(P.chi641||0)+x.tt; } });
    // 8. Xuất: sản xuất, dùng chung, bán (gia công đã trừ ở bước 2)
    lines.forEach(ln=>{ addXuat(ln.maVT, ln.tong); P.xuatSX[ln.maVT]=(P.xuatSX[ln.maVT]||0)+ln.tong; });
    P.issues.forEach(x=>{ addXuat(x.ma, x.sl); P.xuatChung[x.ma]=(P.xuatChung[x.ma]||0)+x.sl; });
    state.sales.filter(r=>kyOf(r.ngay)===ky).forEach(r=>{
      const sl=num(r.sl), ds=num(r.doanhSo); if (sl<0) { const T=P.nhapTL||(P.nhapTL={}); T[r.ma]=(T[r.ma]||0)-sl; /* hàng bán bị trả lại: nhập lại kho */ } else addXuat(r.ma, sl); P.xuatBan[r.ma]=(P.xuatBan[r.ma]||0)+sl;
      const gv = P.giaVon[r.ma]||0; const gb = sl ? ds/sl : 0; const lai = sl*(gb-gv);
      P.sales.push({r, ngay:r.ngay, ma:r.ma, sl, ds, gb, gv, lai, tl: gb ? (gb-gv)/gb : 0, hoaDon:r.hoaDon||'', khach:r.khach||'', status: !items[r.ma] ? 'Thiếu mã NXT' : (gb && gb<gv ? 'Bán dưới giá vốn' : 'Hợp lệ')});
      if (!items[r.ma]) res.warnings.push({loai:'Bán hàng', ma:r.ma, nd:`Mã ${r.ma} chưa có trong danh mục (ngày ${fmtD(r.ngay)})`});
      P.doanhSo += ds; P.lai += lai;
    });
    for (const ma in P.uAdj) { if (P.uUsed[ma]!=null) continue; const it=items[ma]; if (!(isProd(it)||isFinal(it))) continue; const ss=P.sales.filter(x=>x.ma===ma && x.sl>0); const tq=sum(ss,x=>x.sl); if (!tq) continue; const U=P.uAdj[ma];
      ss.forEach(x=>{ const a=U*x.sl/tq; x.gvAdj=a; x.gv=x.gv+a/x.sl; x.lai-=a; x.tl = x.gb ? (x.gb-x.gv)/x.gb : 0; P.lai-=a; if (x.gb && x.gb<x.gv && x.status==='Hợp lệ') x.status='Bán dưới giá vốn'; }); P.uUsed[ma]=U; }
    // 9. Tồn cuối, bình quân/ngày (Thứ 2–Thứ 7 từ đầu tháng đến ngày phát sinh cuối), trạng thái rủi ro theo ngưỡng
    const d0 = `${ky}-01`;
    const lastBy = {}; const setLast=(ma,d)=>{ if(!lastBy[ma]||d>lastBy[ma]) lastBy[ma]=d; };
    P.sales.forEach(s=>setLast(s.ma, s.ngay)); lines.forEach(l=>setLast(l.maVT, l.ngayXuatNVL)); P.issues.forEach(x=>setLast(x.ma, x.r.ngay)); P.gcGui.forEach(x=>setLast(x.ma, x.ngay)); P.gcNhan.forEach(x=>{ if (x.g.maDV) setLast(x.g.maDV, x.ngay); });
    const lastAny = [ ...lines.map(l=>l.ngayXuatNVL), ...P.sales.map(s=>s.ngay) ].sort().pop();
    P.daysData = lastAny ? netDays(d0, lastAny) : 0;
    const nvlUsed = new Set(); state.bom.forEach(b=>nvlUsed.add(b.maNVL)); state.subs.forEach(x=>{ nvlUsed.add(x.maNVL); nvlUsed.add(x.maThayThe); }); state.issues.forEach(x=>nvlUsed.add(x.maVT)); state.gc.forEach(g=>{ nvlUsed.add(g.maGui); nvlUsed.add(g.maDV); nvlUsed.add(g.maNhan); });
    const dcNVL = new Set(); lines.forEach(l=>{ if (!l.prod && Math.abs(num(l.dc))>1e-6) dcNVL.add(l.maVT); });   // mã NVL có cân đối (+/-) trong tháng
    allCodes.forEach(ma=>{
      const o=O(ma), n0=P.nhap[ma]||{sl:0,tt:0}, xs=P.xuat[ma]||0, gv=P.giaVon[ma]||0; const xt = xs*gv + (P.uUsed[ma]||0); const tl=(P.nhapTL||{})[ma]||0; const n = tl ? {sl:n0.sl+tl, tt:n0.tt+tl*gv} : n0; /* nhập gồm cả hàng bán bị trả lại (theo giá vốn BQ tháng) */
      const cs = round(o.sl+n.sl-xs, 9); const ct = cs===0 ? 0 : o.tt+n.tt-xt;
      P.close[ma]={sl:cs, tt:ct};
      const it = items[ma]||{ma, ten:'(chưa có trong danh mục)', nhom:'', dvt:'', kho:''};
      const fin = isFinal(it), prod = isProd(it);
      let bqBase, last;
      if (fin) { bqBase = P.xuatBan[ma]||0; last = lastBy[ma]; }
      else { bqBase = (P.xuatSX[ma]||0)+(P.xuatChung[ma]||0)+(P.xuatGC[ma]||0)+((isHH(it)||prod)?(P.xuatBan[ma]||0):0); last = lastBy[ma]; }
      const nd = last ? netDays(d0, last) : 0; const bq = nd ? bqBase/nd : 0;
      const days = bq>0 ? cs/bq : null;
      const can15 = (!prod && bq>0) ? Math.max(0, bq*15-cs) : 0;
      const ng = nguongFor(it); let stt='', risk='OK';
      if (cs<-1e-9) { stt='Âm kho - xử lý ngay'; risk='RỦI RO CAO'; }
      else if (!prod && !NO_BOM_CHECK.has(it.nhom) && !nvlUsed.has(ma) && (cs>1e-9 || o.sl>1e-9)) { stt='Chưa xây dựng định mức'; risk='RỦI RO CAO'; }
      else if (!prod && Math.abs(cs)<0.005 && dcNVL.has(ma)) { stt='Hết hàng: (Đang bị CĐNVL)'; risk='RỦI RO CAO'; }   /* tồn về 0 không phải tự nhiên mà do cân đối tiêu hao – chỉ đổi dòng trạng thái, số liệu giữ nguyên */
      else if (fin && dongOf(it)==='DDH' && cs>1e-9) { const hi = !ng.max || days==null || days>ng.max; stt = (hi && ng.max) ? `Hàng may theo đơn tồn trên ${ngayLbl(ng.max)} - kiểm tra giao hàng / lệnh SX` : 'Hàng may theo đơn còn tồn - kiểm tra giao hàng / lệnh SX'; risk = hi ? 'RỦI RO CAO' : 'CẢNH BÁO'; }
      else if (cs>1e-9 && ng.max && (days==null || days>ng.max/2)) { const dd = days==null ? Infinity : days; const hi = dd>ng.max;
        const lim = hi ? ngayLbl(ng.max) : ngayLbl(ng.max/2);
        stt = (prod||isHH(it)) ? (hi ? `Tồn trên ${lim} - rủi ro tồn lâu (chậm luân chuyển)` : `Tồn trên ${lim} - ưu tiên bán trước`) : (hi ? `Tồn sử dụng trên ${lim} - không mua thêm (NVL quá dư)` : `Tồn sử dụng trên ${lim} - SX thêm TP (hạn chế mua)`);
        risk = hi ? 'RỦI RO CAO' : 'CẢNH BÁO'; }
      else if (ng.min && cs>=0 && days!=null && days<ng.min) { stt = prod ? 'Tồn thấp - cần sản xuất' : 'Tồn thấp - cần mua'; risk='CẢNH BÁO'; }
      else if (cs<=1e-9 && ng.min && bq>0) { stt = prod ? 'Tồn thấp - cần sản xuất' : 'Tồn thấp - cần mua'; risk='CẢNH BÁO'; }
      P.nxt.push({ma, ten:it.ten, nhom:it.nhom, dong:dongOf(it), dvt:it.dvt, kho:it.kho, gv, pBQ: prod?null:P.pBQ[ma], openSL:o.sl, openTT:o.tt, nhapSL:n.sl, nhapTT:n.tt, nhapTL:tl, nhapTLTT:tl*gv, xuatSL:xs, xuatTT:xt, closeSL:cs, closeTT:ct, bq, days, canLay5:can15, can15, risk, status: stt});
    });
    P.tonCuoi = sum(P.nxt, x=>x.closeTT);
    P.nxt.sort((a,b)=>((NHOM_ORDER[a.nhom]??9)-(NHOM_ORDER[b.nhom]??9)) || a.ma.localeCompare(b.ma));
    // Tồn theo ngày cho từng dòng xuất NVL / dòng bán
    const ev = {}; const push=(ma,d,q)=>{ (ev[ma]=ev[ma]||[]).push([d,q]); };
    for (const ma in evD) evD[ma].forEach(e=>push(ma, e[0], e[1]));
    lines.forEach(l=>push(l.maVT, l.ngayXuatNVL, -l.tong));
    P.rcv.forEach(r=>push(r.ma, r.d, r.sl));
    lines.forEach(l=>{ const e=ev[l.maVT]||[]; l.tonNgay = round(O(l.maVT).sl + sum(e.filter(x=>x[0]<=l.ngayXuatNVL), x=>x[1]), 6); });
    P.sales.forEach(s=>{ const e=ev[s.ma]||[]; s.tonNgay = round(O(s.ma).sl + sum(e.filter(x=>x[0]<=s.ngay), x=>x[1]), 6); if (s.tonNgay<0 && s.status==='Hợp lệ') s.status='Âm kho theo ngày'; });
    res.periods[ky]=P; prevClose = P.close;
  });
  res.TH = TH; res.levels = lv;
  calcCache = res; return res;
}
// Ngày gửi gia công áp dụng (nhận trước ngày gửi = nhập sai → coi như gửi cùng ngày nhận)
function gcGuiDate(g){ return (g.ngayNhan && g.ngayGui && g.ngayNhan<g.ngayGui) ? g.ngayNhan : (g.ngayGui||g.ngayNhan); }
// ---------- Cảnh báo chênh lệch giá mua / bán ----------
const PW = {mua:{}, ban:{}};
const pctSigned = d => d==null ? '' : Math.abs(d)<0.0005 ? '0%' : (d>0?'+':'')+fmtP(d);
const pwCls = (r,t) => { const o=(PW[t]||{})[r._id]; return o&&o.lvl==='R'?'pwR':o&&o.lvl==='Y'?'pwY':''; };
const GIANG0 = {muaV:0.10, muaD:0.30, banV:0.05, banD:0.20};
const giaNg = () => { const o=Object.assign({}, GIANG0, state.settings.giaNg||{}); for (const k in o) if (o[k]===null) o[k]=NaN; return o; }; // null = đã xóa ngưỡng → không cảnh báo
const median = a => { if(!a.length) return 0; const b=a.slice().sort((x,y)=>x-y); const i=Math.floor(b.length/2); return b.length%2?b[i]:(b[i-1]+b[i])/2; };
const prevKy = k => { const [y,m]=k.split('-').map(Number); return m===1?`${y-1}-12`:`${y}-${String(m-1).padStart(2,'0')}`; };
function zeroHint(ratio){ return ratio>=8 ? ' – nghi gõ thừa số 0' : (ratio>0 && ratio<=0.125 ? ' – nghi gõ thiếu số 0' : ''); }
function priceLvl(d, v, dd){ const a=Math.abs(d); return a>=dd ? 'R' : (a>=v ? 'Y' : ''); }
function diffMsg(d, label, base, ratio){ return `${d>0?'Cao':'Thấp'} hơn ${fmtP(Math.abs(d))} so với ${label} ${fmtN(base)}${zeroHint(ratio)}`; }
// Mua: so với giá mua bình quân tháng gần nhất trước đó (tối đa 12 tháng); chưa có thì so với giá giữa (trung vị) trong tháng khi có từ 2 lần mua
// Thuế GTGT đầu vào (không tính vào giá vốn): thuế suất 8 / 8% / 0,08 đều hiểu là 8%; tiền thuế trống = thành tiền × thuế suất
function normVat(r){ const t=String(r.thueSuat==null?'':r.thueSuat).trim(); if (t==='') r.thueSuat=''; else { let v = t.includes('%') ? pctIn(t) : num(t); if (v>1) v=v/100; r.thueSuat=round(v,6); } if ((r.thueGTGT===''||r.thueGTGT==null||!num(r.thueGTGT)) && r.thueSuat!=='') r.thueGTGT=Math.round(num(r.tt)*num(r.thueSuat)); else r.thueGTGT = r.thueGTGT===''||r.thueGTGT==null ? '' : Math.round(num(r.thueGTGT)); return r; }
function purchaseChecks(){ const ng=giaNg(); const by={}; const up=r=>num(r.donGia)||(num(r.sl)?num(r.tt)/num(r.sl):0);
  state.purchases.forEach(r=>{ if(!r.ma||!r.ngayNhap) return; const k=kyOf(r.ngayNhap); const a=(by[r.ma]=by[r.ma]||{}); const x=(a[k]=a[k]||{sl:0,tt:0,ps:[]}); x.sl+=num(r.sl); x.tt+=num(r.tt); const u=up(r); if(u>0) x.ps.push(u); });
  const res={}; state.purchases.forEach(r=>{ if(!r.ma||!r.ngayNhap) return; const k=kyOf(r.ngayNhap); const u=up(r); const o={base:0,label:'',d:null,lvl:'',msg:''};
    if (!u) { if (num(r.sl)) { o.lvl='R'; o.msg='Chưa có đơn giá / thành tiền'; } res[r._id]=o; return; }
    let kk=k; for (let i=0;i<12;i++){ kk=prevKy(kk); const x=(by[r.ma]||{})[kk]; if (x && x.sl>0 && x.tt>0) { o.base=x.tt/x.sl; o.label=`giá BQ tháng ${fmtKy(kk)}`; break; } }
    if (!o.base) { const ps=((by[r.ma]||{})[k]||{ps:[]}).ps; if (ps.length>=2) { o.base=median(ps); o.label='giá giữa trong tháng'; } }
    if (o.base) { o.d=u/o.base-1; o.lvl=priceLvl(o.d, ng.muaV, ng.muaD); if (o.lvl) o.msg=diffMsg(o.d, o.label, o.base, u/o.base); }
    res[r._id]=o; }); return res; }
// Bán: so với giá bán phổ biến nhất của mã trong tháng (không có giá lặp lại thì lấy giá giữa); bán dưới giá vốn luôn là đỏ
function salesChecks(c){ const ng=giaNg(); c=c||calc(); const by={}; const up=r=>num(r.sl)?num(r.doanhSo)/num(r.sl):0;
  state.sales.forEach(r=>{ if(!r.ma||!r.ngay) return; const k=kyOf(r.ngay); const a=(by[r.ma]=by[r.ma]||{}); (a[k]=a[k]||[]); const u=up(r); if(u>0) a[k].push(Math.round(u)); });
  const baseOf={}; const getBase=(ma,k)=>{ const key=ma+'|'+k; if (key in baseOf) return baseOf[key]; const ps=(by[ma]||{})[k]||[]; let b=null; if (ps.length>=2) { const f={}; ps.forEach(p=>f[p]=(f[p]||0)+1); let best=null, n=0; Object.entries(f).forEach(([p,c])=>{ if (c>n || (c===n && +p>best)) { best=+p; n=c; } }); b = n>=2 ? {v:best, label:'giá bán phổ biến'} : {v:median(ps), label:'giá giữa trong tháng'}; } return baseOf[key]=b; };
  const res={}; state.sales.forEach(r=>{ if(!r.ma||!r.ngay) return; const k=kyOf(r.ngay); const P=c.periods[k]; const gv=P?(P.giaVon[r.ma]||0):0; const u=up(r); const o={base:0,label:'',d:null,lvl:'',msg:'',gv}; const msgs=[];
    if (num(r.sl) && !num(r.doanhSo)) { o.lvl='Y'; msgs.push('Doanh số = 0 – hàng tặng / khuyến mãi?'); }
    const b=getBase(r.ma,k); if (u && b) { o.base=b.v; o.label=b.label; o.d=u/b.v-1; const l=priceLvl(o.d, ng.banV, ng.banD); if (l) { o.lvl=l; msgs.push(diffMsg(o.d, b.label, b.v, u/b.v)); } }
    if (u && gv && u<gv) { o.lvl='R'; msgs.push(`Bán dưới giá vốn ${fmtN(gv)} – lỗ ${fmtN(gv-u)}/${(itemMap()[r.ma]||{}).dvt||'đv'}`); }
    o.msg=msgs.join(' · '); res[r._id]=o; }); return res; }

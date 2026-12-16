/* Sổ khuôn (CCDC) – phân bổ khuôn ép đế theo sản lượng
   Mỗi BỘ KHUÔN = tất cả các đôi khuôn (mọi size) của một mẫu đế. Lưu ở state.settings.khuon:
   { id, ten, maDe:[mã đế ép bằng bộ khuôn], dm1: số đôi đế định mức cho 1 đôi khuôn, tuNgay: ngày bắt đầu ép, denNgay: ngày ngừng dùng,
     pb0: đã phân bổ trước khi dùng phần mềm (đ), sl0: số đôi đế đã ép trước đó, ghiChu,
     dong:[{ngay, soHD, ncc, ma, ten, sl: số đôi khuôn, tt: giá trị chưa VAT}] }
   Cách tính mỗi tháng (làm trong calc, theo thứ tự tháng):
     giá trị còn lại = giá trị các đôi khuôn đã mua đến cuối tháng − đã phân bổ lũy kế
     đơn giá khuôn  = giá trị còn lại ÷ (sản lượng định mức − sản lượng đã ép lũy kế)        → mua thêm khuôn thì tự tính lại
     phân bổ tháng  = số đôi đế của các mã đã chọn nhập kho trong tháng × đơn giá khuôn (không vượt giá trị còn lại)
     tháng thứ 36 kể từ ngày bắt đầu, hoặc tháng ngừng dùng: phân bổ hết phần còn lại
   Tiền phân bổ cộng vào 627 của chính các lệnh đổ đế đó (kể cả lệnh HKD đổ – khuôn của công ty). */
'use strict';
const KHUON_THANG_MAX = 36;
const khuonList = () => (state.settings.khuon || (state.settings.khuon = []));
const khuonDoi = (b, den) => sum((b.dong||[]).filter(d=>!den || !d.ngay || d.ngay<=den), d=>num(d.sl));
const khuonGiaTri = (b, den) => sum((b.dong||[]).filter(d=>!den || !d.ngay || d.ngay<=den), d=>num(d.tt));
const khuonKyCuoi = ky => { const [y,m]=ky.split('-').map(Number); return ky+'-'+String(new Date(y, m, 0).getDate()).padStart(2,'0'); };
const khuonSoThang = (tu, ky) => { const [a,b]=tu.slice(0,7).split('-').map(Number), [c,d]=ky.split('-').map(Number); return (c-a)*12 + (d-b) + 1; };   /* tháng bắt đầu = tháng thứ 1 */
/* Trạng thái lũy kế đầu năm làm việc của calc: bắt đầu từ số đã phân bổ / đã ép trước khi dùng phần mềm */
/* Ngày bắt đầu ép: nhập tay thì theo số nhập; để trống thì phần mềm tự lấy ngày có lệnh đổ đế đầu tiên của các mã đã chọn kể từ ngày mua khuôn (có khuôn và có sản lượng). */
function khuonTuNgay(b){ if (b.tuNgay) return b.tuNgay; const ma=new Set(b.maDe||[]); if (!ma.size) return ''; const mua=((b.dong||[]).map(d=>d.ngay).filter(Boolean).sort()[0])||''; if (!mua) return ''; let tu='';
  state.orders.forEach(o=>{ if (!ma.has(o.maTP)) return; const d=o.ngaySX||o.ngayXuatNVL; if (d && d>=mua && (num(o.slKH)+num(o.dieuChinhTP))>0 && (!tu || d<tu)) tu=d; }); return tu; }
function khuonKhoiTao(){ const A={}; khuonList().forEach(b=>{ A[b.id]={pb:num(b.pb0), sl:num(b.sl0), tu:khuonTuNgay(b)}; }); return A; }
/* Tính phân bổ khuôn của tháng ky. all = các lệnh của tháng (đã có slTH). Trả về {rows, tong}; cộng tiền vào c627 của lệnh. */
function khuonThang(ky, A, all, itemsMap){ const rows=[]; let tong=0; const cuoi=khuonKyCuoi(ky);
  khuonList().forEach(b=>{ const a=A[b.id]||(A[b.id]={pb:num(b.pb0), sl:num(b.sl0), tu:khuonTuNgay(b)}); const TU=a.tu||''; const gt=khuonGiaTri(b, cuoi), doi=khuonDoi(b, cuoi); const dm=num(b.dm1)*doi; const ma=new Set(b.maDe||[]);
    const r={id:b.id, ten:b.ten, tu:TU, doi, gt, dm, sl:0, dg:0, pb:0, slLK:a.sl, pbLK:a.pb, con:Math.max(0, gt-a.pb), tt:'', n:0};
    const dung = TU && TU<=cuoi; const ngung = b.denNgay && b.denNgay.slice(0,7)<ky;
    if (!dung) { r.tt = TU ? 'Chưa đến ngày dùng' : 'Chưa dùng (còn ở 1531)'; r.con = gt; rows.push(r); return; }
    if (ngung || r.con<0.5) { r.tt = r.con<0.5 ? 'Đã phân bổ hết' : 'Đã ngừng dùng'; rows.push(r); return; }
    const L = all.filter(x=>ma.has(x.maTP) && x.slTH>0 && (x.ngaySX||x.ngayXuatNVL)>=TU && (!b.denNgay || (x.ngaySX||x.ngayXuatNVL)<=b.denNgay)); const sl=sum(L, x=>x.slTH); r.sl=sl; r.n=L.length;
    const thang=khuonSoThang(TU, ky); const het = thang>=KHUON_THANG_MAX || (b.denNgay && b.denNgay.slice(0,7)===ky);
    let pb=0; const dmCon=dm-a.sl;
    if (het) pb=r.con; else if (sl>0 && dm>0) { r.dg = dmCon>0 ? r.con/dmCon : 0; pb = dmCon>0 ? Math.min(r.con, sl*r.dg) : r.con; }
    pb=Math.round(pb); if (r.con-pb<1) pb=r.con;
    if (pb>0) { let N=L; if (!N.length) N = all.filter(x=>x.khau==='K1' && x.slTH>0 && [N_MD].includes(NB((itemsMap[x.maTP]||{}).nhom))); if (!N.length) N = all.filter(x=>x.khau==='K5' && x.slTH>0);
      const den=sum(N, x=>x.slTH); if (!den) { r.tt='Tháng không có lệnh để nhận phân bổ – chuyển sang tháng sau'; pb=0; }
      else { N.forEach(x=>{ const v=pb*x.slTH/den; x.c627+=v; const k='Khuôn ép đế (Sổ khuôn)'; x.pb[k]={c622:0, c627:((x.pb[k]||{}).c627||0)+v, w:x.slTH}; x.cKhuon=(x.cKhuon||0)+v; }); if (N!==L) r.tt = het ? 'Phân bổ hết phần còn lại' : ''; } }
    if (!r.tt) r.tt = !dm ? 'Chưa nhập sản lượng định mức' : !ma.size ? 'Chưa chọn mã đế' : het ? (thang>=KHUON_THANG_MAX ? 'Đủ 36 tháng – phân bổ hết' : 'Ngừng dùng – phân bổ hết') : (sl>0 ? 'Đang phân bổ' : 'Tháng này không ép');
    r.pb=pb; a.pb+=pb; a.sl+=sl; r.slLK=a.sl; r.pbLK=a.pb; r.con=Math.max(0, gt-a.pb); r.thang=thang; tong+=pb; rows.push(r); });
  return {rows, tong}; }

/* ---- Màn hình ---- */
function khuonKyChon(){ const C=calc(); const ks=Object.keys(C.periods).filter(k=>selHas(k+'-15') || (isRange(selKy) && (()=>{ const r=rangeOf(selKy); return k>=r.from.slice(0,7) && k<=r.to.slice(0,7); })())).sort(); return {C, ks}; }
function khuonBang(){ const {C, ks}=khuonKyChon(); const cuoi = ks.length ? ks[ks.length-1] : null; const by={};
  ks.forEach(k=>((C.periods[k].khuon||{}).rows||[]).forEach(r=>{ const o=by[r.id]||(by[r.id]={sl:0, pb:0}); o.sl+=r.sl; o.pb+=r.pb; if (k===cuoi) o.cuoi=r; }));
  return khuonList().map(b=>{ const o=by[b.id]||{sl:0, pb:0}; const c=o.cuoi||{}; const TU=khuonTuNgay(b); const gt=khuonGiaTri(b), doi=khuonDoi(b); const dm=num(b.dm1)*doi;
    return {b, id:b.id, ten:b.ten, doi, gt, maDe:(b.maDe||[]).join(', '), dm1:num(b.dm1), dm, dg: dm>0 ? gt/dm : 0, tuNgay:TU, denNgay:b.denNgay||'', sl:o.sl, pb:o.pb,
      slLK: c.slLK!=null ? c.slLK : num(b.sl0), pbLK: c.pbLK!=null ? c.pbLK : num(b.pb0), con: c.con!=null ? c.con : Math.max(0, gt-num(b.pb0)), tt: c.tt || (TU ? '' : 'Chưa dùng (còn ở 1531)'), ghiChu:b.ghiChu||''}; }); }
function vSoKhuon(m){ const tab = m.dataset.kht || 'so'; const R=khuonBang(); const khoa=lockedSel();
  const T=(k,t)=>`<button data-t="${k}" class="${tab===k?'act':''}">${t}</button>`; let body='';
  if (tab==='so') body = R.length ? table([
      {t:'Bộ khuôn (mẫu đế)', f:x=>x.ten}, {t:'Số đôi khuôn', n:1, d:0, sum:1, f:x=>x.doi}, {t:'Giá trị mua', n:1, sum:1, f:x=>x.gt}, {t:'Mã đế ép bằng khuôn', f:x=>x.maDe},
      {t:'SL định mức / 1 đôi khuôn', n:1, d:0, f:x=>x.dm1}, {t:'SL định mức cả bộ', n:1, d:0, sum:1, f:x=>x.dm}, {t:'Tiền khuôn / đôi đế', n:1, d:2, f:x=>x.dg},
      {t:'Bắt đầu dùng', f:x=>x.tuNgay?fmtD(x.tuNgay):''}, {t:'Ngừng dùng', f:x=>x.denNgay?fmtD(x.denNgay):''},
      {t:'SL đế ép trong kỳ', n:1, d:0, sum:1, f:x=>x.sl}, {t:'Phân bổ trong kỳ (Nợ 6273 / Có 242)', n:1, sum:1, f:x=>x.pb},
      {t:'SL đế lũy kế', n:1, d:0, sum:1, f:x=>x.slLK}, {t:'Đã phân bổ lũy kế', n:1, sum:1, f:x=>x.pbLK}, {t:'Giá trị còn lại', n:1, sum:1, f:x=>x.con}, {t:'Trạng thái', f:x=>x.tt}, {t:'Ghi chú', f:x=>x.ghiChu}, {t:'Thao tác', raw:1, f:x=>khoa?'':`<button class="btn ib" data-ks="${x.id}" title="Sửa bộ khuôn" aria-label="Sửa">${IC.edit}</button> <button class="btn ib d" data-kx="${x.id}" title="Xóa bộ khuôn" aria-label="Xóa">${IC.del}</button>`}
    ], R, {total:true, freeze:1, h:'68vh', cfg:'kh_so'}) : `<div class="warnbox">Chưa có bộ khuôn nào – bấm Thêm để tạo bộ khuôn.</div>`;
  else if (tab==='th') { const C=calc(); const y=workYear(); const ms=Array.from({length:12},(_,i)=>`${y}-${String(i+1).padStart(2,'0')}`);
    const rows=khuonList().map(b=>{ const v=ms.map(k=>{ const p=C.periods[k]; const r=p && ((p.khuon||{}).rows||[]).find(z=>z.id===b.id); return r?r.pb:0; }); return {ten:b.ten, v, tot:sum(v,z=>z)}; });
    body = table([{t:'Bộ khuôn', f:x=>x.ten}, ...ms.map((k,i)=>({t:'T'+(i+1), n:1, sum:1, f:x=>x.v[i]})), {t:'Cả năm', n:1, sum:1, f:x=>x.tot}], rows, {total:true, freeze:1, h:'68vh'}); }
  else { const D=khuonList().flatMap(b=>(b.dong||[]).map(d=>({bo:b.ten, ...d}))).sort((a,b)=>String(a.ngay).localeCompare(String(b.ngay)));
    body = table([{t:'Ngày mua', f:x=>x.ngay?fmtD(x.ngay):''}, {t:'Số hóa đơn', f:x=>x.soHD||''}, {t:'Nhà cung cấp', f:x=>x.ncc||''}, {t:'Mã khuôn', f:x=>x.ma||''}, {t:'Tên khuôn', f:x=>x.ten||''}, {t:'Bộ khuôn', f:x=>x.bo},
      {t:'Số đôi khuôn', n:1, d:0, sum:1, f:x=>num(x.sl)}, {t:'Đơn giá', n:1, f:x=>num(x.sl)?num(x.tt)/num(x.sl):0}, {t:'Giá trị', n:1, sum:1, f:x=>num(x.tt)}], D, {total:true, freeze:2, h:'68vh'}); }
  const chua=sum(R.filter(x=>!x.tuNgay), x=>x.gt), dang=sum(R.filter(x=>x.tuNgay), x=>x.con);
  m.innerHTML = head('Sổ khuôn (CCDC)', `${tab==='so'?nutCot():''}<button class="btn" id="khXl">${IC.exp}Xuất Excel</button>${khoa?'':`<button class="btn p" id="khThem" title="Thêm bộ khuôn mới">${IC.add}Thêm</button>`}`) +
    `<div class="tabs">${T('so','Sổ khuôn')}${T('th','Phân bổ theo tháng')}${T('mua','Chi tiết khuôn đã mua')}</div>
     <div class="bar"><span class="pill">Tổng giá trị khuôn: <b>${fmtN(sum(R,x=>x.gt))}</b></span><span class="pill">Chưa dùng (1531): <b>${fmtN(chua)}</b></span><span class="pill">Đang dùng, còn phải phân bổ (242): <b>${fmtN(dang)}</b></span><span class="pill">Phân bổ trong kỳ: <b>${fmtN(sum(R,x=>x.pb))}</b></span></div>${body}`;
  bindKy(); m.querySelectorAll('.tabs button').forEach(b=>b.onclick=()=>{ m.dataset.kht=b.dataset.t; render(); }); if (tab==='so') nutCotBind('kh_so');
  if ($('#khThem')) $('#khThem').onclick=()=>guardEdit(()=>khuonDialog(null));
  m.querySelectorAll('[data-ks]').forEach(bt=>bt.onclick=e=>{ e.stopPropagation(); const b=khuonList().find(x=>x.id===bt.dataset.ks); if (b) guardEdit(()=>khuonDialog(b)); });
  m.querySelectorAll('[data-kx]').forEach(bt=>bt.onclick=e=>{ e.stopPropagation(); const b=khuonList().find(x=>x.id===bt.dataset.kx); if (b) guardEdit(()=>confirmBox(`Xóa bộ khuôn <b>${esc(b.ten)}</b>? Phần phân bổ của bộ này sẽ không còn trong giá thành các tháng chưa khóa.`, ()=>{ state.settings.khuon=khuonList().filter(x=>x.id!==b.id); changed(); closeModal(); render(); toast('Đã xóa bộ khuôn'); })); });
  $('#khXl').onclick=()=>{ const wb=XW.book_new();
    XW.book_append_sheet(wb, XW.json_to_sheet(R.map(x=>({'Bộ khuôn':x.ten, 'Số đôi khuôn':x.doi, 'Giá trị mua':x.gt, 'Mã đế':x.maDe, 'SL định mức / 1 đôi khuôn':x.dm1, 'SL định mức cả bộ':x.dm, 'Tiền khuôn / đôi đế':round(x.dg,2), 'Bắt đầu dùng':x.tuNgay, 'Ngừng dùng':x.denNgay, 'SL đế ép trong kỳ':x.sl, 'Phân bổ trong kỳ':x.pb, 'SL đế lũy kế':x.slLK, 'Đã phân bổ lũy kế':x.pbLK, 'Giá trị còn lại':x.con, 'Trạng thái':x.tt, 'Ghi chú':x.ghiChu}))), 'SoKhuon');
    XW.book_append_sheet(wb, XW.json_to_sheet(khuonList().flatMap(b=>(b.dong||[]).map(d=>({'Bộ khuôn':b.ten, 'Ngày mua':d.ngay||'', 'Số hóa đơn':d.soHD||'', 'Nhà cung cấp':d.ncc||'', 'Mã khuôn':d.ma||'', 'Tên khuôn':d.ten||'', 'Số đôi khuôn':num(d.sl), 'Giá trị':num(d.tt)})))), 'KhuonDaMua');
    saveWb(wb, `SoKhuon_${String(selKy).replace(/:/g,'_')}.xlsx`); };
}
/* Hộp thêm / sửa một bộ khuôn */
function khuonDialog(b0){ const moi=!b0; const b = b0 ? JSON.parse(JSON.stringify(b0)) : {id:uid(), ten:'', maDe:[], dm1:15000, tuNgay:'', denNgay:'', pb0:'', sl0:'', ghiChu:'', dong:[{ngay:'', soHD:'', ncc:'', ma:'', ten:'', sl:'', tt:''}]};
  const im=itemMap(); const DE=state.items.filter(i=>[N_MD,N_DE].includes(NB(i.nhom))).sort((a,c)=>a.ma.localeCompare(c.ma)); const so=v=>{ const x=vnNum(v); return x||''; };
  const doc=()=>{ b.ten=$('#khTen').value.trim(); b.dm1=so($('#khDm').value); b.tuNgay=$('#khTu').value; b.denNgay=$('#khDen').value; b.pb0=so($('#khPb0').value); b.sl0=so($('#khSl0').value); b.ghiChu=$('#khGc').value.trim();
    b.dong=[...document.querySelectorAll('#khDong tr[data-k]')].map(tr=>{ const g=c=>tr.querySelector(`[data-c="${c}"]`).value; return {ngay:g('ngay'), soHD:g('soHD').trim(), ncc:g('ncc').trim(), ma:g('ma').trim(), ten:g('ten').trim(), sl:so(g('sl')), tt:so(g('tt'))}; }); };
  const ve=()=>{ const doi=khuonDoi(b), gt=khuonGiaTri(b), dm=num(b.dm1)*doi;
    modal(`<style>#modal input.khd.rong:not(:focus){color:transparent}</style><h3>${moi?'Thêm':'Sửa'} bộ khuôn</h3>
      <div style="display:grid;grid-template-columns:150px 1fr 170px 1fr;gap:8px 10px;align-items:center">
        <label>Tên bộ khuôn *</label><input id="khTen" value="${esc(b.ten)}" placeholder="Ví dụ: Khuôn đế PN-040">
        <label>SL định mức / 1 đôi khuôn *</label><input id="khDm" value="${b.dm1?fmtQ(num(b.dm1)):''}" inputmode="numeric" style="text-align:right">
        <label title="Để trống: phần mềm tự lấy ngày có lệnh đổ đế đầu tiên kể từ ngày mua khuôn">Ngày bắt đầu ép</label><input type="date" id="khTu" class="khd${b.tuNgay?'':' rong'}" value="${b.tuNgay||''}">
        <label>Ngày ngừng dùng</label><input type="date" id="khDen" class="khd${b.denNgay?'':' rong'}" value="${b.denNgay||''}">
        <label>Đã phân bổ trước đó (đ)</label><input id="khPb0" value="${b.pb0?fmtN(num(b.pb0)):''}" inputmode="numeric" style="text-align:right">
        <label>SL đế đã ép trước đó</label><input id="khSl0" value="${b.sl0?fmtQ(num(b.sl0)):''}" inputmode="numeric" style="text-align:right">
        <label>Ghi chú</label><input id="khGc" value="${esc(b.ghiChu||'')}" style="grid-column:2 / span 3">
      </div>
      <div style="margin-top:12px"><b>Mã đế ép bằng bộ khuôn này</b>
        <div id="khMa" style="display:flex;flex-wrap:wrap;gap:6px;margin:6px 0">${(b.maDe||[]).map(ma=>`<span class="pill">${esc(ma)}${im[ma]?' – '+esc(im[ma].ten):' <b style="color:#b91c1c">(không có trong danh mục)</b>'} <a href="#" data-xm="${esc(ma)}" title="Bỏ mã này">✕</a></span>`).join('')||'<span class="small mut">Chưa chọn mã nào</span>'}</div>
        <select id="khMaAdd" style="max-width:420px"><option value="">+ Thêm mã đế…</option>${DE.filter(i=>!(b.maDe||[]).includes(i.ma)).map(i=>`<option value="${esc(i.ma)}">${esc(i.ma)} – ${esc(i.ten)} (${esc(i.nhom)})</option>`).join('')}</select></div>
      <div style="margin-top:12px"><b>Các đôi khuôn đã mua</b></div>
      <table class="tb" data-noenh="1" style="width:100%;margin-top:6px"><thead><tr><th>Ngày mua</th><th>Số hóa đơn</th><th>Nhà cung cấp</th><th>Mã khuôn</th><th>Tên khuôn</th><th style="text-align:right">Số đôi</th><th style="text-align:right">Giá trị (chưa VAT)</th><th></th></tr></thead>
        <tbody id="khDong">${(b.dong||[]).map((d,k)=>`<tr data-k="${k}"><td><input type="date" data-c="ngay" value="${d.ngay||''}"></td><td><input data-c="soHD" value="${esc(d.soHD||'')}" style="width:90px"></td><td><input data-c="ncc" value="${esc(d.ncc||'')}" style="width:170px"></td><td><input data-c="ma" value="${esc(d.ma||'')}" style="width:110px"></td><td><input data-c="ten" value="${esc(d.ten||'')}" style="width:190px"></td><td><input data-c="sl" value="${d.sl?fmtQ(num(d.sl)):''}" style="width:60px;text-align:right" inputmode="numeric"></td><td><input data-c="tt" value="${d.tt?fmtN(num(d.tt)):''}" style="width:120px;text-align:right" inputmode="numeric"></td><td><button class="btn ib d" data-xd="${k}" title="Xóa dòng" aria-label="Xóa dòng">${IC.del}</button></td></tr>`).join('')}</tbody>
        <tfoot><tr><th colspan="5">Cộng</th><th style="text-align:right">${fmtQ(doi)}</th><th style="text-align:right">${fmtN(gt)}</th><th></th></tr></tfoot></table>
      <div style="margin-top:6px"><button class="btn s" id="khDongThem">${IC.add}Thêm dòng mua</button></div>
      <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:14px">${moi?'':`<button class="btn d" id="khXoa" style="margin-right:auto">${IC.del}Xóa bộ khuôn</button>`}<button class="btn" id="khHuy">${IC.x}Hủy</button><button class="btn p" id="khLuu">${IC.save}Lưu</button></div>`);
    const md=$('#modal .modal .in'); if (md) md.style.maxWidth='1100px';
    $('#khMaAdd').onchange=e=>{ if (!e.target.value) return; doc(); b.maDe=[...(b.maDe||[]), e.target.value]; ve(); };
    document.querySelectorAll('#khMa [data-xm]').forEach(a=>a.onclick=e=>{ e.preventDefault(); doc(); b.maDe=(b.maDe||[]).filter(x=>x!==a.dataset.xm); ve(); });
    document.querySelectorAll('#khDong [data-xd]').forEach(x=>x.onclick=()=>{ doc(); b.dong.splice(+x.dataset.xd,1); ve(); });
    $('#khDongThem').onclick=()=>{ doc(); b.dong.push({ngay:'', soHD:'', ncc:'', ma:'', ten:'', sl:'', tt:''}); ve(); };
    document.querySelectorAll('#modal input.khd').forEach(i=>{ i.oninput=i.onchange=()=>i.classList.toggle('rong', !i.value); });
    $('#khHuy').onclick=closeModal;
    if ($('#khXoa')) $('#khXoa').onclick=()=>confirmBox(`Xóa bộ khuôn <b>${esc(b.ten)}</b>? Phần phân bổ của bộ này sẽ không còn trong giá thành các tháng chưa khóa.`, ()=>{ state.settings.khuon=khuonList().filter(x=>x.id!==b.id); changed(); closeModal(); render(); });
    $('#khLuu').onclick=()=>{ doc(); b.dong=b.dong.filter(d=>d.ngay || d.ma || d.ten || num(d.sl) || num(d.tt));
      if (!b.ten) return toast('Nhập tên bộ khuôn'); if (khuonList().some(x=>x.id!==b.id && x.ten.trim().toLowerCase()===b.ten.toLowerCase())) return toast('Tên bộ khuôn đã có');
      if (!b.dong.length || !(khuonGiaTri(b)>0) || !(khuonDoi(b)>0)) return toast('Nhập ít nhất một dòng mua có số đôi khuôn và giá trị');
      if (b.tuNgay && b.denNgay && b.denNgay<b.tuNgay) return toast('Ngày ngừng dùng phải sau ngày bắt đầu ép');
      if (!(num(b.dm1)>0)) return toast('Nhập SL định mức / 1 đôi khuôn');
      if (b.tuNgay && !(b.maDe||[]).length) return toast('Khuôn đã dùng thì phải chọn mã đế ép bằng khuôn này');
      if (num(b.pb0)>khuonGiaTri(b)) return toast('Số đã phân bổ trước đó lớn hơn giá trị bộ khuôn');
      const L=khuonList(); const i=L.findIndex(x=>x.id===b.id); if (i>=0) L[i]=b; else L.push(b); changed(); closeModal(); render(); toast('Đã lưu bộ khuôn'); }; };
  ve(); }

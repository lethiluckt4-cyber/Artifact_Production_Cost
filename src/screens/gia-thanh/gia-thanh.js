//# Màn hình Giá thành, chi tiết lệnh
// ---- Giá thành ----
function ctCols(p){
  const IM=itemMap(); const om={}; p.orders.forEach(o=>om[o.maLenh]=o);
  const O=x=>om[x.maLenh]||{}; const raw=x=>O(x).o||{};
  return [
    {t:'Lệnh SX', f:x=>x.maLenh},
    {t:'Ngày SX', d:1, f:x=>x.ngaySX},
    {t:'Ngày xuất NVL', d:1, f:x=>x.ngayXuatNVL},
    {t:'Công đoạn', f:x=>'Sản xuất'},
    {t:'Mã thành phẩm', f:x=>x.maTP},
    {t:'Tên thành phẩm', f:x=>(IM[x.maTP]||{}).ten||''},
    {t:'ĐVT TP', f:x=>(IM[x.maTP]||{}).dvt||''},
    {t:'SL lệnh', n:1, d:2, f:x=>num(raw(x).soMeKH)*num(O(x).slTP)},
    {t:'Điều chỉnh TP', n:1, d:2, f:x=>num(raw(x).dieuChinhMe)*num(O(x).slTP)},
    {t:'SL thực hiện', n:1, d:2, f:x=>x.slTH},
    {t:'Số mẻ', n:1, d:2, f:x=>x.soMe},
    {t:'Mã NVL / VT', f:x=>x.maVT},
    {t:'Tên NVL / VT', f:x=>(IM[x.maVT]||{}).ten||''},
    {t:'Nhóm', f:x=>(IM[x.maVT]||{}).nhom||''},
    {t:'ĐVT', f:x=>(IM[x.maVT]||{}).dvt||''},
    {t:'Loại', f:x=>(x.loaiDM||'DM')+(x.thayThe?' – thay thế':'')},
    {t:'Định mức', n:1, d:4, f:x=>x.dm},
    {t:'Mẻ / SL', n:1, d:2, f:x=>O(x).slTP},
    {t:'SL theo ĐM', n:1, d:2, f:x=>x.slDM},
    {t:'Cân đối', n:1, d:2, f:x=>x.tong-x.slDM-(x.xt||0)},
    {t:'Xuất thêm', n:1, d:2, f:x=>x.xt||0},
    {t:'Tổng SL xuất', n:1, d:2, f:x=>x.tong},
    {t:'Đơn giá', n:1, d:0, f:x=>x.dg},
    {t:'621 Thành tiền', n:1, f:x=>x.tt, sum:1},
    {t:'Tỷ trọng 621 trong lệnh', n:1, pct:1, f:x=>O(x).c621?x.tt/O(x).c621:0},
    {t:'622 phân bổ', n:1, f:x=>x.c622, sum:1},
    {t:'627 phân bổ', n:1, f:x=>x.c627, sum:1},
    {t:'154 Giá thành', n:1, f:x=>x.c154, sum:1},
    {t:'Giá thành/đv lệnh', n:1, f:x=>O(x).slTH?O(x).c154/O(x).slTH:0},
  ];
}
function ctExport(p){
  if (typeof XLSX==='undefined') return null; const cols=ctCols(p);
  const rows=p.lines.filter(x=>matchSearch(search,[x.maLenh,x.maVT,x.maTP,(itemMap()[x.maVT]||{}).ten,(itemMap()[x.maTP]||{}).ten,dTxt(x.ngaySX),dTxt(x.ngayXuatNVL)]));
  const aoa=[cols.map(c=>c.t), ...rows.map(x=>cols.map(c=>{ const v=c.f(x); return (c.n && typeof v==='number') ? round(v,6) : (v==null?'':v); }))];
  if (rows.length) aoa.push(cols.map((c,i)=> i===0 ? 'Tổng cộng' : c.sum ? round(sum(rows,x=>num(c.f(x))),6) : ''));
  const ws=XLSX.utils.aoa_to_sheet(aoa); ws['!cols']=cols.map(c=>({wch:Math.max(11,Math.min(30,c.t.length+3))})); return ws;
}
function vGiaThanh(m){
  const p=P(); if(!p) return noData(m); const IM=itemMap();
  const tab = m.dataset.tab==='ct' ? 'ct' : 'tp'; m.dataset.tab=tab; /* chỉ còn 2 tab: Theo thành phẩm, Chi tiết */
  let body='';
  if (tab==='tp') body = tpSummaryTable(p);
  else if (tab==='ct') body = table(ctCols(p).map(c=>({t:c.t, n:c.n, d:c.d===1?undefined:c.d, sum:c.sum, f:c.f, fmt:c.pct?fmtP:(c.d===1?(v=>fmtD(v)):undefined)})), p.lines.filter(x=>matchSearch(search,[x.maLenh,x.maVT,x.maTP,(IM[x.maVT]||{}).ten,(IM[x.maTP]||{}).ten,dTxt(x.ngaySX),dTxt(x.ngayXuatNVL)])), {total:true});
  else if (tab==='lenh') body = table([
    {t:'Mã lệnh',f:x=>x.maLenh},{t:'Tháng SX',f:x=>x.ngaySX?String(+x.ngaySX.slice(5,7)):''},{t:'Ngày nhập kho TP',f:x=>fmtD(x.ngaySX)},{t:'Mã TP',f:x=>x.maTP},{t:'Tên thành phẩm',f:x=>(itemMap()[x.maTP]||{}).ten||''},{t:'ĐVT',f:x=>(itemMap()[x.maTP]||{}).dvt||''},{t:'Loại ĐM',f:x=>x.loaiDM},{t:'Tổng loại NVL',n:1,f:x=>x.lines.length},{t:'Số mẻ',n:1,d:2,f:x=>x.soMe},{t:'SL/mẻ',n:1,d:2,f:x=>x.slTP},{t:'SL sản xuất',n:1,d:2,f:x=>x.slTH,sum:1},{t:'Ngày xuất NVL',f:x=>fmtD(x.ngayXuatNVL)},{t:'621 NVL',n:1,f:x=>x.c621,sum:1},{t:'622',n:1,f:x=>x.c622,sum:1},{t:'627',n:1,f:x=>x.c627,sum:1},{t:'Giá thành 154',n:1,f:x=>x.c154,sum:1},{t:'Giá thành/đv',n:1,f:x=>x.slTH?x.c154/x.slTH:0},{t:'Kiểm tra',f:x=>x.status,raw:1,fmt:v=>`<span class="pill ${v==='Đủ'?'ok':'bad'}">${esc(v)}</span>`}
  ], p.orders.filter(x=>matchSearch(search,[x.maLenh,x.maTP,(IM[x.maTP]||{}).ten,dTxt(x.ngaySX),dTxt(x.ngayXuatNVL),x.loaiDM,x.status])), {total:true, click:true});
  else body = table([
    {t:'Mã lệnh',f:x=>x.maLenh},{t:'Tháng SX',f:x=>x.ngaySX?String(+x.ngaySX.slice(5,7)):''},{t:'Ngày nhập kho TP',f:x=>fmtD(x.ngaySX)},{t:'Mã TP',f:x=>x.maTP},{t:'Tên thành phẩm',f:x=>(IM[x.maTP]||{}).ten||''},{t:'ĐVT TP',f:x=>(IM[x.maTP]||{}).dvt||''},{t:'Loại ĐM',f:x=>x.loaiDM},{t:'Tổng loại NVL',n:1,f:x=>x.nLoai},{t:'SL sản xuất',n:1,d:2,f:x=>x.slTH},{t:'Tỷ lệ hao hụt',n:1,f:x=>x.haoHut,fmt:v=>v?fmtP(v):''},{t:'Tháng xuất VT',f:x=>x.ngayXuatNVL?String(+x.ngayXuatNVL.slice(5,7)):''},{t:'Ngày xuất kho NVL',f:x=>fmtD(x.ngayXuatNVL)},{t:'Mã VT',f:x=>x.maVT+(x.thayThe?' (thay thế)':'')},{t:'Tên vật tư',f:x=>(IM[x.maVT]||{}).ten||''},{t:'ĐVT',f:x=>(IM[x.maVT]||{}).dvt||''},{t:'Định mức/mẻ',n:1,d:4,f:x=>x.dm},{t:'Số lần SX',n:1,d:2,f:x=>x.soMe},{t:'SL theo ĐM',n:1,d:2,f:x=>x.slDM},{t:'Điều chỉnh',n:1,d:2,f:x=>x.dc},{t:'Tổng SL xuất',n:1,d:2,f:x=>x.tong},{t:'Đơn giá',n:1,f:x=>x.dg},{t:'Thành tiền',n:1,f:x=>x.tt,sum:1},{t:'NVL tồn cuối ngày',n:1,d:2,f:x=>x.tonNgay},{t:'621',n:1,f:x=>x.tt,sum:1},{t:'622',n:1,f:x=>x.c622,sum:1},{t:'627',n:1,f:x=>x.c627,sum:1},{t:'154',n:1,f:x=>x.c154,sum:1}
  ], p.lines.filter(x=>matchSearch(search,[x.maLenh,x.maVT,x.maTP,(IM[x.maVT]||{}).ten,(IM[x.maTP]||{}).ten,dTxt(x.ngaySX),dTxt(x.ngayXuatNVL),x.loaiDM])), {total:true});
  m.innerHTML = head(`Giá thành ${isRange(selKy)||selKy.length===4?'':'tháng '}${fmtKy(selKy)}`, `<button class="btn d" id="gtDel" title="Xóa chuyển kho / cân đối NVL / lệnh sản xuất của một tháng để tính lại">${IC('trash')}Xóa dữ liệu</button><button class="btn" id="xl">${IC('xlOut')}Xuất Excel</button>`) +
  `<div class="tabs"><button data-t="tp" class="${tab==='tp'?'act':''}">Theo thành phẩm</button><button data-t="ct" class="${tab==='ct'?'act':''}">Chi tiết</button></div>
  <div class="bar">${tab!=='tp'?`<input type="text" id="q" placeholder="Lọc theo lệnh / mã" value="${esc(search)}">`:''}</div>` + body;
  bindKy(); m.querySelectorAll('.tabs button').forEach(b=>b.onclick=()=>guardEdit(()=>{ m.dataset.tab=b.dataset.t; render(); }));
  if ($('#q')) bindSearch();
  if (tab==='lenh') m.querySelectorAll('tbody tr[data-i]').forEach(tr=>tr.onclick=()=>orderDetail(p.orders[+tr.dataset.i]));
  $('#gtDel').onclick=()=>guardEdit(()=>deleteCalcDialog());
  $('#xl').onclick=()=>{
    if (typeof XLSX==='undefined') return toast('Thư viện Excel chưa tải được');
    const wb = XLSX.utils.book_new();
    if (tab==='ct') { XLSX.utils.book_append_sheet(wb, ctExport(p), 'ChiTiet'); saveWb(wb, `GiaThanh_ChiTiet_${selKy}.xlsx`); return; }
    const T=tpSummary(p); const tg=k=>sum(T,x=>num(x[k]));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(T.map(x=>({'Mã TP':x.ma,'Tên':x.ten,'SL SX':x.sl,'621':x.c621,'622':x.c622,'627':x.c627,'154':x.c154,'Giá thành/đv':x.gtdv,'Giá vốn BQ':x.gv,'SL bán':x.slBan,'Doanh số':x.ds,'Giá bán BQ':x.gb,'Lãi gộp':x.lai,'Tỷ lệ lãi':x.tl})).concat(T.length?[{'Mã TP':'Tổng cộng','SL SX':tg('sl'),'621':tg('c621'),'622':tg('c622'),'627':tg('c627'),'154':tg('c154'),'SL bán':tg('slBan'),'Doanh số':tg('ds'),'Lãi gộp':tg('lai'),'Tỷ lệ lãi':tg('ds')?tg('lai')/tg('ds'):''}]:[]), {header:['Mã TP','Tên','SL SX','621','622','627','154','Giá thành/đv','Giá vốn BQ','SL bán','Doanh số','Giá bán BQ','Lãi gộp','Tỷ lệ lãi']}), 'TheoTP');
    saveWb(wb, `GiaThanh_TheoTP_${selKy}.xlsx`);
  };
}
function orderDetail(o){
  const items=itemMap(); const adj = state.adjustments.filter(a=>a.maLenh===o.maLenh);
  const html = `<h3>Lệnh ${esc(o.maLenh)} – ${esc(o.maTP)} ${esc((items[o.maTP]||{}).ten||'')}</h3>
  <div class="bar"><span class="pill">Ngày SX ${fmtD(o.ngaySX)}</span><span class="pill">Số mẻ ${fmtQ(o.soMe)} × ${fmtQ(o.slTP)} = ${fmtQ(o.slTH)} ${esc((items[o.maTP]||{}).dvt||'')}</span><span class="pill">621: ${fmtN(o.c621)}</span><span class="pill">622: ${fmtN(o.c622)}</span><span class="pill">627: ${fmtN(o.c627)}</span><span class="pill ok">154: ${fmtN(o.c154)} → ${fmtN(o.slTH?o.c154/o.slTH:0)}/đv</span></div>
  ${table([{t:'Mã VT',f:x=>x.maVT},{t:'Tên vật tư',f:x=>(items[x.maVT]||{}).ten||'(thiếu mã)'},{t:'ĐVT',f:x=>(items[x.maVT]||{}).dvt||''},{t:'ĐM/mẻ',n:1,d:4,f:x=>x.dm},{t:'SL theo ĐM',n:1,d:2,f:x=>x.slDM},{t:'Điều chỉnh',n:1,d:2,f:x=>x.dc},{t:'Tổng xuất',n:1,d:2,f:x=>x.tong},{t:'Đơn giá',n:1,f:x=>x.dg},{t:'Thành tiền',n:1,f:x=>x.tt,sum:1},{t:'Tồn cuối ngày',n:1,d:2,f:x=>x.tonNgay},{t:'',raw:1,f:x=>x.thayThe?'<span class="pill warn">thay thế</span>':''}], o.lines, {total:true, h:'40vh'})}
  <h3 style="margin-top:14px">Cân đối NVL của lệnh này</h3>
  <div class="bar"><select id="adjVT">${o.lines.map(l=>`<option value="${esc(l.maVT)}">${esc(l.maVT)} – ${esc((items[l.maVT]||{}).ten||'')}</option>`).join('')}${state.items.filter(i=>i.nhom!=='Thành phẩm' && !o.lines.some(l=>l.maVT===i.ma)).map(i=>`<option value="${esc(i.ma)}">${esc(i.ma)} – ${esc(i.ten)} (ngoài ĐM)</option>`).join('')}</select><input type="number" id="adjSL" placeholder="+/- số lượng" step="any" style="width:130px"><input type="text" id="adjLy" placeholder="Lý do" style="width:220px"><button class="btn p s" id="adjAdd">Thêm</button></div>
  <div id="adjList">${adj.length?table([{t:'Mã VT',f:x=>x.maVT},{t:'Điều chỉnh',n:1,d:2,f:x=>num(x.dieuChinh)},{t:'Lý do',f:x=>x.lyDo},{t:'',raw:1,f:x=>`<button class="btn s io d" data-del="${x._id}" title="Xóa" aria-label="Xóa">${IC('trash')}</button>`}], adj):'<div class="mut small">Chưa có điều chỉnh.</div>'}</div>
  <div style="text-align:right;margin-top:12px"><button class="btn" id="mclose">Đóng</button></div>`;
  modal(html);
  $('#adjAdd').onclick=()=>{ if (isLocked(kyOf(o.ngayXuatNVL))) return toast('Kỳ đã khóa – mở khóa để điều chỉnh'); const sl=num($('#adjSL').value); if(!sl) return toast('Nhập số lượng điều chỉnh'); state.adjustments.push({_id:uid(), maLenh:o.maLenh, maVT:$('#adjVT').value, dieuChinh:sl, lyDo:$('#adjLy').value}); changed(); const p=P(); const no=p.orders.find(x=>x.maLenh===o.maLenh); orderDetail(no); };
  document.querySelectorAll('#adjList [data-del]').forEach(b=>b.onclick=()=>{ state.adjustments = state.adjustments.filter(a=>a._id!==b.dataset.del); changed(); const p=P(); orderDetail(p.orders.find(x=>x.maLenh===o.maLenh)); });
  $('#mclose').onclick=()=>{ closeModal(); render(); };
}

// ---- Xóa dữ liệu tính giá thành: chuyển kho / cân đối NVL / lệnh sản xuất của một tháng (hoặc tháng đó và các tháng sau) ----
function deleteCalcDialog(){
  const kys=[...new Set([...allKys(), ...state.orders.map(o=>kyOf(o.ngayXuatNVL||'')).filter(Boolean)])].sort();
  if (!kys.length) return toast('Chưa có dữ liệu để xóa');
  const f={k: (selKy && selKy.length===7 && kys.includes(selKy)) ? selKy : kys[kys.length-1], mode:'sau', tr:false, cd:false, ls:false};
  const toK=()=>f.k.slice(0,4)+'-12'; /* 'Tháng này và các tháng sau' chỉ trong năm tài chính của tháng chọn */
  const inR=k=>!!k && (f.mode==='sau' ? (k>=f.k && k<=toK()) : k===f.k);
  const sets=()=>{ const inK=k=>inR(k) && !isLocked(k); const om={}; state.orders.forEach(o=>om[o.maLenh]=o);
    const tr=movedRows(d=>inK(kyOf(d||'')), 'moi');
    // Lệnh sản xuất PM / người dùng đã thay đổi: lệnh thêm (không có mẻ kế hoạch) bị xóa; lệnh kế hoạch có điều chỉnh mẻ được trả về mẻ kế hoạch.
    const ordK=state.orders.filter(o=>inK(kyOf(o.ngayXuatNVL||'')));
    const ls=ordK.filter(o=>!num(o.soMeKH)), lsAdj=ordK.filter(o=>num(o.soMeKH) && (num(o.dieuChinhMe)||num(o.dcPM)));
    const cd=state.adjustments.filter(a=>inK(kyOf(((om[a.maLenh]||{}).ngayXuatNVL)||a.ngaySX||'')));
    const lk=kys.filter(k=>inR(k) && isLocked(k));
    return {tr, ls, lsAdj, cd, lk}; };
  const draw=()=>{ const s=sets(); const all=f.tr&&f.cd&&f.ls; const any=f.tr||f.cd||f.ls;
    modal(`<h3>${IC('trash')} Xóa dữ liệu tính giá thành</h3>
    <div style="display:flex;flex-wrap:wrap;gap:14px;align-items:center;margin:4px 0 12px"><label>Tháng <select id="dlK">${kys.map(k=>`<option value="${k}" ${k===f.k?'selected':''}>Tháng ${+k.slice(5,7)}/${k.slice(0,4)}${isLocked(k)?' 🔒':''}</option>`).join('')}</select></label>
      <label><input type="radio" name="dlM" value="sau" ${f.mode==='sau'?'checked':''}> Tháng này và các tháng sau</label><label><input type="radio" name="dlM" value="chi" ${f.mode==='chi'?'checked':''}> Chỉ tháng này</label></div>
    <div style="display:grid;gap:8px">
      <label title="Trả phiếu về ngày nhập kho gốc"><input type="checkbox" id="dlTr" ${f.tr?'checked':''}> <b>Xóa chuyển kho</b> <span class="mut">(${s.tr.length} phiếu)</span></label>
      <label title="Kể cả dòng nhập tay"><input type="checkbox" id="dlCd" ${f.cd?'checked':''}> <b>Xóa cân đối NVL</b> <span class="mut">(${s.cd.length} dòng)</span></label>
      <label title="Xóa lệnh do PM đề xuất hoặc thêm tay (không có mẻ kế hoạch) – cân đối NVL của các lệnh này xóa theo; lệnh kế hoạch có điều chỉnh mẻ được trả về mẻ kế hoạch. Lệnh kế hoạch đã nhập giữ nguyên."><input type="checkbox" id="dlLs" ${f.ls?'checked':''}> <b>Xóa lệnh sản xuất</b> <span class="mut">(${s.ls.length} lệnh thêm, ${s.lsAdj.length} lệnh điều chỉnh mẻ)</span></label>
      <div style="border-top:1px solid var(--line,#e5e7eb);padding-top:8px"><label><input type="checkbox" id="dlAll" ${all?'checked':''}> <b>Xóa toàn bộ</b></label></div>
    </div>
    ${s.lk.length?`<div class="small mut" style="margin-top:8px">🔒 Bỏ qua tháng đã khóa: ${s.lk.map(k=>fmtKy(k)).join(', ')}</div>`:''}
    <div style="text-align:right;margin-top:14px"><button class="btn" id="dlX">Hủy</button> <button class="btn d" id="dlGo" ${any?'':'disabled'}>Xóa</button></div>`);
    $('#modal .in').style.maxWidth='560px';
    $('#dlX').onclick=()=>closeModal();
    $('#dlK').onchange=e=>{ f.k=e.target.value; draw(); };
    document.querySelectorAll('input[name="dlM"]').forEach(r=>r.onchange=()=>{ f.mode=r.value; draw(); });
    $('#dlTr').onchange=e=>{ f.tr=e.target.checked; draw(); }; $('#dlCd').onchange=e=>{ f.cd=e.target.checked; draw(); }; $('#dlLs').onchange=e=>{ f.ls=e.target.checked; draw(); };
    $('#dlAll').onchange=e=>{ f.tr=f.cd=f.ls=e.target.checked; draw(); };
    $('#dlGo').onclick=()=>{ const s=sets(); const codes=new Set(f.ls?s.ls.map(o=>o.maLenh):[]); const cdDel=new Set([...(f.cd?s.cd:[]), ...state.adjustments.filter(a=>codes.has(a.maLenh))]);
      const parts=[f.tr?`${s.tr.length} phiếu chuyển kho (trả về ngày nhập gốc)`:'', cdDel.size?`${cdDel.size} dòng cân đối NVL`:'', f.ls&&s.ls.length?`${s.ls.length} lệnh thêm (PM / thêm tay)`:'', f.ls&&s.lsAdj.length?`${s.lsAdj.length} lệnh trả về mẻ kế hoạch`:''].filter(Boolean);
      if (!parts.length) return toast('Không có dữ liệu nào để xóa');
      const pham=f.mode==='sau'?`từ tháng ${fmtKy(f.k)} đến tháng 12/${f.k.slice(0,4)}`:`tháng ${fmtKy(f.k)}`;
      confirmBox(`Xóa dữ liệu ${pham}:<br>• ${parts.join('<br>• ')}<br><span class="small mut">Không hoàn tác được – nên sao lưu (.json) trước ở Thiết lập & sao lưu nếu cần giữ lại.</span>`, ()=>{
        let nT=0; if (f.tr) nT=undoTransfer(s.tr);
        state.adjustments=state.adjustments.filter(a=>!cdDel.has(a));
        if (f.ls) { const ids=new Set(s.ls.map(o=>o._id)); state.orders=state.orders.filter(o=>!ids.has(o._id)); s.lsAdj.forEach(o=>{ o.dieuChinhMe=0; o.dcPM=0; }); }
        changed(); calcCache=null; calcLiveCache=null; /* bỏ kết quả tính cũ: các màn hình hiện ngay số liệu sau khi xóa */ closeModal(); render(); toast(`Đã xóa ${parts.join(', ')} – số liệu giá thành / kho đã bỏ phần bị xóa; bấm ▶ Tính giá thành để tính và đề xuất lại`, 7000); }); };
  };
  draw();
}

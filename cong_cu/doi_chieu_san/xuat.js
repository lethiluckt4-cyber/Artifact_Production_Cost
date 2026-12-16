/* ---------- Xuất file lũy kế 9 sheet – định dạng như file chốt: Aptos 10, kẻ khung, tiêu đề tô màu + xuống dòng, dòng Cộng đậm, cột vừa số liệu ---------- */
const DCS_MAU = {xam:'404040', A:'1F4E78', B:'833C0B', C:'375623', cam:'F8CBAD', xanh:'E2EFDA', vang:'FFF2CC', cong:'F2F2F2', do:'C00000', so:'0000FF'};
function dcsStyler(){ const FONT='Aptos', SZ=10; const fonts=[], fills=['<fill><patternFill patternType="none"/></fill>','<fill><patternFill patternType="gray125"/></fill>'], xfs=[]; const fI={}, flI={}, xI={};
  const font=o=>{ const k=[o.b?1:0, o.c||'', o.sz||SZ].join('|'); if (fI[k]==null) { fI[k]=fonts.length; fonts.push(`<font>${o.b?'<b/>':''}<sz val="${o.sz||SZ}"/>${o.c?`<color rgb="FF${o.c}"/>`:''}<name val="${FONT}"/><family val="2"/></font>`); } return fI[k]; };
  const fill=c=>{ if (!c) return 0; if (flI[c]==null) { flI[c]=fills.length; fills.push(`<fill><patternFill patternType="solid"><fgColor rgb="FF${c}"/><bgColor indexed="64"/></patternFill></fill>`); } return flI[c]; };
  const xf=(o={})=>{ const k=JSON.stringify(o); if (xI[k]!=null) return xI[k]; const fo=font(o), fl=fill(o.fill), nf=o.num==='n'?164:o.num==='d'?165:0, bd=o.bd?1:0;
    const al=(o.wrap||o.h||o.v)?`<alignment${o.h?` horizontal="${o.h}"`:''}${o.v?` vertical="${o.v}"`:''}${o.wrap?' wrapText="1"':''}/>`:'';
    xI[k]=xfs.length; xfs.push(`<xf numFmtId="${nf}" fontId="${fo}" fillId="${fl}" borderId="${bd}" xfId="0"${nf?' applyNumberFormat="1"':''}${fo?' applyFont="1"':''}${fl?' applyFill="1"':''}${bd?' applyBorder="1"':''}${al?' applyAlignment="1">'+al+'</xf>':'/>'}`); return xI[k]; };
  xf({});
  const xml=()=>`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="2"><numFmt numFmtId="164" formatCode="#,##0;(#,##0);&quot;-&quot;"/><numFmt numFmtId="165" formatCode="dd/mm/yyyy"/></numFmts><fonts count="${fonts.length}">${fonts.join('')}</fonts><fills count="${fills.length}">${fills.join('')}</fills><borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left style="thin"><color rgb="FFA6A6A6"/></left><right style="thin"><color rgb="FFA6A6A6"/></right><top style="thin"><color rgb="FFA6A6A6"/></top><bottom style="thin"><color rgb="FFA6A6A6"/></bottom><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="${xfs.length}">${xfs.join('')}</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
  return {xf, xml}; }
const dcsCot = j => { let s='', c=j+1; while (c>0) { const m=(c-1)%26; s=String.fromCharCode(65+m)+s; c=Math.floor((c-1)/26); } return s; };
const dcsXE = s => String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'');
/* Một sheet: rows = mảng dòng; ô = giá trị thô hoặc {v, f, s:{kiểu}, d:true (ngày 'YYYY-MM-DD')}. Độ rộng cột tự tính theo các ô có khung (bảng), tiêu đề cột xuống dòng. */
function dcsSheetXml(S, sh){ const st=S.xf; const W=[]; const len=x=>{ if (x==null || x==='') return 0; if (typeof x==='object') { if (x.d) return 10; x=x.v; } if (typeof x==='number') { const t=Math.round(Math.abs(x)).toLocaleString('en-US'); return t.length+(x<0?2:0); } return String(x).length; };
  const hdr=new Set(sh.hdr||[]); const maxW=sh.maxW||{};
  sh.rows.forEach((r,i)=>(r||[]).forEach((x,j)=>{ const s=x&&typeof x==='object'&&!(x instanceof Date)?(x.s||{}):(sh.def||{}); if (!s.bd) return; if (hdr.has(i)) { const w=Math.max(...String(x&&typeof x==='object'?x.v??'':x).split(/\s+/).map(t=>t.length)); W[j]=Math.max(W[j]||0, Math.min(w+2, 18)); return; } W[j]=Math.max(W[j]||0, len(x)+2); }));
  const wd=j=>Math.max(6, Math.min(maxW[j]||60, (sh.w&&sh.w[j]) || Math.ceil((W[j]||8)*1.1)));
  const ht={...(sh.ht||{})}; hdr.forEach(i=>{ let n=1; (sh.rows[i]||[]).forEach((x,j)=>{ const t=String(x&&typeof x==='object'?x.v??'':x??''); if (!t) return; const span=(sh.mg||[]).find(m=>m[0]===i && m[1]===j); const w=span? [...Array(span[3]-span[1]+1)].reduce((a,_,k)=>a+wd(j+k),0) : wd(j); n=Math.max(n, Math.ceil(t.length*1.05/Math.max(4,w-1))); }); ht[i]=Math.max(ht[i]||0, 14*n+2); });
  const ser=d=>{ const [y,m,dd]=d.split('-').map(Number); return Math.round((Date.UTC(y,m-1,dd)-Date.UTC(1899,11,30))/86400000); };
  const rows=sh.rows.map((r,i)=>{ const cs=(r||[]).map((x,j)=>{ if (x==null || x==='') return ''; const ref=dcsCot(j)+(i+1); let o=(typeof x==='object' && !(x instanceof Date)) ? x : {v:x}; const s=st(o.s||sh.def||{});
      if (o.f) return `<c r="${ref}" s="${s}"><f>${dcsXE(o.f)}</f>${isFinite(+o.v)&&o.v!==''&&o.v!=null?`<v>${+o.v}</v>`:''}</c>`;
      if (o.d) return o.v ? `<c r="${ref}" s="${s}"><v>${ser(o.v)}</v></c>` : `<c r="${ref}" s="${s}"/>`;
      if (o.v==null || o.v==='') return `<c r="${ref}" s="${s}"/>`;
      if (typeof o.v==='number') return isFinite(o.v) ? `<c r="${ref}" s="${s}"><v>${o.v}</v></c>` : '';
      return `<c r="${ref}" s="${s}" t="inlineStr"><is><t xml:space="preserve">${dcsXE(o.v)}</t></is></c>`; }).join('');
    return `<row r="${i+1}"${ht[i]?` ht="${ht[i]}" customHeight="1"`:''}>${cs}</row>`; }).join('');
  const nC=Math.max(1,...sh.rows.map(r=>(r||[]).length)); const cols=`<cols>${[...Array(nC)].map((_,j)=>`<col min="${j+1}" max="${j+1}" width="${wd(j)}" customWidth="1"/>`).join('')}</cols>`;
  const fz=sh.fz?`<sheetViews><sheetView workbookViewId="0"><pane${sh.fz.x?` xSplit="${sh.fz.x}"`:''}${sh.fz.y?` ySplit="${sh.fz.y}"`:''} topLeftCell="${dcsCot(sh.fz.x||0)}${(sh.fz.y||0)+1}" activePane="${sh.fz.x&&sh.fz.y?'bottomRight':sh.fz.y?'bottomLeft':'topRight'}" state="frozen"/></sheetView></sheetViews>`:'<sheetViews><sheetView workbookViewId="0"/></sheetViews>';
  const mg=(sh.mg||[]).length?`<mergeCells count="${sh.mg.length}">${sh.mg.map(m=>`<mergeCell ref="${dcsCot(m[1])}${m[0]+1}:${dcsCot(m[3])}${m[2]+1}"/>`).join('')}</mergeCells>`:'';
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">${fz}<sheetFormatPr defaultRowHeight="14"/>${cols}<sheetData>${rows}</sheetData>${mg}</worksheet>`; }

function dcsXuat(C, cfg){ const S=dcsStyler(); const wb=XW.book_new(); const add=(name, sh)=>{ const ws={_xml:dcsSheetXml(S, sh), _hidden:!!sh.hidden}; XW.book_append_sheet(wb, ws, name); };
  const ms=[...new Set(Object.values(C.rows).map(r=>r.m))].sort(); const T0=ms[0]||'', T1=ms[ms.length-1]||''; const sans=(cfg.tienTo||[]).map(x=>x.san);
  const TD={b:true, c:DCS_MAU.A}, GHI={}, DO={c:DCS_MAU.do};
  const H=f=>({b:true, c:'FFFFFF', fill:f||DCS_MAU.A, bd:true, wrap:true, h:'center', v:'center'});
  const SO={num:'n', bd:true, c:DCS_MAU.so}, CT={num:'n', bd:true}, CTb={num:'n', bd:true, b:true, fill:DCS_MAU.cong}, TX={bd:true}, TXb={bd:true, b:true, fill:DCS_MAU.cong}, NG={num:'d', bd:true};
  const v=(x,s)=>({v:x, s}), f=(fm,x,s)=>({f:fm, v:dcsR(x), s:s||CT}), d=x=>({v:x||'', d:true, s:NG});
  const sum=(it,t)=>dcsR((it.ev||[]).filter(e=>e.t===t).reduce((s,e)=>s+e.v,0)); const dt=(it,t)=>((it.ev||[]).filter(e=>e.t===t).map(e=>e.d).sort()[0])||''; const soHD=it=>((it.ev||[]).filter(e=>e.t==='Hg').map(e=>e.so).sort((a,b)=>String(a).localeCompare(String(b),undefined,{numeric:true}))[0])||'';
  // ===== Sheet 1
  { const R=[[v(`ĐỐI CHIẾU HÓA ĐƠN VỚI BÁO CÁO SÀN SHOPEE & TIKTOK – LŨY KẾ ${dcsThang(T0)}–${dcsThang(T1)}`, TD)], [v(`Số tiền là giá thanh toán GỒM thuế GTGT ${cfg.thueSuat}% (= Tổng tiền trên HĐ). Tháng của sàn = tháng quyết toán (TikTok) / tháng hoàn thành thanh toán (Shopee). Chữ xanh = số liệu nguồn; chữ đen = công thức.`, GHI)],
      [v(`Bảng chỉ gồm đơn của Việt Phước. Đã loại ${C.s3.length.toLocaleString('vi-VN')} đơn thời kỳ người bán cá nhân (sheet 3).`, DO)]];
    const g=['Sàn / Tháng','','A. ĐƠN BÁN THÀNH CÔNG – ĐÃ XUẤT HĐ ĐỦ CHƯA?','','','','','','','B. ĐƠN HỦY / TRẢ – ĐÃ XUẤT HĐ ĐIỀU CHỈNH ĐỦ CHƯA?','','','','','','','','C. DOANH THU THÁNG: HÓA ĐƠN (tháng lập) vs SÀN (tháng quyết toán)','','','','','','','','','','','','','Ghi chú'];
    const L=['Sàn','Tháng','Đơn bán thành công','Giá trị bán (gồm thuế)','Đã xuất HĐ (đơn)','CHƯA xuất HĐ (đơn)','Giá trị CHƯA xuất HĐ','HĐ lệch giá trị (đơn)','Tiền lệch (HĐ − sàn)','Đơn hủy/trả trên sàn','Giá trị hoàn/trả (gồm thuế)','Hủy/giao thất bại trước khi xuất HĐ (không cần ĐC)','Có HĐ – đã ĐC đủ','Có HĐ – CHƯA ĐC (đơn)','Giá trị CHƯA ĐC','ĐC 1 phần – cần đối chiếu SL (đơn)','Tiền chênh ĐC 1 phần','HĐ gốc','HĐ điều chỉnh (giảm)','HĐ – Tổng (gốc + ĐC)','Sàn – Doanh thu bán','Sàn – Hoàn/trả hàng','Sàn – Doanh thu net','Chênh lệch (HĐ − sàn)','① Cty chưa xuất HĐ','② HĐ cuối tháng chờ quyết toán tháng sau','③ HĐ không thấy đơn trên sàn','④ Lệch giá trị HĐ','⑤ Lệch thời điểm (HĐ trước, sàn quyết toán sau)','Kiểm tra (phải = 0)','Ghi chú'];
    const mau=j=> j<2||j===30 ? DCS_MAU.xam : j<9 ? DCS_MAU.A : j<17 ? DCS_MAU.B : DCS_MAU.C;
    R.push(g.map((x,j)=>v(x, H(mau(j))))); R.push(L.map((x,j)=>v(x, H(mau(j))))); const hdr=[3,4];
    const canXL=new Set([5,7,13,15]); const K=['A_n','A_v','A_hd',null,'A_chua_v','A_lech_n','A_lech_v','B_n','B_v','B_huy','B_du','B_chua_n','B_chua_v','B_mot_n','B_mot_v'];
    sans.forEach(san=>{ const rs=ms.map(m=>C.rows[san+'|'+m]).filter(Boolean); if (!rs.length) return; const r0=R.length+1;
      rs.forEach(r=>{ const i=R.length+1; const moi=r.m===T1; const A=x=>x?{...TX, fill:DCS_MAU.vang}:TX; const row=[v(san, A(moi)), v(dcsThang(r.m), A(moi))];
        K.forEach((k,j)=>{ const col=j+2; if (!k) { const x=r.A_n-r.A_hd; row.push(f(`C${i}-E${i}`, x, {...CT, fill:x>0?DCS_MAU.cam:DCS_MAU.xanh})); return; } const x=r[k]; row.push(v(dcsR(x), canXL.has(col) ? {...SO, fill:x>0?DCS_MAU.cam:DCS_MAU.xanh} : SO)); });
        row.push(v(r.Hg,SO), v(r.Hd,SO), f(`R${i}+S${i}`, r.Hg+r.Hd), v(r.Sb,SO), v(r.Sht,SO), f(`U${i}+V${i}`, r.Sb+r.Sht), f(`T${i}-W${i}`, r.Hg+r.Hd-r.Sb-r.Sht), ...DCS_G.map(gg=>v(r[gg],SO)));
        const kt=dcsKT(r); row.push(f(`X${i}-SUM(Y${i}:AC${i})`, kt, {...CT, fill:Math.abs(kt)<0.5?DCS_MAU.xanh:DCS_MAU.cam}), v(r.ghiChu||'', {bd:true, wrap:true, v:'top'})); R.push(row); });
      const r1=R.length; const tot=[v(san, TXb), v('Cộng', TXb)]; for (let j=2;j<30;j++) tot.push({f:`SUM(${dcsCot(j)}${r0}:${dcsCot(j)}${r1})`, v:null, s:CTb}); tot.push(v('', TXb)); R.push(tot); });
    R.push([]); R.push([v('D. ĐƠN VỪA ĐƯỢC SÀN KHẤU TRỪ THUẾ CHO NGƯỜI BÁN CÁ NHÂN, VỪA ĐƯỢC CTY XUẤT HĐ – '+cfg.quyetDinh, {b:true, c:DCS_MAU.do})]);
    R.push(['Sàn','Tháng','Số đơn','Tổng tiền HĐ Cty (net, gồm thuế)','Thuế GTGT sàn đã khấu trừ (cá nhân)','Thuế TNCN sàn đã khấu trừ (cá nhân)','Trong đó: gian hàng Dép da PN (đơn)'].map(x=>v(x,H()))); hdr.push(R.length-1);
    const gD={}; C.s4.forEach(x=>{ const k=x.san+'|'+x.m; const o=gD[k]||(gD[k]={san:x.san, m:x.m, n:0, hn:0, vat:0, tn:0, dd:0}); o.n++; o.hn+=x.Hn; o.vat+=x.vat; o.tn+=x.tncn; if (/d[eé]p da/i.test(String(x.gh).normalize('NFC'))) o.dd++; });
    sans.forEach(san=>{ const L2=Object.values(gD).filter(o=>o.san===san).sort((a,b)=>a.m.localeCompare(b.m)); if (!L2.length) return; const r0=R.length+1; L2.forEach(o=>R.push([v(o.san,TX), v(dcsThang(o.m),TX), v(o.n,SO), v(dcsR(o.hn),SO), v(dcsR(o.vat),SO), v(dcsR(o.tn),SO), v(o.dd,SO)])); const r1=R.length; R.push([v(san,TXb), v('Cộng',TXb), ...[2,3,4,5,6].map(j=>({f:`SUM(${dcsCot(j)}${r0}:${dcsCot(j)}${r1})`, v:null, s:CTb}))]); });
    add('1. Tổng hợp theo tháng', {rows:R, hdr, fz:{x:2, y:5}, mg:[[3,0,3,1],[3,2,3,8],[3,9,3,16],[3,17,3,29]], w:{30:42}, maxW:{0:10,1:10}}); }
  // ===== Sheet 2
  { const R=[['STT','Mã','Tình trạng','Sàn','Gian hàng','Mã đơn hàng','Ngày đặt','Ngày quyết toán','Ngày hoàn/trả','Giá trị bán (sàn)','Hoàn/trả (sàn)','Net sàn','Số HĐ gốc','Ngày HĐ','Tổng tiền HĐ','Điều chỉnh','Net HĐ','Chênh (HĐ − sàn)','Hướng xử lý','Kỳ phát hiện','Tình trạng xử lý (cập nhật tháng sau)','Ghi chú'].map(x=>v(x,H()))];
    const l2=[...C.s2].sort((a,b)=>(a.ky||'').localeCompare(b.ky||'') || a.code.localeCompare(b.code) || a.san.localeCompare(b.san) || a.ma.localeCompare(b.ma));
    l2.forEach((it,k)=>{ const i=R.length+1; const G=sum(it,'G'), HT=dcsR(sum(it,'Hk')+sum(it,'Ts')), Hg=sum(it,'Hg'), Hd=sum(it,'Hd'); const tt=it.tt || (it.ky && it.ky<C.last && it.lanTao!==C.lan ? `Còn tồn (đến T${C.last.slice(5,7)})` : '');
      R.push([v(k+1,TX), v(it.code, {...TX, fill:it.tt?DCS_MAU.xanh:DCS_MAU.cam}), v(DCS_TEN[it.code]||'',TX), v(it.san,TX), v(it.gh||'',TX), v(it.ma,TX), d(it.dat), d(dt(it,'G')), d(dt(it,'Ts')||((it.ev||[]).some(e=>e.t==='Hk')?dt(it,'Hk'):'')), v(G,CT), v(HT,CT), f(`J${i}+K${i}`, G+HT), v(soHD(it),TX), d(dt(it,'Hg')), v(Hg,CT), v(Hd,CT), f(`O${i}+P${i}`, Hg+Hd), f(`Q${i}-L${i}`, Hg+Hd-G-HT), v(DCS_HUONG[it.code]||'',TX), v(dcsThang(it.ky),TX), v(tt, {...TX, fill:it.tt?DCS_MAU.xanh:tt?DCS_MAU.vang:undefined}), v(it.ghi||'',TX)]); });
    add('2. Cần xử lý', {rows:R, hdr:[0], fz:{x:6, y:1}, maxW:{2:36, 18:60, 20:46}}); }
  // ===== Sheet 3
  { const R=[[v('ĐƠN BÁN CỦA NGƯỜI BÁN CÁ NHÂN (sàn đã khấu trừ thuế) / ĐƠN HỦY TRƯỚC NGÀY CHUYỂN SANG CTY – Cty không xuất HĐ – ĐÃ LOẠI KHỎI SHEET 1', TD)], ['STT','Sàn','Gian hàng','Mã đơn hàng','Ngày đặt','Ngày quyết toán','Giá trị bán (gồm thuế)','Hoàn trong kỳ','Net sàn','GTGT sàn KT','TNCN sàn KT','Lý do loại'].map(x=>v(x,H()))];
    C.s3.forEach((x,i)=>R.push([v(i+1,TX), v(x.san,TX), v(x.gh||'',TX), v(x.ma,TX), d(x.dat), d(x.nQT), v(x.G,CT), v(x.Hk,CT), v(x.N,CT), v(x.vat,CT), v(x.tncn,CT), v(x.ly||'',TX)]));
    add('3. Đơn người bán cá nhân', {rows:R, hdr:[1], fz:{y:2}, maxW:{11:40}}); }
  // ===== Sheet 4
  { const R=[[v('ĐƠN SÀN ĐÃ KHẤU TRỪ THUẾ CHO NGƯỜI BÁN CÁ NHÂN NHƯNG CTY CŨNG ĐÃ XUẤT HĐ – '+cfg.quyetDinh, TD)], ['STT','Sàn','Gian hàng','Mã đơn hàng','Ngày đặt','Ngày quyết toán','Giá trị bán (sàn)','Số HĐ','Ngày HĐ','Net HĐ Cty','GTGT sàn KT','TNCN sàn KT','Tình trạng'].map(x=>v(x,H()))];
    C.s4.forEach((x,i)=>R.push([v(i+1,TX), v(x.san,TX), v(x.gh||'',TX), v(x.ma,TX), d(x.dat), d(x.nQT), v(x.G,CT), v(x.so||'',TX), d(x.nHD), v(x.Hn,CT), v(x.vat,CT), v(x.tncn,CT), v('Không điều chỉnh HĐ (quyết định 03/12/2026)'+(/d[eé]p da/i.test(String(x.gh).normalize('NFC'))?' – cập nhật thông tin thuế gian hàng sang MST '+cfg.mstCty:''),TX)]));
    add('4. Trùng khấu trừ cá nhân', {rows:R, hdr:[1], fz:{y:2}, maxW:{12:50}}); }
  // ===== Sheet 5
  { const T2=dcsTSau(T1||'2026-01'); const R=[[v(`HÓA ĐƠN CUỐI ${dcsThang(T1)} CHƯA CÓ TRONG BÁO CÁO QUYẾT TOÁN ${dcsThang(T1)} – đối chiếu lại khi có báo cáo sàn ${dcsThang(T2)}`, TD)], ['STT','Sàn','Mã đơn hàng','Số HĐ','Ngày HĐ','Tổng tiền HĐ','Điều chỉnh','Net HĐ','Tình trạng (cập nhật tháng sau)'].map(x=>v(x,H()))];
    (C.c1||[]).forEach((it,k)=>{ const i=R.length+1; const Hg=sum(it,'Hg'), Hd=sum(it,'Hd'); R.push([v(k+1,TX), v(it.san,TX), v(it.ma,TX), v(soHD(it),TX), d(dt(it,'Hg')), v(Hg,CT), v(Hd,CT), f(`F${i}+G${i}`, Hg+Hd), v('',TX)]); });
    add(`5. HĐ T${T1.slice(5,7)} chờ đối chiếu T${T2.slice(5,7)}`, {rows:R, hdr:[1], fz:{y:2}, w:{8:30}}); }
  // ===== Sheet 6
  { const R=[[v('PHƯƠNG PHÁP ĐỐI CHIẾU', TD)], []]; const ly=[
      ['Nguồn', 'File lũy kế đã chốt tháng trước (do phần mềm xuất – sheet ẩn _trang_thai – hoặc file chốt cũ); báo cáo sàn: TikTok sheet “Chi tiết đơn hàng” (mỗi gian hàng 1 file), Shopee Income.xlsx + Shopee.xlsx sheet “Doanh thu” và “Adjustment”; sổ chi tiết bán hàng MISA (dòng có Số đơn hàng dạng tiktok_/shopee_).'],
      ['Khóa ghép', `(Sàn, Mã đơn hàng) – mã đơn lưu dạng chữ. Mọi số tiền là giá gồm thuế (thuế suất ${cfg.thueSuat}%).`],
      ['Phía sàn', 'TikTok: giá trị bán = Tổng phụ sau giảm giá của người bán; hoàn cùng kỳ = Tổng phụ của khoản hoàn tiền sau giảm giá; dòng giá trị bán = 0 và hoàn < 0 là trả sau quyết toán. Shopee: giá trị bán = Giá sản phẩm + các mã ưu đãi/hoàn xu người bán chịu + trợ giá; hoàn theo Số tiền hoàn lại (một phần thì theo tỷ lệ); trả sau quyết toán lấy từ sheet Adjustment, giá trị tra ở sheet 8.'],
      ['Phía hóa đơn', 'HĐ gốc = Doanh số bán − Chiết khấu + Thuế GTGT; HĐ điều chỉnh = −Giá trị trả lại + Thuế GTGT. Dòng không có số đơn sàn (bán truyền thống) bỏ qua, ghi nhật ký.'],
      ['Tháng', 'Sàn: tháng quyết toán (TikTok) / hoàn thành thanh toán (Shopee); trả sau quyết toán theo tháng ngày trả. HĐ: tháng ngày hóa đơn; HĐ điều chỉnh theo tháng của chính nó.'],
      ['Loại trừ', `Đơn người bán cá nhân (TikTok có thuế sàn khấu trừ; Shopee MST ${cfg.mstCaNhan}) mà Cty không có HĐ; đơn đặt trước ${String(cfg.ngayCty).split('-').reverse().join('/')} đã hủy, không có HĐ → sheet 3. Đơn cá nhân có HĐ Cty giữ trong bảng chính, liệt kê ở bảng D / sheet 4.`],
      ['①–⑤', '① đơn chưa xuất HĐ; ② HĐ cuối tháng chờ quyết toán; ③ HĐ không thấy đơn; ④ chênh HĐ − sàn ghi vào tháng phát hiện (HĐ cuối tháng trước lệch giá trị: tháng HĐ gốc); ⑤ phần còn lại do HĐ và sàn rơi vào hai tháng khác nhau.'],
      ['Cuốn chiếu', 'Tháng đã chốt giữ nguyên HĐ gốc, HĐ điều chỉnh, sàn bán, sàn hoàn/trả; khi khép khoản treo chỉ chuyển số giữa ①–⑤ và sửa số đếm đơn ở tháng phát hiện – ghi ở sheet 9.'],
      ['Quyết định đã chốt', cfg.quyetDinh]];
    ly.forEach(([a,b])=>R.push([v(a,{b:true, bd:true, v:'top'}), v(b,{bd:true, wrap:true, v:'top'})])); add('6. Phương pháp', {rows:R, w:{0:18, 1:120}}); }
  // ===== Sheet 7
  { const fl=[...new Set(C.s7.flatMap(x=>x.files.map(f=>f[0])))]; const R=[[v('SHOPEE – MỖI THÁNG 2 FILE (Income.xlsx + Shopee.xlsx) → ĐÃ CỘNG CẢ 2 FILE', TD)], [v('Đơn bán thành công (giá trị bán sau hoàn trong kỳ), đã loại đơn người bán cá nhân như sheet 1. Tháng = tháng hoàn thành thanh toán.', GHI)], [],
      ['Tháng', ...fl.flatMap(n=>[n+' – Đơn bán thành công', n+' – Giá trị bán']), 'Cộng 2 file – Đơn','Cộng 2 file – Giá trị bán','Sheet 1 – Đơn bán thành công','Sheet 1 – Giá trị bán','Kiểm tra đơn (= 0)','Kiểm tra giá trị (= 0)'].map(x=>v(x,H()))];
    const s7r=[...C.s7].sort((a,b)=>a.m.localeCompare(b.m)); const nf=fl.length; const r0=R.length+1;
    s7r.forEach(x=>{ const i=R.length+1; const cols=fl.flatMap(n=>{ const ff=x.files.find(q=>q[0]===n); return ff?[ff[1],ff[2]]:[0,0]; }); const cN=[...Array(nf)].map((_,k)=>dcsCot(1+2*k)+i).join('+'), cV=[...Array(nf)].map((_,k)=>dcsCot(2+2*k)+i).join('+'); const jT=1+2*nf;
      R.push([v(dcsThang(x.m),TX), ...cols.map(q=>v(q,SO)), f(cN||'0', x.tN), f(cV||'0', x.tV), v(x.s1N,SO), v(x.s1V,SO), f(`${dcsCot(jT)}${i}-${dcsCot(jT+2)}${i}`, x.ktN, {...CT, fill:x.ktN?DCS_MAU.cam:DCS_MAU.xanh}), f(`${dcsCot(jT+1)}${i}-${dcsCot(jT+3)}${i}`, x.ktV, {...CT, fill:Math.abs(x.ktV)>=0.5?DCS_MAU.cam:DCS_MAU.xanh})]); });
    if (s7r.length) { const r1=R.length; const n=R[R.length-1].length; R.push([v('Cộng',TXb), ...[...Array(n-1)].map((_,k)=>({f:`SUM(${dcsCot(k+1)}${r0}:${dcsCot(k+1)}${r1})`, v:null, s:CTb}))]); }
    add('7. Shopee cộng 2 file', {rows:R, hdr:[3]}); }
  // ===== Sheet 8 (ẩn)
  { const R=[['Mã đơn hàng','Tháng quyết toán','Giá trị bán sau hoàn trong kỳ (gồm thuế)'].map(x=>v(x,{b:true}))]; Object.entries(C.led).sort().forEach(([k,x])=>R.push([k.slice(7), +String(x[0]).slice(5,7)||x[0], v(x[1],{num:'n'})])); add('8. Đơn Shopee đã bán', {rows:R, hidden:true, w:{0:20,1:14,2:20}}); }
  // ===== Sheet 9
  { const R=[[v(`NHẬT KÝ CẬP NHẬT ${dcsThang(T1)}`, TD)], []]; C.nk.forEach(l=>{ R.push([v(`Lần chạy ${l.lan} – ${new Date(l.luc).toLocaleString('vi-VN')} – ${l.thang.map(dcsThang).join(', ')}`, {b:true})]); l.dong.forEach(t=>R.push(['• '+t])); R.push([]); });
    R.push([v('Điều chỉnh tháng cũ (chỉ chuyển giữa ①–⑤ và sửa số đếm đơn ở tháng phát hiện)', {b:true})]); const h=R.length; R.push(['Lần chạy','Khi cập nhật','Sàn','Tháng điều chỉnh','Chỉ tiêu','Số điều chỉnh','Lý do'].map(x=>v(x,H())));
    C.log.forEach(x=>R.push([v(x.lan,TX), v(dcsThang(x.tm),TX), v(x.san,TX), v(dcsThang(x.m),TX), v(DCS_GT[x.g]||DCS_CT[x.g]||x.g,TX), v(x.v,CT), v(x.ly||'',TX)]));
    add('9. Nhật ký cập nhật', {rows:R, hdr:[h], w:{0:12}}); }
  // trạng thái cuốn chiếu (ẩn)
  { const js=JSON.stringify(C); const R=[]; for (let i=0;i<js.length;i+=30000) R.push([js.slice(i,i+30000)]); add(DCS_SHEET_TT, {rows:R, hidden:true, w:{0:20}}); }
  wb._styles=S.xml();
  return {wb, ten:`Đối chiếu hóa đơn với sàn Shopee TikTok T${T0.slice(5,7)}–T${T1.slice(5,7)} ${T1.slice(0,4)}.xlsx`}; }

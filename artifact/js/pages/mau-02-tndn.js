/* Mẫu số 02/TNDN – Bảng kê thu mua hàng hóa, dịch vụ không có hóa đơn (Thông tư 20/2026/TT-BTC), lập từ Bảng kê mua HKD */
'use strict';
function docSoTien(n){ n=Math.round(Math.abs(num(n))); if (!n) return 'Không đồng';
  const cs=['không','một','hai','ba','bốn','năm','sáu','bảy','tám','chín'], dv=['','nghìn','triệu','tỷ','nghìn tỷ','triệu tỷ'];
  const ba=(x,full)=>{ const t=Math.floor(x/100), c=Math.floor(x%100/10), d=x%10; let s=''; if (t||full) s+=cs[t]+' trăm'; if (c>1) { s+=' '+cs[c]+' mươi'; if (d===1) s+=' mốt'; else if (d===5) s+=' lăm'; else if (d===4) s+=' tư'; else if (d) s+=' '+cs[d]; } else if (c===1) { s+=' mười'; if (d===5) s+=' lăm'; else if (d) s+=' '+cs[d]; } else if (d) { s+=(t||full?' lẻ ':' ')+cs[d]; } return s.trim(); };
  const g=[]; let x=n; while (x>0) { g.push(x%1000); x=Math.floor(x/1000); }
  let out=''; for (let i=g.length-1;i>=0;i--) { if (!g[i]) continue; out+=' '+ba(g[i], i<g.length-1)+' '+dv[i]; }
  out=out.replace(/\s+/g,' ').trim(); return out.charAt(0).toUpperCase()+out.slice(1)+' đồng'; }
const gcTen = k => { const t=String(k||'').trim().toLowerCase(); return /^gia công/.test(t) ? t.charAt(0).toUpperCase()+t.slice(1) : 'Gia công '+t; };
const hkdInfo = h => ((state.settings.hkdInfo||{})[h]) || {};
const dvInfo = () => Object.assign({ten:state.settings.company||'', mst:'', diaChi:'', sdt:'', noiMua:'', nguoiLap:'', daiDien:''}, state.settings.dvInfo||{});
// Dòng của mẫu: lấy từ Bảng kê mua HKD trong kỳ đang xem (lọc theo hộ nếu chọn), xếp theo ngày mua
function m02Rows(hkd){ const it=itemMap(); return state.hkdbk.filter(r=>!r._new && r.ngay && selHas(r.ngay) && (!hkd || r.hkd===hkd)).slice().sort((a,b)=>(a.ngay+a.hkd+a.ma).localeCompare(b.ngay+b.hkd+b.ma)).map(r=>{ const i=hkdInfo(r.hkd); return {ngay:r.ngay, ten:r.hkd, diaChi:i.diaChi||'', cccd:i.cccd||'', sdt:i.sdt||'', hang:`${gcTen(r.khau)} – ${(it[r.ma]||{}).ten||r.ma} (${r.ma})`, sl:num(r.sl), donGia:num(r.donGia), tt:num(r.tt), ghiChu:r.khau||''}; }); }
// Ngày × hộ có tổng mua từ 5 triệu trở lên: phải thanh toán không dùng tiền mặt
function m02Over5(rows){ const g={}; rows.forEach(r=>{ const k=r.ngay+'|'+r.ten; g[k]=(g[k]||0)+r.tt; }); return Object.entries(g).filter(([,v])=>v>=5000000).map(([k,v])=>{ const [d,h]=k.split('|'); return {d,h,v}; }); }
function m02Html(rows){ const d=dvInfo(); const tot=sum(rows,r=>r.tt); const kyT = isRange(selKy) ? `từ ${fmtD(rangeOf(selKy).from)} đến ${fmtD(rangeOf(selKy).to)}` : (selKy.length===4 ? `năm ${selKy}` : `tháng ${selKy.slice(5,7)} năm ${selKy.slice(0,4)}`);
  const L=(t,v)=>`<div>- ${t}: ${esc(v||'')}${v?'':'<span class="m02dot">…………………………………………………………</span>'}</div>`;
  return `<div id="m02">
  <div class="m02r"><b>Mẫu số: 02/TNDN</b><br><i>(Ban hành kèm theo Thông tư số 20/2026/TT-BTC<br>ngày 12/3/2026 của Bộ trưởng Bộ Tài chính)</i></div>
  <h2>BẢNG KÊ THU MUA HÀNG HÓA, DỊCH VỤ KHÔNG CÓ HÓA ĐƠN</h2>
  <div class="m02c"><i>(Kỳ ${kyT})</i></div>
  ${L('Tên doanh nghiệp', d.ten)}${L('Mã số thuế', d.mst)}${L('Địa chỉ', d.diaChi)}${L('Số điện thoại', d.sdt)}${L('Địa chỉ nơi tổ chức thu mua', d.noiMua||d.diaChi)}
  <table><thead><tr><th rowspan="2">Ngày tháng năm mua hàng</th><th colspan="4">Người bán</th><th colspan="4">Hàng hóa, dịch vụ mua vào</th><th rowspan="2">Ghi chú</th></tr>
  <tr><th>Tên người bán</th><th>Địa chỉ</th><th>Số căn cước</th><th>Số điện thoại (nếu có)</th><th>Tên hàng hóa, dịch vụ</th><th>Số lượng, trọng lượng</th><th>Đơn giá</th><th>Tổng giá thanh toán</th></tr>
  <tr class="m02n">${[1,2,3,4,5,6,7,8,9,10].map(i=>`<td>${i}</td>`).join('')}</tr></thead><tbody>
  ${rows.map(r=>`<tr><td class="c">${fmtD(r.ngay)}</td><td>${esc(r.ten)}</td><td>${esc(r.diaChi)}</td><td class="c">${esc(r.cccd)}</td><td class="c">${esc(r.sdt)}</td><td>${esc(r.hang)}</td><td class="n">${fmtQ(r.sl)}</td><td class="n">${fmtN(r.donGia)}</td><td class="n">${fmtN(r.tt)}</td><td>${esc(r.ghiChu)}</td></tr>`).join('')}
  <tr class="m02t"><td colspan="8">Tổng giá trị hàng hóa, dịch vụ mua vào</td><td class="n">${fmtN(tot)}</td><td></td></tr></tbody></table>
  <div style="margin-top:6px">- Tổng giá trị hàng hóa, dịch vụ mua vào (bằng chữ): <i>${esc(docSoTien(tot))}.</i></div>
  <div class="m02s"><div><b>Người lập bảng kê</b><br><i>(Ký, ghi rõ họ tên)</i><div class="m02k">${esc(d.nguoiLap)}</div></div><div><i>Ngày …… tháng …… năm ………</i><br><b>Người đại diện theo pháp luật hoặc<br>người được ủy quyền của doanh nghiệp</b><br><i>(Ký tên, đóng dấu)</i><div class="m02k">${esc(d.daiDien)}</div></div></div>
  </div>`; }
const M02_CSS = `#m02{font-family:"Times New Roman",serif;font-size:13px;color:#000;background:#fff;padding:14px 18px;line-height:1.45}#m02 h2{text-align:center;font-size:16px;margin:10px 0 2px}#m02 .m02c{text-align:center;margin-bottom:8px}#m02 .m02r{text-align:right;font-size:12px}#m02 table{border-collapse:collapse;width:100%;margin-top:8px}#m02 th,#m02 td{border:1px solid #000;padding:3px 5px;font-size:12px;vertical-align:middle;white-space:normal;background:#fff;color:#000;position:static}#m02 th{text-align:center;font-weight:700}#m02 td.n{text-align:right;white-space:nowrap}#m02 td.c{text-align:center;white-space:nowrap}#m02 .m02n td{text-align:center;font-style:italic}#m02 .m02t td{font-weight:700}#m02 .m02s{display:flex;justify-content:space-between;margin-top:18px;text-align:center}#m02 .m02s>div{width:45%}#m02 .m02k{margin-top:70px;font-weight:700}#m02 .m02dot{color:#555}#m02 .m02h{display:flex;justify-content:space-between;gap:20px;font-size:12px}#m02 .m02s3>div{width:31%}#m02 .m02cut{border-top:2px dashed #94a3b8;margin:22px 0}@media print{#m02 .m02cut{display:none}}`;
/* Chứng từ thu mua hàng hóa, dịch vụ không có hóa đơn – lập theo từng kỳ thanh toán (mỗi khoản trả HKD một chứng từ).
   Dòng hàng lấy từ các lệnh gia công thuộc khoản trả đó (cùng cách ghép với màn Đối chiếu theo từng lần trả). Khoản trả lấy theo NGÀY CHI nằm trong kỳ đang chọn. */
function m02CtList(hkd){ const C=calc(); const it=itemMap(); const G=[]; Object.values(C.periods).forEach(P=>(P.gcRows||[]).forEach(g=>G.push(g))); const dung=new Set();
  const KH=new Set(state.hkdtt.map(hkdKhoa)); const tcL={}; state.orders.forEach(o=>{ if (o.thamChieu && KH.has(o.thamChieu)) tcL[o.maLenh]=o.thamChieu; });
  const all=state.hkdtt.filter(t=>t.hkd && num(t.soTien)>0 && (t.denNgay||t.ngay)).map(t=>{ const den=t.denNgay||t.ngay, tu=t.tuNgay||den; const kh=hkdKhoa(t); const ks=hkdKhauCuaNhom(hkdNhomKhau(t.khau)); const g={};
      G.forEach((x,i)=>{ if (x.hkd!==t.hkd || !ks.includes(x.khau) || !(x.tt>0)) return; const tc=tcL[x.maLenh]; if (tc ? tc!==kh : (dung.has(i) || x.ngay<tu || x.ngay>den)) return; dung.add(i);
        const k=[x.ngay, x.khau, x.ma, Math.round(num(x.donGia)*100)/100].join('|'); const y=g[k]||(g[k]={ngay:x.ngay, khau:x.khau, ma:x.ma, ten:(it[x.ma]||{}).ten||x.ma, dvt:(it[x.ma]||{}).dvt||'', donGia:num(x.donGia), sl:0, tt:0}); y.sl+=num(x.sl); y.tt+=num(x.tt); });
      const rows=Object.values(g).sort((a,b)=>(a.ngay+a.khau+a.ma).localeCompare(b.ngay+b.khau+b.ma)).map(y=>({...y, sl:Math.round(y.sl*100)/100, tt:Math.round(y.tt)}));
      return {t, hkd:t.hkd, khau:t.khau, ngay:t.ngay||den, tu, den, tra:num(t.soTien), rows, cong:sum(rows,r=>r.tt)}; });
  const L=all.filter(c=>selHas(c.ngay) && (!hkd || c.hkd===hkd)).sort((a,b)=>(a.ngay+a.hkd+a.khau).localeCompare(b.ngay+b.hkd+b.khau)); const dem={};
  L.forEach(c=>{ const d=c.ngay.replace(/-/g,''); dem[d]=(dem[d]||0)+1; c.so=`CTTM-${d}-${String(dem[d]).padStart(2,'0')}`; }); return L; }
function m02CtHtml(L){ const d=dvInfo(); const dot=n=>`<span class="m02dot">${'…'.repeat(n)}</span>`; const V=(v,n)=>v?esc(v):dot(n||30);
  if (!L.length) return `<div id="m02"><div class="m02c">Kỳ đang chọn không có khoản thanh toán HKD nào.</div></div>`;
  return `<div id="m02">${L.map((c,ix)=>{ const i=hkdInfo(c.hkd); const lech=c.tra-c.cong; return `<div class="m02ct"${ix<L.length-1?' style="page-break-after:always"':''}>
  <div class="m02h"><div><b>${V(d.ten,40)}</b><br>Mã số thuế: ${V(d.mst,20)}<br>Địa chỉ: ${V(d.diaChi,40)}</div><div style="text-align:right">Số: <b>${esc(c.so)}</b></div></div>
  <h2>CHỨNG TỪ THU MUA HÀNG HÓA, DỊCH VỤ KHÔNG CÓ HÓA ĐƠN</h2>
  <div class="m02c"><i>Kỳ thanh toán: từ ngày ${fmtD(c.tu)} đến ngày ${fmtD(c.den)}</i></div>
  <div>- Người bán (hộ, cá nhân kinh doanh): <b>${esc(c.hkd)}</b></div><div>- Địa chỉ: ${V(i.diaChi,50)}</div><div>- Số căn cước: ${V(i.cccd,24)} &nbsp;&nbsp; Số điện thoại: ${V(i.sdt,20)}</div><div>- Nội dung: ${esc(gcTen(c.khau))}</div>
  <table><thead><tr><th style="width:36px">STT</th><th>Ngày</th><th>Tên hàng hóa, dịch vụ</th><th>ĐVT</th><th>Số lượng</th><th>Đơn giá</th><th>Thành tiền</th></tr></thead><tbody>
  ${c.rows.map((r,k)=>`<tr><td class="c">${k+1}</td><td class="c">${fmtD(r.ngay)}</td><td>${esc(gcTen(r.khau))} – ${esc(r.ten)} (${esc(r.ma)})</td><td class="c">${esc(r.dvt)}</td><td class="n">${fmtQ(r.sl)}</td><td class="n">${fmtN(r.donGia)}</td><td class="n">${fmtN(r.tt)}</td></tr>`).join('')||'<tr><td colspan="7" class="c"><i>Chưa có lệnh gia công nào gắn với khoản thanh toán này</i></td></tr>'}
  <tr class="m02t"><td colspan="4">Cộng</td><td class="n">${fmtQ(sum(c.rows,r=>r.sl))}</td><td></td><td class="n">${fmtN(c.cong)}</td></tr></tbody></table>
  <div style="margin-top:6px">- Số tiền thanh toán: <b>${fmtN(c.tra)} đồng</b>${Math.abs(lech)>=1?` &nbsp;<i>(${lech>0?'cao hơn':'thấp hơn'} giá trị hàng hóa, dịch vụ ${fmtN(Math.abs(lech))} đồng)</i>`:''}</div>
  <div>- Bằng chữ: <i>${esc(docSoTien(c.tra))}.</i></div>
  <div>- Ngày thanh toán: ${fmtD(c.ngay)} &nbsp;&nbsp; Hình thức thanh toán: ${dot(30)}</div>
  <div class="m02s m02s3"><div><b>Người bán</b><br><i>(Ký, ghi rõ họ tên)</i><div class="m02k"></div></div><div><b>Người lập</b><br><i>(Ký, ghi rõ họ tên)</i><div class="m02k">${esc(d.nguoiLap)}</div></div><div><i>Ngày …… tháng …… năm ………</i><br><b>Đại diện doanh nghiệp</b><br><i>(Ký tên, đóng dấu)</i><div class="m02k">${esc(d.daiDien)}</div></div></div>
  </div>`; }).join('<div class="m02cut"></div>')}</div>`; }
function m02CtExcel(L, hkd){ const A=[['Số chứng từ','Ngày thanh toán','Hộ kinh doanh','Công đoạn','Kỳ từ ngày','Kỳ đến ngày','Ngày','Mã hàng','Tên hàng hóa, dịch vụ','ĐVT','Số lượng','Đơn giá','Thành tiền','Số tiền thanh toán']];
  L.forEach(c=>{ c.rows.forEach((r,k)=>A.push([c.so, fmtD(c.ngay), c.hkd, c.khau, fmtD(c.tu), fmtD(c.den), fmtD(r.ngay), r.ma, `${gcTen(r.khau)} – ${r.ten}`, r.dvt, r.sl, r.donGia, r.tt, k===0?c.tra:''])); if (!c.rows.length) A.push([c.so, fmtD(c.ngay), c.hkd, c.khau, fmtD(c.tu), fmtD(c.den), '', '', '', '', '', '', '', c.tra]); });
  const wb=XW.book_new(); XW.book_append_sheet(wb, XW.aoa_to_sheet(A), 'ChungTuThuMua'); saveWb(wb, `ChungTuThuMua_${String(selKy).replace(/:/g,'_')}${hkd?'_'+hkd.replace(/\s+/g,'_'):''}.xlsx`); }
function m02Dialog(){
  let hkd = m02Dialog.hkd || ''; let mau = m02Dialog.mau==='ct' ? 'ct' : 'bk'; const ky0=selKy;
  const draw=()=>{ const ct = mau==='ct'; m02Dialog.mau=mau; const CT = ct ? m02CtList('') : null;
    const hs = ct ? [...new Set(CT.map(c=>c.hkd))].sort() : [...new Set(state.hkdbk.filter(r=>!r._new && r.ngay && selHas(r.ngay)).map(r=>r.hkd).filter(Boolean))].sort(); if (!hs.includes(hkd)) hkd=''; m02Dialog.hkd=hkd;
    const rows = ct ? [] : m02Rows(hkd); const L = ct ? CT.filter(c=>!hkd || c.hkd===hkd) : []; const rg=isRange(selKy)?rangeOf(selKy):null; const m = rg ? 'RANGE' : selKy.length===4 ? 'ALL' : selKy.slice(5,7); const html = ct ? m02CtHtml(L) : m02Html(rows);
    modal(`<style>${M02_CSS}</style><h3>${ct?'Chứng từ thu mua hàng hóa, dịch vụ không có hóa đơn – theo kỳ thanh toán':'Mẫu 02/TNDN – Bảng kê thu mua hàng hóa, dịch vụ không có hóa đơn'}</h3>
    <div class="bar" style="margin-bottom:8px"><span style="display:inline-flex;align-items:center;gap:6px;background:#fff;border:1px solid var(--line);border-radius:10px;padding:6px 10px;color:var(--mut)">Năm <b style="color:var(--pri,#2743c7)">${workYear()}</b> · Xem: <select id="m02k" style="max-width:170px"><option value="ALL" ${m==='ALL'?'selected':''}>Cả năm</option>${Array.from({length:12},(_,i)=>{ const mm=String(i+1).padStart(2,'0'); return `<option value="${mm}" ${mm===m?'selected':''}>Tháng ${i+1}</option>`; }).join('')}<option value="RANGE" ${m==='RANGE'?'selected':''}>Từ ngày – đến ngày</option></select>${rg?`<input type="date" id="m02a" value="${rg.from}" style="padding:4px"> → <input type="date" id="m02b" value="${rg.to}" style="padding:4px"><button class="btn s p" id="m02go">Xem</button>`:''}</span>
      <select id="m02m" title="Chọn mẫu cần lập"><option value="bk" ${ct?'':'selected'}>Bảng kê 02/TNDN</option><option value="ct" ${ct?'selected':''}>Chứng từ thu mua – theo kỳ thanh toán</option></select></div>
    <div class="bar"><select id="m02h"><option value="">${ct?'Tất cả hộ kinh doanh':'Tất cả hộ kinh doanh (một bảng kê chung)'}</option>${hs.map(h=>`<option ${h===hkd?'selected':''}>${esc(h)}</option>`).join('')}</select><button class="btn" id="m02i">${IC.edit}Thông tin doanh nghiệp & người bán</button><button class="btn" id="m02x">${IC.exp}Xuất Excel</button><button class="btn p" id="m02p">🖨 In</button><button class="btn" id="mclose">Đóng</button></div>
    ${ct ? `<div class="small mut" style="margin:4px 0">${L.length} chứng từ · mỗi khoản thanh toán HKD có ngày chi trong kỳ là một chứng từ, khi in mỗi chứng từ một trang.</div>` : (!rows.length?`<div class="warnbox">Kỳ ${fmtKy(selKy)} chưa có dòng nào trong Bảng kê mua HKD.</div>`:'')}
    <div style="max-height:62vh;overflow:auto;border:1px solid #cbd5e1">${html}</div>`);
    const md=$('#modal .modal .in'); if (md) md.style.maxWidth='1200px';
    const dat=k=>{ selKy=k; draw(); }; const wy=workYear();
    $('#m02k').onchange=e=>{ const v=e.target.value; dat(v==='ALL' ? wy : v==='RANGE' ? (isRange(selKy) ? selKy : `R:${wy}-01-01:${wy}-12-31`) : `${wy}-${v}`); };
    if ($('#m02go')) $('#m02go').onclick=()=>{ const a=$('#m02a').value, b=$('#m02b').value; if (!a || !b) return toast('Chọn đủ Từ ngày và Đến ngày'); if (a>b) return toast('Từ ngày phải ≤ Đến ngày'); dat(`R:${a}:${b}`); };
    $('#m02m').onchange=e=>{ mau=e.target.value; draw(); };
    $('#m02h').onchange=e=>{ hkd=e.target.value; draw(); }; $('#mclose').onclick=()=>{ closeModal(); if (selKy!==ky0) { try { calcCache=null; } catch(e){} render(); } };
    $('#m02i').onclick=()=>m02Info(draw);
    $('#m02p').onclick=()=>m02Print(html, ct);
    $('#m02x').onclick=()=> ct ? m02CtExcel(L, hkd) : m02Excel(rows, hkd); };
  draw();
}
function m02Print(html, portrait){ const doc=`<!DOCTYPE html><html><head><meta charset="utf-8"><title>In mau</title><style>@page{size:A4 ${portrait?'portrait':'landscape'};margin:12mm}body{margin:0}${M02_CSS}#m02{padding:0}thead{display:table-header-group}tr{page-break-inside:avoid}</style></head><body>${html}</body></html>`;
  let ok=false;
  try { const f=document.createElement('iframe'); f.style.cssText='position:fixed;right:0;bottom:0;width:0;height:0;border:0'; document.body.appendChild(f); f.contentDocument.open(); f.contentDocument.write(doc); f.contentDocument.close(); setTimeout(()=>{ try { f.contentWindow.focus(); f.contentWindow.print(); } catch(e){ console.error(e); toast('Trình duyệt không cho in trực tiếp – dùng Xuất Excel rồi in từ Excel', 6000); } setTimeout(()=>f.remove(), 60000); }, 200); ok=true; } catch(e){ console.error(e); }
  if (!ok) toast('Trình duyệt không cho in trực tiếp – dùng Xuất Excel rồi in từ Excel', 6000); }
function m02Excel(rows, hkd){ const d=dvInfo(); const tot=sum(rows,r=>r.tt); const E=Array(10).fill('');
  const row=(a)=>{ const r=E.slice(); a.forEach((v,i)=>r[i]=v); return r; };
  const aoa=[ row(['','','','','','','','Mẫu số: 02/TNDN']), row(['','','','','','','','(Ban hành kèm theo Thông tư số 20/2026/TT-BTC ngày 12/3/2026 của Bộ trưởng Bộ Tài chính)']), row(['BẢNG KÊ THU MUA HÀNG HÓA, DỊCH VỤ KHÔNG CÓ HÓA ĐƠN']), row([`(Kỳ ${fmtKy(selKy)})`]),
    row([`- Tên doanh nghiệp: ${d.ten}`]), row([`- Mã số thuế: ${d.mst}`]), row([`- Địa chỉ: ${d.diaChi}`]), row([`- Số điện thoại: ${d.sdt}`]), row([`- Địa chỉ nơi tổ chức thu mua: ${d.noiMua||d.diaChi}`]), E.slice(),
    ['Ngày tháng năm mua hàng','Người bán','','','','Hàng hóa, dịch vụ mua vào','','','','Ghi chú'],
    ['','Tên người bán','Địa chỉ','Số căn cước','Số điện thoại (nếu có)','Tên hàng hóa, dịch vụ','Số lượng, trọng lượng','Đơn giá','Tổng giá thanh toán',''], [1,2,3,4,5,6,7,8,9,10],
    ...rows.map(r=>[r.ngay, r.ten, r.diaChi, r.cccd, r.sdt, r.hang, round(r.sl,2), r.donGia, Math.round(r.tt), r.ghiChu]),
    ['Tổng giá trị hàng hóa, dịch vụ mua vào','','','','','','','',Math.round(tot),''], row([`- Tổng giá trị hàng hóa, dịch vụ mua vào (bằng chữ): ${docSoTien(tot)}.`]), E.slice(),
    row(['','Người lập bảng kê','','','','','','Người đại diện theo pháp luật hoặc người được ủy quyền của doanh nghiệp']), row(['','(Ký, ghi rõ họ tên)','','','','','','(Ký tên, đóng dấu)']), E.slice(), E.slice(), E.slice(), row(['',d.nguoiLap,'','','','','',d.daiDien]) ];
  const ws=XW.aoa_to_sheet(aoa); ws['!cols']=[14,28,30,16,14,44,12,12,16,18].map(w=>({wch:w})); ws._bold=new Set([2,10,11]);
  const n=13+rows.length; ws['!merges']=[{s:{r:2,c:0},e:{r:2,c:9}},{s:{r:3,c:0},e:{r:3,c:9}},{s:{r:10,c:0},e:{r:11,c:0}},{s:{r:10,c:1},e:{r:10,c:4}},{s:{r:10,c:5},e:{r:10,c:8}},{s:{r:10,c:9},e:{r:11,c:9}},{s:{r:n,c:0},e:{r:n,c:7}}];
  const wb=XW.book_new(); XW.book_append_sheet(wb, ws, '02-TNDN'); saveWb(wb, `Mau_02_TNDN_${selKy}${hkd?'_'+hkd.replace(/[^\p{L}\p{N}]+/gu,'_'):''}.xlsx`); }
function m02Info(back){ const d=dvInfo(); const hs=hkdList(); const I=state.settings.hkdInfo||{}; const f=(id,l,v)=>`<div class="fld"><label>${l}</label><input type="text" id="${id}" value="${esc(v||'')}"></div>`;
  modal(`<h3>Thông tin in Mẫu 02/TNDN và Sổ S1a-HKD</h3><div class="box"><h3>Doanh nghiệp</h3><div class="grid2">${f('dvTen','Tên doanh nghiệp',d.ten)}${f('dvMst','Mã số thuế',d.mst)}${f('dvDc','Địa chỉ',d.diaChi)}${f('dvSdt','Số điện thoại',d.sdt)}${f('dvNm','Địa chỉ nơi tổ chức thu mua (trống = địa chỉ doanh nghiệp)',d.noiMua)}${f('dvNl','Người lập bảng kê',d.nguoiLap)}${f('dvDd','Người đại diện theo pháp luật / người được ủy quyền',d.daiDien)}</div></div>
  <div class="box"><h3>Người bán – hộ kinh doanh</h3><div class="tw" style="max-height:none"><table><thead><tr><th>Hộ kinh doanh</th><th>Địa chỉ</th><th>Số căn cước</th><th>Số điện thoại</th><th>Mã số thuế</th><th>Địa điểm kinh doanh</th></tr></thead><tbody>${hs.map((h,i)=>`<tr><td>${esc(h)}</td><td><input type="text" class="ci" data-hi="${i}" data-f="diaChi" value="${esc((I[h]||{}).diaChi||'')}" style="width:320px"></td><td><input type="text" class="ci" data-hi="${i}" data-f="cccd" value="${esc((I[h]||{}).cccd||'')}" style="width:140px"></td><td><input type="text" class="ci" data-hi="${i}" data-f="sdt" value="${esc((I[h]||{}).sdt||'')}" style="width:120px"></td><td><input type="text" class="ci" data-hi="${i}" data-f="mst" value="${esc((I[h]||{}).mst||'')}" style="width:130px"></td><td><input type="text" class="ci" data-hi="${i}" data-f="ddkd" value="${esc((I[h]||{}).ddkd||'')}" style="width:220px"></td></tr>`).join('')}</tbody></table></div></div>
  <div style="text-align:right;margin-top:10px"><button class="btn" id="iC">Hủy</button> <button class="btn p" id="iS">${IC.save}Lưu</button></div>`);
  $('#iC').onclick=()=>back(); $('#iS').onclick=()=>{ const v=id=>$('#'+id).value.trim(); state.settings.dvInfo={ten:v('dvTen'), mst:v('dvMst'), diaChi:v('dvDc'), sdt:v('dvSdt'), noiMua:v('dvNm'), nguoiLap:v('dvNl'), daiDien:v('dvDd')}; if (v('dvTen')) state.settings.company=v('dvTen');
    const J=Object.assign({}, state.settings.hkdInfo||{}); document.querySelectorAll('#modal input[data-hi]').forEach(inp=>{ const h=hs[+inp.dataset.hi]; (J[h]=J[h]||{})[inp.dataset.f]=inp.value.trim(); }); state.settings.hkdInfo=J; changed(); toast('Đã lưu thông tin'); back(); }; }

/* Mẫu số S1a-HKD – Sổ doanh thu bán hàng hóa, dịch vụ (Thông tư 152/2025/TT-BTC): sổ duy nhất của hộ kinh doanh không chịu thuế GTGT, không phải nộp thuế TNCN.
   Lập riêng cho từng hộ từ Bảng kê mua HKD: tiền công ty mua gia công của hộ = doanh thu của hộ từ Việt Phước. */
function s1aRows(hkd, gop){ const it=itemMap(); const L=state.hkdbk.filter(r=>!r._new && r.ngay && selHas(r.ngay) && r.hkd===hkd).slice().sort((a,b)=>(a.ngay+a.khau+a.ma).localeCompare(b.ngay+b.khau+b.ma)); const cty=dvInfo().ten||'Công ty';
  if (gop) { const g={}; L.forEach(r=>{ const k=r.ngay+'|'+r.khau; const x=g[k]||(g[k]={ngay:r.ngay, khau:r.khau, sl:0, tt:0}); x.sl+=num(r.sl); x.tt+=num(r.tt); }); return Object.values(g).map(x=>({ngay:x.ngay, dg:`Doanh thu gia công ${String(x.khau||'').toLowerCase()} cho ${cty} (${fmtQ(x.sl)} đôi)`, tt:x.tt})); }
  return L.map(r=>({ngay:r.ngay, dg:`Doanh thu gia công ${String(r.khau||'').toLowerCase()} – ${(it[r.ma]||{}).ten||r.ma} (${r.ma}): ${fmtQ(num(r.sl))} × ${fmtN(num(r.donGia))}`, tt:num(r.tt)})); }
const s1aKy = () => isRange(selKy) ? `Từ ${fmtD(rangeOf(selKy).from)} đến ${fmtD(rangeOf(selKy).to)}` : (selKy.length===4 ? `Năm ${selKy}` : `Tháng ${selKy.slice(5,7)}/${selKy.slice(0,4)}`);
function s1aHtml(hkd, rows){ const i=hkdInfo(hkd); const tot=sum(rows,r=>r.tt); const dot='<span class="m02dot">………………………………………</span>';
  return `<div id="m02"><div style="display:flex;justify-content:space-between;align-items:flex-start"><div><b>HỘ, CÁ NHÂN KINH DOANH: ${esc(hkd||'')}</b><br>Địa chỉ: ${esc(i.diaChi||'')||dot}<br>Mã số thuế: ${esc(i.mst||'')||dot}</div><div class="m02r"><b>Mẫu số S1a-HKD</b><br><i>(Kèm theo Thông tư số 152/2025/TT-BTC<br>của Bộ trưởng Bộ Tài chính)</i></div></div>
  <h2>SỔ DOANH THU BÁN HÀNG HÓA, DỊCH VỤ</h2>
  <div class="m02c">Địa điểm kinh doanh: ${esc(i.ddkd||i.diaChi||'')||dot}<br>Kỳ kê khai: ${s1aKy()}</div>
  <div class="m02r"><i>Đơn vị tính: đồng</i></div>
  <table><thead><tr><th style="width:16%">Ngày tháng</th><th>Diễn giải</th><th style="width:20%">Số tiền</th></tr><tr class="m02n"><td>A</td><td>B</td><td>1</td></tr></thead><tbody>
  ${rows.map(r=>`<tr><td class="c">${fmtD(r.ngay)}</td><td>${esc(r.dg)}</td><td class="n">${fmtN(r.tt)}</td></tr>`).join('')}
  <tr class="m02t"><td></td><td>Tổng cộng</td><td class="n">${fmtN(tot)}</td></tr></tbody></table>
  <div class="m02s"><div></div><div><i>Ngày …… tháng …… năm ………</i><br><b>NGƯỜI ĐẠI DIỆN HỘ KINH DOANH/<br>CÁ NHÂN KINH DOANH</b><br><i>(Ký, họ tên, đóng dấu)</i><div class="m02k"></div></div></div></div>`; }
function s1aDialog(){
  const hs=[...new Set(state.hkdbk.filter(r=>!r._new && r.ngay && selHas(r.ngay)).map(r=>r.hkd).filter(Boolean))].sort();
  let hkd = hs.includes(s1aDialog.hkd) ? s1aDialog.hkd : (hs[0]||''); let gop = !!s1aDialog.gop;
  const draw=()=>{ s1aDialog.hkd=hkd; s1aDialog.gop=gop; const rows=hkd?s1aRows(hkd, gop):[]; const i=hkdInfo(hkd); const tot=sum(rows,r=>r.tt);
    const nam=(isRange(selKy)?rangeOf(selKy).from:selKy).slice(0,4); const totNam=sum(state.hkdbk.filter(r=>!r._new && r.hkd===hkd && String(r.ngay||'').startsWith(nam)), r=>num(r.tt));
    modal(`<style>${M02_CSS}</style><h3>Sổ S1a-HKD – Sổ doanh thu bán hàng hóa, dịch vụ của hộ kinh doanh</h3>
    <div class="bar"><select id="s1h">${hs.length?hs.map(h=>`<option ${h===hkd?'selected':''}>${esc(h)}</option>`).join(''):'<option value="">(chưa có hộ nào trong kỳ)</option>'}</select><label class="small"><input type="checkbox" id="s1g" ${gop?'checked':''}> Gộp mỗi ngày 1 dòng theo công đoạn</label><button class="btn" id="m02i">${IC.edit}Thông tin hộ kinh doanh</button><button class="btn" id="m02x">${IC.exp}Xuất Excel</button><button class="btn p" id="m02p">🖨 In</button><button class="btn" id="mclose">Đóng</button></div>
    ${hkd && totNam>=1000000000?`<div class="warnbox">⚠ Riêng tiền gia công từ công ty trong năm ${nam} của hộ này đã là <b>${fmtN(totNam)} đ</b> – đạt / vượt 1 tỷ đồng: kiểm tra lại, hộ có thể không còn thuộc diện chỉ ghi sổ S1a và công ty không còn được lập Mẫu 02/TNDN cho hộ này.</div>`:(hkd?`<div class="small mut">Lũy kế tiền gia công từ công ty trong năm ${nam} của hộ này: <b>${fmtN(totNam)} đ</b>.</div>`:'')}
    <div style="max-height:60vh;overflow:auto;border:1px solid #cbd5e1">${s1aHtml(hkd, rows)}</div>`);
    const md=$('#modal .modal .in'); if (md) md.style.maxWidth='900px';
    $('#s1h').onchange=e=>{ hkd=e.target.value; draw(); }; $('#s1g').onchange=e=>{ gop=e.target.checked; draw(); }; $('#mclose').onclick=()=>closeModal();
    $('#m02i').onclick=()=>m02Info(draw); $('#m02p').onclick=()=>m02Print(s1aHtml(hkd, rows), true);
    $('#m02x').onclick=()=>{ const aoa=[[`HỘ, CÁ NHÂN KINH DOANH: ${hkd}`,'','Mẫu số S1a-HKD'],[`Địa chỉ: ${i.diaChi||''}`,'','(Kèm theo Thông tư số 152/2025/TT-BTC của Bộ trưởng Bộ Tài chính)'],[`Mã số thuế: ${i.mst||''}`,'',''],['SỔ DOANH THU BÁN HÀNG HÓA, DỊCH VỤ','',''],[`Địa điểm kinh doanh: ${i.ddkd||i.diaChi||''}`,'',''],[`Kỳ kê khai: ${s1aKy()}`,'',''],['','','Đơn vị tính: đồng'],['Ngày tháng','Diễn giải','Số tiền'],['A','B',1], ...rows.map(r=>[r.ngay, r.dg, Math.round(r.tt)]), ['','Tổng cộng',Math.round(tot)], ['','',''], ['','','Ngày …… tháng …… năm ………'], ['','','NGƯỜI ĐẠI DIỆN HỘ KINH DOANH/CÁ NHÂN KINH DOANH'], ['','','(Ký, họ tên, đóng dấu)']];
      const ws=XW.aoa_to_sheet(aoa); ws['!cols']=[16,70,26].map(w=>({wch:w})); ws._bold=new Set([3,7]); ws['!merges']=[{s:{r:3,c:0},e:{r:3,c:2}},{s:{r:4,c:0},e:{r:4,c:2}},{s:{r:5,c:0},e:{r:5,c:2}}];
      const wb=XW.book_new(); XW.book_append_sheet(wb, ws, 'S1a-HKD'); saveWb(wb, `So_S1a_HKD_${selKy}_${hkd.replace(/[^\p{L}\p{N}]+/gu,'_')}.xlsx`); }; };
  draw();
}

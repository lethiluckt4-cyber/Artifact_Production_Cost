/* Màn hình Luồng xử lý */
'use strict';
/* ===== Luồng xử lý: sơ đồ các bước theo Hướng dẫn, ô chưa đạt bấm xem chi tiết ===== */
const LUONG = [
  {t:'1 · Dữ liệu nền – nhập một lần', u:1, n:[['d_items','Danh mục hàng'],['d_opening','Số dư NXT đầu kỳ'],['d_bom','Định mức 5 khâu'],['d_gcp','Đơn giá gia công (HKD)'],['d_subs','NVL thay thế']]},
  {t:'2 · Phát sinh hằng ngày', u:1, n:[['d_purchases','Mua hàng'],['d_sales','Bán hàng'],['d_hkdtt','Thanh toán HKD gia công'],['d_issues','Xuất dùng chung'],['d_costs','Chi phí 622/627']]},
  {t:'3 · Kế hoạch & sản xuất – theo tháng', n:[['kehoach','Đề xuất sản xuất → lệnh mọi khâu & giao hộ'],['d_orders','Lệnh sản xuất (sửa / nhập tay)'],['d_adjustments','Cân đối NVL']]},
  {t:'4 · Tính giá thành – bấm ▶ Tính giá thành ở màn hình Giá thành', n:[['tinh','Giá thành lệnh từng khâu: NVL (621) + BTP khâu trước + gia công HKD + 622 + 627 = 154']]},
  {t:'5 · Kết quả – báo cáo', n:[['nxt','Nhập – Xuất – Tồn'],['hkddc','Bảng kê mua HKD'],['banhang','Tổng hợp bán hàng'],['nam','Tổng hợp năm'],['xuatphieu','File tải dữ liệu kế toán']]},
];
function luongIssues(){
  const D=cbData(); const {c,p,items,noBom,badBom,soldNoBom,noPrice,prio,am,badOrd,thieuBy,opFail,cw,incomplete}=D;
  const I={}; const add=(node, lvl, t, list, fix, n)=>{ if (!list || !list.length) return; (I[node]=I[node]||[]).push({lvl, t, list, fix, n:n??list.length}); };
  const nm=ma=>{ const it=items[ma]; return it&&it.ten ? `${ma} – ${it.ten}` : ma; };
  opFail.forEach(x=>{
    if (x.t.startsWith('Dòng nhập liệu chưa đầy đủ')) return;
    let node = x.go==='giathanh' ? 'tinh' : (x.go || 'tinh');
    if (x.t.startsWith('Sửa số liệu sau khi đã Tính giá thành')) node='kehoach';
    add(node, x.lvl, x.t, x.list, x.fix);
  });
  (incomplete||[]).forEach(x=>add('d_'+x.e, 'R', 'Dòng nhập liệu chưa đầy đủ thông tin bắt buộc', [`${x.n} dòng – các ô tô đỏ trong bảng`], 'Mở màn hình, bổ sung các ô tô đỏ.', x.n));
  add('d_bom','R','Lệnh SX dùng thành phẩm chưa có định mức', noBom.map(k=>{ const [tp,l]=k.split('|'); return `${nm(tp)} (loại ĐM ${l})`; }), 'Nhập định mức cho các thành phẩm này ở màn hình Định mức.');
  add('d_bom','R','Dòng định mức thiếu mã NVL hoặc số lượng', badBom.map(b=>`${b.maTP||'(trống)'} – NVL ${b.maNVL||'(trống)'}`), 'Bổ sung mã NVL, SL NVL, SL TP cho dòng định mức.');
  add('d_bom','Y','Thành phẩm có bán nhưng chưa có định mức', soldNoBom.map(nm), 'Nếu thành phẩm này do công ty may thì nhập định mức; nếu là hàng mua về bán thì đổi nhóm hàng.');
  add('nxt','R','Mã hàng âm kho cuối kỳ', am.map(x=>`${nm(x.ma)}: tồn cuối ${fmtQ(x.closeSL)}`), 'Kiểm tra lại nhập mua / xuất dùng / bán của mã này (thiếu chứng từ nhập hoặc xuất quá).');
  add('nxt','R','NVL xuất dùng nhưng chưa có giá', noPrice.map(nm), 'Nhập số dư đầu kỳ hoặc chứng từ mua có giá cho mã này.');
  { // Gộp theo mã khâu trước bị thiếu giá: mỗi mã 1 dòng (số lệnh bị ảnh hưởng, từ ngày nào) thay vì liệt kê từng lệnh
    const cho=badOrd.filter(o=>{ const k=kyOf(o.ngaySX||o.ngayXuatNVL); return !kyXong(k) && /^Chưa có giá thành /.test(String(o.status||'')); }); const chD=new Set(cho);
    if (cho.length) { const gc={}; cho.forEach(o=>{ const m=String(o.status).match(/^Chưa có giá thành (\S+)/)[1]; gc[m]=(gc[m]||0)+1; }); const im0=itemMap(); add('d_orders','Y','Tháng chưa kết thúc: lệnh khâu sau dùng bán thành phẩm giá 0', Object.entries(gc).map(([m,n])=>`${m} ${(im0[m]||{}).ten||''}: ${n} lệnh`), 'Tháng chưa kết thúc nên chưa cân đối. Khi hết tháng, bấm Chạy lại toàn bộ: lệnh bán thành phẩm giá 0 tự bỏ, khâu sau tự cân đối giảm – không cần sửa tay.', cho.length); }
    const g={}; const khac=[]; badOrd.filter(o=>!chD.has(o)).forEach(o=>{ const m=String(o.status||'').match(/^Chưa có giá thành (\S+)/); if (!m) { khac.push(`${o.maLenh} – ${o.maTP}: ${o.status}`); return; } const x=g[m[1]]||(g[m[1]]={ma:m[1], n:0, tu:o.ngaySX||'', den:o.ngaySX||''}); x.n++; const d=o.ngaySX||''; if (d && (!x.tu || d<x.tu)) x.tu=d; if (d>x.den) x.den=d; });
    const im=itemMap(); const L=Object.values(g).sort((a,b)=>b.n-a.n || a.ma.localeCompare(b.ma)).map(x=>`${x.ma} ${(im[x.ma]||{}).ten||''}: nhập kho giá 0 → ${x.n} lệnh khâu sau chưa có giá (${fmtD(x.tu)}${x.den!==x.tu?' – '+fmtD(x.den):''})`);
    add('d_orders','R','Lệnh sản xuất chưa đủ dữ liệu', [...L, ...khac], 'Bán thành phẩm khâu trước nhập kho với giá 0 vì NVL làm ra nó chưa có giá. Bấm Chạy lại toàn bộ: lệnh bán thành phẩm giá 0 (tháng đã kết thúc) tự bỏ và khâu sau tự cân đối giảm. Nếu vẫn còn: bổ sung Số dư đầu kỳ / hóa đơn mua.', badOrd.length-cho.length); }
  try { const mv=moveMonths().filter(k=>isRange(selKy) ? (k>=rangeOf(selKy).from.slice(0,7) && k<=rangeOf(selKy).to.slice(0,7)) : selKy.length===4 ? k.startsWith(selKy) : k===selKy); add('d_adjustments','Y','Phiếu nhập có thể chuyển ngày nhập kho (làm trước khi cân đối)', mv.map(k=>`${fmtKy(k)}: ${buildMoveProposal(k).rows.length} phiếu`), 'Màn hình Cân đối NVL → 📅 Chuyển ngày nhập kho, áp dụng lần lượt từng tháng rồi ▶ Tính giá thành.'); } catch(e){}
  add('d_adjustments','Y','NVL thiếu phải cân đối tự động', thieuBy.map(x=>`${nm(x.ma)}: thiếu ${fmtQ(x.sl)} (${fmtN(x.tt)} đ)`), 'Kiểm tra chứng từ mua NVL hoặc định mức; áp dụng đề xuất cân đối nếu đúng.');
  add('tinh','Y','Cảnh báo khi tính giá thành', (cw||[]).map(w=>`${w.loai} – ${w.ma}: ${w.nd}`), 'Xem chi tiết ở tab Kiểm tra số liệu (Cảnh báo & kiểm tra).');
  // Chi phí 622/627: tháng có sản xuất nhưng chưa nhập
  const kys=c.list.filter(k=>{ if (isRange(selKy)) { const r=rangeOf(selKy); return k>=r.from.slice(0,7) && k<=r.to.slice(0,7); } return selKy.length===4 ? k.startsWith(selKy) : k===selKy; });
  const k622=[], kCN=[]; kys.forEach(k=>{ const P0=c.periods[k]; if (!P0 || !P0.orders.length) return; if (!costSum(P0.cost,'622')) k622.push(fmtKy(k)); if (!num((P0.cost||{}).soCN)) kCN.push(fmtKy(k)); });
  add('d_costs','R','Tháng có sản xuất nhưng chưa nhập chi phí nhân công 622', k622, 'Nhập lương công nhân sản xuất (622) cho tháng này ở màn hình Chi phí 622/627.');
  add('d_costs','Y','Tháng có sản xuất nhưng chưa nhập số công nhân', kCN, 'Nhập số công nhân để phần mềm tính năng lực may và đề xuất lệnh SX sát thực tế.');
  return I;
}
function vLuong(m){
  const I=luongIssues();
  const lv=a=>a&&a.length ? (a.some(x=>x.lvl==='R')?'R':'Y') : '';
  const node=([id,t],u)=>{ const a=I[id]; const l=lv(a); const n=a?a.reduce((s,x)=>s+x.n,0):0;
    return `<button class="flw-n ${u?'u':'a'} ${l}" data-fn="${id}" title="${l?'Bấm để xem chi tiết':'Bấm để mở màn hình'}">${esc(t)}${l?`<span class="flw-c">${fmtN(n)}</span>`:''}</button>`; };
  const groups=LUONG.map(g=>`<div class="flw-g"><div class="flw-t">${esc(g.t)}</div><div class="flw-r">${g.n.map(x=>node(x,g.u)).join('')}</div></div>`).join('<div class="flw-a">↓</div>');
  const nR=Object.values(I).filter(a=>lv(a)==='R').length, nY=Object.values(I).filter(a=>lv(a)==='Y').length;
  m.innerHTML = head('Luồng xử lý') + `<div class="box"><h3>Luồng sản xuất 5 khâu – mỗi khâu nhập kho bán thành phẩm (TK 155) rồi xuất cho khâu sau, giá thành chuyển tiếp từ khâu trước sang khâu sau (giá bình quân tháng)</h3>
    <div class="tw" style="max-height:none"><table><thead><tr><th>Khâu</th><th>Ai làm</th><th>Đầu vào</th><th>Hàng làm ra (nhóm hàng)</th><th>Chi phí cộng vào giá thành</th></tr></thead><tbody>
    <tr><td><b>1 – Pha keo, đổ đế, sơn đế</b></td><td>HKD Đinh Công Hiến, HKD Đinh Minh Hiền (cố định theo mã đế)</td><td>Hạt nhựa, PU, bột nở, mực…</td><td>BTP: Keo pha (KEO_ – pha xong dùng hết, TK 154) → BTP: Đế nguyên khối (DZ), mặt đế trên (DP / DPU), mặt đế dưới (DD) – kho 155-MD</td><td>NVL + công đổ đế, sơn đế + 627 vật tư dùng chung CĐ pha keo + sơn</td></tr>
    <tr><td><b>2 – Chuẩn bị quai: dập, may quai</b></td><td>Công nhân Cty dập theo lô 100–200 → giao HKD may hết lô</td><td>Vải giả da, da bò</td><td>BTP: Quai (QU_) – kho 155-QU</td><td>NVL + 622 công nhân dập (cột 622 khâu 2, chia theo số đôi) + công may quai HKD</td></tr>
    <tr><td><b>Chuẩn bị NVL – cắt pho, màng foam</b></td><td>Công ty (nội bộ, cắt nguyên tấm / cuộn)</td><td>Pho tấm PHTA_600S (1 tấm = 2.500 miếng), màng PE foam (1 cuộn = 1.000 miếng)</td><td>Cùng mã PHTA_600S / MA_PE_810550: nguyên tấm / cuộn ở kho 152, miếng đã cắt ở kho 152-CB (chuyển kho, không phát sinh giá thành)</td><td>Định mức theo miếng; giá 1 miếng = giá tấm / cuộn ÷ số miếng; pho vào khâu 5, foam xuất bán hàng (641)</td></tr>
    <tr><td><b>3 – Dán đế + quai</b></td><td>HKD Thòng Xường Nịp, Võ Thị Kim Ngọc, Đặng Đăng Hiền (theo lệnh)</td><td>Mặt đế trên + dưới, quai, keo dán</td><td>BTP: Dép đã dán (DAN_) – kho 155-DAN<br><span class="mut small">Đế bán trực tiếp: TP: Đế hoàn thiện (D…) – kho 155-DE</span></td><td>Giá thành mặt đế + quai + keo dán + công dán</td></tr>
    <tr><td><b>4 – May đế</b></td><td>HKD Nguyễn Thị Thanh Thùy, HKD Tô Say Bình (theo lệnh)</td><td>Dép đã dán</td><td>BTP: Dép đã may (BTP_) – kho 155-BTP</td><td>Giá thành dép đã dán + công may đế (HKD tự lo vật tư)</td></tr>
    <tr><td><b>5 – Hoàn thiện, đóng gói</b></td><td>Công ty (nội bộ)</td><td>Dép đã may + pho, túi, tem, mác, khóa</td><td>TP: Dép hoàn thiện / TP: Giày hoàn thiện (TP_) – kho 155-TP</td><td>Giá thành BTP_ + NVL hoàn thiện + 622 khâu 5 + 627</td></tr>
    <tr><td><b>Giày (TP_G…)</b></td><td>HKD Lê Bảo Toàn – trọn công đoạn (khâu 3–4)</td><td>Đế D001 + quai giày</td><td>Giày đã may (BTP_G…) → TP: Giày hoàn thiện</td><td>Giá trọn gói, không tách công dán / may riêng</td></tr>
    </tbody></table></div>
    <div class="small mut" style="margin-top:6px">Cách làm hằng tháng: nhập bán hàng → <b>Đề xuất sản xuất</b>: phần mềm đề xuất số thành phẩm cần làm (bù phần tồn thiếu cho bán, cùng ngày), bấm <b>✔ Tạo lệnh cho mọi khâu</b> để lập lệnh dép đã may, quai, mặt đế, keo, đế bán và giao hộ kinh doanh → sửa hộ nếu cần ở tab <i>Lệnh theo khâu & hộ</i> → <b>▶ Tính giá thành</b> (tháng chưa tạo lệnh thì bước này tự đề xuất và tạo lệnh) → xem Giá thành và Đối chiếu HKD gia công.</div></div><div class="box flw"><h3>Sơ đồ luồng dữ liệu ${nR||nY?`<span class="pill bad nfs">${nR} ô chưa đạt</span> <span class="pill warn nfs">${nY} ô cần xem</span>`:'<span class="pill ok nfs">Tất cả đạt</span>'}</h3>${groups}
    <div class="flw-lg"><span><i class="u"></i>Người dùng nhập</span><span><i class="a"></i>Phần mềm tự tính / lập</span><span class="R">Chữ đỏ: chưa đạt</span><span class="Y">Chữ cam: cần xem</span><span class="mut">Bấm vào ô để xem chi tiết / mở màn hình</span></div></div>`;
  bindKy();
  const all=LUONG.flatMap(g=>g.n);
  const goto=id=>{ view = id==='tinh' ? 'giathanh' : id; render(); };
  m.querySelectorAll('[data-fn]').forEach(b=>b.onclick=()=>{ const id=b.dataset.fn; const a=I[id]; const t=(all.find(x=>x[0]===id)||[])[1]||'';
    if (!a || !a.length) return goto(id);
    const rows=[...a].sort((x,y)=>(x.lvl===y.lvl?0:x.lvl==='R'?-1:1));
    modal(`<h3>${esc(t)} – ${rows.length} mục cần xử lý</h3>
      <div class="tw" style="max-height:60vh"><table><thead><tr><th>Mức</th><th>Mục kiểm tra</th><th class="n">Số lỗi</th><th>Chi tiết</th><th>Cách xử lý</th></tr></thead><tbody>
      ${rows.map(x=>`<tr><td><span class="pill nfs ${x.lvl==='R'?'bad':'warn'}">${x.lvl==='R'?'Chưa đạt':'Cần xem'}</span></td><td style="white-space:normal;min-width:220px;max-width:300px">${esc(x.t)}</td><td class="n">${fmtN(x.n)}</td><td style="white-space:normal;min-width:300px;max-width:520px;line-height:1.35">${x.list.slice(0,15).map(z=>`<div>• ${esc(z)}</div>`).join('')}${x.list.length>15?`<div class="mut">… và ${x.list.length-15} dòng khác</div>`:''}</td><td style="white-space:normal;min-width:220px;max-width:320px">${esc(x.fix||'')}</td></tr>`).join('')}
      </tbody></table></div>
      <div class="bar" style="margin-top:12px"><button class="btn" id="flXl">${IC.exp}Xuất Excel</button><span class="sp"></span><button class="btn" id="mc">Đóng</button>${id==='tinh'||id==='giathanh'?`<button class="btn btn-g" id="flRun">▶ Tính giá thành</button>`:''}<button class="btn p" id="flGo">Mở màn hình ${esc(id==='tinh'?'Giá thành':t)}</button></div>`);
    $('#mc').onclick=()=>{ closeModal(); render(); };
    $('#flXl').onclick=()=>{ const wb=XW.book_new(); const muc=x=>x.lvl==='R'?'Chưa đạt':'Cần xem';
      const th=rows.map(x=>({'Mức':muc(x), 'Mục kiểm tra':x.t, 'Số lỗi':x.n, 'Cách xử lý':x.fix||''})); const ws1=XW.json_to_sheet(th); ws1['!freeze']={x:0,y:1}; XW.book_append_sheet(wb, ws1, 'TongHop');
      const ct=[]; rows.forEach(x=>(x.list.length?x.list:['']).forEach((z,i)=>ct.push({'Mức':muc(x), 'Mục kiểm tra':x.t, 'STT':i+1, 'Chi tiết':z, 'Cách xử lý':x.fix||''}))); const ws2=XW.json_to_sheet(ct); ws2['!freeze']={x:0,y:1}; XW.book_append_sheet(wb, ws2, 'ChiTiet');
      saveWb(wb, `KiemTra_${String(t).replace(/[^\p{L}\p{N}]+/gu,'_')}_${String(selKy).replace(/[^0-9]+/g,'-')}.xlsx`); };
    $('#flGo').onclick=()=>{ closeModal(); goto(id); };
    if ($('#flRun')) $('#flRun').onclick=()=>{ closeModal(); view='giathanh'; render(); runCalc(); };
  });
}

/* [A] Định nghĩa dữ liệu: nhóm hàng, cột, mẫu Excel */
'use strict';
// ---------- Định nghĩa dữ liệu – Công ty Việt Phước (sản xuất giày dép qua 5 khâu) ----------
// Nhóm hàng quyết định cách tính. Các nhóm TỰ SẢN XUẤT theo lệnh (giá thành khâu trước chuyển sang khâu sau theo giá bình quân tháng):
//   Keo pha, Mặt đế (khâu 1 – HKD) → Quai (khâu 2 – nội bộ) → Thành phẩm đế hoàn thiện / Dép đã may (khâu 3–4 – HKD dán, may đế) → Thành phẩm (khâu 5 – nội bộ).
// Các nhóm còn lại mua vào.
const TP_DDH='Thành phẩm-DDH', TP_SX='Thành phẩm hoàn thiện'; // thành phẩm chia 2 nhóm: may theo đơn / may sẵn để bán
const N_KEO='BTP: Keo pha', N_MD='BTP: Mặt đế', N_DE='TP: Đế hoàn thiện', N_QU='BTP: Quai', N_BTP='BTP: Dép đã may', N_DAN='BTP: Dép đã dán', N_SC='BTP: Chuẩn bị NVL', N_VAI='NVL: Vải'; // bán thành phẩm tự sản xuất qua các khâu
const NHOM = [TP_SX, N_BTP, N_DAN, N_QU, N_SC, N_DE, N_MD, N_KEO, N_VAI,'Phụ liệu'];
const KIEU_KY='Theo thời kỳ', KIEU_THIEU='Khi NVL gốc thiếu tồn'; // cách thay thế NVL
const NHOM_DOI = {'BTP: Sơ chế':N_SC, 'Thành phẩm đế hoàn thiện':N_DE, 'Nhãn mác – bao bì':'Phụ liệu', 'Khác':'Phụ liệu', 'Keo pha':N_KEO, 'Thành phẩm-SX':TP_SX, 'Dép đã may':N_BTP, 'Quai':N_QU, 'Mặt đế':N_MD, 'Vải':N_VAI}; // tên nhóm cũ → tên mới (11/2026)
const PROD_NHOM = [TP_DDH, TP_SX, N_BTP, N_DAN, N_QU, N_SC, N_DE, N_MD, N_KEO]; // nhóm do công ty tự may theo lệnh sản xuất
const NHOM_ORDER = {[TP_DDH]:0,[TP_SX]:0.5,[N_BTP]:0.6,[N_DAN]:0.65,[N_QU]:0.7,[N_SC]:0.75,[N_DE]:0.8,[N_MD]:0.85,[N_KEO]:0.9,'Bán thành phẩm':1,[N_VAI]:2,'Phụ liệu':3,'Nhãn mác – bao bì':4,'Hàng hóa':5,'Dịch vụ gia công':6,'Khác':7};
const nhomCT = () => (typeof state!=='undefined' && state.settings && Array.isArray(state.settings.nhomCT)) ? state.settings.nhomCT : []; // nhóm hàng tự thêm: {ten, loai (nhóm gốc để tính), kho}
const NB = n => { if (!n || NHOM.includes(n)) return n; if (NHOM_DOI[n]) return NHOM_DOI[n]; const x=nhomCT().find(g=>g.ten===n); return x ? x.loai : n; }; // nhóm gốc dùng cho cách tính
const NHOM_SX = [TP_SX, N_BTP, N_DAN, N_QU, N_SC, N_DE, N_MD, N_KEO];            // nhóm gốc hàng tự sản xuất – gắn với khâu, không xóa được
const nhomAn = () => { const a=(typeof state!=='undefined' && state.settings && state.settings.nhomAn) || []; return Array.isArray(a) ? a : []; };   // nhóm gốc NVL đã "xóa" (ẩn khỏi danh sách chọn; vẫn dùng làm kiểu tính cho nhóm tự thêm)
// Thứ tự nhóm hàng: NVL (theo công đoạn) → BTP (theo khâu) → TP
const BTP_THU_TU=['BTP: Keo pha','BTP: Đế nguyên khối','BTP: Mặt đế trên','BTP: Mặt đế dưới','BTP: Mặt đế','BTP: Quai','BTP: Chuẩn bị NVL','BTP: Dép đã dán','BTP: Dép đã may'], TP_THU_TU=['TP: Đế hoàn thiện','TP: Dép hoàn thiện','TP: Giày hoàn thiện'];
const CD_THU_TU=['K1','K1C','K2','K3','K4','K5','641','KHAC',''];
function mucNhom(n){ const b=NB(n); if (/^TP[:\s]/.test(n) || /^Thành phẩm/.test(b)) return 'TP'; if (/^BTP/.test(n) || (PROD_NHOM.includes(b) && !/^TP/.test(n))) return 'BTP'; return 'NVL'; }
function nhomSapXep(L, ten=x=>x){ const rk=n=>{ const m=mucNhom(n); if (m==='NVL') { const cd=cdNhom(n); return [0, n==='NVL thay thế'?99:(CD_THU_TU.indexOf(cd)*2 + (/^NVL/.test(n)?0:1))]; } if (m==='BTP') { const i=BTP_THU_TU.indexOf(n); return [1, i<0?50:i]; } const i=TP_THU_TU.indexOf(n); return [2, i<0?50:i]; };
  return L.slice().sort((a,b)=>{ const A=rk(ten(a)), B=rk(ten(b)); return A[0]-B[0] || A[1]-B[1] || String(ten(a)).localeCompare(String(ten(b))); }); }
const nhomAll = () => nhomSapXep([...NHOM.filter(n=>!nhomAn().includes(n)), ...nhomCT().map(g=>g.ten)]);
const isFinal = it => !!it && (NB(it.nhom)===TP_DDH || NB(it.nhom)===TP_SX);
// Chuẩn hóa nhóm cũ "Thành phẩm" + Dòng SP → Thành phẩm-DDH / Thành phẩm-SX (giữ trường dong để tương thích)
function normNhom(it){ if (!it) return it; const n=String(it.nhom||'').trim(); const k=n.toLowerCase().replace(/[\s–—-]+/g,''); if (k==='thànhphẩm'||k==='thànhphẩmddh'||k==='thànhphẩmsx') { const d = k.endsWith('ddh') ? 'DDH' : k.endsWith('sx') ? 'SX' : (String(it.dong||'').toUpperCase().includes('DDH') ? 'DDH' : 'SX'); it.nhom = d==='DDH'?TP_DDH:TP_SX; it.dong=d; } else if (it.nhom!=null) { it.dong=''; } return it; }
// Khâu sản xuất theo nhóm hàng: k = mã khâu, nb = 1 là khâu nội bộ công ty (nhận 622/627), còn lại do HKD gia công (tính theo Đơn giá gia công)
const KHAU = {[N_KEO]:{k:'K1',t:'Khâu 1 – Pha keo'}, [N_MD]:{k:'K1',t:'Khâu 1 – Đổ đế, sơn đế'}, [N_QU]:{k:'K2',t:'Khâu 2 – Chuẩn bị quai: dập, may quai'}, [N_SC]:{k:'SC',t:'Chuẩn bị NVL – cắt pho, màng foam (nội bộ)',nb:1}, [N_DE]:{k:'K3',t:'Đế bán – bộ mặt trên + mặt dưới (không dán)'}, [N_DAN]:{k:'K3',t:'Khâu 3 – Dán đế + quai'}, [N_BTP]:{k:'K3-4',t:'Khâu 3–4 – Giày trọn công đoạn (dán + may)'}, [TP_DDH]:{k:'K5',t:'Khâu 5 – Hoàn thiện, đóng gói',nb:1}, [TP_SX]:{k:'K5',t:'Khâu 5 – Hoàn thiện, đóng gói',nb:1}};
const KHAU_K4 = {k:'K4', t:'Khâu 4 – May đế'};
// quyDoi = 1 đơn vị lớn = ? đơn vị nhỏ. Mã có kho chuẩn bị NVL (khoSC): đơn vị chính là đơn vị lớn (mua tấm/cuộn ở kho 152, cắt ra miếng ở kho chuẩn bị NVL); còn lại: đơn vị chính là đơn vị nhỏ (cái), đơn vị quy đổi là đơn vị mua (kg, tờ, thùng)
const CONG_DOAN=[['K1','Khâu 1 – Pha keo, đổ đế'],['K1C','Khâu 1 – chi phí chung (627)'],['K2','Khâu 2 – Quai'],['K3','Khâu 3 – Dán đế'],['K4','Khâu 4 – May đế'],['K5','Khâu 5 – Hoàn thiện'],['641','Bán hàng (641)'],['KHAC','Nhiều công đoạn / thay thế']];
const cdNhom = n => ((state.settings||{}).nhomCD||{})[n] || '';
const qdOf = it => (it && it.dvtDM && num(it.quyDoi)>0) ? ((it.khoSC || it.dvLon) ? 1/num(it.quyDoi) : num(it.quyDoi)) : 0;   // số đơn vị chính trong 1 đơn vị quy đổi
const dmQD = (it, sl) => { const q=qdOf(it); return q ? `${fmtQ(round(num(sl)/q,6))} ${it.dvtDM}` : ''; };   // số lượng theo đơn vị chính → đổi ra đơn vị quy đổi (đơn vị mua)
// Đổi số lượng / đơn giá theo đơn vị mua về đơn vị chính (dùng khi tải hóa đơn mua có cột ĐVT)
const dvKey = t => String(t||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[đĐ]/g,'d').toLowerCase().replace(/\s+/g,'');
function quyVeDVChinh(it, dv){ const q=qdOf(it); if (!q || !dv) return 0; const k=dvKey(dv); return (k===dvKey(it.dvtDM) && k!==dvKey(it.dvt)) ? q : 0; }
/* Dép đã may làm từ Dép đã dán (có dòng định mức lấy mã nhóm BTP: Dép đã dán) → khâu 4 may đế; giày làm trọn (dán + may) → khâu 3–4 */
function btpTuDan(ma){ const k=state.bom.length+'|'+state.items.length; if (btpTuDan.k!==k) { const im=itemMap(); btpTuDan.s=new Set(state.bom.filter(b=>im[b.maNVL] && NB(im[b.maNVL].nhom)===N_DAN).map(b=>b.maTP)); btpTuDan.k=k; } return btpTuDan.s.has(ma); }
const khauOf = it => { if (!it) return null; const n=NB(it.nhom); if (n===N_BTP && btpTuDan(it.ma)) return KHAU_K4; return KHAU[n] || null; };
const G_TPD='TP: Dép hoàn thiện', G_TPG='TP: Giày hoàn thiện';   // tên cũ: Thành phẩm dép / giày hoàn thiện
const G_DNK='BTP: Đế nguyên khối', G_MDT='BTP: Mặt đế trên', G_MDD='BTP: Mặt đế dưới', MD_LOAI=[G_DNK, G_MDT, G_MDD];   // mặt đế có 3 loại; đế nguyên khối dùng một mình, không có mặt dưới, khâu gia công vẫn là 'Đổ đế mặt trên'
   // tách nhóm BTP: Mặt đế (tính như BTP: Mặt đế)   // tách nhóm Thành phẩm hoàn thiện (tính như Thành phẩm hoàn thiện)
const KHAU_GC = ['Đổ đế mặt trên','Đổ đế mặt dưới','Sơn đế','May quai','Dán đế + quai','May đế','Gia công giày trọn công đoạn'];
const GC_APDUNG = ['Áp dụng','Chờ duyệt'];
function hkdList(){ const s=new Set((state.settings.hkds||[]).filter(Boolean)); (state.gcp||[]).forEach(g=>g.hkd&&s.add(g.hkd)); (state.hkdtt||[]).forEach(g=>g.hkd&&s.add(g.hkd)); (state.orders||[]).forEach(o=>{ if (o.hkd) s.add(o.hkd); if (o.hkd2) s.add(o.hkd2); }); return [...s]; }
const isProd = it => !!it && PROD_NHOM.includes(NB(it.nhom));
const isNVL = it => !!it && !PROD_NHOM.includes(NB(it.nhom));
const isGCBTP = it => !!it && NB(it.nhom)==='Bán thành phẩm';          // nhận về từ gia công ngoài
const isDV = it => !!it && NB(it.nhom)==='Dịch vụ gia công';           // dịch vụ gia công (in, thêu…) mua theo HĐ
const isHH = it => !!it && NB(it.nhom)==='Hàng hóa';                   // hàng mua về bán thẳng (kính bơi…)
const NO_BOM_CHECK = new Set(['Hàng hóa','Dịch vụ gia công',TP_DDH,TP_SX]); // không xét "Chưa xây dựng định mức"
// Dòng sản phẩm của thành phẩm: DDH = may theo đơn đặt hàng (không để tồn), SX = may sẵn để bán (có tồn kho)
const DONG = ['DDH','SX'];
const DONG_T = {DDH:'DDH – may theo đơn', SX:'SX – may sẵn để bán'};
const dongOf = it => !it ? '' : (NB(it.nhom)===TP_DDH ? 'DDH' : NB(it.nhom)===TP_SX ? 'SX' : '');
const heSoOf = it => 1;   // Việt Phước không dùng hệ số quy đổi bộ chuẩn: 1 đôi = 1
// Loại lệnh sản xuất (nguồn hình thành sản lượng) – theo file Excel: 4 nguồn
const LOAI_LENH = ['DDH','SX','MT','Tay'];
const LOAI_LENH_T = {DDH:'1-Theo đơn hàng (DDH)', SX:'2-Bù tồn kho theo bán hàng (SX)', MT:'3-May tồn kho theo năng lực CN', Tay:'4-Điều chỉnh / bổ sung tay'};
const CAL_TYPES = ['Nghỉ lễ / công ty','Nghỉ chờ việc','Tăng ca / làm Chủ nhật'];
const F = {
  items:    ['ma','ten','nhom','dvt','kho','dong','heSo','lo','tonAT','tyTrong','anh','ghiChu','dvtDM','quyDoi','khoSC','dvLon'],   // dvtDM/quyDoi: định mức theo cái / miếng – 1 ĐVT kho = quyDoi ĐVT định mức   // anh: mã ảnh đính kèm (asset id), nhiều ảnh cách nhau dấu phẩy
  bom:      ['loai','maTP','maNVL','slTP','slNVL','lanNgay','haoHut','maThayThe','tuNgay','denNgay','tyLe','ghiChu'],
  purchases:['ngayNhap','ngayMua','hoaDon','ncc','ma','sl','donGia','tt','kho','ghiChu','thueSuat','thueGTGT','ngayGoc','tachTu','mauSo','kyHieu','maNCC'],
  orders:   ['maLenh','ngayXuatNVL','ngaySX','maTP','loaiDM','slKH','dieuChinhTP','ghiChu','khoa','nguon','slDX','loaiLenh','thamChieu','kyDX','hkd','hkd2','giaGC'],
  gcp:      ['khau','ma','hkd','donGia','tuNgay','denNgay','apDung','ghiChu'],   // đơn giá gia công ngoài (HKD) theo khâu × mã hàng
  hkdtt:    ['ngay','hkd','khau','tuNgay','denNgay','soTien','ghiChu'],
  hkdbk:    ['ngay','hkd','khau','ma','sl','donGia','tt','ghiChu','ngayTra'],              // bảng kê mua HKD (nhập theo bảng kê HKD gửi)
          // tiền thực trả HKD gia công
  adjustments:['ngaySX','maTP','maVT','dieuChinh','lyDo','nguon','xt','ngayXT'],   /* xt = số phiếu Xuất thêm NVL, ngayXT = ngày đưa ra đề xuất (2 cột cuối, dữ liệu cũ đọc bình thường) */
  issues:   ['maPhieu','ngay','maVT','sl','lyDo','loai','kho'],
  sales:    ['ngay','ma','sl','donGia','doanhSo','ghiChu','hoaDon','khach','kho','kenh'],
  plan:     ['ngaySX','maTP','soMe','ghiChu'],
  subs:     ['maTP','maNVL','maThayThe','tuNgay','denNgay','tyLe','ghiChu','kieu'],
  caps:     ['maTP','tuNgay','denNgay','lanNgay','meThang','ghiChu'],
  cal:      ['ngay','loai','ghiChu'],
  gc:       ['soCT','ngayGui','ngayNhan','ncc','maGui','slGui','maNhan','slNhan','maDV','slDV','hoaDon','ghiChu'],
};
// Cột chi phí mặc định
const COSTCOLS0 = [{k:'c622',t:'622 Lương + BH công nhân sản xuất',g:'622'},{k:'c6271',t:'6271 NV phân xưởng',g:'627'},{k:'c6272',t:'6272 Vật liệu',g:'627'},{k:'c6273',t:'6273 CCDC',g:'627'},{k:'c6274',t:'6274 Khấu hao',g:'627'},{k:'dien',t:'6277 Điện',g:'627'},{k:'nuoc',t:'6277 Nước',g:'627'},{k:'c6277k',t:'6277 Khác',g:'627'},{k:'c6278',t:'6278 Khác',g:'627'}];
// Cột bỏ khỏi màn hình Chi phí 622/627 (vẫn hiện lại nếu tháng nào đã có số để không mất dữ liệu)
const COST_BO = new Set(['c6271','c6272','nuoc','c6277k','c6278']);
function costCols(){ const s=(typeof state!=='undefined' && state.settings && state.settings.costCols); const L=(Array.isArray(s)&&s.length) ? s : COSTCOLS0; const C=(typeof state!=='undefined' && state.costs) || {}; return L.filter(c=>!COST_BO.has(c.k) || Object.values(C).some(m=>num((m||{})[c.k]))); }
// Phân bổ từng cột chi phí cho các khâu nội bộ của Cty (K1 pha keo / đổ đế, K2 dập + may quai, K5 hoàn thiện, đóng gói) – % mỗi khâu; trong khâu chia theo số đôi (kg keo) của lệnh
// Phân bổ 622/627 (cách của Việt Phước): mỗi khoản chi phí chia 2 phần – ĐỔ ĐẾ (chia cho mọi lệnh mặt đế theo số đôi; dùng cho điện) và CTY TỰ LÀM (chia cho mọi lệnh do nhân viên Cty làm ở tất cả các khâu, theo số đôi – không đặt tỷ lệ sẵn giữa các khâu)
const KHAU_PB = [['DE','Khâu đổ đế – mọi lệnh mặt đế'],['NB','Khâu hoàn thiện – theo số đôi hoàn thiện']];
const PB_DEU = {DE:0, NB:100};
const pbHopLe = c => !!(c && c.pb) && KHAU_PB.some(([k])=>num(c.pb[k])>0);
function costPB0(c){ if (c.k==='dien') return {DE:70, NB:30}; return {...PB_DEU}; }
function costPB(c){ const o = pbHopLe(c) ? c.pb : costPB0(c); const t=KHAU_PB.reduce((a,[k])=>a+num(o[k]),0) || 1; const r={}; KHAU_PB.forEach(([k])=>r[k]=num(o[k])/t); return r; }
function costF(){ return costCols().map(c=>c.k); }
function costSum(c, g){ return costCols().filter(x=>x.g===g).reduce((s,x)=>s+num((c||{})[x.k]),0); }
const COSTF = COSTCOLS0.map(c=>c.k);
const ISSUE_TYPES = ['Chi phí sản xuất (627)','Bán hàng (641)'];
const issueType = v => { const t=String(v||'').trim(); if (ISSUE_TYPES.includes(t)) return t; return /641|thử|mẫu|bán hàng|khuyến mãi|tiếp thị|marketing/i.test(t) ? ISSUE_TYPES[1] : ISSUE_TYPES[0]; };
const is627 = r => issueType(r.loai)===ISSUE_TYPES[0];
const G_TT='NVL thay thế';   // một nhóm chung cho mọi mã thay thế; cột Ghi chú của mã ghi "Thay thế cho nhóm …"
const ttGocNhom = it => { if (!it || it.nhom!==G_TT) return ''; const m=/thay thế cho nhóm\s+(.+)$/i.exec(String(it.ghiChu||'').trim()); return m ? m[1].trim() : ''; };
const NBit = it => { if (!it) return ''; const g=ttGocNhom(it); return NB(g || it.nhom); };   // nhóm gốc để tính: mã thay thế tính theo nhóm nó thay cho
const G_BB641='Bao bì bán hàng (641)', G_DCK1='NVL: Dùng chung CĐ pha keo+sơn', G_DCK1_CU='Dùng chung SX: PB công đoạn 1';   // nhóm tự thêm (Việt Phước)
const KENH=['Online','Bán ngoài'];
const kenhOf = v => { const t=String(v||'').trim(); if (!t) return ''; if (/online|sàn|shopee|tiktok|lazada|tmđt|tmdt|web|zalo|facebook/i.test(t)) return KENH[0]; if (/ngoài|ngoai|truyền thống|offline|cửa hàng|sỉ|đại lý|trực tiếp/i.test(t)) return KENH[1]; return KENH.includes(t)?t:''; };
const KH_ONLINE = /shopee|tiktok/i;   // hóa đơn bán cho CÔNG TY TNHH SHOPEE, TIKTOK PTE. LTD = bán online (mỗi hóa đơn = 1 đơn hàng); khách khác = bán ngoài sàn
const kenhBan = r => { const k=kenhOf(r && r.kenh); if (k) return k; const kh=String((r&&r.khach)||'').trim(); return !kh ? '' : KH_ONLINE.test(kh) ? KENH[0] : KENH[1]; };   // khách khác Shopee / TikTok = bán ngoài sàn
const KYFIELD = {hkdtt:'ngay', hkdbk:'ngay', purchases:'ngayNhap', orders:'ngayXuatNVL', issues:'ngay', sales:'ngay', plan:'ngaySX', adjustments:'ngaySX', cal:'ngay', gc:'ngayNhan'};
// Phân bổ 622 / 627 theo 3 công đoạn Cắt – May – Đóng gói. Mỗi công đoạn chia cho các lệnh xuất NVL trong tháng theo một tiêu thức:
// QD = SL quy đổi bộ chuẩn (SL × hệ số), SL = số sản phẩm, 621 = chi phí NVL của lệnh. Mặc định = file Excel (theo SL quy đổi).
const TIEU_THUC = {QD:'Số lượng (đôi)', SL:'Số sản phẩm', '621':'Chi phí NVL (621)'};
const KH1_T='Khâu 1 – Keo pha, mặt đế', KH2_T='Khâu 2 – Quai', KH5_T='Khâu 5 – Hoàn thiện';
const ALLOC0 = {cds:[{ten:KH1_T,t622:0,t627:1,ts:'SL'},{ten:KH2_T,t622:1,t627:0,ts:'SL'},{ten:KH5_T,t622:1,t627:1,ts:'SL'}]}; // Việt Phước: 622 nhập riêng từng khâu nội bộ, chia theo số đôi lệnh của khâu đó; 627 chia cho lệnh khâu 5 // 622 / 627 của tháng chia 1 lần cho các lệnh SX trong tháng theo SL quy đổi (3 công đoạn Cắt – May – Đóng gói không tách riêng)
// Thông số đề xuất sản xuất theo NĂNG LỰC CÔNG NHÂN (lấy theo sheet Thong so của file Excel)
const PLANPRM0 = {nangSuat:40, hieuSuat:1, loMax:100, loMin:20, ddhMin:10, ddhMax:15, ddhQty:1000, ddhTruoc:1, sxLT:3, sxTruoc:1, sxPhu:7, huyDong:0.8, tyLeMay:'', mtMin:10, canDoi:0, huyDongM:{},
  gcMaGui:'', gcMaNhan:'', gcLT:3, gcHaoHut:0, gcQuyDoi:1};
// Ngưỡng tồn kho (số ngày còn dùng). Cảnh báo = ½ mốc rủi ro.
const NGUONG0 = [   /* Việt Phước – giày dép: số ngày tồn (tồn ÷ mức dùng / bán bình quân ngày). Cảnh báo = ½ mốc rủi ro */
  {key:'TP: Dép hoàn thiện',max:360,min:3,ghiChu:'Cảnh báo khi tồn trên 6 tháng; dưới 3 ngày bán dễ hết hàng trên sàn'},
  {key:'TP: Giày hoàn thiện',max:360,min:3,ghiChu:'Cảnh báo khi tồn trên 6 tháng'},
  {key:'TP: Đế hoàn thiện',max:360,min:0,ghiChu:'Cảnh báo khi tồn trên 6 tháng'},
  {key:'BTP: Mặt đế',max:360,min:0,ghiChu:'Cảnh báo khi tồn trên 6 tháng'},
  {key:'BTP: Quai',max:360,min:0,ghiChu:'Cảnh báo khi tồn trên 6 tháng'},
  {key:'BTP: Dép đã dán',max:360,min:0,ghiChu:'Cảnh báo khi tồn trên 6 tháng'},
  {key:'BTP: Dép đã may',max:360,min:0,ghiChu:'Cảnh báo khi tồn trên 6 tháng'},
  {key:'BTP: Keo pha',max:1,min:0,ghiChu:'Keo pha ngày nào đổ đế xong ngày đó – không được còn tồn qua ngày'},
  {key:'NVL: Keo PU',max:180,min:7,ghiChu:'Cảnh báo khi tồn trên 3 tháng; dưới 7 ngày dùng là sắp hết – hết là dừng đổ đế'},
  {key:'NVL: Keo Zin',max:180,min:7,ghiChu:'Bột nhựa PVC – cảnh báo khi tồn trên 3 tháng; dưới 7 ngày dùng là sắp hết – hết là dừng đổ đế'},
  {key:'NVL: Keo phế',max:180,min:7,ghiChu:'Cảnh báo khi tồn trên 3 tháng; dưới 7 ngày dùng là sắp hết – hết là dừng đổ đế'},
  {key:'NVL: Keo PVC',max:180,min:7,ghiChu:'Cảnh báo khi tồn trên 3 tháng; dưới 7 ngày dùng là sắp hết – hết là dừng đổ đế'},
  {key:'NVL: Keo TPR',max:180,min:7,ghiChu:'Cảnh báo khi tồn trên 3 tháng; dưới 7 ngày dùng là sắp hết – hết là dừng đổ đế'},
  {key:'NVL: Mực',max:180,min:7,ghiChu:'Cảnh báo khi tồn trên 3 tháng; dưới 7 ngày dùng là sắp hết'},
  {key:'NVL: Dán đế',max:180,min:7,ghiChu:'Cảnh báo khi tồn trên 3 tháng; dưới 7 ngày dùng là sắp hết – hết là dừng khâu dán'},
  {key:'NVL: Vải',max:180,min:15,ghiChu:'Cảnh báo khi tồn trên 3 tháng; dưới 15 ngày dùng là sắp hết – vải đặt mua lâu hơn'},
  {key:'NVL',max:180,min:0,ghiChu:'Các nguyên vật liệu khác – cảnh báo khi tồn trên 3 tháng'},
  {key:'Bao bì',max:180,min:7,ghiChu:'Cảnh báo khi tồn trên 3 tháng; dưới 7 ngày dễ thiếu khi đơn tăng'}];
// Ngưỡng chỉ tiêu đánh giá theo tháng (sheet Thong so – NGƯỠNG CẢNH BÁO)
const KPING0 = {chua622:[1,1], chuaDien:[1,1], chuaCN:[1,2], nkBan:[1.5,3], amBan:[1,1], tonDDH:[1,200], ngayTonSX:[90,180], ngayTonTP:[60,120], btpTon:[2,4], csThap:[0.6,0.4], csVuot:[1,1.2], ncThap:[3000,1500], ncCao:[20000,30000], dienThap:[800,400], dienCao:[3000,5000], chuaPB:[1,10000000], nvlThieu:[0.02,0.1], btpThieu:[1,500], thangTonNVL:[6,12], muaLech:[1,3], gcDT:[0.2,0.3], hkdLech:[1,3], gvThap:[0.5,0.35], gvCao:[0.9,1], duoiGV:[1,5], banLech:[1,5], tt622:[0.05,0.02], doDang:[0.5,1], gtLech:[1,5], gt0:[1,20], amCuoi:[1,1], xuatAm:[1,10], gtLechTL:[0.2,0.2]};
function kpiNg(){ const s=state.settings.kpiNg||{}; const o={}; for (const k in KPING0) o[k] = Array.isArray(s[k]) && s[k].length===2 ? s[k].map(v=>v===null||v===''?NaN:num(v)) : KPING0[k]; return o; } // ô trống = đã xóa ngưỡng → không cảnh báo
function allocCfg(){ return ALLOC0; }
function planPrm(){ const p=Object.assign({}, PLANPRM0, state.settings.planPrm||{}); p.huyDongM=p.huyDongM||{}; return p; }
function nguongList(){ const n=state.settings.nguong; return Array.isArray(n)&&n.length ? n : NGUONG0; }

// Sheet gộp GiaoDich: một dòng = một chứng từ, cột Loại quyết định loại dữ liệu
const GD_COLS = ['Loại (MUA/BAN)','Ngày','Hóa đơn','Nhà cung cấp / Khách hàng','Mã hàng','Số lượng','Đơn giá','Thành tiền / Doanh số','Ghi chú','Thuế suất GTGT (dòng MUA)','Tiền thuế GTGT (dòng MUA)','Kênh bán (dòng BAN: Online / Bán ngoài)'];
const GD_TYPES = {MUA:'purchases', BAN:'sales'};
function splitGiaoDich(aoa){
  const out = {}; const push=(ent,row)=>{ (out[ent]=out[ent]||[]).push(row); };
  aoa.forEach((r,i)=>{ if (i===0 && String(r[0]||'').toLowerCase().startsWith('lo')) return; const loai=String(r[0]||'').trim().toUpperCase(); const ent=GD_TYPES[loai]; if(!ent) return;
    const [ ,ngay,ct,ncc,ma,sl,dg,tt,gc,ts,tg,kn] = r;
    if (ent==='purchases') push(ent,[ngay,ngay,ct,ncc,ma,sl,dg,tt,'',gc,ts==null?'':ts,tg==null?'':tg]);
    else if (ent==='sales') push(ent,[ngay,ct,ncc,ma,sl,dg,tt,'',gc,kn==null?'':kn]);
  });
  return out;
}
// Mẫu tải dữ liệu (tên sheet + tiêu đề cột)
const TEMPLATE = {
  DanhMuc:     {ent:'items', cols:[['ma','Mã'],['ten','Tên hàng'],['nhom','Nhóm hàng (Thành phẩm hoàn thiện / BTP: Dép đã may / BTP: Quai / TP: Đế hoàn thiện / BTP: Mặt đế / BTP: Keo pha / NVL: Vải / NVL: Keo … / Phụ liệu)'],['dvt','ĐVT chính'],['kho','Kho'],['lo','Lô cắt riêng – chỉ hàng SX (trống = lô cắt chuẩn 100)'],['tonAT','Tồn an toàn (SP)'],['tyTrong','Tỷ trọng may tồn kho riêng (trống = theo bán)'],['ghiChu','Ghi chú (mã thay thế: Thay thế cho nhóm …)']]},
  TonDau:      {ent:'opening', cols:[['ky','Kỳ (mm/yyyy)'],['ma','Mã hàng'],['sl','Tồn đầu kỳ - Số lượng'],['tt','Tồn đầu kỳ - Giá trị']]},
  DinhMuc:     {ent:'bom', cols:[['loai','Loại ĐM'],['maTP','Mã TP'],['maNVL','Mã NVL'],['slTP','SL TP/lần'],['slNVL','SL NVL/lần'],['lanNgay','Lần/ngày'],['haoHut','Hao hụt % (gõ 2% hoặc 0.02)'],['tuNgay','Hiệu lực từ (trống = từ đầu)'],['denNgay','Hiệu lực đến (trống = vô thời hạn)'],['ghiChu','Ghi chú']]},
  NVLThayThe:  {ent:'subs', cols:[['maTP','Mã TP (trống = mọi TP)'],['maNVL','Mã NVL gốc'],['maThayThe','Mã NVL thay thế'],['tuNgay','Từ ngày'],['denNgay','Đến ngày (trống = vô thời hạn)'],['tyLe','Tỷ lệ thay thế (0.3 = 30%, trống = 100%)'],['ghiChu','Ghi chú'],['kieu','Cách thay (Theo thời kỳ / Khi NVL gốc thiếu tồn)']]},
  MuaHang:     {ent:'purchases', cols:[['ngayNhap','Ngày nhập kho'],['ngayMua','Ngày hóa đơn'],['hoaDon','Số hóa đơn'],['ncc','Nhà cung cấp'],['ma','Mã hàng'],['sl','Số lượng'],['donGia','Đơn giá'],['tt','Thành tiền (chưa thuế)'],['kho','Kho'],['ghiChu','Ghi chú'],['thueSuat','Thuế suất GTGT (8% / 10%…)'],['thueGTGT','Tiền thuế GTGT (trống = thành tiền × thuế suất)'],['mauSo','Mẫu số HĐ'],['kyHieu','Ký hiệu HĐ'],['maNCC','Mã NCC']]},
  LenhSX:      {ent:'orders', cols:[['khoa','Khóa đề xuất (MÃ#yyyymmdd@SL~loại – nếu có thì bỏ trống các cột sau)'],['ngayXuatNVL','Ngày xuất NVL – bắt đầu may (trống = tự tính)'],['ngaySX','Ngày nhập kho TP'],['maTP','Mã thành phẩm'],['slKH','Số lượng'],['dieuChinhTP','Điều chỉnh (+/- SP)'],['loaiLenh','Loại lệnh (DDH / SX / MT / Tay)'],['ghiChu','Ghi chú'],['hkd','HKD thực hiện (đổ đế / dán / gia công giày)'],['hkd2','HKD may đế (khâu 4)']]},
  CanDoiNVL:   {ent:'adjustments', cols:[['ngaySX','Ngày nhập kho TP của lệnh'],['maTP','Mã thành phẩm'],['maVT','Mã VT/HH'],['dieuChinh','SL cân đối (+/-)'],['lyDo','Lý do']]},
  XuatChung:   {ent:'issues', cols:[['maPhieu','Số chứng từ (trống = tự sinh)'],['ngay','Ngày xuất'],['maVT','Mã VT'],['sl','Số lượng'],['lyDo','Lý do'],['loai','Loại xuất (627 / 641)'],['kho','Kho (trống = theo Danh mục hàng)']]},
  BanHang:     {ent:'sales', cols:[['ngay','Ngày hóa đơn'],['hoaDon','Số hóa đơn'],['khach','Tên khách hàng'],['ma','Mã hàng'],['sl','Số lượng bán'],['donGia','Đơn giá'],['doanhSo','Doanh số (trống = SL × đơn giá)'],['kho','Kho (trống = theo Danh mục hàng)'],['ghiChu','Ghi chú'],['kenh','Kênh bán (Online / Bán ngoài)']]},
  DonGiaGC:    {ent:'gcp', cols:[['khau','Khâu gia công (Đổ đế mặt trên / Đổ đế mặt dưới / Sơn đế / Dán đế + quai / May đế / Gia công giày trọn công đoạn)'],['ma','Mã hàng làm ra (mặt đế / đế / dép đã may BTP_)'],['hkd','HKD mặc định (trống = phân theo lệnh)'],['donGia','Đơn giá (đ/đôi)'],['tuNgay','Từ ngày (trống = từ đầu)'],['denNgay','Đến ngày (trống = đang áp dụng)'],['ghiChu','Ghi chú']]},
  BangKeMuaHKD:{ent:'hkdbk', cols:[['ngay','Ngày'],['hkd','Hộ kinh doanh'],['khau','Công đoạn (Đổ đế mặt trên / Đổ đế mặt dưới / Sơn đế / Dán đế + quai / May đế / Gia công giày trọn công đoạn)'],['ma','Mã hàng'],['sl','Số lượng'],['donGia','Đơn giá (đ) – trống = lấy theo Đơn giá gia công'],['tt','Thành tiền (đ) – trống = SL × đơn giá'],['ghiChu','Ghi chú']]},
  ThanhToanHKD:{ent:'hkdtt', cols:[['ngay','Ngày chi'],['hkd','Hộ kinh doanh'],['khau','Khâu / nội dung'],['tuNgay','Gia công từ ngày'],['denNgay','Gia công đến ngày'],['soTien','Số tiền thực trả'],['ghiChu','Ghi chú']]},
  LichNghi:    {ent:'cal', cols:[['ngay','Ngày'],['loai','Loại (Nghỉ lễ / công ty · Nghỉ chờ việc · Tăng ca / làm Chủ nhật)'],['ghiChu','Lý do / ghi chú']]},
  ChiPhi:      {ent:'costs', get cols(){ return [['ky','Kỳ (mm/yyyy)'], ['soCN','Số CN trực tiếp SX'], ...costCols().map(c=>[c.k,c.t])]; }},
};
// Dòng ví dụ cho từng sheet mẫu (người dùng xóa đi rồi dán dữ liệu thật)
const SAMPLES = {
  DanhMuc:[['TP_DK','Dép Kẹp','Thành phẩm hoàn thiện','Đôi','155-TP','','','',''],['VD_270','Vải giả da 270, khổ 1m4','NVL: Vải','MTR','152','','','',''],['GD_PVC_6554','Giả da PVC (0.65 × 54)','NVL thay thế','m','152','','','','Thay thế cho nhóm NVL: Vải']],
  TonDau:[['01/2026','VD_270',1200,54000000]],
  DinhMuc:[['DM','QU_DK','VD_270',1,0.2,'',0,'','','']],
  NVLThayThe:[['','VD_270','VD_GS01','2026-08-01','',1,'Hết vải 270']],
  MuaHang:[['2026-02-28','2026-02-28','00000003','Công ty A','VD_270',500,45000,22500000,'152','','8%','']],
  BanHang:[['2026-01-07','','','TP_DK',100,75000,'','155-TP']],
  GiaoDich:[['MUA','2026-02-28','00000003','Công ty A','VD_270',500,45000,22500000,'','8%',''],['BAN','2026-01-07','','','TP_DK',100,75000,'','']],
  LenhSX:[['','2026-01-20','2026-01-20','TP_DK',100,'','SX','','','']],
  CanDoiNVL:[['2026-03-27','QU_DK','VD_270',-1.5,'Tiêu hao thực tế thấp hơn định mức']],
  XuatChung:[['','2026-01-31','BKT',2,'Băng keo đóng hàng tháng 1','Bán hàng (641)']],
  LichNghi:[['2026-01-01','Nghỉ lễ / công ty','Tết Dương lịch']],
  DonGiaGC:[['Dán đế + quai','BTP_DK','',7000,'','','Áp dụng','']],
  BangKeMuaHKD:[['2026-08-07','HKD Đinh Minh Hiền','Đổ đế mặt trên','DP01',1000,2000,2000000,'']],
  ThanhToanHKD:[['2026-08-08','HKD Đinh Minh Hiền','Đổ đế + sơn đế','2026-08-03','2026-08-07',12664000,'']],
  ChiPhi:[['01/2026',0,20000000,35000000,0,0,0,0,2500000,300000,0,0]],
};
const SAMPLE_NOTE = 'Dòng 2 là ví dụ – xóa đi rồi dán dữ liệu của bạn từ dòng 2. Chỉ điền các cột có trong mẫu; tên hàng, ĐVT, giá vốn… phần mềm tự dò. Mã hàng phải có trong Danh mục.';
function sampleSheet(name, cols){ const aoa=[cols, ...(SAMPLES[name]||[]).map(r=>cols.map((_,i)=>r[i]??''))]; const ws=XW.aoa_to_sheet(aoa); const n=(SAMPLES[name]||[]).length; XW.sheet_add_aoa(ws, [[SAMPLE_NOTE]], {origin:{r:n+2, c:0}}); ws['!cols']=cols.map(c=>({wch:Math.max(12,Math.min(34,c.length+2))})); return ws; }
const DATEF = new Set(['ngayNhap','ngayMua','ngayXuatNVL','ngaySX','ngay','tuNgay','denNgay','ngayGui','ngayNhan']);
const NUMF = new Set(['thueGTGT','slDX','meThang','soMe','slTP','slNVL','lanNgay','haoHut','tyLe','sl','donGia','tt','slKH','dieuChinhTP','dieuChinh','doanhSo','slGui','slNhan','slDV','soCN','soTien',...COSTF]);

/* Màn hình Hướng dẫn */
'use strict';
const KPI_Y = {nkBan:'Nhập kho vượt xa bán → tồn thành phẩm tăng. Bình thường khi làm hàng trước mùa bán hoặc HKD giao giày theo đợt, nhưng cần theo dõi số ngày tồn.', amBan:'Phải = 0. Có: mã thiếu danh mục / định mức, lệnh hoàn thiện nhập kho sau ngày bán, hoặc khoản trả HKD ghi muộn hơn ngày giao hàng – xem Bán hàng cột Trạng thái dữ liệu.', ngayTonTP:'Dép, giày tồn chậm luân chuyển → giảm số ngày tồn mục tiêu ở Đề xuất sản xuất, hoặc giảm số lượng giao cho HKD.', btpTon:'Mặt đế, quai, dép đã dán / đã may nằm chờ quá nhiều so với hàng bán ra: HKD nhận hàng nhưng chưa giao, đổ đế vượt nhu cầu, hoặc khoản trả HKD ghi sớm hơn thực tế.', ncThap:'Lương quá thấp so với sản lượng → thiếu chi phí 622 hoặc sản lượng nhập kho quá cao so với số công nhân.', ncCao:'Lương cao so với sản lượng → giá thành cao, dễ bán dưới giá vốn. Xem lại lương đưa vào 622 (phần quản lý, bán hàng để ở 642 / 641).', dienThap:'Sản lượng mặt đế đổ trong tháng cao hơn mức tiền điện cho phép – máy đổ đế chạy điện nên sản lượng phải tương ứng tiền điện. Kiểm tra lệnh đổ đế hoặc hóa đơn điện còn thiếu.', dienCao:'Tiền điện nhiều mà đổ đế ít – kiểm tra lệnh đổ đế còn thiếu, hoặc điện dùng cho việc khác cần tách ra.', chuaPB:'Tháng có 622 / 627 nhưng không có lệnh nhận phân bổ (không có đôi hoàn thiện hoặc không có lệnh đổ đế).', nvlThieu:'NVL có hóa đơn không đủ cho sản lượng theo định mức → giá thành thiếu NVL. Bổ sung hóa đơn mua / tồn đầu, khai vật tư thay thế hoặc chỉnh định mức.', thangTonNVL:'Tồn NVL quá lớn so với mức dùng → rủi ro tồn kho ảo hoặc mua vượt nhu cầu; keo PU, mực, keo dán có hạn dùng.', muaLech:'Đơn giá mua lệch giá so sánh – xem Mua hàng cột Tỷ lệ chênh lệch.', gcDT:'Phí gia công chiếm tỷ trọng lớn trong doanh thu → kiểm tra đơn giá gia công, số lượng trả HKD, bảng kê mua không hóa đơn (mẫu 01/TNDN) và chứng từ thanh toán.', hkdLech:'Khoản trả HKD không khớp tiền với lệnh gia công đã lập – vào Đề xuất sản xuất → tab Khoản trả HKD, tick "Chỉ hiện khoản trả bị lệch" để chỉnh.', gvThap:'Lãi gộp cao bất thường – giá thành đang thiếu chi phí (chưa nhập 622 / 627, thiếu hóa đơn NVL, thiếu tồn đầu).', gvCao:'Lãi gộp quá mỏng hoặc lỗ gộp – rủi ro bị loại chi phí khi quyết toán. Kiểm tra giá bán, định mức, phân bổ 622 / 627.', duoiGV:'Xem Bán hàng – cột Tỷ lệ chênh lệch đỏ. Thường gặp ở đế bán và dép giá thấp khi phân bổ lương đều theo đôi.', banLech:'Giá bán lệch giá phổ biến trong tháng – kiểm tra hóa đơn, chương trình giảm giá trên sàn.', gt0:'Lệnh không có đồng chi phí nào: vật tư theo định mức chưa có hóa đơn mua / tồn đầu, hoặc đã bị cân đối giảm hết. Bổ sung hóa đơn, tồn đầu hoặc vật tư thay thế.', tt622:'Thấp / bằng 0 → chưa ghi nhận lương công nhân trực tiếp ở Chi phí 622/627. Việt Phước thuê HKD gia công nhiều nên tỷ trọng này thấp hơn doanh nghiệp tự làm.', gtLech:'Giá thành đơn vị tháng biến động mạnh so với bình quân năm – xem Giá thành theo sản phẩm.', amCuoi:'Xem Rủi ro tồn kho cần xử lý. Tháng chưa kết thúc chưa cân đối NVL nên có thể còn âm.', xuatAm:'NVL dùng trước ngày nhập kho – chuyển ngày nhập kho của hóa đơn hoặc chạy lại toàn bộ.', chua622:'Nhập lương công nhân trực tiếp của tháng ở Chi phí 622/627.', chuaDien:'Nhập tiền điện của tháng ở Chi phí 622/627 – điện phân bổ 70% cho khâu đổ đế.', tonDDH:'', ngayTonSX:'', csThap:'', csVuot:'', btpThieu:'', doDang:''};
function vHuongDan(m){
  m.innerHTML = head('Hướng dẫn sử dụng – Việt Phước') + `
  <div class="box" id="hdMoi"><h3>Cập nhật mới</h3><b class="small">28/12/2026</b><ul class="small" style="margin:4px 0 10px 18px;line-height:1.8">
   <li><b>Định mức theo ngày có hóa đơn</b>: khi Chạy lại toàn bộ, NVL chưa có tồn đầu năm chỉ tính định mức từ ngày nhập kho đầu tiên theo hóa đơn (hoặc của mã thay thế). Thêm hóa đơn sớm hơn rồi chạy lại thì ngày tự dời; ngày bạn tự nhập ở cột Hiệu lực từ được giữ nguyên. NVL chính (vải, hạt nhựa…) không áp để lệnh không thiếu hẳn NVL chính.</li>
   <li><b>Cân đối NVL</b>: sửa lỗi trừ trùng khi 2 HKD cùng làm một mã trong một ngày; lượng xuất của lệnh không còn bị âm.</li>
   <li><b>Mặt đế có 3 loại</b>: đế nguyên khối (DZ013, DZ040, DZ051 – dùng một mình), mặt đế trên, mặt đế dưới.</li>
   <li><b>Mực sơn</b>: mặt trên có sơn 0,05 kg/đôi, đế nguyên khối 0,075 kg/đôi, mặt dưới không sơn. Mực PVC áp dụng từ ngày có hóa đơn đầu tiên (28/07/2026).</li>
   <li><b>Đế 022</b> = DPU017 + DD022 (DNLQN, DNLQD, DKMLV, DNVP01). <b>Sapo mọi</b> dùng đế như các mã giày, gia công 48.000 đ.</li>
   <li><b>Bán đế</b>: xuất theo đúng mã từng mặt (DP…, DPU…, DD…, DZ…). Khách mua cả bộ thì hóa đơn ghi 2 dòng. D0TPR và TP_DTN_SQT ngừng bán, phần mềm không lập lệnh làm thêm.</li></ul><b class="small">26/12/2026</b><ul class="small" style="margin:4px 0 0 18px;line-height:1.8">
   <li><b>Định mức đế</b>: D03, D05, D013 chỉ có mặt trên (DP03, DP05, DZ013); D050 chỉ có mặt dưới (DD050); dép VP-12 đến VP-17 dùng DP03 + DD030. Mã DPU013 đổi thành DZ013.</li>
   <li><b>Định mức</b>: thêm cột <b>Tỷ trọng NVL</b>; NVL trong từng thành phẩm xếp tỷ trọng giảm dần.</li>
   <li><b>Nhập – Xuất – Tồn</b>: tồn cuối bằng 0 do đã cân đối NVL trong tháng thì hiện <b>"Hết hàng: (Đang bị CĐNVL)"</b>, rủi ro cao. Nút <b>Kiểm tra đề xuất</b> cho biết NVL nào còn nhiều, vì sao chưa làm thêm và thành phẩm muốn làm thêm thì vướng gì (mục 4).</li>
   <li><b>Xuất dùng chung</b>: thêm tab <b>Xuất thêm NVL vào lệnh SX</b> (mục 6).</li>
   <li><b>File tải kế toán, Hóa đơn chuyển ngày nhập kho</b>: xuất trọn hóa đơn, số chứng từ không quá 20 ký tự, có dòng nhắc khi số chứng từ trùng, quá dài hoặc hóa đơn thiếu thuế suất, thêm ô tìm số hóa đơn (mục 9).</li>
   <li><b>Mua hàng</b>: cột Mua hàng chưa HĐ nhận hóa đơn theo Số HĐ + Nhà cung cấp + Ngày HĐ; hóa đơn có dòng chuyển ngày thì hiện số HĐ ở mọi dòng, dòng chuyển ngày có thêm "x -".</li>
   <li><b>Tách hóa đơn</b> (chuyển ngày nhập kho tự động và nút ✂ Tách): thành tiền dòng tách = số lượng tách × <b>đơn giá hóa đơn</b>, dòng gốc nhận phần còn lại; tổng tiền và thuế của hóa đơn không đổi. Các dòng đã tách trước đó giữ nguyên.</li>
   <li><b>Cách nhập số</b>: dấu phẩy là phần lẻ, dấu chấm là phần nghìn. 0,125 là không phẩy một hai lăm; 950,125 là 950 phẩy 125; 1.234 là một nghìn hai trăm ba mươi bốn. Khi dán số kiểu 1,234 mà không rõ là loại nào, phần mềm hỏi lại.</li>
   <li><b>File Excel</b> tải từ phần mềm dùng chung một mẫu: tiêu đề nền xanh, dòng tổng in đậm, số và tỷ lệ là số thật để tính tiếp.</li></ul></div>

  <div class="box"><h3>Tóm tắt – trình tự làm mỗi kỳ</h3><ol style="margin:6px 0 0 18px;line-height:1.75">
   <li>Nhập phát sinh: <b>Mua hàng & Bán hàng</b>, <b>Thanh toán HKD gia công</b>, <b>Chi phí 622/627</b>, <b>Xuất dùng chung</b>.</li>
   <li><b>Bước 1</b> – Đề xuất sản xuất → <b>⟲ Tính lại – chốt theo khoản trả HKD</b>; chỉnh các khoản trả còn lệch cho tới khi khớp công nợ HKD.</li>
   <li><b>Bước 2</b> – <b>▶ Tính giá thành</b>.</li>
   <li>Nếu cần thêm lệnh Cty tự làm: nhập ở <b>Lệnh sản xuất</b>, rồi bấm lại <b>▶ Tính giá thành</b> (không bấm lại bước 1).</li>
   <li><b>① Chuyển ngày nhập kho</b> rồi <b>② Cân đối NVL</b> cho các NVL còn âm.</li>
   <li>Bảng kê mua HKD → <b>⟲ Lập bảng kê</b>; in Mẫu 02/TNDN, Chứng từ thu mua, Sổ S1a-HKD.</li>
   <li>Xem <b>Cảnh báo & kiểm tra</b>, <b>Giá thành</b>, <b>Nhập – Xuất – Tồn</b>; xuất <b>File tải dữ liệu kế toán</b>; <b>khóa tháng</b> và <b>sao lưu</b>.</li></ol></div>

  <div class="box"><h3>1. Thiết lập ban đầu (làm một lần, bổ sung khi có mã mới)</h3><ol style="margin:6px 0 0 18px;line-height:1.75">
   <li><b>Danh mục hàng</b>: mỗi mã bắt buộc có Mã, Tên, <b>Nhóm hàng</b>, ĐVT, Kho. Kho tự điền theo nhóm:
     <b>152</b> NVL mua vào · <b>152-CB</b> NVL đã cắt chuẩn bị (pho, foam, màng) · <b>153-BH</b> bao bì bán hàng · <b>155-KEO</b> keo pha · <b>155-MD</b> mặt đế · <b>155-QU</b> quai · <b>155-DAN</b> dép đã dán · <b>155-BTP</b> dép đã may · <b>155-DE</b> đế bán · <b>155-TP</b> thành phẩm.</li>
   <li><b>Số dư NXT đầu kỳ</b>: số lượng và giá trị tồn từng mã tại ngày bắt đầu. Thiếu số dư thì NVL và thành phẩm dễ bị âm ở các tháng đầu.</li>
   <li><b>Định mức</b>: mỗi mã tự sản xuất dùng những mã nào, bao nhiêu cho 1 đôi (keo pha tính theo mẻ). Dép đi qua: mặt đế trên + mặt đế dưới → <b>dán</b> (thêm 1 đôi quai, keo) → <b>may đế</b> → <b>hoàn thiện</b> (túi, tem, pho, màng đỡ quai 2 cái/đôi…). Cột <b>Tỷ trọng NVL</b> = lượng × đơn giá mua bình quân năm của NVL, chia cho tổng NVL của mã đó. Đế bán chỉ gồm mặt trên + mặt dưới, không có khâu dán. Mặt đế, đế bán, thành phẩm có biểu mẫu riêng hiện định mức kèm đơn giá gia công.</li>
   <li><b>Đơn giá gia công (HKD)</b>: tiền công 1 đôi theo khâu, theo mã làm ra, theo hộ. Mã không có đơn giá ở một khâu thì khâu đó là Cty tự làm. Thêm hộ mới bằng nút <b>＋ Thêm HKD</b>, sau đó nhập đơn giá và khoản trả cho hộ đó.</li>
   <li><b>NVL thay thế</b>: khai mã thay thế kiểu "Khi NVL gốc thiếu tồn" và tỷ lệ quy đổi; phần mềm tự dùng mã thay thế khi mã gốc hết.</li>
   <li><b>Thiết lập & sao lưu</b>: thông tin đơn vị, nhóm hàng, khoản chi phí 622/627, <b>Tham số đề xuất sản xuất</b> (số mã bán chạy, số ngày tồn, lô dập quai…), tài khoản cho file kế toán.</li></ol></div>

  <div class="box"><h3>2. Nhập phát sinh hằng tháng</h3><ol style="margin:6px 0 0 18px;line-height:1.75">
   <li><b>Mua hàng</b>: theo hóa đơn, có ngày hóa đơn và ngày nhập kho. <b>Bán hàng</b>: theo ngày, mã, số lượng, đơn giá; hàng bán trả lại nhập số dương ở phần trả lại, phần mềm tính nhập lại kho.</li>
   <li><b>Thanh toán HKD gia công</b>: mỗi khoản thực trả ghi hộ, khâu, số tiền và <b>gia công từ ngày – đến ngày</b>. Đây là căn cứ để phần mềm chia lệnh cho HKD. Khoản ứng trước không nhập vào đây.</li>
   <li><b>Chi phí 622/627</b>: số tiền từng tháng theo từng khoản (lương, CCDC, khấu hao, điện…). Không nhập tiền gia công đã có hóa đơn riêng (ví dụ sơn đế Vĩnh Thuận) vào 627 để khỏi tính hai lần.</li>
   <li><b>Xuất dùng chung</b>: phiếu xuất không theo lệnh. <b>Bao bì bán hàng</b> (băng keo, túi, hộp carton) lập phiếu theo thực tế từng ngày → 641. <b>NVL dùng chung cho sản xuất</b> → 627. NVL xuất thêm cho lệnh sản xuất thì dùng tab <b>Xuất thêm NVL vào lệnh SX</b> (mục 6).</li></ol></div>

  <div class="box"><h3>3. Bước 1 – chốt lệnh theo khoản trả HKD</h3>
  <div class="small" style="margin-bottom:6px"><b>Nguyên tắc:</b> mỗi khoản trả HKD ứng với một kỳ gia công. Phần mềm đề xuất lệnh từng ngày <b>trong đúng kỳ đó</b>, tổng số đôi × đơn giá = đúng tiền thực trả, đủ hàng cho các khâu sau và không để tồn kho âm theo ngày.</div>
  <b style="display:block;margin-top:10px">Cách phần mềm đề xuất</b><ul style="margin:6px 0 0 18px;line-height:1.75">
   <li><b>Chọn mã</b>: theo nhu cầu của khâu sau và nhu cầu bán, đã trừ tồn tại ngày bắt đầu kỳ. Tiền còn dư sau khi đủ nhu cầu thì làm thêm các mã <b>bán chạy</b>.</li>
   <li><b>Rải theo ngày</b>: hộ làm mỗi ngày gần như nhau – tổng số đôi của khoản trả chia đều cho các ngày làm việc trong kỳ. Mã khâu sau cần sớm được xếp trước; không cắt lô lẻ dưới 20 đôi.</li>
   <li><b>Lệnh khâu trước</b> (keo pha, mặt đế, quai, đế bán) tự sinh theo lượng khâu sau cần.</li>
   <li><b>Sơn đế Cty Vĩnh Thuận</b> (tháng 4–7/2026): số đôi theo bảng công nợ, 7.500 đ/đôi tính vào lệnh đế; đế Cty tự đổ, không xuất mực sơn; không thuộc bảng kê mua HKD vì có hóa đơn GTGT.</li>
   <li><b>Ba loại lệnh</b>: <b>LH</b> lệnh HKD theo khoản trả · <b>LK</b> lệnh Cty tự làm tự sinh · <b>LT</b> lệnh hoàn thiện theo nhu cầu bán (bước 2).</li></ul>
  <b style="display:block;margin-top:10px">Hai tab của Đề xuất sản xuất</b><ul style="margin:6px 0 0 18px;line-height:1.75">
   <li><b>① Khoản trả HKD</b>: mỗi dòng là một khoản trả, so tiền thực trả với tiền công theo lệnh. Ô "Chỉ hiện khoản trả bị lệch" để lọc.</li>
   <li><b>② Lệnh theo hộ</b>: tổng hợp số lệnh, số đôi, tiền theo khâu và hộ; bấm một dòng để xem các lệnh của hộ đó.</li></ul>
  <b style="display:block;margin-top:10px">Hộp điều chỉnh khoản trả (bấm vào dòng khoản trả)</b><ul style="margin:6px 0 0 18px;line-height:1.75">
   <li>Hiện từng ngày: mã, số lệnh, số đôi, đơn giá, thành tiền. Sửa, xóa hoặc <b>+ Thêm dòng</b>; phần chênh với tiền thực trả hiện ngay.</li>
   <li><b>Đơn giá thực trả</b> sửa được trên từng dòng (ví dụ bị trừ tiền hàng hư); giá thành tính theo đơn giá này.</li>
   <li>Lệch do số lẻ: dùng <b>Áp dụng gợi ý</b> hoặc <b>Tách 1 đôi với đơn giá lẻ</b>.</li>
   <li>Chỉnh theo thứ tự <b>may đế và giày → dán đế → đổ đế</b>, vì khâu sau quyết định nhu cầu khâu trước.</li>
   <li>Bấm Lưu khi có thay đổi thì khoản đó được đánh dấu "Đã điều chỉnh tay" và giữ nguyên qua các lần tính lại; <b>Bỏ điều chỉnh</b> để phần mềm tự chia lại.</li></ul></div>

  <div class="box"><h3>4. Bước 2 – ▶ Tính giá thành</h3><ul style="margin:6px 0 0 18px;line-height:1.75">
   <li><b>Khâu hoàn thiện</b> làm theo nhu cầu bán, không theo khoản trả. Hàng HKD đã giao: mã bán chạy (mặc định 15 mã) giữ tồn đủ bán 30 ngày, mã khác 10 ngày, không vượt quá bán thành phẩm đang có.</li>
   <li><b>Trước khi có HKD</b> (trước kỳ gia công sớm nhất của từng khâu): Cty tự làm, lệnh nội bộ không tính công HKD.</li>
   <li><b>HKD giao không đủ bán</b>: Cty tự làm thêm <b>vừa đủ bù phần thiếu</b>, không làm để tồn. Công nợ HKD luôn bằng đúng các khoản trả.</li>
   <li>Sau khi tính, phần mềm lập Nhập – Xuất – Tồn, giá thành từng lệnh và danh sách NVL còn âm.</li></ul>
  <b style="display:block;margin-top:10px">Tự thêm lệnh sản xuất</b><ul style="margin:6px 0 0 18px;line-height:1.75">
   <li>Nhập ở <b>Lệnh sản xuất</b> <b>sau khi</b> xong bước 1, rồi bấm lại ▶ Tính giá thành. Bước 2 giữ lệnh nhập tay.</li>
   <li><b>Bấm lại bước 1 sẽ xóa lệnh nhập tay</b> trong khoảng ngày đã chọn (tháng chưa khóa). Muốn đổi số lượng của hộ thì dùng hộp điều chỉnh khoản trả.</li>
   <li>Lệnh Cty tự làm để trống cột "HKD thực hiện". Nếu chọn hộ có đơn giá, lệnh sẽ tính tiền gia công và công nợ hộ đó không còn khớp khoản trả.</li></ul>
  <b style="display:block;margin-top:10px">Kiểm tra đề xuất (nút ở Nhập – Xuất – Tồn, chỉ xem, không đổi số liệu)</b><ul style="margin:6px 0 0 18px;line-height:1.75">
   <li><b>NVL còn nhiều, vì sao chưa sản xuất thêm</b>: từng NVL tồn vượt mốc cảnh báo, kèm lý do và cách xử lý: thiếu NVL khác, HKD chưa giao thêm hàng, thành phẩm còn đủ bán, tháng sau chưa nhập hàng bán, NVL không có trong định mức…</li>
   <li><b>Theo thành phẩm, muốn làm thêm thì vướng gì</b>: chọn thành phẩm, gõ số đôi muốn làm thử. Bảng cho biết NVL nào thiếu bao nhiêu, bán thành phẩm nào phải làm thêm và tiền gia công HKD tăng khoảng bao nhiêu. Bán thành phẩm và mã thay thế đang tồn đã được tính vào.</li></ul></div>

  <div class="box"><h3>5. Chuẩn bị NVL (quai, pho, foam, màng)</h3><ul style="margin:6px 0 0 18px;line-height:1.75">
   <li><b>Dập quai</b>: lệnh riêng, xuất vải, nhập kho <b>155-QU</b>. Khâu dán xuất 1 đôi quai cho mỗi đôi dép.</li>
   <li><b>Cắt pho tấm, pho cuộn, mouse lá EVA, màng co, màng PE foam</b>: cùng một mã – mua và tồn nguyên tấm / cuộn / kg ở kho <b>152</b>, cắt xong chuyển sang <b>152-CB</b>; định mức tính theo miếng / cái. Giá trị xuất 152 = giá trị nhập 152-CB.</li>
   <li>Phần mềm dùng hàng đã cắt còn tồn trước, thiếu mới cắt thêm theo ngày xuất. <b>Kho 152 không có hàng thì không cắt</b>; phần thiếu ở 152-CB xử lý ở chuyển ngày nhập kho và cân đối NVL.</li>
   <li><b>Màng đỡ quai</b>: màng co là mã chính (2 cái/đôi ở khâu hoàn thiện), màng PE foam là mã thay thế 1:1 khi màng co hết.</li></ul></div>

  <div class="box"><h3>6. Xử lý NVL âm: chuyển ngày nhập kho → cân đối NVL</h3><ol style="margin:6px 0 0 18px;line-height:1.75">
   <li><b>NVL thay thế</b> được dùng trước, tự động, khi mã gốc hết mà mã thay thế còn tồn.</li>
   <li><b>① Chuyển ngày nhập kho</b>: NVL còn âm thì phần mềm tìm phiếu mua của tháng sau có <b>ngày hóa đơn cách ngày thiếu không quá 1 tháng</b> và đề xuất đưa ngày nhập kho về ngày thiếu. Với mã thay thế, khoảng cho phép là <b>2 tháng</b>. Mã ở kho 152-CB cũng xét, vì gốc của việc thiếu là kho 152 chưa có hàng.</li>
   <li><b>② Cân đối NVL</b>: phần âm còn lại được giảm tiêu hao ở các lệnh làm tồn âm. Tick các dòng đề xuất rồi áp dụng. Làm sau cùng, khi các khoản trả đã chỉnh xong.</li>
   <li>NVL âm nhiều thường do thiếu <b>Số dư đầu kỳ</b> hoặc thiếu hóa đơn mua; phần bị cân đối làm giá thành thấp hơn thực tế, nên bổ sung dữ liệu rồi tính lại.</li></ol>
  <b style="display:block;margin-top:10px">Xuất thêm NVL vào lệnh SX (Xuất dùng chung → tab thứ hai)</b><ul style="margin:6px 0 0 18px;line-height:1.75">
   <li>Dùng khi thực tế xuất nhiều hơn định mức. Chọn NVL, khoảng ngày của lệnh, thành phẩm và tổng số lượng; phần mềm chia vào các lệnh đang dùng NVL đó theo tỷ lệ lượng xuất. Định mức không đổi, giá thành của các lệnh đó tăng theo.</li>
   <li>Mỗi lệnh nhận tối đa <b>10%</b> lượng theo định mức (sửa ở Thiết lập & sao lưu) và không làm NVL âm ở ngày nào.</li>
   <li>Làm <b>sau cùng</b>: bấm lại Bước 1, Chạy lại toàn bộ hoặc Xóa cân đối NVL sẽ <b>xóa luôn</b> các phiếu xuất thêm. Cột <b>Kiểm tra</b> báo khi lệnh của phiếu không còn.</li></ul></div>

  <div class="box"><h3>7. Giá thành và phân bổ 622 / 627</h3>
  <div class="small" style="margin-bottom:6px">Giá thành một lệnh = NVL mua (621) + bán thành phẩm khâu trước + tiền gia công HKD + 622/627 phân bổ.</div><ul style="margin:6px 0 0 18px;line-height:1.75">
   <li><b>Giá xuất kho</b> NVL và bán thành phẩm: <b>bình quân gia quyền tháng</b> (tồn đầu + nhập trong tháng).</li>
   <li><b>Gia công HKD</b>: số đôi của lệnh × đơn giá, tính thẳng vào lệnh; lệnh HKD không nhận 622.</li>
   <li><b>622 lương, 6273 CCDC, 6274 khấu hao</b> và các khoản 627 khác: chia cho các lệnh <b>hoàn thiện</b> trong tháng theo <b>số đôi hoàn thiện</b>. Tháng không có lệnh hoàn thiện thì chia cho các lệnh Cty tự làm ở khâu khác.</li>
   <li><b>6277 Điện</b>: 70% cho khâu đổ đế (mọi lệnh mặt đế, kể cả HKD đổ), 30% cho khâu hoàn thiện. Tháng không có lệnh mặt đế thì dồn hết cho khâu hoàn thiện.</li>
   <li><b>Xuất dùng chung 627</b>: NVL dùng chung pha keo + sơn → khâu đổ đế; phiếu 627 khác → khâu hoàn thiện.</li>
   <li><b>Khuôn ép đế</b> (CCDC, màn hình <b>Sổ khuôn</b>): mỗi mẫu đế một bộ khuôn gồm mọi size. Tiền khuôn trên một đôi đế = giá trị còn lại ÷ sản lượng định mức còn lại; mỗi tháng phân bổ = số đôi đế ép × tiền khuôn, cộng vào 627 của chính các lệnh đổ đế đó (kể cả HKD đổ). Đủ 36 tháng hoặc ngừng dùng thì phân bổ hết phần còn lại. Khuôn chưa có ngày bắt đầu ép coi là chưa dùng (còn ở 1531). <b>Không nhập tiền phân bổ khuôn vào cột 6273</b> ở Chi phí 622/627 để khỏi tính hai lần.</li>
   <li>Trang <b>Giá thành</b> có 2 tab: Chi tiết (xem từng tháng) và Theo sản phẩm; Tổng hợp 154 xem ở <b>Tổng hợp năm</b>. Nút ⚙ cạnh Xuất Excel để ẩn / hiện và đổi thứ tự cột của từng tab. Nút <b>🗑 Xóa dữ liệu</b> để xóa chuyển kho, cân đối NVL, lệnh sản xuất của tháng đã chọn (tháng đã khóa giữ nguyên).</li></ul></div>

  <div class="box"><h3>8. Bảng kê mua HKD và chứng từ cho HKD</h3><ul style="margin:6px 0 0 18px;line-height:1.75">
   <li><b>⟲ Lập bảng kê</b>: lập bảng kê của kỳ đang xem từ các lệnh theo khoản trả (ngày – hộ – khâu – mã – số đôi – đơn giá). Dòng tự lập trước đó được thay mới, dòng nhập tay giữ nguyên. Lập lại mỗi khi chạy lại bước 1.</li>
   <li><b>Mẫu 02/TNDN</b> (Thông tư 20/2026/TT-BTC): chọn kỳ tháng / năm / từ ngày – đến ngày, chọn hộ; cột Ghi chú ghi khâu làm. Mua của một hộ từ 5 triệu đồng/ngày trở lên phải thanh toán không dùng tiền mặt.</li>
   <li><b>Chứng từ thu mua – theo kỳ thanh toán</b> (chọn trong hộp Mẫu 02): mỗi khoản trả HKD một chứng từ để hộ ký xác nhận. Đây là chứng từ nội bộ, kèm phiếu chi / ủy nhiệm chi, không thay Bảng kê 02/TNDN.</li>
   <li><b>Sổ S1a-HKD</b>: sổ doanh thu của từng hộ, lập từ bảng kê.</li>
   <li>Các tab đối chiếu: tiền công theo lệnh, đối chiếu từng lần trả, tổng hợp 3 nguồn (bảng kê – lệnh – thực trả).</li></ul></div>

  <div class="box"><h3>9. File tải dữ liệu kế toán (mẫu ASP)</h3><ul style="margin:6px 0 0 18px;line-height:1.75">
   <li><b>Phiếu xuất kho</b>: xuất NVL / bán thành phẩm cho từng lệnh (Nợ 621); xuất cắt chuẩn bị NVL kho 152 (Nợ 152 / Có 152); bao bì bán hàng (Nợ 6412 / Có 1531); dùng chung sản xuất (Nợ 6272).</li>
   <li><b>Phiếu nhập kho</b>: nhập thành phẩm, bán thành phẩm của từng lệnh (Có 154); nhập NVL đã cắt vào kho 152-CB (Nợ 152 / Có 152).</li>
   <li><b>Hóa đơn chuyển ngày nhập kho</b>: file mua hàng, nghiệp vụ khác và bảng đối chiếu cho các hóa đơn có dòng nhập kho trước ngày hóa đơn. Chọn tháng theo <b>ngày nhập kho đã chuyển</b>; mỗi hóa đơn xuất trọn cả phần chuyển ngày lẫn phần nhập đúng ngày. Hóa đơn chuyển về 2 tháng khác nhau có trong file của cả 2 tháng, chỉ tải lên một lần.</li>
   <li><b>Chi phí gia công HKD</b>: số lượng gia công theo ngày, theo mẫu Mua hàng không qua kho, không hóa đơn (Nợ 6277 / Có 331 từng hộ).</li>
   <li>Đọc các dòng nhắc trên bảng trước khi tải: số chứng từ trùng hoặc dài quá 20 ký tự thì phần mềm kế toán không nhận.</li></ul></div>

  <div class="box"><h3>10. Lưu ý quan trọng</h3><ul style="margin:6px 0 0 18px;line-height:1.75">
   <li><b>Bước 1 là lập lại toàn bộ</b>: xóa mọi lệnh (kể cả lệnh nhập tay) và mọi dòng cân đối NVL trong khoảng ngày đã chọn ở tháng chưa khóa. Sau bước 1 phải làm lại bước 2, chuyển ngày nhập kho, cân đối NVL và lập lại bảng kê.</li>
   <li><b>Mã lệnh thay đổi</b> sau mỗi lần tính lại – chưa dùng mã lệnh để đối chiếu bên ngoài khi chưa chốt.</li>
   <li><b>Khóa tháng</b> khi số liệu đã ổn: tháng đã khóa không bị bước nào thay đổi.</li>
   <li><b>Sao lưu</b> ở Thiết lập & sao lưu trước khi chạy lại bước 1 cho kỳ dài, và sau mỗi lần chốt tháng.</li>
   <li>Tồn thành phẩm âm theo ngày thường do: thiếu khoản trả HKD của giai đoạn trước, chưa nhập số dư đầu kỳ, hoặc dữ liệu bán sai ngày – bổ sung rồi tính lại.</li>
   <li>Sơ đồ 5 khâu xem ở màn hình <b>Luồng xử lý</b>.</li></ul></div>`;
  bindKy();
}

# Nhật ký cập nhật – Phần mềm Giá thành Công ty Thiên Hồng

Mỗi đợt cập nhật ghi: **thay đổi gì** (nghiệp vụ / giao diện), **sửa ở đâu** (tệp trong `src/`), và **lưu ý khi làm app** (quy tắc tính, dữ liệu, hàm mới / bỏ).
Phiên bản = mã phiên bản artifact trên claude.ai (`artifact/index.html` ghép từ `src/` bằng `python3 build.py` khớp từng byte với phiên bản đó).
Mới nhất ở trên cùng. Chi tiết từng lần sửa: `git log` (mỗi commit một thay đổi).

---

## TÓM TẮT NHANH – cập nhật 21/12 → 26/12/2026 (bản mới nhất: 1798257442-07db)

Chi tiết từng mục, tệp đã sửa: xem các phiên bản bên dưới.

**Mua hàng**
1. Một hóa đơn = Số HĐ + Nhà cung cấp + **Ngày HĐ** (sửa lỗi 2 hóa đơn trùng số bị gộp).
2. Cột *Mua hàng chưa HĐ*: dòng chuyển ngày nhập kho ghi `x - Số HĐ`, dòng khác của hóa đơn đó ghi `Số HĐ`.

**File tải kế toán (ASP)**

3. Số chứng từ tối đa **20 ký tự**: `NK260302-00000044`, `NK260302-00000044-1`, `NVK260302-00000044`. Báo đỏ khi quá dài hoặc trùng.
4. File hóa đơn chuyển ngày lọc theo **tháng nhập kho trước**, mỗi hóa đơn ra **trọn bộ**: phần nhập trước, phần còn lại, NVK.

**Xuất Excel (mọi nút xuất)**

5. Chữ 10,5; dòng cao 20; tiêu đề canh giữa; dòng tổng đậm; dòng xen kẽ `F7F9FC`, kẻ khung `D0D7E2`; cột tự canh rộng.
6. Số lượng tối đa 2 số lẻ, thành tiền số nguyên; định mức, tỷ lệ tối đa 4 số lẻ.

**Nhập liệu**

7. Ô vàng chỉ hiện khi bấm **Sửa / Tách / Thêm**, bỏ nhấp đúp. Đưa chuột vào ô để xem đủ chữ.
8. Sửa lỗi: bấm Sửa rồi Lưu có thể ghi đè số đã làm tròn.

**Chuyển ngày nhập kho (26/12)**

9. Đề xuất **1 bước**, giới hạn **2 tháng**: một danh sách, Áp dụng một lần.

**Định mức & cảnh báo tồn kho (26/12)**

10. Định mức: thêm cột **Tỷ trọng NVL** (theo giá trị), NVL xếp từ tỷ trọng cao xuống thấp trong từng thành phẩm.
11. NXT, Cảnh báo: báo mã **tồn = 0 do cân đối NVL**, phân loại **Rủi ro cao**.

**Nội dung thêm mới (26/12), nghiệp vụ và cách tính không đổi**

12. Xuất dùng chung: tab **Xuất thêm NVL vào lệnh SX** (phiếu `XTyyyy-mm.dd-nn`, tối đa 10% định mức mỗi lệnh, không làm âm kho).
13. Nhập – Xuất – Tồn: nút **Kiểm tra đề xuất** (chỉ xem): NVL còn nhiều, vì sao chưa sản xuất thêm.
14. Hai ô chọn / tìm NVL ở mục 12, 13: bấm vào hiện danh sách **Mã / Tên / ĐVT**, gõ để lọc.
15. Hướng dẫn: thêm mục **Cập nhật mới** ở đầu trang, bổ sung các phần còn thiếu. Từ nay mỗi thay đổi đều ghi vào Hướng dẫn và nhật ký này.
16. File tải HĐ chuyển ngày, sheet Mua hàng trong nước: dòng **Không kèm hóa đơn** để trống Số hóa đơn, Ngày hóa đơn (và Mẫu số, Ký hiệu).
17. File tải HĐ chuyển ngày: ô **Tìm số hóa đơn**, ra đủ các dòng của hóa đơn đó, cả dòng không kèm hóa đơn.
18. File tải HĐ chuyển ngày: cột **% thuế GTGT** ghi số, không có ký hiệu % (8% ghi là `8`).
19. **Sửa lỗi đọc số** có đúng 3 số lẻ: `0,125` → 0,125 (trước thành 125), `950,125` → 950,125 (trước thành 950.125). Áp dụng khi gõ, Sửa rồi Lưu, dán, nhập csv, lọc và Xuất Excel.
20. **Tách hóa đơn** (chuyển kho tự động và nút Tách): thành tiền phần tách = SL tách × đơn giá hóa đơn; hai phần giữ đơn giá hóa đơn.
21. Mua hàng: cột **Tiền thuế GTGT** tự tính, sửa tay được. % thuế gõ `0` = không chịu thuế, trống = chưa nhập.
22. File tải HĐ chuyển ngày: cảnh báo **thiếu % thuế GTGT** và **số phiếu trùng, chỉ khác số 0 đầu**.
23. NXT: trạng thái mã hết hàng do cân đối đổi thành **Hết hàng: (Đang bị CĐNVL)**, vẫn Rủi ro cao.

**Khi cập nhật app:** `adjustments` thêm 2 cột **ở cuối**: `xt`, `ngayXT`; `purchases` thêm 1 cột **ở cuối**: `tienThue` (trống = tự tính). Dữ liệu cũ đọc bình thường. Thêm `settings.xtMaxPct`. Có 2 bước chuyển đổi chạy 1 lần khi mở: `settings.chuaHDV3`, `chuaHDV4` (`core/luu-tru.js`), ghi lại cột *Mua hàng chưa HĐ*.

---

## Phiên bản 1798257442-07db – 26/12/2026

| Thay đổi | Sửa ở | Lưu ý khi làm app |
|---|---|---|
| **Sửa lỗi đọc số có đúng 3 số lẻ.** Một dấu phẩy = số lẻ; chấm nhóm 3 = hàng nghìn; có cả hai dấu thì dấu đứng sau là số lẻ; `0.125` = số lẻ. | `core/tien-ich.js` – `num()`, `pctIn()`, `numI()`; `ui/bang-excel-loc-sap-xep.js` – `cellNum()`, `xfNum()` | Không đổi số thành chữ rồi gọi `num()` (`String(950.125)` sẽ thành 950125). Ô `type=number` dùng `numI(el)`. File Excel **Định mức** xuất trước bản này ghi sai SL/SP dưới 1 có 3 số lẻ (0,015 thành 15). |
| **Sửa rồi Lưu mà không gõ** thì giữ nguyên số gốc, ở cả hộp thoại chứng từ, Số dư đầu kỳ, Chi phí 622/627. | `ui/luoi-nhap-lieu.js` – `dataset.o`; `so-du-dau-ky.js`, `chi-phi-622-627.js` | Trước đó hộp thoại ghi lại số đã làm tròn 4 số lẻ. |
| **Dán / nhập csv:** tự nhận kiểu số tiếng Việt hay tiếng Anh theo cả vùng; không xác định được (chỉ có dạng `1,234`) thì hỏi lại. | `screens/tai-du-lieu.js` – `kieuSo()`, `doiSoAnh()`; `ui/nhap-excel-hop-thoai.js` | csv đọc UTF-8, giữ chữ gốc. File xlsx có ô số thật không ảnh hưởng. |
| **Chuyển kho tự động:** thành tiền dòng tách = SL tách × đơn giá hóa đơn (trước chia theo tỷ lệ số lượng). Dòng gốc nhận phần còn lại. | `calc/chuyen-ngay-nhap-kho.js` – `ttTach()` | Tổng tiền hóa đơn không đổi. Không có đơn giá thì chia theo tỷ lệ. |
| **Nút Tách tay:** hai phần giữ đơn giá hóa đơn (trước đơn giá phần còn lại tính ngược từ thành tiền). Ô đơn giá của dòng tách bị khóa. | `ui/luoi-nhap-lieu.js` – `liveCalc()`, `commitRow()`; `gopDong()` khi gộp lại | Gộp lại trả đúng SL, thành tiền, đơn giá, thuế ban đầu. |
| **Tiền thuế GTGT ở Mua hàng** tự tính, sửa tay được. Đổi SL / đơn giá / thành tiền / % thuế thì về tự tính. | `thueTu()`, `thueTay()`, `thueCua()`, `tachThue()`; `cau-hinh-luoi.js` | Cột dữ liệu mới `tienThue` ở **cuối** `purchases`. Số sửa tay đi thẳng vào file tải. |
| **Cảnh báo ở File tải HĐ chuyển ngày:** hóa đơn thiếu % thuế; số phiếu trùng chỉ khác số 0 đầu. Hỏi lại trước khi xuất. | `xuat-phieu-ke-toan.js` – `H.thieu`, `H.khac0`, `ctOfHD()` | `thueGTGT` trống = thiếu, 0 = không chịu thuế (không báo). Số phiếu so với mọi hóa đơn mua cùng ngày. |
| **NXT:** trạng thái `Hết hàng: (Đang bị CĐNVL)` thay `Tồn = 0 do cân đối NVL …`. | `calc/tinh-gia-thanh.js` | Điều kiện và phân loại Rủi ro cao giữ nguyên. |

Đã đối chiếu trên dữ liệu thật: 11 kỳ tính giống hệt bản trước; 288 dòng mua, 501 dòng bán, 24 dòng định mức, 22 mã tồn đầu không có dòng nào sai do lỗi đọc số.

## Phiên bản 1798251439-87c7 – 26/12/2026

| Thay đổi | Sửa ở | Lưu ý khi làm app |
|---|---|---|
| **Cột % thuế GTGT** ở 2 sheet Mua hàng trong nước và Nghiệp vụ khác ghi số thường: 5, 8, 10 (trước ghi 5%, 8%, 10%). | `screens/xuat-phieu-ke-toan.js` – `tsASP()` | Dữ liệu Mua hàng vẫn lưu `thueGTGT` dạng 0,08; chỉ nhân 100 khi ra file. Tiền thuế không đổi. |

## Phiên bản 1798251363-7893 – 26/12/2026

| Thay đổi | Sửa ở | Lưu ý khi làm app |
|---|---|---|
| **Ô Tìm số hóa đơn** ở tab File tải hóa đơn chuyển ngày nhập kho, dùng chung cho 4 tab con. Hiện số hóa đơn và số dòng tìm được. | `screens/xuat-phieu-ke-toan.js` – `hdPrev()`; mỗi dòng Mua hàng gắn `_hd` = Số HĐ | Trùng đúng số (không tính số 0 đầu) thì chỉ ra hóa đơn đó, không thì ra các số có chứa phần đã gõ. Chỉ lọc phần xem; nút Xuất Excel luôn xuất đủ. |

## Phiên bản 1798250947-4924 – 26/12/2026

| Thay đổi | Sửa ở | Lưu ý khi làm app |
|---|---|---|
| **Dòng Không kèm hóa đơn** ở sheet Mua hàng trong nước: để trống Mẫu số HĐ, Ký hiệu HĐ, Số hóa đơn, Ngày hóa đơn. | `screens/xuat-phieu-ke-toan.js` – `buildHDChuyen()` | Dòng *Nhận kèm hóa đơn* vẫn ghi đủ. Diễn giải và sheet Nghiệp vụ khác vẫn có Số HĐ, Ngày HĐ. Số phiếu, tiền hàng, thuế, đối chiếu không đổi. |

## Phiên bản 1798250201-7fe2 – 26/12/2026

| Thay đổi | Sửa ở | Lưu ý khi làm app |
|---|---|---|
| **Hướng dẫn: mục Cập nhật mới** ở đầu trang, liệt kê thay đổi theo ngày. | `screens/huong-dan.js` – `#hdMoi` | Mỗi lần đổi nội dung: thêm 1 dòng ở đây, sửa phần hướng dẫn liên quan, ghi CHANGELOG. |
| Bổ sung phần thiếu: cách nhận biết một hóa đơn mua (Số HĐ + Nhà cung cấp + Ngày HĐ), nơi đổi mức xuất thêm 10%, cách dùng ô tìm NVL. | `screens/huong-dan.js` | Chỉ thêm chữ, số liệu không đổi. |

## Phiên bản 1798249707-b2c4 – 26/12/2026

| Thay đổi | Sửa ở | Lưu ý khi làm app |
|---|---|---|
| **Ô chọn NVL có danh sách** Mã / Tên / ĐVT như PM Thảo Vy: ở *Xuất thêm NVL* và ô tìm của *Kiểm tra đề xuất*. Gõ mã hoặc tên (không cần dấu) để lọc; chọn bằng chuột hoặc ↑ ↓ Enter; Esc đóng. | Tệp mới `ui/o-chon-nvl.js` – `oChonNVL(o, L, cur, chon)`; `app.css` – `.xtms` | Bấm lại vào ô đã có mã thì hiện đủ danh sách. Ở *Kiểm tra đề xuất*: chọn mã thì hiện đúng mã đó, gõ chữ rồi Tab thì lọc theo mã / tên, xóa trắng thì về danh sách ban đầu. |

## Phiên bản 1798249411-17d3 – 26/12/2026

| Thay đổi | Sửa ở | Lưu ý khi làm app |
|---|---|---|
| **Xuất dùng chung → tab Xuất thêm NVL vào lệnh SX.** Chọn mã NVL, Ngày đưa ra đề xuất, khoảng ngày lệnh, sản phẩm, tổng SL, lý do. Chia vào lệnh theo tỷ lệ SL đang xuất. Có Sửa, Xóa, Xuất Excel. | Tệp mới `screens/nhap-lieu/xuat-them-nvl.js`; `luoi-nhap-lieu.js`, `khung-giao-dien.js` (tab `xdt`) | Lưu thành dòng Cân đối NVL số dương, `nguon='Tay'`, `xt` = số phiếu, `ngayXT`. Không sửa công thức giá thành. Dòng gắn theo Ngày SX + Mã SP + Mã VT. |
| **Giới hạn xuất thêm:** mỗi lệnh ≤ 10% lượng theo định mức (cộng mọi phiếu); tồn không âm ở ngày nào về sau; tháng khóa không cho lưu. ĐVT đếm (cái, quả…) làm tròn xuống số nguyên. | `xtPlan()`; `thiet-lap-sao-luu.js` – `settings.xtMaxPct` | *Đề xuất lại từ đầu* và *Xóa cân đối NVL* xóa luôn các dòng này. |
| **Nhập – Xuất – Tồn → nút Kiểm tra đề xuất** (chỉ xem), 2 tab: theo NVL còn nhiều; theo thành phẩm, có *Thử thêm số thùng*. | Tệp mới `screens/kiem-tra-de-xuat.js` | Căn cứ: tồn NVL cuối tháng, định mức bung qua các công đoạn (gồm NVL thay thế, hao hụt, tỷ lệ lỗi), công suất điện + gas của `buildPlan`. Không ghi dữ liệu. Chưa tính bán thành phẩm còn tồn. |

Đã đối chiếu với bản trước trên dữ liệu thật: 11 kỳ (NXT, lệnh, chi tiết giá thành, bán hàng) và 3.190 dòng file tải ASP giống hệt.

## Phiên bản 1798247164-e872 – 26/12/2026

| Thay đổi | Sửa ở | Lưu ý khi làm app |
|---|---|---|
| Trạng thái `Tồn = 0 do cân đối NVL …` chuyển từ Cảnh báo sang **Rủi ro cao**. | `calc/tinh-gia-thanh.js` | Điều kiện và thứ tự xét giữ nguyên như bản 1798246950-57fb. |

## Phiên bản 1798246950-57fb – 26/12/2026

| Thay đổi | Sửa ở | Lưu ý khi làm app |
|---|---|---|
| **Định mức: cột Tỷ trọng NVL**, đứng sau *Số lượng/SP*. Công thức: `SL/SP × (1 + hao hụt) × đơn giá` ÷ tổng của định mức. Mỗi thành phẩm cộng lại 100%. | `calc/ky-va-dinh-muc.js` – `giaNVLNam()`, `bomTyTrong()`; `cau-hinh-luoi.js` – `GRID.bom.extra` | Tính theo **giá trị** vì NVL khác đơn vị (kg, quả, cái). Đơn giá = giá mua BQ cả năm; bán thành phẩm = giá thành BQ trong năm. Dòng hết hiệu lực so với định mức lúc còn áp dụng. |
| **NVL xếp theo tỷ trọng cao → thấp** trong từng thành phẩm (trước xếp theo mã). | `cau-hinh-luoi.js` – `GRID.bom.sortKey` | Chỉ đổi thứ tự hiện, không đổi dữ liệu. |
| **Cảnh báo mới:** `Tồn = 0 do cân đối NVL (giảm / tăng …) - kiểm tra lại`, phân loại Cảnh báo. Hiện ở NXT và *Rủi ro tồn kho cần xử lý*. | `calc/tinh-gia-thanh.js` – `dcNVL`; `screens/canh-bao-kiem-tra.js`, `screens/tong-quan.js` | Điều kiện: tồn cuối = 0 và trong tháng có dòng cân đối của mã. Xét sau *Âm kho* và *Chưa xây dựng định mức*, trước các mốc tồn. |

## Phiên bản 1798246744-99be – 26/12/2026

### Chuyển ngày nhập kho: đề xuất 1 bước, giới hạn 2 tháng
| Thay đổi | Sửa ở | Lưu ý khi làm app |
|---|---|---|
| **Một lần bấm là xong.** Trước đây chuyển xong lại hiện đề xuất lần 2 (vd trứng tháng 3/2026: 10 phiếu, rồi thêm 1). Nay phần mềm tự lặp: đặt phiếu về ngày bắt đầu thiếu → tính lại tồn → tìm ngày thiếu tiếp theo, tới khi đủ hàng hoặc hết hóa đơn, rồi hiện một danh sách. | `calc/chuyen-ngay-nhap-kho.js` – `buildMoveProposal()` | Kết quả giống bấm nhiều lần như cũ: tháng 3/2026 ra 11 phiếu. |
| **Giới hạn 2 tháng** tính theo từng phiếu: ngày hóa đơn ≤ ngày nhập kho mới + 2 tháng. Bỏ mức ưu tiên 1 tháng (`vuot1`). | như trên | Hóa đơn gần nhất lấy trước; vẫn thiếu thì Cân đối NVL. |
| Xem cả năm / nhiều tháng: đề xuất tính **lần lượt từng tháng**, vì chuyển tháng trước có thể làm tháng sau thiếu. | như trên – `previewMoves()`, `moveMonths()`, `moveDialog()` | Tính thử trên bản sao của Mua hàng, chưa bấm Áp dụng thì không ghi gì. |

## Phiên bản 1798210406-bbb1 – 25/12/2026

| Thay đổi | Sửa ở | Lưu ý khi làm app |
|---|---|---|
| **Bỏ tab / sheet Theo doi HD** (mới thêm ở bản 1798209894-a96d) theo yêu cầu. File tải hóa đơn chuyển ngày nhập kho còn 4 sheet: Mua hàng trong nước, Nghiệp vụ khác, DS HĐ chuyển ngày, Đối chiếu HĐ. | `screens/xuat-phieu-ke-toan.js` – bỏ `td`, `TD_HDR` | Không làm tab này trong app. Cách lọc theo tháng nhập kho trước giữ nguyên. |

## Phiên bản 1798209894-a96d – 25/12/2026

### File tải hóa đơn chuyển ngày nhập kho: lọc theo tháng nhập kho trước, mỗi hóa đơn trọn bộ
| Thay đổi | Sửa ở | Lưu ý khi làm app |
|---|---|---|
| Chọn tháng nào thì ra các hóa đơn có phần **chuyển ngày nhập kho về tháng đó** (trước lọc theo tháng của ngày hóa đơn). Mỗi hóa đơn **trọn bộ**: phần nhập trước, phần còn lại, NVK, kể cả hóa đơn tháng sau / năm sau. Tháng chỉ có phần còn lại thì không hiện lại. | `screens/xuat-phieu-ke-toan.js` – `buildHDChuyen()` (`veKy`) | Ngày, số chứng từ, tiền, thuế từng phiếu không đổi; chỉ đổi cách chọn hóa đơn vào file. Đuôi `-1`, `-2` đánh trên toàn bộ dòng của hóa đơn, không phụ thuộc tháng đang xem. |
| Hóa đơn chuyển về 2 tháng: file tháng sau đưa lại trọn bộ, ghi **"Đã có ở file mm/yyyy – thay bộ cũ"**. | như trên – `td` | Người dùng xóa bộ cũ trong ASP rồi nhập bộ mới. |
| Thêm sheet / tab **Theo doi HD**: SL, tiền, thuế của phần nhập trước, phần còn lại, NVK; cột Lệch = 0; cột Tình trạng. | như trên – `TD_HDR`, `xuatHDChuyen()`, `hdPrev()` | Chỉ để kiểm tra, không nhập vào ASP. |

## Phiên bản 1798208740-8ad8 – 25/12/2026

### Số chứng từ trong file tải kế toán tối đa 20 ký tự (giới hạn của ASP)
| Thay đổi | Sửa ở | Lưu ý khi làm app |
|---|---|---|
| Phiếu mua hàng thêm đuôi **`-1`, `-2`…** (trước `-001`): `NK260302-00000044-1` = 19 ký tự. Phiếu kèm hóa đơn giữ `NK260302-00000044`. | `screens/xuat-phieu-ke-toan.js` – `buildHDChuyen()` | Giữ đủ số 0 ở đầu số hóa đơn. |
| Phiếu nghiệp vụ khác: **`NVK260302-00000044`** (trước `NVK-NK260302-00000044`, 21 ký tự). | như trên | Phiếu XK / TP giữ nguyên (dài nhất 19). |
| **Báo đỏ và hỏi lại trước khi xuất** khi có số chứng từ quá 20 ký tự, hoặc 2 hóa đơn khác nhau trùng số phiếu. | như trên – `CT_MAX`, `ctIssues()`, `ctBox()`, `ctGuard()` | Mã thành phẩm mới nên tối đa 12 ký tự (`TP-` + mã + 5 số ngày). |

## Phiên bản 1798208409-d448 – 25/12/2026

| Thay đổi | Sửa ở | Lưu ý khi làm app |
|---|---|---|
| **Cột Mua hàng chưa HĐ – quy tắc mới:** hóa đơn có ít nhất 1 dòng chuyển ngày nhập kho thì **mọi dòng** của hóa đơn hiện **Số HĐ**, dòng chuyển thêm `x - ` phía trước. Chuyển hết → mọi dòng **`x - Số HĐ`** (trước chỉ ghi `x`). | `calc/chuyen-ngay-nhap-kho.js` – `syncChuaHD()`; `core/luu-tru.js` – chuyển đổi `settings.chuaHDV4` | Hóa đơn = `hdKey(r)`. Dòng khác ngày nhưng không có số HĐ vẫn là `x`. File tải kế toán không đổi (`x…` = Không kèm hóa đơn). |
| **Ô vàng để sửa chỉ hiện khi bấm Sửa / Tách / Thêm.** Bỏ mở sửa bằng nhấp đúp ở mọi bảng nhập liệu, Danh mục nhóm hàng, Chi phí 622/627. | `ui/luoi-nhap-lieu.js`, `screens/nhap-lieu/danh-muc-nhom-hang.js`, `screens/nhap-lieu/chi-phi-622-627.js` | |
| **Đưa chuột vào ô để xem đủ nội dung:** ô chữ bị cắt (Nhà cung cấp…) hiện đủ chữ; cột Mua hàng chưa HĐ hiện Số HĐ, ngày HĐ, NCC, ngày nhập kho, số lượng dòng / cả hóa đơn. | `ui/luoi-nhap-lieu.js` – `cellTip()`; `cau-hinh-luoi.js` – `tipChuaHD()`, thuộc tính cột `tip` | |
| **Sửa lỗi** (có từ bản 1798206798-490b): Tách hoặc sửa tay một dòng mua thì cột Mua hàng chưa HĐ không tự ghi lại. | `ui/luoi-nhap-lieu.js` – truyền thêm `ngayMua` cho `syncChuaHD()` | |
| **Sửa lỗi** (có từ bản 1797825008-5388): bấm Sửa rồi Lưu có thể ghi đè số bằng số đã làm tròn trên màn hình. Nay ô số khi sửa hiện tới 4 số lẻ, ô không gõ gì thì giữ nguyên số gốc. | `ui/luoi-nhap-lieu.js` – `rowVals()`, `td.dataset.o` | Đừng đọc ngược số từ ô hiển thị nếu người dùng không sửa ô đó. |

## Phiên bản 1798207669-db79 – 25/12/2026

| Thay đổi | Sửa ở | Lưu ý khi làm app |
|---|---|---|
| **Màu file Excel** theo mẫu người dùng gửi: dòng xen kẽ trắng `FFFFFF` – xanh xám rất nhạt **`F7F9FC`** (thay `F2F2F2`); kẻ khung mảnh **`D0D7E2`** (thay `A6A6A6`). Tiêu đề và dòng tổng giữ nền `BDD7EE`. | `core/ghi-excel.js` – `STYLES` | Áp dụng cho mọi file Excel, kể cả file tải kế toán. |

## Phiên bản 1798207407-b809 – 25/12/2026

### Mẫu trình bày chung cho mọi file Excel (các nút Xuất Excel + file tải kế toán ASP)
| Thay đổi | Sửa ở | Lưu ý khi làm app |
|---|---|---|
| **Chữ cỡ 10,5** (Aptos Narrow), **dòng cao 20** (mọi dòng). | `core/ghi-excel.js` – `SZ=10.5`, `HT=20`; `<row ht="20" customHeight="1">`, `sheetFormatPr defaultRowHeight="20"` | |
| **Tiêu đề cột**: đậm, nền xanh `BDD7EE`, khung, **canh giữa**. Gồm cả dòng nhóm cột ngay trên (vd *Chi tiết hạch toán*, *THÔNG TIN LỆNH SẢN XUẤT*). | `sheetXml()` – khối tiêu đề `hs..h1` | Tiêu đề = dòng đậm đầu tiên (trong 3 dòng từ đầu vùng bảng) + dòng đậm liền sau + 1 dòng nhóm cột ngay trên. Dòng mã cột ẩn của mẫu ASP (29, 31, 39…) nằm trên tiêu đề để trơn. |
| **Dòng tổng / cộng in đậm** (nền xanh): dòng `tr.tot` và dòng *Tồn đầu kỳ / Cộng phát sinh* (`tr.ctsum`) khi xuất từ bảng; dòng có chữ đầu tiên bắt đầu bằng *Tổng* / *Cộng*; dòng caller tự đánh dấu `ws._bold`. | `sheetXml()` – `isTotRow()`; `core/xuat-file.js` – `tableAOA()` trả `_tr`, `tableSheet()`, `exportSheet(name, sheet, json, boldRow)`; `screens/nhap-xuat-ton.js` (NXT chi tiết > 1.500 dòng) | `exportSheet` thêm tham số `boldRow(o,i)`. |
| **Dòng dữ liệu xen kẽ đậm / nhạt**: trắng – xám nhạt `F2F2F2`, đếm lại sau mỗi dòng tổng / cộng. | `STYLES` – 36 kiểu ô = 6 loại số liệu × 6 vị trí (`sid(k,p)`) | Loại: chữ, ngày, tháng, số nguyên, số lẻ, %. Vị trí: ngoài bảng, ngoài bảng đậm, dữ liệu nhạt, dữ liệu đậm, tiêu đề, tổng. |

## Phiên bản 1798206798-490b – 25/12/2026

### Sửa lỗi File tải hóa đơn chuyển ngày nhập kho: 2 hóa đơn trùng số bị gộp làm 1
| Thay đổi | Sửa ở | Lưu ý khi làm app |
|---|---|---|
| **Một hóa đơn = Số HĐ + Nhà cung cấp + Ngày HĐ** (trước đây chỉ Số HĐ + NCC). Lỗi gặp: VN SMILE có 2 hóa đơn cùng số **00000044** – ngày 02/03/2026 (ký hiệu C26TVM) và ngày 13/05/2026 (C26TSM) – bị gộp chung: dòng của HĐ 13/05 ghi sang ngày HĐ 02/03, ký hiệu C26TVM, số phiếu NK260302-00000044-001/-003, thuế và NVK cộng chung. Nay tách đúng: HĐ 02/03 → NK260302-00000044 (+ -001), HĐ 13/05 → NK260513-00000044 (+ -001), mỗi HĐ vào file của kỳ theo ngày HĐ. | `core/tien-ich.js` – hàm mới `hdKey(r)`; `screens/xuat-phieu-ke-toan.js` – `buildHDChuyen()`; `calc/chuyen-ngay-nhap-kho.js` – `syncChuaHD(hoaDon, ncc, ngayMua)`, `splitSrc()`; `core/luu-tru.js` | Mọi chỗ gom dòng theo hóa đơn phải dùng `hdKey(r)` = Số HĐ + NCC + **Ngày HĐ (`ngayMua`)**. Dòng tách / chuyển ngày nhập kho giữ nguyên `ngayMua` nên vẫn cùng hóa đơn. `syncChuaHD` thêm tham số `ngayMua`. Lần mở đầu tiên chạy chuyển đổi `settings.chuaHDV3`: tính lại cột *Mua hàng chưa HĐ* cho các số HĐ trùng (cùng NCC, khác ngày HĐ). Bỏ biến `hdG` không dùng trong `GRID.purchases.extra`. |

## Phiên bản 1797825008-5388 – 21/12/2026

**Không đổi cấu trúc dữ liệu lưu** – chỉ đổi cách hiện số trên màn hình và trong file Excel; số liệu tính toán giữ nguyên độ chính xác.

### Định dạng số & xuất Excel
| Thay đổi | Sửa ở | Lưu ý khi làm app |
|---|---|---|
| **Số lượng làm tròn tối đa 2 số lẻ** ở mọi màn hình (trước đây tới 3 số lẻ): Giá thành chi tiết, chi tiết lệnh, đề xuất SX, chuyển ngày nhập kho, NXT, thẻ kho… | `core/tien-ich.js` – `fmtQ` (maximumFractionDigits 2) | `fmtQ` = số lượng. Thêm **`fmtQ4`** (tới 4 số lẻ) cho thứ **không phải số lượng**: định mức (Định mức – *SL NVL/lần*, *Số lượng/SP*, NVL thay thế – *Tỷ lệ TT*; cột Định mức ở Giá thành), tỷ lệ phân bổ 622/627, tỷ lệ SP lỗi, ô **đơn giá khi đang sửa** (để không mất số lẻ khi lưu lại). Cột lưới có cờ `q4:1` → dùng `fmtQ4`. |
| **Thành tiền / giá trị là số nguyên** trong mọi file Excel. Trước đây các sheet *TheoLenh*, *TheoSanPham* của file Giá thành ghi số lẻ (vd 14.282.997,0258). | `screens/gia-thanh.js` (sheet ChiTiet, TheoLenh, TheoSanPham, PhanBo_622_627, Gia thanh BTP/TP), `screens/the-kho.js` – `tkJson` | Hàm mới ở `core/tien-ich.js`: `rQ(v)` = làm tròn 2 số lẻ (số lượng), `rT(v)` = làm tròn số nguyên (tiền). Đơn giá, định mức, tỷ lệ trong file giữ tới 4 số lẻ. |
| **Độ rộng cột Excel** tính đúng theo chuỗi Excel hiện ra (dấu phân cách hàng nghìn, số lẻ, ngoặc số âm, dòng đậm) → không còn cột số bị `####`. Bỏ giới hạn 16 ký tự cũ cho cột số. | `core/ghi-excel.js` – `dlen()`, `sheetXml()` | Số ghi vào ô làm sạch `+v.toPrecision(15)` (bỏ đuôi kiểu 0,30000000000000004). |
| Hướng dẫn → *Quy ước màn hình*: thêm mục **Định dạng số**. | `screens/huong-dan.js` | |

## Phiên bản 1797329365-8a5e – 15/12/2026

Commit: `2ddbbf0` → `a6001b8` (16 commit). **Không đổi cấu trúc dữ liệu lưu** (`F.*`, settings) – dữ liệu cũ dùng tiếp bình thường.

### 1. Giá thành
| Thay đổi | Sửa ở | Lưu ý khi làm app |
|---|---|---|
| **Chỉ còn 2 tab: Chi tiết (mặc định) và Theo sản phẩm.** Bỏ tab *Theo lệnh sản xuất* và *Nhật ký xuất vật tư* (tab Chi tiết đã gộp cả hai). | `screens/gia-thanh.js` | Tab mặc định `xl`; giá trị cũ `lenh` / `nvl` lưu trong UI tự chuyển về `xl` (`ui/khung-giao-dien.js` SK_TAB `giathanh:['tab','xl']`). |
| Tab Chi tiết: cột **Công đoạn** đứng đầu, rồi Lệnh SX…; thêm 4 cột cuối **NVL tồn cuối ngày, Giá bán BQ, Tỷ lệ lãi 1 sp, Kiểm tra**; bấm 1 dòng → mở chi tiết lệnh. | `screens/gia-thanh.js` – `chiTietRows()` | Thứ tự khóa trong `chiTietRows` = thứ tự cột trên màn hình **và** sheet ChiTiet khi xuất Excel. |
| Nút **🗑 Xóa dữ liệu**: chọn tháng, phạm vi *Tháng này đến tháng 12* / *Chỉ tháng này*; tick **Xóa chuyển kho**, **Xóa cân đối NVL**, **Xóa lệnh sản xuất**, **Xóa toàn bộ**. Tháng đã khóa không xóa. | `core/chay-tinh-va-khoa-ky.js` – `delCalcInfo()`, `delCalcDialog()`; nút ở `ui/khung-giao-dien.js` (`#delCalc`) | Xóa lệnh SX thì bỏ tháng khỏi `settings.daDeXuat`. Xóa chuyển kho dùng `applyUnmove()` (gộp dòng tách về dòng gốc). |
| **Tính giá thành từng tháng**: tính tháng nào chỉ ra dữ liệu tháng đó. *Đề xuất lại từ đầu* xóa từ tháng chọn **đến tháng 12 cùng năm** (không đụng năm sau) rồi **chỉ đề xuất lại tháng đang tính**. | `screens/de-xuat-san-xuat.js` – `inResetRange()`, `resetMonths/resetInfo/resetProposal`; `core/chay-tinh-va-khoa-ky.js` – `runCalcFor` (`redo=[month]`) | Trước đây xóa và đề xuất lại mọi tháng sau (kể cả năm sau). |
| Hộp **▶ Tính giá thành** gọn: bỏ đoạn giải thích; chỉ còn Tháng, Năm, ô *Đề xuất lại từ đầu*, 1 dòng trạng thái (*Đã/Chưa đề xuất · Công suất … kg* hoặc *⚠ Chưa có ước tính điện + gas*), dòng đỏ khi tick (*⚠ Xóa n lệnh, m dòng cân đối mm/yyyy – 12/yyyy*). | `core/chay-tinh-va-khoa-ky.js` – `runCalc()` | Giải thích chuyển vào Hướng dẫn. |
| **Bảng kết quả Tính giá thành – nút chỉ hiện khi cần**: ↶ Không lưu (khi có thay đổi), 📅 Chuyển ngày nhập kho / Bỏ qua – cân đối luôn / ⚙ Cân đối theo đề xuất (còn NVL âm), Đề xuất sản xuất (tháng chưa có lệnh vì thiếu ước tính điện + gas / Năng lượng/kg), Lệnh sản xuất (n mới); luôn có Đóng. **Bỏ** nút ↩ Bỏ chuyển kho và Cân đối NVL khỏi bảng này. | `core/chay-tinh-va-khoa-ky.js` – `showCalcResult()` (`needKH`, `newOrd`) | |

### 2. Dữ liệu nền & phát sinh
| Thay đổi | Sửa ở | Lưu ý khi làm app |
|---|---|---|
| **Định mức**: thêm cột **ĐVT** sau Tên NVL. | `screens/nhap-lieu/cau-hinh-luoi.js` – `GRID.bom` | Cột tính, lấy `dvt` từ Danh mục – không lưu. |
| **NVL thay thế**: thêm **ĐVT gốc** (sau Tên NVL gốc) và **ĐVT thay thế** (sau Tên NVL thay thế). | `GRID.subs` | Như trên. |
| **Chênh lệch giá mua / bán so với giá bình quân CẢ NĂM** của mã: mua = Σ thành tiền ÷ Σ SL các dòng có **ngày hóa đơn** trong năm (phiếu chuyển ngày nhập kho vẫn theo hóa đơn); bán = Σ doanh số ÷ Σ SL các dòng bán trong năm. Không tính dòng thành tiền / doanh số 0 và SL ≤ 0. Ngưỡng giữ nguyên (mua 10%/30%, bán 5%/20%); bán dưới giá vốn luôn đỏ. | `calc/canh-bao-gia.js` – `purchaseChecks()`, `salesChecks()`, `yearOf()` | **Bỏ** cách cũ (BQ 3 tháng trước / giá giữa trong tháng – hàm `avg3` đã xóa). Giá so sánh thay đổi khi nhập thêm dòng trong năm. |
| Cột Chênh lệch giá / Tỷ lệ chênh lệch: **số dương bình thường (bỏ dấu +), số âm (…) màu đỏ**. | `screens/nhap-lieu/cau-hinh-luoi.js`, `calc/canh-bao-gia.js` (`pctSigned`), `screens/canh-bao-kiem-tra.js` | |
| Hộp **↩ Bỏ chuyển kho** làm lại: **Từ ngày – Đến ngày** (mặc định theo kỳ đang xem), **Lọc theo** Ngày nhập kho mới (đã chuyển) / Ngày hóa đơn / Ngày nhập kho cũ (trả về); bảng: chọn, Ngày nhập kho, Ngày hóa đơn, Số hóa đơn, Nhà cung cấp, Mã hàng, Tên hàng, ĐVT, Số lượng, Thành tiền, Ngày nhập kho cũ, Cách làm. | `calc/chuyen-ngay-nhap-kho.js` – `unmoveDialog()`; nút `#unmvDX` ở `ui/luoi-nhap-lieu.js` | `unmoveDialog(list?, after?)` giờ tự lấy **mọi** phiếu đã chuyển (`movedRows(()=>true)`), `list` chỉ dùng để tick sẵn. |

### 3. Báo cáo
| Thay đổi | Sửa ở | Lưu ý khi làm app |
|---|---|---|
| **Tổng hợp năm** có 2 tab: *Theo tháng* (cũ) và **Tổng hợp 154 theo tháng** (mới, thiết lập cho Thiên Hồng): T1…T12, Cả năm; DDĐK 154 · 621 (NVL mua ngoài / BTP xuất dùng) · 622 · 627 · Cộng CP · DDCK 154 · Tổng giá thành nhập kho 155 (CĐ1 bán thành phẩm, CĐ2 thành phẩm đóng gói, SP lỗi thu hồi) · Kiểm tra = 0 · SL TP nhập kho (thùng) · kg BGKT quy đổi · Giá thành BQ/kg · từng mã TP & BTP (giá trị, SL, BQ/ĐVT) · CP 622+627 chưa phân bổ. Xuất Excel `TongHop154_YYYY.xlsx`. | `screens/tong-hop-nam.js` – `tong154Data()`, `tong154Html()`; CSS `table.t154`, `tr.b154` trong `css/app.css`; tab lưu ở `ntab` (`ui/giu-cho-dang-lam.js`, SK_TAB) | Dở dang 154 = lệnh xuất NVL trong tháng nhưng ngày SX thuộc tháng sau. Cả năm: DDĐK = T1, DDCK = T12, còn lại cộng; giá BQ = giá trị ÷ SL. |
| **File tải HĐ chuyển ngày nhập kho – sheet Mua hàng trong nước**: *Hình thức mua hàng* = **"Mua hàng trong nước nhập kho"** (Phương thức thanh toán vẫn "Chưa thanh toán"); diễn giải phiếu = `Tên mặt hàng đầu tiên - Số HĐ <số> (dd/mm/yyyy)`. | `screens/xuat-phieu-ke-toan.js` – `buildHDChuyen()` | |
| **Sheet Nghiệp vụ khác: mỗi hóa đơn 1 phiếu NVK** – cộng dồn thuế + giá trị HHDV chưa thuế của mọi lần chuyển ngày nhập kho; khác thuế suất thì mỗi thuế suất 1 dòng cùng số chứng từ `NVK-NK<yymmdd>-<số HĐ>`. Diễn giải / Diễn giải (Hạch toán) / Diễn giải thuế = **"Thuế GTGT hàng nhập kho trước hóa đơn - Số HĐ <số> (dd/mm/yyyy)"**. | `buildHDChuyen()` (biến `nv`, `dgT`) | Sheet Đối chiếu HĐ vẫn phải lệch 0. |

### 4. Xuất Excel (mọi file)
| Thay đổi | Sửa ở | Lưu ý khi làm app |
|---|---|---|
| Số có **phân cách hàng nghìn**: số nguyên `#,##0;[Red](#,##0)`, số lẻ `#,##0.0###;[Red](#,##0.0###)`, % giữ `0.0%;[Red](0.0%)`. Excel hiện dấu theo máy (tiếng Việt: 1.234.567,5). | `core/ghi-excel.js` – numFmt 166 / 168, style 8–11 (nguyên) và 14–17 (số lẻ) | Ô vẫn là số thật. |

### 5. Tài liệu đi kèm đã cập nhật
Hướng dẫn trong phần mềm (`screens/huong-dan.js`), `docs/01_DAC_TA_CHUC_NANG_VA_MAN_HINH.md`, `docs/02_QUY_DINH_NGHIEP_VU_VA_CONG_THUC.md` (mục 8 – chênh lệch giá), `docs/05_NHAT_KY_YEU_CAU_DA_CHOT.md`, `src/README.md`, `screens-preview/` (Giá thành 15a/15b, Tổng hợp năm 17a/17b).

---

## Phiên bản 1794991309-ef64 – 21/11/2026 (sửa trong 12/11 → 18/11)

Commit: `4803ce1`. **Tách mã nguồn** sang `src/` (core / calc / ui / screens), `build.py` ghép lại; `screens-preview/` bản xem tĩnh từng màn hình; dữ liệu thật `data/SaoLuu_GiaThanh_2026-11-16.json`.

**Đổi cấu trúc dữ liệu:** `F.purchases` thêm cuối `thueGTGT, maNCC, mauSo, kyHieu` (dữ liệu cũ không có thì để trống).

Các tính năng có trong bản này (so với 12/11):
- **↩ Bỏ chuyển kho** (trả phiếu đã chuyển ngày nhập kho về như cũ, dòng tách gộp lại dòng gốc) – ở Cân đối NVL.
- **Ô tìm riêng theo từng tab**.
- Cân đối NVL thêm tab **Tổng hợp CĐ theo mặt hàng** (bấm mã → sang NXT).
- **Số âm (…) màu đỏ** ở mọi màn hình.
- Hộp đề xuất chuyển ngày nhập kho: cột Tháng âm, Mã NVL, Tên NVL, SL thiếu (đỏ), SL chuyển, SL phiếu, Ngày nhập kho mới, Ngày HĐ, Ngày nhập kho, Số HĐ, NCC, Ghi chú.
- **Xuất Excel theo đúng bảng đang xem** (cột đang hiện, dòng đang lọc).
- **File tải hóa đơn chuyển ngày nhập kho** (4 sheet: Mua hàng trong nước, Nghiệp vụ khác, DS HĐ chuyển ngày, Đối chiếu HĐ); kèm / không kèm hóa đơn theo cột *Mua hàng chưa HĐ*.
- Mua hàng thêm cột **Mẫu số HĐ, Ký hiệu HĐ, Mã NCC, % thuế GTGT, Tiền thuế GTGT**; cột *Mua hàng chưa HĐ* sau Tiền thuế GTGT.
- Số dư đầu kỳ 2026 lấy từ số cuối năm 2025 (đã làm lại theo cách tính 2026).

---

## 12/11/2026 – `b75f5fa`
Sao lưu dữ liệu của artifact ngày 12/11/2026 (`data/SaoLuu_GiaThanh_2026-11-12.json`).

## 04/11/2026 – `07330c5`, `9a95acd`
Bản đầu: artifact, dữ liệu đầy đủ, tài liệu gói mẫu (`docs/00`–`05`), kiểm thử; database schema PostgreSQL (`database/`).

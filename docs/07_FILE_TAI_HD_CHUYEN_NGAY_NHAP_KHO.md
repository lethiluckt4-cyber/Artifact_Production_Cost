# File tải dữ liệu kế toán (mẫu ASP) – cách xây dựng

**Cập nhật 26/12/2026:** làm giống nghiệp vụ PM Thảo Vy, chốt ngày 26/12/2026.

- **Vị trí:** menu **File tải dữ liệu kế toán**, gồm 3 tab:
  - Phiếu xuất kho NVL (XK NVL)
  - Phiếu nhập kho TP (NK TP)
  - File tải hóa đơn chuyển ngày nhập kho
- **Nút Xuất Excel tách theo tab đang xem:**
  - Tab XK / NK → file `Misa_Phieu_kho_<kỳ>.xlsx`, gồm 2 sheet XK NVL và NK TP.
  - Tab hóa đơn chuyển ngày → file `File_tai_HD_chuyen_ngay_nhap_kho_<kỳ>.xlsx`, gồm 4 sheet (mục 3 đến mục 6).
- **Kiểm tra trước khi xuất:** nếu có vấn đề, phần mềm báo khung đỏ ở đầu tab và hỏi lại "Vẫn xuất file?". Các trường hợp báo:
  - Số chứng từ quá **20 ký tự** (ASP không nhận).
  - **Số phiếu trùng**: các NCC khác nhau có cùng số HĐ và cùng ngày HĐ.
  - Hóa đơn **chưa có % thuế GTGT**.

## 0. Phiếu xuất kho NVL / nhập kho TP
- Mẫu cột theo ASP, như cũ.
- **TK kho:** mã kho 155 hạch toán **TK 1551**, mã kho vẫn ghi 155. Áp dụng cho cả phiếu xuất (cột TK Có) và phiếu nhập.

## 1. Hóa đơn nào được đưa vào file tải hóa đơn chuyển ngày
- **Một hóa đơn = Ngày HĐ + Nhà cung cấp + Số HĐ.** Cùng số HĐ nhưng khác NCC hoặc khác ngày thì không gộp.
- **Chỉ lấy hóa đơn có dòng nhập kho trước ngày hóa đơn**, do chuyển kho về trước hoặc hàng về trước. Ở Dương Vân không có trường hợp nhập kho sau ngày HĐ.
- **Lấy theo tháng nhập kho trước:**
  - Hóa đơn có dòng nhập trước ngày HĐ nằm trong kỳ đang xem thì lấy **trọn bộ**: phần nhập trước, phần còn lại và NVK, dù ngày HĐ ở tháng sau.
  - Tháng chỉ có phần còn lại thì không lấy lại.
- Sắp xếp theo ngày HĐ, rồi số HĐ.

## 2. Phân loại dòng và số phiếu nhập
- **Phân loại:**
  - Ngày nhập kho trước ngày HĐ → **Không kèm hóa đơn**. Chỉ ghi tiền hàng, **để trống Mẫu số, Ký hiệu, Số HĐ, Ngày HĐ**. Thuế khai ở Nghiệp vụ khác.
  - Các dòng còn lại của hóa đơn → **Nhận kèm hóa đơn**, khai cả tiền hàng và thuế.
- **Số phiếu nhập:** gom phiếu theo ngày nhập kho.
  - Phiếu kèm hóa đơn: `NK` + ngày HĐ (yymmdd) + `-` + số HĐ, ví dụ `NK260317-1`.
  - Các phiếu tiếp theo (phiếu nhập trước): thêm **`-1`, `-2`…** theo ngày nhập kho, ví dụ `NK260317-1-1`.
  - Hóa đơn chuyển toàn bộ về trước (không có phiếu kèm): phiếu đầu tiên là `NK…-1`.
- **Diễn giải phiếu:** `Tên mặt hàng đầu tiên của phiếu - Số HĐ <số> (dd/mm/yyyy)`.

## 3. Sheet "Mua hang trong nuoc " – mỗi dòng mua 1 dòng
| Cột | Nội dung |
|---|---|
| A STT | Số thứ tự |
| B Hình thức mua hàng | Mua hàng trong nước nhập kho |
| C Phương thức thanh toán | Chưa thanh toán |
| D | Nhận kèm hóa đơn / Không kèm hóa đơn |
| E, F | Ngày nhập kho |
| G | Số phiếu nhập (mục 2) |
| H, I, J, K | Mẫu số, Ký hiệu, Số HĐ, Ngày HĐ – **chỉ dòng kèm hóa đơn** |
| L, M | Mã NCC, Tên NCC |
| N | Diễn giải phiếu |
| O, P, T | Mã hàng, Tên hàng, ĐVT |
| Q Mã kho / R TK kho | 152 → 152 / 152; 155 → 155 / **1551** |
| S | 331 |
| U, V, W | Số lượng, **Đơn giá trên hóa đơn** (ô trống thì = Thành tiền ÷ SL), Thành tiền |
| X, Y, Z | **% thuế ghi số (8)**, Tiền thuế, 1331. Chỉ dòng kèm hóa đơn; thuế = 0 thì để trống |
| AA | 1 |

Dòng cuối là dòng tổng, các cột khác ghi `x`, cộng Thành tiền và Tiền thuế.

**Cách tính thuế:**
- Dòng đã có tiền thuế ở Mua hàng thì giữ nguyên.
- Dòng chưa có tiền thuế thì tính theo % thuế: lấy % sửa theo hóa đơn, nếu không có thì % của dòng, nếu không có nữa thì % thuế mặc định.
  - Tính trên **tổng từng thuế suất của hóa đơn**, rồi chia về các dòng.
  - Phần lẻ do làm tròn dồn vào dòng lớn nhất.
- Dòng có tiền thuế nhưng chưa có % thuế thì phần mềm tự nhận ra % (5%, 8% hoặc 10%) từ tiền thuế ÷ thành tiền.

## 4. Sheet "Nghiep vu khac" – khai thuế phần không kèm hóa đơn
- **Mỗi hóa đơn 1 phiếu, mỗi thuế suất 1 dòng.** Cộng dồn tất cả các dòng không kèm hóa đơn của hóa đơn đó, dù chuyển về nhiều ngày khác nhau.
- Hóa đơn có thuế = 0 (hộ kinh doanh / cá nhân) thì không có dòng NVK.

| Cột | Nội dung |
|---|---|
| Ngày chứng từ, Ngày hạch toán, Ngày HĐ | Ngày hóa đơn |
| Số chứng từ | **`NVK` + ngày HĐ (yymmdd) + `-` + số HĐ**, ví dụ `NVK260317-1` |
| Diễn giải, Diễn giải (hạch toán), Diễn giải thuế | **`Thuế GTGT hàng nhập kho trước hóa đơn - Số HĐ <số> (dd/mm/yyyy)`** |
| TK Nợ / TK Có | 1331 / 331 |
| Số tiền, Tiền thuế GTGT | Tổng tiền thuế phần không kèm hóa đơn |
| Mã đối tượng Có, Mã đối tượng thuế | Mã NCC |
| Giá trị HHDV chưa thuế | Tổng thành tiền phần không kèm hóa đơn |
| % thuế GTGT | Số (8) |
| Số HĐ, Mẫu số, Ký hiệu | Theo hóa đơn |
| Nhóm HHDV mua vào | 1 |
| Tên đối tượng thuế | Tên NCC |

## 5. Sheet "DS HD chuyen ngay" – 16 cột, mỗi hóa đơn 1 dòng, có dòng tổng
- **Các cột:**
  1. Phiếu nhập cũ
  2. Số hóa đơn
  3. Số tiền chưa thuế
  4. % thuế
  5. Thuế
  6. Tổng thanh toán
  7. Ngày hóa đơn
  8. Nhà cung cấp
  9. Nhập trước HĐ (không kèm HĐ)
  10. Thuế khai NVK
  11. Nhập theo HĐ (kèm HĐ)
  12. Thuế kèm HĐ
  13. Ngày nhập kho cũ
  14. Ngày nhập kho mới
  15. Phiếu nhập mới (không kèm HĐ)
  16. Số chứng từ NVK
- **Sửa % thuế:**
  - Trên màn hình sửa được % thuế từng hóa đơn ngay ở cột "% thuế", và có ô **% thuế mặc định**.
  - Chỉ nhận từ 0 đến 100. Gõ 8, 8% hay 0,08 đều hiểu là 8.
  - Để trống là bỏ phần sửa.

## 6. Sheet "Doi chieu HD" – 12 cột, chỉ để kiểm tra, không nhập ASP
- **Các cột:** Số HĐ, Ngày HĐ, NCC, Giá trị HĐ, Thuế HĐ, Mua hàng không kèm HĐ, Mua hàng kèm HĐ, Thuế sheet Mua hàng, Thuế sheet NVK, Chênh lệch giá trị, Chênh lệch thuế, **Kết quả**.
- **Cột Kết quả:** Khớp – chuyển toàn bộ / Khớp – chuyển một phần / Lệch / Chưa có % thuế.

## 7. Trên màn hình
- **Tab con:** Mua hàng trong nước, Nghiệp vụ khác, **DS HĐ chuyển ngày** (mở sẵn), Đối chiếu HĐ.
- **Ô Tìm số hóa đơn:** gõ đúng số (bỏ số 0 đầu) thì ra đúng hóa đơn đó; không thì ra các số có chứa phần đã gõ. Ô này chỉ lọc phần xem, file xuất vẫn đủ.
- **Kỳ không có hóa đơn nào nhập kho trước ngày HĐ:** hiện câu "Kỳ … không có hóa đơn nhập kho trước ngày hóa đơn".

## 8. Ví dụ – HĐ 1, Minh Ngọc, ngày HĐ 17/03/2026 (14.500.000 + thuế 1.160.000)
- **Kỳ:** hóa đơn được lấy ở kỳ **02/2026**, tháng có phần nhập trước. Kỳ 03/2026 không lấy lại.
- `NK260317-1` – nhập kho 17/03, **kèm HĐ**: 5 dòng, 11.550.000, thuế 924.000.
- `NK260317-1-1` – nhập kho 21/02, không kèm: TEM_LAV 1.600.000, TEM_SPN 1.050.000.
- `NK260317-1-2` – nhập kho 28/02, không kèm: TEM_SWL 300.000.
- NVK `NVK260317-1`: 1 dòng – giá trị chưa thuế 2.950.000, thuế 236.000.
- **Kiểm tra:** 11.550.000 + 2.950.000 = 14.500.000; 924.000 + 236.000 = 1.160.000.

## 9. Mua hàng – các quy tắc liên quan (cập nhật 26/12/2026)
- **Đọc số gõ tay kiểu Việt Nam:**
  - Dấu chấm phân cách nghìn, dấu phẩy là số lẻ: 662,24 · 1.234,5 · 0,082.
  - Vẫn nhận 662.24 · 0.125 · 1,234.5 · 1,234,567.
  - Một dấu phẩy là số lẻ: gõ 1,234 nghĩa là 1,234.
- **Nhập / dán từ Excel:** phần mềm xét cả bảng để biết số dạng chữ "1,234" là 1234 (kiểu Anh) hay 1,234 (kiểu Việt). Không rõ thì hiểu là 1234.
- **Lưu dòng:** ô số không sửa thì giữ nguyên số gốc, không lấy lại số đã làm tròn trên màn hình.
- **Tiền thuế:** tự tính lại = thành tiền × thuế suất khi sửa thuế suất, thành tiền, SL hoặc đơn giá. Nếu sửa tay tiền thuế trong cùng lần lưu thì giữ số đã sửa. **Xóa thuế suất thì tiền thuế cũng xóa.**
- **Sửa Thành tiền:** chỉ tính lại Đơn giá khi thành tiền mới lệch hơn 1 đồng so với SL × Đơn giá. Dòng tách giữ đơn giá hóa đơn.
- **Tách hóa đơn** (nút tách ở Mua hàng, và khi chuyển kho):
  - Đơn giá hóa đơn là gốc. Phần tách = SL tách × đơn giá; phần còn lại = tổng tiền hóa đơn − phần tách.
  - Tiền thuế phần tách chia theo tỷ lệ.
  - Dòng gốc giữ nguyên đơn giá.
- **Xuất Excel các bảng:** cột "Thuế suất" định dạng % (0,08 → 8%).

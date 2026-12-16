# Chức năng đối chiếu HĐ – doanh thu sàn trong Phần mềm Giá thành (từ 03/12/2026)

Bổ sung cho mục 7 của `02_QUY_TAC_DOI_CHIEU_HOA_DON_BAN_RA.md`. Chức năng làm theo đặc tả ngày 03/12/2026 của @Lực (xem `03_DAC_TA_DOI_CHIEU_HD_SAN.md`).

- **Vị trí:** tab Bán hàng / Xuất kho → nút "⇄ Kiểm tra HĐ – doanh thu sàn" (địa chỉ #doi-chieu-hoa-don-san).
- **Màn hình:** 4 ô nạp file xếp 2×2 (thêm ô ⑤ HĐ thay thế xuất về tháng trước) và một nút "Kiểm tra & xuất Excel". Màn hình chỉ báo lỗi. Phần mềm không lưu dữ liệu đối chiếu; chỉ lưu Cấu hình khi bấm "Lưu cấu hình".
  1. **File lũy kế.** Nhận file do phần mềm này xuất (có sheet ẩn `_trang_thai`) hoặc file chốt cũ. Với file chốt cũ, phần mềm tìm sheet theo tên.
  2. **Sổ MISA.** Cột bắt buộc: Ngày hóa đơn, Số hóa đơn, Số đơn hàng, Mã khách hàng, Doanh số bán, Chiết khấu, Thuế GTGT, Giá trị trả lại.
  3. **Thư mục TikTok.** Gian hàng nhận theo tên thư mục con.
  4. **Thư mục Shopee.** Gồm Income.xlsx và Shopee.xlsx.
  5. **HĐ thay thế xuất về tháng trước.** Cột bắt buộc: Số đơn hàng, Số hóa đơn, Ngày hóa đơn, Doanh số bán, Chiết khấu, Thuế GTGT, Số HĐ bị thay thế, Ngày HĐ bị thay thế, Tổng tiền HĐ bị thay thế.
- **Đặc điểm file thật đã gặp:**
  - Shopee Adjustment ghi "Loại điều chỉnh | Mô tả".
  - Shopee "Doanh thu" ghi sai vùng dữ liệu (dimension = A1).
  - TikTok để số dạng chữ.
  - File chốt cũ có cột công thức không lưu giá trị.
- **File xuất, 7 sheet theo yêu cầu KT:**
  1. Tổng hợp theo tháng (bảng A–B–C, bảng D; đã bỏ mục E).
  2. Cần xử lý (có Số/Ngày/Số tiền HĐ xử lý; Tình trạng xử lý ghi ngắn: trống / "Còn tồn" / "Đã xử lý Tmm – …").
  3. HĐ Tnn chờ đối chiếu Tnn+1.
  4. Chi tiết ⑤ lệch thời điểm.
  5. Shopee cộng 2 file.
  6. Đơn người bán cá nhân.
  7. Trùng khấu trừ cá nhân.

  Ngoài ra có 2 sheet ẩn: "Đơn Shopee đã bán (ẩn)" và `_trang_thai`. Tháng ghi dạng "Txx" (không năm).
- **Định dạng file xuất:** Aptos 10, kẻ khung, cột tự canh, tiêu đề cột xuống dòng, màu nhóm cột như file chốt, dòng Cộng đậm.
- **Quy tắc đã thống nhất theo file test cập nhật T11:**
  - **Cột ④:** HĐ cuối tháng trước lệch giá trị (A4/A6) → ④ ghi ở tháng HĐ gốc. Trường hợp khác ghi ở tháng phát hiện.
  - **HĐ cuối tháng trước không thấy trên sàn:** xếp C3, kể cả HĐ giá trị 0. Chỉ xếp C2 khi có HĐ điều chỉnh về 0.
  - **Đơn tồn đã xử lý:** giữ mã và số liệu lúc phát hiện. Trừ số đếm A/B ở tháng phát hiện.
  - **Sheet Shopee cộng 2 file và sổ đơn Shopee đã bán:** chỉ tính đơn bán thành công.
  - **HĐ thay thế xuất về tháng trước:** thay đổi HĐ của tháng gốc (theo dõi riêng `_ttD`), tháng cũ khác chỉ chuyển giữa ①–⑤.
- **NGHIỆM THU 04/12/2026:** cuốn chiếu từ file chốt T07–T10 + T11 khớp file "test cap nhat":
  - Sheet 1: 0 ô lệch. Sheet 2: 503 dòng.
  - Các sheet HĐ chờ, trùng khấu trừ, Shopee cộng 2 file và nhật ký khớp.
  - Còn khác 2 đơn B2 có HĐ cuối T10: phần mềm hiện cả số tiền HĐ T10 ở sheet 2, file test hiện 0. Số tổng hợp không đổi.

## Chi tiết ⑤ lệch thời điểm (sheet 4 của file xuất)

- Đặc tả ở mục 8.1 của doc đặc tả. 1 dòng = 1 đơn × 1 tháng có ⑤ ≠ 0. Tổng theo Sàn × Tháng = cột ⑤ sheet 1. Mỗi đơn cộng các tháng = 0.
- **Cuốn chiếu:** đọc sheet chi tiết ⑤ của file tháng trước (tìm theo tên "lệch thời điểm"), giữ nguyên dòng cũ. Thêm dòng tháng mới và dòng điều chỉnh tháng cũ:
  - HĐ cuối tháng trước đã quyết toán: chuyển ② sang ⑤.
  - Đơn tồn sheet 2 đã xử lý: chuyển sang ⑤.
- **Bộ test:** phần mềm chạy T11 thêm **6.082 dòng**, trong đó **25 dòng điều chỉnh**. ⑤ T11: TikTok −485.984.488, Shopee −39.435.600, khớp sheet 1. Tổng từng đơn = 0.

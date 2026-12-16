# Ghi chú giá thành & kế toán – Việt Phước (cập nhật 16/12/2026)

## 1. Chi phí 622 / 6277 năm 2026 (nhập 04/12/2026)
Nguồn: sổ chi tiết MISA TK 622, 6277 năm 2026 (`data/nguon_tai_len/TK_622_6277.xlsx`). Nhập vào màn hình Chi phí 622/627 bằng migration `vpCP2026()` (chỉ điền tháng còn trống).

| Tháng | 622 Lương + BH | 6277 Điện |
|---|---:|---:|
| T01 | 51.291.500 | 13.867.230 |
| T02 | 36.439.000 | 4.500.197 |
| T03 | 39.008.000 | 7.160.883 |
| T04 | 44.778.000 | 6.790.017 |
| T05 | 104.701.000 | 6.107.173 |
| T06 | 98.561.000 | 78.657.602 |
| T07 | 77.763.000 | 76.342.690 |
| T08 | 77.974.000 | 62.018.342 |
| T09 | 75.096.000 | 74.807.743 |
| T10 | 68.125.000 | 83.909.855 |
| T11 | 78.315.000 | – |

- Không nhập vào 627: gia công phun sơn đế Cty Vĩnh Thuận 316.995.000 (đã có ở Thanh toán HKD gia công, khâu Sơn đế).
- Điểm cần kiểm tra trên sổ MISA:
  - 622 và 6277 có số dư đầu năm 2026 (622: 203.860.800; 6277: 38.132.579 – dòng "Số dư đầu kỳ", cột J của sổ chi tiết). TK loại 6 không có số dư → kiểm tra kết chuyển năm 2025.
  - Năm 2026 chưa có bút kết chuyển 622/627 → 154.
  - Vĩnh Thuận T04 253.987.500 không thấy trên 6277.
  - Điện 02/01 có thể là T12/2025; T10 thiếu điện Bình Phú; T11 chưa có điện.

## 2. Giá vốn cao hơn giá bán T01–T02 (08/12/2026)
- Phần mềm chia toàn bộ 622 cho lệnh hoàn thiện (khâu 5) theo số đôi.
- T01: 622 = 51.291.500 / 427 đôi hoàn thiện = 120.121 đ/đôi → 20/23 dòng bán T01 dưới giá vốn (vd TP_DB giá vốn 133.641, giá bán 49.000).
- T02: 36.439.000 / 582 đôi = 62.610 đ/đôi → 3/13 dòng.
- Từ T03 bình thường (2.000–5.800 đ/đôi).
- Hướng xử lý đề xuất (chờ KT chọn): (1) chia 622 cả khâu đổ đế; (2) mức trần 622/đôi, phần vượt Nợ 632 / Có 622 (tinh thần VAS 02 đoạn 12); (3) tách lương quản lý/chạy thử sang 642.
- Dưới giá vốn lý do khác: T07 TP_GLN/GLNCN (giá BTP_GLN tăng 57k → 123k); T08 TP_DN_CNL trả lại −331.481 (nghi gõ sai); T10 đế D013 (NVL tăng giá).

## 3. Gia công HKD trên MISA (16/12/2026)
- Đối tượng tập hợp chi phí trên MISA = mã thành phẩm/BTP nhập kho (giống mã trong phần mềm).
- Ghi nhận hằng ngày từng HKD: **Nợ 6277 (đối tượng THCP = mã nhập kho) / Có 331 (HKD)** → vừa khớp công nợ/thanh toán HKD, vừa tập hợp thẳng vào giá thành mã đó (không phân bổ). Theo TT 99/2025, chi phí thuê ngoài gia công phục vụ sản xuất tập hợp vào 154 (có thể ghi thẳng Nợ 154).
- Phần mềm: File tải dữ liệu kế toán → tab **Chi phí gia công HKD** (sheet "GC HKD"): lấy từ Bảng kê mua HKD, mỗi HKD mỗi ngày 1 chứng từ (số `GCyymmdd-nn`), mỗi mã 1 dòng; kiểm tra "Khớp giá thành" với tiền gia công trong giá thành. TK mặc định 6277/331 (Thiết lập). Mã NCC của HKD nhập qua nút "Mã NCC của HKD".
- Vĩnh Thuận (có HĐ GTGT) ghi riêng: Nợ 6277/154 (đối tượng = mã đế sơn), Nợ 1331 / Có 331.
- File tải kế toán còn thiếu (chờ mẫu nhập khẩu MISA): phân bổ 622/627 theo đối tượng (Nợ 154 / Có 622, 627) và sheet đối chiếu giá thành theo mã.
- Đã bỏ khỏi phần mềm phần gia công vải gửi đi / nhận về (công ty không phát sinh).

# Nhật ký cập nhật – Phần mềm Giá thành KH Thảo Vy

Mỗi phase ghi: ngày, phiên bản artifact trên claude.ai, commit trên nhánh `them-phan-mem-gia-thanh-thao-vy`, những gì thay đổi và tệp mã nguồn liên quan (trong `src/`).

---

## Phase 16/12/2026 – Giá mua/bán, Giá thành, Tổng hợp 154, File tải ASP

- **Phiên bản artifact:** `1797329080-6a24` (trước đó: `1794993741-9524`)
- **Commit:** `e30c033` (sau commit `56ecdf6` – tách mã nguồn theo màn hình)
- **Kiểm tra:** `node tools/build.js --check` → `artifact/index.html` giống từng byte bản đang chạy; mở đủ 21 màn hình + tab con không lỗi JavaScript.

### 1. Chênh lệch đơn giá mua / bán (Cảnh báo, tab Mua hàng, tab Bán hàng)
Công thức cũ có 4 lỗi: lấy **bình quân cộng** các đơn giá (không theo số lượng); ở tab Mua/Bán tính **ngược dấu** (BQ − giá dòng) và **chia cho giá dòng**; bình quân theo **kỳ đang xem**; dòng trả hàng / thành tiền 0 vẫn được tính.

Công thức mới (dùng chung cho cả 3 nơi):
| Mục | Cách tính |
|---|---|
| Đơn giá dòng | Thành tiền ÷ Số lượng (bán hàng: Doanh số ÷ Số lượng) |
| Giá BQ năm | Σ thành tiền ÷ Σ số lượng các dòng hợp lệ **cả năm** của cùng mã (bình quân gia quyền) |
| Chênh lệch | Đơn giá dòng − Giá BQ năm |
| Tỷ lệ | Chênh lệch ÷ Giá BQ năm (dương = cao hơn BQ, âm = thấp hơn, hiện (x) đỏ) |
| Kỳ của dòng mua | theo **Ngày hóa đơn** (chưa có thì ngày nhập kho) |
| Dòng bị loại | Số lượng ≤ 0 hoặc thành tiền ≤ 0 (trả hàng, hàng tặng) |

Bảng rủi ro Tổng quan / Cảnh báo vẫn đếm số dòng lệch theo tháng nhưng so với **BQ năm**. Hướng dẫn đã ghi công thức.
Tệp: `screens/tong-quan/canh-bao-gia-rui-ro.js` (hàm `pxDate`, `pxTT`, `pxVal`, `priceRef`, `priceDiff`, `priceDevRows`), `screens/nhap-lieu/cau-hinh-luoi.js`, `screens/canh-bao/canh-bao.js`, `screens/huong-dan/huong-dan.js`.

### 2. Định mức & NVL thay thế – thêm cột ĐVT
- **Định mức:** cột **ĐVT** sau Tên NVL.
- **NVL thay thế:** cột **ĐVT gốc** (sau Tên NVL gốc) và **ĐVT thay thế** (sau Tên NVL thay thế).
- ĐVT lấy tự động từ Danh mục hàng (không sửa tại chỗ).

Tệp: `screens/nhap-lieu/cau-hinh-luoi.js`.

### 3. Hộp ↩ Bỏ chuyển kho – lọc theo khoảng ngày
- Thanh lọc: **Từ ngày – Đến ngày – Lọc theo** (*Ngày nhập kho mới (đã chuyển)* / *Ngày nhập kho gốc*); đổi là danh sách cập nhật ngay, hiện số dòng.
- Khoảng ngày mặc định theo kỳ đang xem (cả năm → 01/01–31/12; tháng → đầu–cuối tháng; mở từ hộp kết quả tính → tháng vừa tính).
- Thêm cột **ĐVT**.

Tệp: `screens/can-doi-nvl/xu-ly-nvl-am.js` (`movedRows(inK, by)`, `kyRange`, `undoTransferDialog(ky, after)`), các nơi gọi: `core/luoi-nhap-lieu.js`, `screens/can-doi-nvl/tong-hop-theo-mat-hang.js`, `core/chay-tinh-gia-thanh.js`.

### 4. Màn hình Giá thành
- Chỉ còn **2 tab: Theo thành phẩm, Chi tiết** (bỏ *Theo lệnh sản xuất*, *Nhật ký xuất vật tư*). Xuất Excel theo tab đang mở.
- Nút **🗑 Xóa dữ liệu** (cạnh ▶ Tính giá thành): chọn tháng, *Tháng này và các tháng sau* / *Chỉ tháng này*; tick **Xóa chuyển kho** (trả phiếu về ngày nhập gốc), **Xóa cân đối NVL** (kể cả nhập tay), **Xóa lệnh sản xuất** (kể cả lệnh kế hoạch; cân đối của lệnh xóa theo), **Xóa toàn bộ**; hiện số phiếu/dòng/lệnh; xác nhận lần 2; bỏ qua tháng đã khóa. Giải thích từng mục để ở chú thích khi rê chuột.

Tệp: `screens/gia-thanh/gia-thanh.js` (`deleteCalcDialog`).

### 5. Hộp ▶ Tính giá thành
- Giao diện gọn: **Tháng** + nhãn **Năm**, ô tick **Đề xuất lại từ đầu** (giải thích ở chú thích), dòng trạng thái *Đã đề xuất / Chưa đề xuất / 🔒 Đã khóa · Công suất x kg* (công suất = Σ mẻ × SL TP/mẻ của tháng).
- **Tính theo từng tháng:** chọn tháng nào thì tính, đề xuất, cân đối tháng đó (các tháng trước chỉ chạy lại để lấy tồn đầu kỳ).
- Giữ lựa chọn **Cả năm (chỉ tính, không đề xuất)**.
- **Đề xuất lại từ đầu** chỉ xóa **từ tháng chọn đến hết tháng 12 cùng năm tài chính** (không đụng năm sau, tháng đã khóa).

Tệp: `core/chay-tinh-gia-thanh.js` (`runCalc`), `screens/de-xuat-san-xuat/ap-dung-de-xuat.js` (`undoCore`), `screens/huong-dan/huong-dan.js`.

### 6. Tổng hợp năm – tab mới *Tổng hợp 154 theo tháng*
Hai tab: **Theo tháng** (bảng cũ) và **Tổng hợp 154 theo tháng**: chỉ tiêu × T1…T12 + Cả năm:
dở dang đầu kỳ (154) · 621 · 622 · 627 · Tổng chi phí phát sinh · dở dang cuối kỳ (154) · Giá thành TP nhập kho (154 → 155) · Sản lượng nhập kho · Giá thành BQ/đv · Số lệnh · Kiểm tra chênh lệch (phải bằng 0).
Dở dang = 0 vì giá thành tính theo lệnh hoàn thành trong tháng. Xuất Excel theo tab.

Tệp: `screens/tong-hop-nam/tong-hop-nam.js`.

### 7. File tải dữ liệu kế toán (mẫu ASP)
- **Mua hàng trong nước:** cột *Hình thức mua hàng* = **Mua hàng trong nước nhập kho** (trước ghi nhầm "Chưa thanh toán"); diễn giải phiếu nhập trước HĐ bỏ chữ "nhập kho trước" → *Mua … (HĐ … ngày …)*.
- **Nghiệp vụ khác:** mỗi hóa đơn **1 phiếu NVK** cộng mọi phiếu đã chuyển ngày nhập kho; NVK chỉ ghi ở **tháng của ngày hóa đơn** (hết lặp khi các ngày nhập rơi vào 2 tháng); phiếu nhập vẫn theo tháng ngày nhập kho.
- **Diễn giải – Diễn giải (Hạch toán) – Diễn giải thuế** giống nhau: *Thuế GTGT HĐ [số] ngày [dd/mm/yyyy]*.

Tệp: `screens/file-tai-ke-toan/file-tai-ke-toan.js` (`buildASP`).

### 8. Khác
- Thêm thẻ `<meta name="claude:search">` vào `src/khung-trang.html`.
- `artifact/artifact_manifest.json`: `snapshot_date` = 2026-12-16.

### Phân tích định mức (ngoài phần mềm, chưa nhập vào PM)
Đã so `Dinh_muc_cu_Thao_Vy.xlsx` với định mức trong PM: 290 dòng, 56 dòng khác (35 lệch, 21 chỉ có trong PM). Đề xuất định mức mới (không thấp hơn ĐM cũ, tổng dùng không vượt lượng mua 01–10/2026) và **Hiệu lực từ** theo ngày mua đầu tiên cho 12 NVL mua sau 18/05/2026. File `Dinh_muc_de_xuat.xlsx` đang chờ khách chốt trước khi cập nhật vào PM.

---

## Phase 21/11/2026 – Tách mã nguồn theo màn hình
- **Phiên bản artifact:** `1794993741-9524` · **Commit:** `56ecdf6`
- Tách `index.html` thành `src/` (khung trang, 9 tệp CSS, 22 tệp core, 18 thư mục màn hình), `tools/build.js` ghép lại, `tests/kiem_tra_man_hinh.js`, tài liệu `docs/05_CAU_TRUC_MA_NGUON.md`.

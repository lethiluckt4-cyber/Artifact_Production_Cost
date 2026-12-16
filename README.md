# Artifact_Production_Cost – Phần mềm Giá thành Công ty Thiên Hồng

Bộ **artifact hoàn chỉnh** của Phần mềm Giá thành (bản chạy trên claude.ai), kèm **đầy đủ dữ liệu**: dữ liệu demo năm 2026 và ảnh chụp dữ liệu thật ngày 04/11/2026. Mục đích là dùng làm mẫu (mockup) để dựng hệ thống.

- Phần mềm chạy là một tệp HTML duy nhất (HTML + CSS + JavaScript thuần), không cần máy chủ. Mã nguồn được tách ở `src/` theo từng phần / từng màn hình; `build.py` ghép lại thành tệp chạy.
- Logic giá thành đối chiếu khớp file Excel gốc `Gia thanh - 26 TH.xlsx`: 10 tháng 2026, 1.172 lệnh, 24 mã, **0 chỉ tiêu lệch**. Kết quả này đo khi tắt quy tắc sản phẩm lỗi; xem mục *Lưu ý* bên dưới.

> **Nhật ký cập nhật:** xem [`CHANGELOG.md`](CHANGELOG.md) – mỗi phiên bản ghi thay đổi gì, sửa ở tệp nào trong `src/`, lưu ý khi làm app.

## Cấu trúc

```
CHANGELOG.md                  NHẬT KÝ CẬP NHẬT theo phiên bản (mới nhất ở trên)
src/                          MÃ NGUỒN chia theo thư mục – sửa ở đây (xem src/README.md: màn hình nào nằm ở tệp nào)
  index.html                  Khung trang + thứ tự ghép (//@include)
  css/app.css                 Giao diện
  data/seed.json              Dữ liệu demo nhúng sẵn
  js/core/  js/calc/  js/ui/  Phần nền, công thức tính, giao diện dùng chung
  js/screens/                 Mỗi màn hình một tệp (nhap-lieu/, thiet-lap/)
build.py                      Ghép src/ → artifact/index.html (python3 build.py; --check để so khớp)
screens-preview/              Bản xem tĩnh từng màn hình / tab (HTML thuần, mở index.html để duyệt)
artifact/
  index.html                  Bản chạy trên claude.ai – GHÉP TỰ ĐỘNG từ src/, không sửa tay
  index_mau_trong.html        Bản mẫu trống cho công ty khác: không dữ liệu, tên [TÊN CÔNG TY], chưa khai sản phẩm lỗi
  artifact_manifest.json      Khai báo artifact: capabilities db + downloads, bộ sưu tập dữ liệu "gt"
data/
  SaoLuu_GiaThanh_2026-11-16.json   Sao lưu dữ liệu thật ngày 16/11/2026 (dùng để chụp screens-preview)
  SaoLuu_GiaThanh_2026-11-12.json   Bản sao lưu ngày 12/11/2026, đúng định dạng file sao lưu
  SaoLuu_GiaThanh_2026-11-04.json   Bản sao lưu cũ ngày 04/11/2026 (giữ để đối chiếu)
  db_gt/*.json                       Cùng dữ liệu bản 12/11/2026, tách theo từng tài liệu của kho "gt" (tên tệp = id tài liệu)
  demo_2026_seed.json                Dữ liệu demo nhúng sẵn trong index.html (chuyển từ Excel gốc)
  DuLieu_GiaThanh_2026-11-04.xlsx    Toàn bộ dữ liệu hiện tại dạng Excel, đúng mẫu nhập (nhập lại được)
  Mau_Tai_Du_Lieu_GiaThanh.xlsx      Mẫu nhập dữ liệu trống (11 sheet)
  doi_chieu_excel_2026_expected.json Số liệu lấy từ Excel gốc để kiểm tra đối chiếu
  bao_cao_mau_2026-10/               Các báo cáo phần mềm xuất cho tháng 10/2026: Giá thành, NXT, Cảnh báo,
                                     File kế toán ASP, Tổng hợp bán hàng, Tổng hợp năm, Chi phí 622/627
docs/
  00_README_GOI_MAU.md               Mục lục gói mẫu
  01_DAC_TA_CHUC_NANG_VA_MAN_HINH.md Nội dung: kiến trúc, dữ liệu, 19 màn hình, từng cột / nút, tệp nhập – xuất
  02_QUY_DINH_NGHIEP_VU_VA_CONG_THUC.md  Quy định: công thức giá thành, phân bổ, NXT, rủi ro, đề xuất SX, sản phẩm lỗi…
  03_GIAO_DIEN_VA_QUY_UOC_HIEN_THI.md    Hình thức: màu, chữ, bảng, định dạng
  04_HUONG_DAN_XAY_DUNG_CHO_CONG_TY_MOI.md  Bảng câu hỏi, 7 bước dựng lại, chỗ đang ghi cứng, nghiệm thu
  05_NHAT_KY_YEU_CAU_DA_CHOT.md      Các quyết định người dùng đã chốt
  hinh_anh/                          33 ảnh chụp mọi màn hình, tab, hộp thoại
database/                            Database schema PostgreSQL cho hệ thống thật (xem database/README.md)
  01_schema.sql, 02_views.sql        30 bảng + 7 view, đa công ty, trigger khóa kỳ
  03_…, 04_…, 05_….sql               Dữ liệu Thiên Hồng 2026, kết quả tính, công ty DEMO
  nap_database.sh, kiem_tra.sql      Nạp toàn bộ + kiểm tra
  cong_cu/                           Đổi tệp sao lưu .json → SQL; xuất kết quả tính từ mockup
tests/                               Kiểm thử tự động Playwright + extract_th.py (đọc Excel gốc → seed/expected)
```

## Dữ liệu có trong bộ này
| | Số lượng |
|---|---|
| Danh mục hàng | 25 mã (gồm mã mới `BTP_BGK_LOI` – Bánh gấu khô lỗi) |
| Định mức | 24 dòng |
| Mua hàng | 251 dòng (01–10/2026, có 1 dòng tách hóa đơn 00000255) |
| Bán hàng | 457 dòng |
| Lệnh sản xuất | 1.172 lệnh |
| Xuất dùng chung | 6 phiếu (loại 627) |
| Chi phí 622/627 | 9 tháng |
| Lịch nghỉ | 30 ngày |
| Số dư đầu kỳ | 01/2026, 22 mã |
| Thiết lập | Phân bổ 622/627, ngưỡng rủi ro, tham số đề xuất, quy tắc sản phẩm lỗi (7%, 8.000 đ/kg, từ 01/2026) |

## Cách chạy
1. **Xem ngay trên máy:** mở `artifact/index.html` bằng Chrome / Edge. Vào **Tổng quan**, bấm **Nạp dữ liệu năm 2026** để có dữ liệu demo. Chế độ này lưu dữ liệu trong trình duyệt của máy đó.
2. **Nạp đúng dữ liệu hiện tại:** vào **Thiết lập & sao lưu → ⬆ Phục hồi từ file .json**, chọn `data/SaoLuu_GiaThanh_2026-11-12.json`.
3. **Dựng thành artifact trên claude.ai:**
   - Xuất bản `artifact/index.html`, khai báo capabilities theo `artifact_manifest.json`.
   - Mở artifact, rồi phục hồi từ file `.json` như bước 2. Cách khác: ghi từng tệp `data/db_gt/<id>.json` vào bộ sưu tập `gt` với id = tên tệp.
4. **Dựng cho công ty khác:** bắt đầu từ `artifact/index_mau_trong.html` và đọc `docs/04_HUONG_DAN_XAY_DUNG_CHO_CONG_TY_MOI.md`.

## Sửa phần mềm
1. Sửa tệp trong `src/` → `python3 build.py` → mở `artifact/index.html` để thử.
2. Chụp lại bản xem tĩnh: `cd tests && node chup_ban_xem_tinh.js ../data/SaoLuu_GiaThanh_2026-11-16.json`.
3. Chi tiết từng tệp: `src/README.md`.

## Chạy kiểm thử
```
cd tests
npm install            # cài Playwright
npx playwright install chromium
node t_verify_noloi.js # đối chiếu Excel → "Số chỉ tiêu lệch: 0"
node t_views.js        # mở mọi màn hình, không lỗi
node t_comp.js         # sản phẩm lỗi: xem trước / bù hao hụt / hoàn tác
```
Một số kiểm thử (`t_conn.js`, `t_cache.js`) cần máy chủ cục bộ: `cd artifact && python3 -m http.server 8765`.

## Lưu ý
- **Quy tắc sản phẩm lỗi đang áp dụng từ 01/2026 và chưa bù lệnh.** Vì vậy tồn bánh gấu khô các tháng 1–10 hiện âm, và số liệu không còn khớp Excel gốc.
  - Cách xử lý ở **Thiết lập & sao lưu → tab Sản phẩm lỗi**: đổi kỳ áp dụng, hoặc dùng nút **Bù hao hụt cho lệnh đã có** (có xem trước và hoàn tác).
  - Chi tiết xem `docs/02_...` mục 3.6.
- Dữ liệu là số liệu kinh doanh thật của Công ty Thiên Hồng (nhà cung cấp, khách hàng, giá mua / bán). Repo đang để **công khai**: nên chuyển sang riêng tư nếu không muốn người ngoài xem.

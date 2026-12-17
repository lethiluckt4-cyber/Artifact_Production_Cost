# Phần mềm Giá thành – Công ty Việt Phước

Branch `viet-phuoc-gia-thanh`: toàn bộ phần mềm giá thành của Cty Việt Phước (sản xuất giày dép; bán trên sàn TMĐT Shopee/TikTok, COD và bán truyền thống; nhiều công đoạn gia công qua hộ kinh doanh).

- Artifact: "Phần mềm Giá thành – Việt Phước" – https://claude.ai/artifact/LQt1eWY3Vt5QSgTrUpZLyG (slug `9d332d90-a027-4547-9495-c52ea46ed97b`)
- Bản mã nguồn trong branch: version `1797470001-9c77` (17/12/2026).

## Cấu trúc

| Thư mục | Nội dung |
|---|---|
| `artifact/` | Mã nguồn artifact đúng như bản đang chạy: `index.html`, `css/`, `js/core/` (lõi: tiện ích, định nghĩa dữ liệu, lưu trữ, tính giá thành, giao diện, lưới nhập liệu, tải Excel, riêng Việt Phước `12-viet-phuoc.js`, đối chiếu HĐ–sàn `13-doi-chieu-san.js`), `js/pages/` (các màn hình), `data/` (dữ liệu nạp sẵn: thiết lập ban đầu, mua hàng 2026, thanh toán HKD, kết quả 24/11) |
| `data/sao_luu/` | Bản sao lưu dữ liệu phần mềm (JSON, phục hồi được ở Thiết lập & sao lưu → Phục hồi) |
| `data/nguon_tai_len/` | File nguồn kế toán đã gửi để nạp/đối chiếu: sổ chi tiết mua/bán MISA, báo cáo sàn T11, file đối chiếu HĐ–sàn, danh mục VTHH, TK 622/6277, thanh toán HKD… |
| `data/khac/` | Dữ liệu năm 2025 (đã gỡ khỏi artifact) |
| `docs/` | Đặc tả và quy tắc nghiệp vụ, ghi chú giá thành – kế toán |
| `cong_cu/` | Công cụ kiểm thử: `t_kq.py` (Playwright chạy app với bản sao lưu), `rc.py` (tính lại công thức bằng LibreOffice), `doi_chieu_san/` (harness Node cho chức năng đối chiếu HĐ–sàn) |

## Dữ liệu đang chạy
Dữ liệu thật của phần mềm lưu trong kho của artifact (collection `gt`: `items`, `bom`, `c_YYYY-MM` chi phí, `o_…` lệnh, `b_…` bảng kê HKD…). Bản đầy đủ mới nhất lấy bằng **Thiết lập & sao lưu → Sao lưu (.json)** rồi đặt vào `data/sao_luu/`.

## Tài liệu
- `docs/01_PHAN_MEM_DOI_CHIEU_HD_SAN.md` – chức năng đối chiếu HĐ – doanh thu sàn
- `docs/02_QUY_TAC_DOI_CHIEU_HOA_DON_BAN_RA.md` – quy tắc HĐ bán ra, kỳ kê khai, đặc thù sàn
- `docs/03_DAC_TA_DOI_CHIEU_HD_SAN.md` – đặc tả gốc (03/12/2026)
- `docs/04_GHI_CHU_GIA_THANH_VA_KE_TOAN_12-2026.md` – 622/627 năm 2026, giá vốn T01–T02, gia công HKD trên MISA

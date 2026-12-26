# Nhật ký cập nhật – Phần mềm Giá thành KH Thảo Vy

Mỗi phase ghi: ngày, phiên bản artifact trên claude.ai, commit trên nhánh `them-phan-mem-gia-thanh-thao-vy`, những gì thay đổi và tệp mã nguồn liên quan (trong `src/`).

---

## Phase 26/12/2026 (bổ sung 4) – Xóa dòng đã tách: cộng trả về dòng gốc

- **Phiên bản artifact:** `1798257043-138a` (trước đó: `1798255533-1c36`)
- **Kiểm tra:** `node tools/build.js --check` → giống từng byte bản đang chạy; 21 màn hình + tab con không lỗi JavaScript; xóa thử 26 dòng tách trên bản sao dữ liệu: hóa đơn nào cũng giữ đủ số lượng, tiền hàng, tiền thuế. **Không đổi số liệu đã lưu.**

### Mua hàng (theo PM Thiên Hồng)
- **Lỗi cũ:** xóa dòng đã tách là mất luôn số lượng, thành tiền của phần đó, tờ hóa đơn bị thiếu.
- **Nay:** xóa dòng tách (nút ✂ Tách hoặc chuyển kho tự động tách) thì số lượng, thành tiền, tiền thuế tự cộng trả về dòng gốc; đơn giá hóa đơn giữ nguyên. Áp dụng cho cả xóa từng dòng và xóa nhiều dòng đã chọn. Hộp xác nhận báo trước số lượng dòng gốc sau khi cộng.
- Chọn xóa cả dòng gốc lẫn dòng tách: xóa hết, không cộng trả.
- Dòng gốc thuộc kỳ đã khóa: không cho xóa dòng tách, báo mở khóa trước.
- Phiếu chuyển nguyên (không tách): xóa như trước.
- Các dòng tách đã xóa trước bản này không tự khôi phục.

Tệp: `screens/can-doi-nvl/xu-ly-nvl-am.js` (`isSplitRow`, `splitOrig`, `splitBack`, `delPurchases`), `core/luoi-nhap-lieu.js` (`delRow`, xóa nhiều dòng), `screens/huong-dan/huong-dan.js`.

---

## Phase 26/12/2026 (bổ sung 3) – Mua hàng: thành tiền, tiền thuế nhảy ngay khi gõ

- **Phiên bản artifact:** `1798255533-1c36` (trước đó: `1798254957-09f9`)
- **Kiểm tra:** `node tools/build.js --check` → giống từng byte bản đang chạy; 21 màn hình + tab con không lỗi JavaScript. **Không đổi số liệu đã lưu.**

### 1. Mua hàng
- **Sửa trên bảng:** gõ số lượng, đơn giá, thuế suất thì thành tiền, tiền thuế và các cột tự tính nhảy ngay (trước đây bấm Lưu mới nhảy).
- **Form Thêm:** sửa số lượng hoặc đơn giá thì thành tiền, tiền thuế luôn tính lại, kể cả khi đã gõ tay trước đó (trước đây thành tiền đứng yên, tiền thuế lại tính theo số mới).
- Giữ nguyên: sửa thẳng ô Thành tiền trên bảng thì đơn giá tính ngược lại; **Bán hàng** vẫn nhập số lượng + doanh số, đơn giá bán tự tính ra.

Tệp: `core/luoi-nhap-lieu.js`, `core/bieu-mau-them.js` (`refresh`).

### 2. Nghiệp vụ đã xác nhận với khách (không sửa mã)
- **File tải hóa đơn chuyển ngày nhập kho:** phần nhập kho trước ngày HĐ = Không kèm hóa đơn (thuế ở NVK), phần nhập đúng ngày HĐ = Nhận kèm hóa đơn; tổng số lượng, tiền hàng, tiền thuế bằng tờ hóa đơn. Đã đối chiếu 35 hóa đơn thật (tạm tính 8%): khớp cả 35.
- Thảo Vy **không có** trường hợp hóa đơn trước, hàng về sau: file tải chỉ lấy hóa đơn nhập kho **trước** ngày HĐ.

---

## Phase 26/12/2026 (bổ sung 2) – Tách hóa đơn theo đơn giá trên hóa đơn

- **Phiên bản artifact:** `1798254957-09f9` (trước đó: `1798253923-43e2`)
- **Kiểm tra:** `node tools/build.js --check` → giống từng byte bản đang chạy; 21 màn hình + tab con không lỗi JavaScript; thử tách tự động và tách tay: tổng tiền, tổng thuế hai phần bằng tờ hóa đơn, đơn giá giữ nguyên, bỏ chuyển kho gộp lại đúng dòng gốc. **Không sửa các dòng đã tách trước đây.**

**Nguyên tắc (chốt 26/12/2026): đơn giá trên hóa đơn là gốc**, thành tiền tính từ số lượng × đơn giá, không suy ngược đơn giá từ thành tiền.
- **Chuyển kho tự động tách:** phần tách = SL tách × đơn giá hóa đơn (trước chia thành tiền theo tỷ lệ số lượng); phần còn lại = tổng tiền hóa đơn − phần tách; tiền thuế chia theo thành tiền.
- **Nút Tách tay (Mua hàng):** cả hai phần giữ đơn giá hóa đơn (trước đây phần còn lại bị tính lại = thành tiền ÷ số lượng, làm Bỏ chuyển kho có thể không tìm được dòng gốc); sửa thành tiền dòng tách không đổi đơn giá; dòng tách mang theo Mã NCC, Mẫu số, Ký hiệu, thuế suất.
- **Sửa dòng Mua hàng:** chỉ suy ra đơn giá khi người dùng sửa thành tiền lệch quá 1 đồng so với số lượng × đơn giá.
- **File tải ASP:** cột Đơn giá lấy đơn giá ở Mua hàng (trước tính lại = thành tiền ÷ số lượng).

Tệp: `screens/can-doi-nvl/xu-ly-nvl-am.js` (`splitTT`, `applyTransfer`), `core/luoi-nhap-lieu.js`, `screens/nhap-lieu/cau-hinh-luoi.js` (`onEdit`), `screens/file-tai-ke-toan/file-tai-ke-toan.js`, `screens/huong-dan/huong-dan.js`.

---

## Phase 26/12/2026 (bổ sung) – Sửa lỗi đọc số lẻ khi lưu, thuế suất GTGT ở Mua hàng

- **Phiên bản artifact:** `1798253923-43e2` (trước đó: `1798252198-eb11`)
- **Kiểm tra:** `node tools/build.js --check` → giống từng byte bản đang chạy; 21 màn hình + tab con không lỗi JavaScript; Sửa rồi Lưu không đổi gì ở 5 bảng → dữ liệu giữ nguyên; 22 cách gõ số đọc đúng. **Không đổi cấu trúc dữ liệu lưu.**

### 1. ⚠ Sửa lỗi: đọc sai số có dấu phẩy (số lẻ)
- **Lỗi cũ:** số dưới 1.000 có dấu phẩy bị coi là phân cách nghìn: `662,24` → 66224, `35,4` → 354, `0,5` → 5; `0.125` → 125. Bấm **Sửa rồi Lưu** một dòng có số lẻ (dù không sửa ô số) cũng làm sai số lượng, kéo theo thành tiền.
- **Nay:** dấu chấm = phân cách nghìn, dấu phẩy = số lẻ; vẫn nhận `662.24`, `0.125`, `1,234.5`, `1,234,567`.
- **Khi Lưu** chỉ ghi ô số người dùng thật sự sửa; ô không sửa giữ nguyên số gốc (không lấy lại số đã làm tròn trên màn hình).
- **Nhập / dán từ Excel** dạng chữ: xét cả bảng để biết kiểu Việt hay kiểu Anh; `1,234` không rõ kiểu thì hiểu là 1234 như trước.
- Rà số liệu ngày 26/12/2026: Mua hàng, Bán hàng, Định mức, Lệnh sản xuất thực tế, Cân đối NVL – chưa thấy dòng sai do lỗi này.

Tệp: `core/tien-ich.js` (`num`, `numStyle`, `numImp`), `core/luoi-nhap-lieu.js` (`numTxt`, `saveRow`), `screens/tai-du-lieu/tai-du-lieu.js`.

### 2. Mua hàng – Thuế suất GTGT (%) và Tiền thuế GTGT
- Gõ tay **8** → bảng hiện **8%** → file tải ASP ghi **8**. Nhận cả `8%`, `0,08` (ô Excel định dạng %). Gõ 0 = không chịu thuế; để trống = chưa nhập.
- **Sửa lỗi tiền thuế không tự tính** (khai báo `onEdit` bị trùng nên đoạn tính thuế không chạy): nay tự tính khi sửa thuế suất, số lượng, đơn giá, thành tiền; sửa tay ô tiền thuế thì giữ số đã sửa.
- Xuất Excel: cột thuế suất ghi kiểu 8%.

Tệp: `screens/nhap-lieu/cau-hinh-luoi.js` (`show`, `phai`, `onEdit(r,k,ks)`), `core/luoi-nhap-lieu.js`, `core/xuat-excel.js`.

### 3. File tải hóa đơn chuyển ngày nhập kho
- % thuế 0,08 / 8% / 8 đều hiểu là 8 (`tsPct`); trước đây 0,08 bị tính thành 0,08%.
- Dòng chỉ có tiền thuế, thiếu % thuế: tự nhận 5 / 8 / 10%.

Tệp: `screens/file-tai-ke-toan/file-tai-ke-toan.js`.

---

## Phase 26/12/2026 – File tải kế toán theo nghiệp vụ Thiên Hồng, sửa ngày trong file Excel

- **Phiên bản artifact:** `1798252198-eb11` (trước đó: `1798098405-c205`)
- **Kiểm tra:** `node tools/build.js --check` → giống từng byte bản đang chạy; 21 màn hình + tab con không lỗi JavaScript; mở lại 74.855 ô ngày trong các file xuất ra, không ô nào lệch. **Không đổi cấu trúc và số liệu đã lưu.**

### 1. Sửa lỗi: ngày trong mọi file Excel bị lùi 1 ngày
Thư viện ghi Excel ghi ngày theo giờ UTC, nên ở Việt Nam (UTC+7) ngày 01/08 thành 31/07 17:00 trong file. Nay ghi đúng ngày. Lỗi có từ trước → **file đã xuất trước đây (nhất là file tải ASP) cần xuất lại**.

Tệp: `core/xuat-excel.js` (`xlDay`, `xlDayS`, `xlDayD`).

### 2. File tải hóa đơn chuyển ngày nhập kho (theo PM Thiên Hồng, chốt 26/12/2026)
- **Lấy hóa đơn theo tháng nhập kho trước**, mỗi hóa đơn trọn bộ (phần nhập trước, phần còn lại, NVK) dù ngày HĐ ở tháng sau. Thay cách cũ: phiếu nhập theo tháng nhập, NVK theo tháng hóa đơn.
- **1 tờ hóa đơn = Ngày HĐ + NCC + Số HĐ** (`hdKey`, giữ nguyên) – số HĐ trùng không bị gộp.
- **Số phiếu nhập** `NK<yymmdd>-<số HĐ>`, phiếu tiếp theo `-1`, `-2`; **NVK** `NVK<yymmdd>-<số HĐ>`.
- **Kiểm tra số chứng từ** (cả XK NVL, NK TP): quá 20 ký tự hoặc trùng số phiếu (so bỏ số 0 đầu) → báo đỏ, hỏi lại trước khi xuất. Báo thêm số hóa đơn chưa có % thuế.
- **TK kho thành phẩm 1551** (mã kho vẫn 155), áp cho NK TP và Mua hàng.
- **Diễn giải:** *Tên hàng - Số HĐ … (dd/mm/yyyy)*; NVK: *Thuế GTGT hàng nhập kho trước hóa đơn - Số HĐ … (dd/mm/yyyy)*.
- **Nhiều thuế suất:** NVK mỗi thuế suất 1 dòng; thuế tính trên tổng từng thuế suất, phần lẻ dồn vào dòng lớn nhất. TK 1331 chỉ ghi ở dòng có thuế.
- Dòng **nhập kho trước ngày hóa đơn nhưng nhập tay** (không qua Chuyển kho) cũng được tính; cột *Mua hàng chưa HĐ* theo cùng quy tắc (`isMovedHD`).
- Tiêu đề và dòng tổng (`x`) theo mẫu ASP; ô **Tìm số hóa đơn** dùng chung 4 tab con (chỉ lọc phần xem).
- **Đối chiếu HĐ** cộng lại từ chính các dòng của 2 sheet rồi so với Mua hàng.
- Giữ của Thảo Vy: DS HĐ chuyển ngày 16 cột, cột Kết quả, sửa % thuế từng hóa đơn. Không lấy: dòng nhập sản phẩm lỗi.

Tệp: `screens/file-tai-ke-toan/file-tai-ke-toan.js` (`buildASP`, `ctIssues`, `tkOfKho`), `core/trang-thai.js`.

### 3. Xuất thêm NVL
Đổi tên *Ngày xuất kho* → **Ngày đưa ra đề xuất** (ô nhập, danh sách phiếu, thông báo). Cách tính không đổi.

### 4. Hướng dẫn
Thêm mục *File tải hóa đơn chuyển ngày nhập kho (4 sheet)*; cập nhật tên ô ở mục Xuất thêm NVL.

---

## Phase 24/12/2026 – Đề xuất 2 bước, Kiểm tra đề xuất, Tỷ trọng NVL, kiểu Excel mới, cảnh báo NXT

- **Phiên bản artifact:** `1798098405-c205` (trước đó: `1797925806-8f3c`)
- **Kiểm tra:** `node tools/build.js --check` → giống từng byte bản đang chạy; 21 màn hình + tab con không lỗi JavaScript; chạy thử đề xuất T5–T10 trên bản sao dữ liệu; mở lại các file Excel xuất ra để đối chiếu kiểu chữ và số dòng.

### 1. Xếp mẻ đều theo ngày (hết dồn cuối tháng)
Trước đây mẻ đề xuất được xếp từ ngày làm việc cuối tháng lùi về. Nay:
- Chia đều cho các ngày làm việc; ngày bán nhiều thì sản xuất sớm hơn để thành phẩm không âm theo ngày; NVL chính chưa về thì dời sang ngày NVL về; không vượt Lần/ngày.
- Thử T5–T10: mẻ rơi vào 5 ngày cuối tháng từ 28–91% còn 12–17%; số mã × ngày thành phẩm âm giảm mạnh (T7: 271 → 35).

Tệp: `screens/de-xuat-san-xuat/ap-dung-de-xuat.js` (`planDays`, `pdBal`), `de-xuat.js`.

### 2. Đề xuất sản xuất chạy 2 bước
**Lỗi cũ:** tháng không có lệnh kế hoạch thì lúc đề xuất chưa có số xuất dùng → không tính được số ngày tồn → bước "NVL chính tồn lâu" không bao giờ chạy.
- **Bước ①** bù thành phẩm âm (và giảm mẻ nếu có), áp dụng, tính lại. **Bước ②** tăng mẻ để đưa NVL chính (nhóm NVLC) tồn quá mốc (75 ngày) ra sản xuất.
- NVL dư chia **từng mẻ** cho thành phẩm còn ít ngày bán nhất → mã bán nhiều nhận nhiều mẻ, các mã dùng chung NVL đều có hàng.
- NVL tỷ trọng ≤ 10% dù thiếu / âm vẫn cho đề xuất. Không giới hạn theo tồn thành phẩm, trừ: thành phẩm chưa bán lần nào; NVL dư chỉ chiếm ≤ 10% trong thành phẩm và thành phẩm đã đủ 30 ngày bán.
- Vai trò chính / phụ xét theo **tỷ trọng trong từng thành phẩm**; nhóm NVLC chỉ quyết định mã nào được xét tồn lâu.

Tệp: `de-xuat.js` (`buildProposal(p, step)`, `TP_DU_BAN`), `ap-dung-de-xuat.js` (`runProposal`), `core/chay-tinh-gia-thanh.js`.

### 3. Nút 🔍 Kiểm tra đề xuất (màn hình Nhập – Xuất – Tồn) – mới, chỉ xem
- **Tab NVL còn nhiều:** mỗi dòng một NVL × thành phẩm: tăng thêm được mấy mẻ, vì sao, cách xử lý (kể cả phiếu mua tháng sau). Mặc định hiện NVL chính tồn trên mốc; chọn được tất cả NVL chính; ô tìm tra mã bất kỳ.
- **Tab Theo thành phẩm:** từng NVL và năng lực đủ làm mấy mẻ, dòng nào chặn; ô **Thử thêm số mẻ** báo thiếu gì, thiếu bao nhiêu, tồn sau khi thêm bằng mấy ngày bán.

Tệp: `screens/de-xuat-san-xuat/kiem-tra-de-xuat.js` (mới, thêm vào `manifest.json` / `dev.html`), `nhap-xuat-ton.js`.

### 4. Định mức – cột Tỷ trọng %
= (SL NVL/lần × giá vốn NVL) ÷ tổng giá trị NVL của 1 mẻ, theo giá vốn kỳ đang xem; mỗi thành phẩm cộng đủ 100%. NVL trong từng thành phẩm xếp từ tỷ trọng cao xuống thấp. NVL chưa có giá vốn ghi "chưa có giá".

Tệp: `screens/nhap-lieu/cau-hinh-luoi.js` (`numX`, `tipX`, `sortKeyX`), `core/luoi-nhap-lieu.js`.

### 5. Xuất Excel – kiểu chung cho mọi file
- Cỡ chữ 10,5; dòng cao 20; kẻ khung vùng dữ liệu; tiêu đề canh giữa, in đậm; dòng tổng và cột tổng in đậm; dòng đậm – dòng nhạt xen kẽ.
- **Sửa lỗi thiếu dòng:** bảng nhập liệu dài (Mua hàng, Bán hàng, Lệnh SX kế hoạch, Cân đối NVL) chỉ xuất 400 dòng đầu, NXT Chi tiết chỉ 1.500 dòng → nay xuất đủ. File đã xuất trước đây nên xuất lại.
- **Giá thành theo TP:** sửa thứ tự cột (621 / 622 / 627 / 154 bị đưa lên trước Mã TP); thêm dòng Tổng cộng cho cả 2 file Giá thành.
- File tải ASP: tiêu đề đậm đúng dòng tiêu đề (không phải dòng 1); nội dung, thứ tự cột không đổi.

Tệp: `core/xuat-excel.js` (`saveWb`, `exportAllRows`), `file-tai-ke-toan.js`, `gia-thanh.js`, `tai-du-lieu.js`, `luoi-nhap-lieu.js`, `nhap-xuat-ton.js`.

### 6. Cảnh báo tồn kho trên Nhập – Xuất – Tồn
- Cột *Trạng thái rủi ro* → **Cảnh báo tồn kho**, câu theo mẫu *tình trạng: việc cần làm*, tính tại một nơi (`nxtStatus`) cho tháng / khoảng ngày / cả năm, đúng theo kỳ đang xem.
- Mốc NVL chính lấy chung *Mốc NVLC tồn lâu* (trước là 90 ngày cố định). Thành phẩm tồn > 30 ngày bán: "đẩy mạnh bán" thay cho "Giảm SX".
- NVL tồn cuối = 0: chỉ cảnh báo khi đang bị cân đối → **Hết hàng: (Đang bị CĐNVL)**; không bị cân đối thì để trống.
- Thêm "Có tồn nhưng kỳ này không dùng".

Tệp: `core/tinh-toan.js` (`NXT_ST`, `nxtStatus`, `nxtCdSet`, `nxtDmSet`), `core/tro-giup-man-hinh.js`, `nhap-xuat-ton.js`, `canh-bao.js`.

### Ghi nhận khác
- Trang Hướng dẫn cập nhật cho cả 6 mục.
- Dữ liệu (khách tự đổi): Bột mì, Bột năng chuyển từ nhóm NVLC sang NVL.
- Muốn áp dụng cách đề xuất mới cho các tháng cũ: Tính giá thành từ tháng 5, tick **Đề xuất lại từ đầu** → ① Chuyển kho → ② Cân đối, lần lượt từng tháng.

---

## Phase 22/12/2026 – Xuất thêm NVL vào lệnh sản xuất, Xóa dữ liệu làm mới số liệu ngay

- **Phiên bản artifact:** `1797925806-8f3c` (trước đó: `1797469137-d021`)
- **Kiểm tra:** `node tools/build.js --check` → giống từng byte bản đang chạy; 21 màn hình + tab con không lỗi JavaScript; thử tạo / sửa / xóa phiếu xuất thêm, ô tìm Mã NVL, giới hạn % và tồn kho.

### 1. Xuất thêm NVL vào lệnh sản xuất (cân đối số dương) – tính năng mới
Dùng khi đã tính giá thành xong, rà lại thấy thực tế một NVL dùng **nhiều hơn định mức** nhưng **không đổi định mức**. Phần xuất thêm cộng vào lượng xuất của lệnh SX → 621 tăng → giá thành tăng, tồn NVL giảm.
- **Ở đâu:** Xuất dùng chung → tab mới **➕ Xuất thêm vào lệnh SX** (tab cũ đổi tên "Xuất dùng chung (627 / 641)") → nút **➕ Xuất thêm NVL**.
- **Ô nhập:** Mã NVL (gõ mã hoặc tên, không cần dấu → danh sách lọc 3 cột Mã NVL | Tên NVL | ĐVT, chọn bằng chuột hoặc ↑ ↓ Enter; chỉ NVL có trong định mức), Ngày xuất kho, Lệnh SX từ ngày – đến ngày, Thành phẩm (Tất cả hoặc tick nhiều mã), Tổng SL, Lý do. Các ô rộng bằng nhau, không kẻ khung nhóm.
- **Cách chia:** theo tỷ lệ lượng NVL lệnh đang xuất (lệnh dùng nhiều nhận nhiều); phần chưa chia được dồn sang lệnh còn tồn / còn hạn mức.
- **2 giới hạn an toàn:** mỗi lệnh tối đa **x% lượng theo định mức** (mặc định 10%, đổi ở Thiết lập & sao lưu → *Xuất thêm NVL vào lệnh sản xuất*); không xuất thêm khi tồn kho tại ngày lệnh không đủ (không làm NVL âm).
- **Bảng xem trước:** dòng "Đề nghị X → xuất được Y vào N lệnh; tối đa có thể xuất thêm Z"; cột Ngày xuất NVL, Lệnh SX, Thành phẩm, SL theo định mức, SL đang xuất, Tỷ lệ chia, Tối đa x% ĐM, Tồn còn xuất được, Xuất thêm (có chú thích khi rê chuột). Nếu Y < X nút đổi thành **Lưu phần xuất được (Y)**.
- **Lưu:** mỗi lần là một phiếu **XTyyyy-mm.dd-nn** (theo ngày xuất kho); mỗi lệnh một dòng Cân đối NVL số dương, lý do "Xuất thêm …". Bảng `adjustments` thêm 2 trường `xt` (số phiếu), `ngayXT`.
- **Danh sách phiếu:** Số phiếu, Ngày xuất kho, Lệnh từ / đến ngày, Mã – Tên NVL, ĐVT, Thành phẩm, Số lệnh, SL xuất thêm, Lý do, **Sửa / Xóa** (tháng khóa → 🔒). Sửa không xóa dòng cũ cho đến khi bấm Lưu.
- **Giá thành → Chi tiết:** thêm cột **Xuất thêm**; cột *Cân đối* không gồm phần xuất thêm.
- **Đề xuất lại từ đầu** và **Xóa dữ liệu → Xóa cân đối NVL** xóa luôn các phiếu xuất thêm của các tháng đó.

Tệp: `screens/xuat-them/xuat-them.js` (mới, thêm vào `manifest.json` / `dev.html`), `core/luoi-nhap-lieu.js` (tab), `core/tinh-toan.js` (`xtMap`, trường `xt` của dòng lệnh), `core/dinh-nghia-du-lieu.js`, `screens/gia-thanh/gia-thanh.js` (cột Xuất thêm), `screens/thiet-lap/thiet-lap.js` (`xtMaxPct`).

### 2. Nút 🗑 Xóa dữ liệu (Giá thành) – làm mới số liệu ngay
Sau khi xóa, bộ nhớ tạm giá thành / kho được xóa luôn → Nhập – Xuất – Tồn (kể cả nhập kho thành phẩm), Giá thành, Chi phí… bỏ ngay phần đã xóa, không còn hiện số cũ. Bấm **▶ Tính giá thành** để tính và đề xuất lại. Bỏ các dòng ghi chú chữ nhỏ trong hộp, chuyển thành chú thích khi rê chuột.

Tệp: `screens/gia-thanh/gia-thanh.js` (`deleteCalcDialog`).

### 3. Trang Hướng dẫn
Thêm mục riêng **Xuất thêm NVL vào lệnh sản xuất (cân đối số dương)**: dùng khi nào, ở đâu, các bước, cách chia, 2 giới hạn, ý nghĩa 6 cột bảng chia, ví dụ Bột hành tím (ĐM 26,88 kg → tối đa 2,688 kg), sửa / xóa phiếu và quan hệ với Đề xuất lại từ đầu.

Tệp: `screens/huong-dan/huong-dan.js`.

---

## Phase 17/12/2026 (bổ sung) – Cột "Mua hàng chưa HĐ" khớp File tải ASP

- **Phiên bản artifact:** `1797469137-d021` (trước đó: `1797467825-4b14`)

Cột **Mua hàng chưa HĐ** (tab Mua hàng) trước đây tính theo nhóm *hóa đơn + mã hàng* và theo "có ngày nhập gốc", nên lệch với cách File tải ASP phân loại. Nay dùng chung quy tắc theo **cả tờ hóa đơn** (`hdKey` = ngày HĐ | NCC | số HĐ, `isMovedHD` = đã chuyển nhập kho **về trước ngày hóa đơn**):
| Dòng | Cột "Mua hàng chưa HĐ" | File tải ASP |
|---|---|---|
| Chuyển nhập kho về trước ngày HĐ (chuyển cả dòng hoặc phần tách) | **x - Số HĐ** (không có số HĐ → **x**) | Mua hàng trong nước: *Không kèm hóa đơn*, không thuế → thuế khai NVK |
| Các dòng còn lại của hóa đơn đó (kể cả dòng chuyển nhưng vẫn ≥ ngày HĐ) | **Số HĐ** | *Nhận kèm hóa đơn*, có thuế trên phiếu nhập |
| Hóa đơn không có dòng chuyển về trước ngày HĐ | (trống) | không xuất |

Đã sửa 3 trường hợp sai: dòng chuyển cả dòng ghi "x" → "x - Số HĐ"; dòng không chuyển cùng hóa đơn để trống → "Số HĐ"; dòng chuyển nhưng vẫn sau ngày HĐ ghi "x" → "Số HĐ".
Kiểm tra: HĐ 00000123 (20/10, 8%) – 2 sheet cộng lại = 635.000 tiền hàng, 50.800 thuế = cả tờ hóa đơn.
Tệp: `screens/nhap-lieu/cau-hinh-luoi.js` (cột phụ `Mua hàng chưa HĐ`), `screens/huong-dan/huong-dan.js`.

---

## Phase 17/12/2026 – Ưu tiên thành phẩm âm, sửa nút Xóa dữ liệu, cập nhật định mức

- **Phiên bản artifact:** `1797467825-4b14` (trước đó: `1797329080-6a24`)
- **Kiểm tra:** `node tools/build.js --check` → giống từng byte bản đang chạy; 21 màn hình + tab con không lỗi JavaScript.

### 1. Đề xuất sản xuất – thứ tự ưu tiên mới
Nguyên tắc: hàng đã bán là có thật nên **thành phẩm không được âm**; nếu phải âm thì để NVL âm rồi xử lý bằng Chuyển kho / Cân đối.
| Thứ tự | Trường hợp | Cách xử lý |
|---|---|---|
| 1 | **Thành phẩm âm kho** (bán > tồn + sản xuất) | Tăng đủ mẻ = ⌈tồn âm ÷ SL/mẻ⌉, **không giới hạn bởi NVL hay năng lực** (mẻ vượt số lần/ngày xếp vào ngày cuối); ghi chú NVL thiếu → ① Chuyển ngày nhập kho / ② Cân đối NVL. NVL của các mẻ này được giữ chỗ trước. |
| 2 | **NVL chính tồn quá mốc tồn lâu** (mặc định 75 ngày) | Tăng sản xuất để dùng bớt, tránh hết hạn; chia theo ưu tiên (TP ít ngày bán → lãi cao → dùng nhiều NVL); vẫn giới hạn bởi NVL có tỷ trọng > 10% (dự phòng 5 ngày) và năng lực. |
| 3 | **NVL chính âm** | Giảm mẻ, không làm thành phẩm âm. |

- Trước đây thành phẩm âm được xét **sau cùng** và bị chặn bởi NVL > 10% → tháng 5 NEM2 chỉ được 1 mẻ (màng nhựa sai định mức 3.102 m/mẻ chiếm ~34% giá trị) nên NEM2 âm ≈ 5.222 kg.
- Số ngày tồn của TP khi xếp ưu tiên ở bước 2 đã tính cả mẻ vừa bù âm ở bước 1 (tránh TP âm luôn được ưu tiên số 1 và nhận thêm mẻ dư).
- Thử: dữ liệu mẫu T10 thêm bán NEM2 20.000 kg (âm 9.271 kg) → Tính + Đề xuất lại từ đầu → NEM2 tồn cuối +205 kg, không còn TP âm.

Tệp: `screens/de-xuat-san-xuat/de-xuat.js` (`buildProposal`), `screens/huong-dan/huong-dan.js`.

### 2. Sửa nút 🗑 Xóa dữ liệu (Giá thành)
- **Xóa lệnh sản xuất** trước đây xóa cả **lệnh kế hoạch** đã nhập. Nay giống "Đề xuất lại từ đầu": xóa lệnh PM đề xuất / thêm tay (không có mẻ kế hoạch, kèm cân đối của lệnh đó), **trả về mẻ kế hoạch** các lệnh kế hoạch có điều chỉnh mẻ; lệnh kế hoạch giữ nguyên. Hộp hiện "(x lệnh thêm, y lệnh điều chỉnh mẻ)".
- **Tháng này và các tháng sau** chỉ trong **năm tài chính** (đến tháng 12 cùng năm), không đụng năm sau.

Tệp: `screens/gia-thanh/gia-thanh.js` (`deleteCalcDialog`).

### 3. Cập nhật định mức (dữ liệu, không phải mã nguồn)
Ghi trực tiếp vào DB (`gt/bom`, phiên bản 15) theo file `Dinh_muc_de_xuat.xlsx` đã chốt với khách:
- 289 dòng (bỏ PATE1 – DAHE), 44 dòng đổi số lượng – chính: MANH NEM1/NEM2 3.080/3.102 → **100 m**; Rosso C NEM 1 → **0,3**; VWG/K7/MEPL/COFI/GDL của NEM; OFP/TP8M/HUTH; các dòng chỉ có trong PM hạ theo lượng mua; GIOLUA1 THHE 14, PATE1 MOHE 120, BOMI 10,5, TBB 12, DABAONAC DAKE 1.120 (theo ĐM cũ).
- **Hiệu lực từ** = ngày mua đầu tiên cho 12 NVL mua sau 18/05/2026 (33 dòng): CHCA 19/05, NUMA 20/05, PG_NPP 26/05, DAKE_1 29/05, PG_OFP 11/06, BOTO 27/06, NHAN_* 19/08, PG_CARAMEL & PG_NEO 07/09.
- Giữ BB_PATE PATE2 = 720, GIOLUA2 PG_OFP = 0,39 (khách đã chốt).
- Cần làm sau khi cập nhật: Xóa dữ liệu T5 (tick Xóa chuyển kho) → Tính giá thành T5 **tick Đề xuất lại từ đầu** → ① Chuyển kho → ② Cân đối → làm tiếp các tháng.

### Ghi nhận khác
- Kiểm tra nhập Excel Mua hàng (chế độ Thay thế) với 1.896 dòng T3–T10 theo đủ 14 cột mẫu: nhập & lưu bình thường – đang chờ khách gửi ảnh lỗi / file để tìm nguyên nhân.
- Dữ liệu T5 hiện không có lệnh kế hoạch (26 lệnh đều do PM đề xuất) trong khi `Lenh_SX.xlsx` có kế hoạch T5 (NEM2 26 mẻ, BO 171 mẻ…).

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

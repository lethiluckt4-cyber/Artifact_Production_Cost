Đặc tả phần mềm – Đối chiếu hóa đơn với doanh thu bán trên sàn TMĐT (Shopee, TikTok)
3 thg 12, 2026 · @Lực
1. Mục tiêu và phạm vi
Phần mềm đối chiếu hằng tháng, theo từng đơn hàng, giữa hóa đơn Việt Phước đã xuất (các hóa đơn có ghi số đơn hàng của sàn) và báo cáo quyết toán của sàn Shopee, TikTok. Kết quả trả lời 3 câu hỏi mà cơ quan thuế hay hỏi, theo từng tháng:
1.  Đơn bán thành công đã xuất hóa đơn đủ chưa? Có đơn nào chưa xuất, hoặc xuất lệch giá trị không.
2.  Đơn hủy/trả đã xuất hóa đơn điều chỉnh đủ chưa? Có đơn nào đã hoàn tiền trên sàn mà hóa đơn chưa điều chỉnh giảm không.
3.  Doanh thu hóa đơn có khớp doanh thu sàn theo tháng không? Chênh lệch phải được giải thích hết bằng 5 nguyên nhân ①–⑤, dòng Kiểm tra phải bằng 0.
Trong phạm vi:
• Sàn: TikTok (2 gian hàng: Giày dép PN, Dép da PN) và Shopee (gian hàng giaydeppn, mỗi tháng 2 file).
• Hóa đơn: mọi dòng trên sổ chi tiết bán hàng có ghi Số đơn hàng của sàn (dạng tiktok_… hoặc shopee_…).
• Cách chạy: cập nhật cuốn chiếu. Mỗi tháng thêm 1 tháng mới vào file lũy kế đã chốt tháng trước, đồng thời khép các khoản treo của tháng trước.
Ngoài phạm vi:
• Hóa đơn bán truyền thống (hiện xuất trên MISA): không có số đơn hàng sàn nên không đối chiếu.
• Phí sàn, bồi thường, bồi hoàn của sàn: không phải doanh thu bán hàng.
• Đơn của người bán cá nhân: trước 21/07/2026 gian hàng đứng tên MST cá nhân 075198009060. Đơn của thời kỳ này bị loại khỏi bảng chính, chỉ liệt kê riêng.
Căn cứ pháp lý: khoản 1 Điều 9 NĐ 254/2026/NĐ-CP, hiệu lực từ 01/7/2026, thay NĐ 123/2020. Hóa đơn bán hàng hóa lập tại thời điểm chuyển giao quyền sở hữu. Với đơn sàn, đó là ngày giao hàng thành công, lập từng đơn. Sàn quyết toán sau 2–3 ngày, nên đơn giao cuối tháng sẽ lệch tháng giữa hóa đơn và sàn. Đây là lệch hợp lệ, phần mềm phải theo dõi để khép ở tháng sau.
2. Dữ liệu đầu vào
Mỗi tháng người dùng nạp 3 nguồn. Phần mềm đọc theo tên cột, không theo vị trí, và báo lỗi nếu thiếu cột bắt buộc.
Nguồn 1 – File lũy kế đã chốt tháng trước (do chính phần mềm xuất ra). Phần mềm cần đọc lại các dữ liệu treo: số liệu bảng tổng hợp các tháng đã chốt, danh sách đơn cần xử lý còn tồn, danh sách hóa đơn cuối tháng chờ quyết toán, và sổ đơn Shopee đã bán (để tính trả hàng sau quyết toán).
Nguồn 2 – Báo cáo sàn của tháng
Sàn / file
Sheet, dòng tiêu đề
Cột sử dụng
TikTok – mỗi gian hàng 1 file (tên gian hàng = tên thư mục)
"Chi tiết đơn hàng", dòng 1
Loại giao dịch (chỉ lấy "Đơn hàng"); ID đơn hàng/điều chỉnh; Thời gian tạo đơn hàng; Thời gian quyết toán đơn hàng; Tổng phụ sau giảm giá của người bán; Tổng phụ của khoản hoàn tiền sau giảm giá của người bán; AR Thuế GTGT do TikTok Shop khấu trừ; AS Thuế TNCN do TikTok Shop khấu trừ
Shopee – Income.xlsx và Shopee.xlsx (cùng gian hàng, phải cộng cả 2)
"Doanh thu", dòng 3
Đơn hàng / Sản phẩm (chỉ lấy "Order"); Mã đơn hàng; Mã Số Thuế; Ngày đặt hàng; Ngày hoàn thành thanh toán; Giá sản phẩm; Số tiền hoàn lại; Mã ưu đãi do Người Bán chịu; Mã ưu đãi Đồng Tài Trợ do Người Bán chịu; Mã hoàn xu do Người Bán chịu; Mã hoàn xu Đồng Tài Trợ do Người Bán chịu; Sản phẩm được trợ giá từ Shopee; Thuế GTGT; Thuế TNCN
Shopee – cùng file
"Adjustment", dòng 15
Loại điều chỉnh / Mô tả (chỉ lấy "Trả hàng/ Hoàn tiền"); Mã đơn hàng liên quan; Ngày hoàn thành điều chỉnh đơn hàng; Số tiền điều chỉnh
Nguồn 3 – Sổ chi tiết bán hàng của tháng (xuất từ MISA, tiêu đề ở dòng 8)
Cột
Bắt buộc
Ghi chú
Ngày hạch toán, Số chứng từ
Có

Ngày hóa đơn, Số hóa đơn
Có

Ký hiệu HĐ
Có
Chỉ để hiển thị, không dùng để lọc (ký hiệu đổi theo năm)
Số đơn hàng
Có
Dạng tiktok_<ID đơn> hoặc shopee_<Mã đơn>. Dòng trả lại ghi số đơn của đơn gốc
Mã khách hàng, Tên khách hàng
Có
TikTok 9000000084, Shopee 0106773786
Doanh số bán, Chiết khấu, Thuế GTGT
Có
Dòng bán = hóa đơn gốc
Giá trị trả lại, Thuế GTGT
Có
Dòng trả lại = hóa đơn điều chỉnh giảm (thuế mang dấu âm)
Diễn giải chung
Nên có
Dòng trả lại dạng "Điều chỉnh HĐ x, ký hiệu, ngày – số HĐ ĐC – ngày"
Điều kiện để sổ đủ hóa đơn: file tải bán ra tháng đó phải khớp Tai BH − Tai HBTL = Tai XHD = bảng kê hóa đơn Mắt Bão trước khi nhập vào MISA.
3. Danh mục và tham số cấu hình
Các giá trị dưới đây phải để ở màn hình cấu hình, không viết cứng trong code, vì có thể thay đổi theo thời gian.
Tham số
Giá trị hiện tại
Dùng để
Cách lấy dòng hóa đơn để đối chiếu
Không cấu hình ký hiệu. Lấy dòng có Số đơn hàng mang tiền tố sàn (dòng dưới)
Dòng không có số đơn hàng sàn (bán truyền thống) bỏ qua, báo số dòng bỏ qua
Tiền tố mã đơn theo sàn
tiktok_ → TikTok, shopee_ → Shopee
Tách sàn và mã đơn từ cột Số đơn hàng
Mã khách hàng công nợ sàn
TikTok 9000000084 (TIKTOK PTE. LTD.); Shopee 0106773786 (CÔNG TY TNHH SHOPEE)
Kiểm đúng đối tượng công nợ
MST người bán cá nhân
075198009060
Nhận biết đơn của người bán cá nhân trên Shopee
MST công ty
0319001103

Ngày gian hàng chuyển sang công ty
21/07/2026
Loại đơn đặt trước ngày này mà bị hủy, không có hóa đơn
Ngưỡng "hóa đơn cuối tháng"
10 ngày trước ngày cuối kỳ (tháng 11: từ 20/11)
Hóa đơn chưa thấy trên sàn trong ngưỡng này = chờ quyết toán tháng sau
Sai số làm tròn
< 1 đồng
Coi như khớp
Thuế suất GTGT
8%
Mọi số tiền đối chiếu đều là giá gồm thuế (= Tổng tiền trên hóa đơn)
Danh sách gian hàng
TikTok: Giày dép PN, Dép da PN; Shopee: giaydeppn
Gắn tên gian hàng cho từng đơn
Quyết định nghiệp vụ đã chốt
03/12/2026: đơn trùng khấu trừ thuế cá nhân → không điều chỉnh hóa đơn
In trên báo cáo, không đổi cách tính
4. Chuẩn hóa dữ liệu và khóa ghép
Mọi dữ liệu được gom về 1 dòng cho mỗi đơn hàng. Khóa ghép là cặp (Sàn, Mã đơn hàng). Mã đơn lưu dạng chữ, vì ID TikTok có 18 chữ số và sẽ mất chữ số cuối nếu để dạng số.
4.1. Phía sàn – TikTok (chỉ dòng Loại giao dịch = "Đơn hàng")
• Giá trị bán = Tổng phụ sau giảm giá của người bán, cộng các dòng có giá trị này > 0.
• Hoàn cùng kỳ = Tổng phụ của khoản hoàn tiền sau giảm giá của người bán, trên chính các dòng bán đó. Hoàn bằng đúng giá bán thì là đơn hủy/giao thất bại.
• Trả sau quyết toán = các dòng có giá trị bán = 0 và tiền hoàn < 0, ngày trả = Thời gian quyết toán của dòng đó.
• Thuế cá nhân sàn đã khấu trừ = cộng cột AR và AS. Đơn có AR hoặc AS khác 0 thì đánh dấu cá nhân.
4.2. Phía sàn – Shopee (sheet Doanh thu, chỉ dòng "Order"; cộng cả Income.xlsx và Shopee.xlsx)
• Giá trị bán = Giá sản phẩm + Mã ưu đãi do Người Bán chịu + Mã ưu đãi Đồng Tài Trợ do Người Bán chịu + Mã hoàn xu do Người Bán chịu + Mã hoàn xu Đồng Tài Trợ do Người Bán chịu + Sản phẩm được trợ giá từ Shopee. Các cột ưu đãi mang dấu âm.
• Hoàn cùng kỳ: nếu Giá sản phẩm + Số tiền hoàn lại = 0 thì hoàn toàn bộ, bằng −Giá trị bán. Nếu hoàn một phần thì tính theo tỷ lệ: Giá trị bán × Số tiền hoàn lại / Giá sản phẩm, làm tròn đến đồng.
• Trả sau quyết toán: dòng sheet Adjustment có loại "Trả hàng/ Hoàn tiền", ghép theo Mã đơn hàng liên quan. Giá trị = −(Giá trị bán + Hoàn cùng kỳ) của đơn. Nếu đơn bán từ tháng trước thì lấy giá trị từ sổ đơn Shopee đã bán lưu trong file lũy kế.
• Cá nhân: Mã Số Thuế = 075198009060. Đơn Shopee hủy trước khi giao không có trong file Income.
4.3. Phía hóa đơn (sổ chi tiết bán hàng, chỉ dòng có Số đơn hàng dạng tiktok_/shopee_)
• Hóa đơn gốc = dòng có Doanh số bán ≠ 0. Tiền = Doanh số bán − Chiết khấu + Thuế GTGT. Lấy số và ngày hóa đơn nhỏ nhất của đơn.
• Hóa đơn điều chỉnh = dòng có Giá trị trả lại ≠ 0. Tiền = −Giá trị trả lại + Thuế GTGT (thuế đã mang dấu âm), gắn về đơn gốc qua cột Số đơn hàng.
• Hóa đơn net = Hóa đơn gốc + Hóa đơn điều chỉnh.
• Dòng không có Số đơn hàng (bán truyền thống, HĐ MISA) thì bỏ qua, nhưng đếm số dòng và doanh số để in nhật ký. Dòng có Số đơn hàng nhưng sai dạng tiktok_/shopee_ thì báo lỗi. Ký hiệu hóa đơn chỉ ghi lại để hiển thị, không dùng để lọc, nên sang năm mới không phải sửa cấu hình.
4.4. Tháng của số liệu
• Sàn: tháng quyết toán (TikTok) hoặc tháng hoàn thành thanh toán (Shopee). Trả sau quyết toán tính theo tháng của ngày trả.
• Hóa đơn: tháng của ngày hóa đơn; hóa đơn điều chỉnh tính theo tháng của chính nó, không theo hóa đơn gốc.
4.5. Loại đơn của người bán cá nhân khỏi bảng chính, chuyển sang danh sách riêng:
• Đơn cá nhân mà công ty không có hóa đơn nào.
• Đơn đặt trước 21/07/2026, tiền sàn net = 0 (bị hủy), không có hóa đơn gốc lẫn điều chỉnh.
• Đơn cá nhân có hóa đơn công ty thì giữ lại trong bảng chính, đồng thời liệt kê ở danh sách "Trùng khấu trừ cá nhân".
5. Quy tắc phân loại từng đơn
Mỗi đơn trong tháng nhận đúng 1 mã. Phần mềm xét các điều kiện theo đúng thứ tự dưới đây, gặp điều kiện đầu tiên đúng thì dừng.
Ký hiệu dùng trong bảng:
• G = giá trị bán; Hk = hoàn cùng kỳ; Ts = trả sau quyết toán.
• N = net sàn = G + Hk + Ts.
• Hg = hóa đơn gốc; Hd = hóa đơn điều chỉnh; Hn = Hg + Hd. Hg và Hd gồm cả khoản treo mang từ tháng trước.
• d = Hn − N. "≈ 0" nghĩa là trị tuyệt đối < 1 đồng.
Thứ tự
Trường hợp
Điều kiện
Mã
Ý nghĩa
Cần xử lý?
1
Đơn có bán trong tháng (G > 0), chưa có hóa đơn
N ≈ 0
B0
Hủy/giao thất bại trước khi xuất hóa đơn
Không
2
như trên
Đơn cá nhân
A0
Đơn người bán cá nhân – loại khỏi bảng chính
Không
3
như trên
Còn lại
A3
Bán thành công – CHƯA XUẤT HĐ
Có: lập hóa đơn
4
G > 0, đã có hóa đơn
d ≈ 0, không hoàn, không điều chỉnh
A1
Bán thành công – hóa đơn khớp
Không
5
như trên
d ≈ 0
B1
Hủy/trả – đã điều chỉnh đủ
Không
6
như trên
N ≈ 0, Hn > 0, Ts ≠ 0, có Hd, sàn Shopee
B3
Trả sau quyết toán, hóa đơn mới điều chỉnh 1 phần
Có: đối chiếu số lượng trả
7
như trên
N ≈ 0, Hn > 0
B2
Hủy/trả – CHƯA điều chỉnh (đủ)
Có: lập hóa đơn điều chỉnh giảm
8
như trên
d < 0, có Hd, không hoàn
A6
Hóa đơn đã điều chỉnh giảm nhưng sàn chưa ghi hoàn
Có: theo dõi tháng sau
9
như trên
Không hoàn
A4
Giá trị hóa đơn khác giá trị bán
Có: kiểm tra voucher
10
như trên
Còn lại
B4
Trả 1 phần, số điều chỉnh lệch
Có
11
Không bán trong tháng, có trả sau quyết toán (Ts < 0)
Đơn đang tồn mã A3
R0
Trả hàng đơn chưa có hóa đơn – không phải xuất; khép A3
Không
12
như trên
Hd tháng (+ Hd tồn của A6) = Ts
B1
Đã điều chỉnh đủ
Không
13
như trên
Không có Hd
B2
Chưa điều chỉnh
Có
14
như trên
Còn lại
B3 (Shopee) / B4 (TikTok)
Điều chỉnh lệch
Có
15
Không có sự kiện sàn trong tháng, có Hg trong tháng
Đơn đang tồn mã A3
(khép A3)
Đã xuất bổ sung
Không
16
như trên
Ngày hóa đơn ≥ ngưỡng cuối tháng
C1
Hóa đơn cuối tháng chờ quyết toán tháng sau
Không (treo)
17
như trên
Hg + Hd ≈ 0
C2
Hóa đơn đã điều chỉnh về 0 (đơn hủy trước quyết toán)
Không
18
như trên
Còn lại
C3
Hóa đơn không thấy đơn trên sàn
Có: kiểm tra mã đơn
19
Không có sự kiện sàn, chỉ có Hd trong tháng
Đơn đang tồn mã B2/B3/B4/A6
(khép tồn)
Đã điều chỉnh
Không
20
như trên
Đơn thuộc danh sách C1 tháng trước
C2 / C3
Như dòng 17–18
Theo mã
21
như trên
Còn lại
A6
Hóa đơn điều chỉnh nhưng sàn chưa ghi hoàn
Có
Các mã có "Có" ở cột cuối được đưa vào danh sách Cần xử lý, kèm hướng xử lý soạn sẵn theo mã. Dòng 8, 9, 10 và các mã B2, B3, B4, A6 còn ghi số lệch = d để cộng vào cột ④ của bảng tổng hợp.
6. Bảng tổng hợp tháng (A – B – C – D)
Mỗi dòng là 1 sàn × 1 tháng, cuối mỗi sàn có dòng Cộng. Đọc ngang: phần A đối chiếu đơn bán, phần B đối chiếu đơn hủy/trả, phần C đối chiếu doanh thu tháng. Chỉ tính các đơn còn lại sau bước loại trừ ở mục 4.5.
Tập đơn dùng cho A = đơn có G > 0 và G + Hk ≠ 0 (bán thành công, ít nhất một phần), xếp theo tháng quyết toán. Tập sự kiện dùng cho B = đơn có Hk < 0 hoặc Ts < 0, xếp theo tháng trả (nếu có Ts) hoặc tháng quyết toán.
Phần
Cột
Cách tính
A
Đơn bán thành công / Giá trị bán
Đếm đơn / cộng (G + Hk) của tập A
A
Đã xuất HĐ (đơn)
Đơn của tập A có Hg
A
CHƯA xuất HĐ (đơn) / Giá trị
Đơn của tập A không có Hg (mã A2, A3)
A
HĐ lệch giá trị (đơn) / Tiền lệch
Đơn mã A4, A6; tiền = Hn − N
B
Đơn hủy/trả / Giá trị hoàn/trả
Đếm / cộng −(Hk + Ts) của tập B
B
Hủy/giao thất bại trước khi xuất HĐ
Đơn của tập B không có Hg
B
Có HĐ – đã ĐC đủ
Mã B1
B
Có HĐ – CHƯA ĐC (đơn) / Giá trị
Mã B2; giá trị = Hn − N
B
ĐC 1 phần (đơn) / Tiền chênh
Mã B3, B4; tiền = Hn − N
C
HĐ gốc / HĐ điều chỉnh / HĐ tổng
Cộng Hg theo tháng ngày HĐ gốc; cộng Hd theo tháng ngày HĐ điều chỉnh; tổng = gốc + ĐC
C
Sàn – Doanh thu bán / Hoàn trả / Net
Cộng G theo tháng quyết toán; cộng Hk (tháng quyết toán) + Ts (tháng trả); net = bán + hoàn trả
C
Chênh lệch
HĐ tổng − Sàn net
C
① Công ty chưa xuất HĐ
Xem cách tính ①–⑤ bên dưới
C
② HĐ cuối tháng chờ quyết toán tháng sau

C
③ HĐ không thấy đơn trên sàn

C
④ Lệch giá trị HĐ

C
⑤ Lệch thời điểm

C
Kiểm tra
Chênh lệch − (① + ② + ③ + ④ + ⑤), phải = 0
C
Ghi chú
Tự sinh: "x đơn chưa xuất HĐ · y đơn HĐ lệch · z đơn hủy/trả chưa ĐC – xem sheet 2"
Cách tính ①–⑤ (theo từng đơn, rồi cộng theo tháng): mỗi đơn sinh ra các bút toán tiền gắn tháng: HĐ gốc (+), HĐ điều chỉnh (+, số âm), sàn bán (−), sàn hoàn/trả (−, số âm). Cộng các bút toán của đơn theo tháng, rồi dồn vào nhóm theo mã của đơn:
• ① = các đơn mã A2, A3 (chỉ có tiền sàn nên ra số âm).
• ② = các đơn mã C1 (chỉ có tiền HĐ, ra số dương).
• ③ = các đơn mã C2, C3.
• ④ = các đơn còn lại có Hn − N ≠ 0. Ghi giá trị Hn − N vào tháng của HĐ gốc, tức tháng phát hiện lệch.
• ⑤ = tổng bút toán của các đơn còn lại, trừ phần đã đưa vào ④. Với đơn khớp, tổng các tháng của ⑤ bằng 0; số ⑤ từng tháng chỉ do HĐ và sàn rơi vào hai tháng khác nhau.
\text{Kiểm tra} = (\text{HĐ tổng} - \text{Sàn net}) - (① + ② + ③ + ④ + ⑤) = 0
Phần D – Trùng khấu trừ cá nhân (bảng riêng bên dưới): đơn cá nhân mà công ty có xuất HĐ. Cột: Sàn, Tháng, Số đơn, Tổng tiền HĐ công ty, Thuế GTGT sàn đã khấu trừ, Thuế TNCN sàn đã khấu trừ, Trong đó gian hàng Dép da PN. Đầu bảng in quyết định đã chốt ngày 03/12/2026: xem như nộp thuế trùng, không điều chỉnh HĐ.
7. Cập nhật cuốn chiếu hằng tháng
Tháng đã chốt không tính lại từ đầu. Mỗi tháng chỉ thêm dòng tháng mới và khép các khoản treo. Mọi điều chỉnh vào tháng cũ đều ghi nhật ký.
Bất biến: khi cập nhật, các cột HĐ gốc, HĐ điều chỉnh, Sàn bán, Sàn hoàn/trả của tháng cũ không bao giờ thay đổi. Phần mềm chỉ được chuyển số giữa các cột ①–⑤ và sửa số đếm đơn ở phần A, B. Sau mỗi lần chuyển, dòng Kiểm tra của tháng cũ vẫn phải bằng 0.
Quy trình một lần chạy (ví dụ cập nhật tháng 12):
1.  Đọc file chốt T11. Lấy 4 phần:
    ◦ Bảng tổng hợp T07–T11 (số đã chốt).
    ◦ Sheet 2 – đơn cần xử lý còn tồn (chưa có Tình trạng xử lý).
    ◦ Sheet 5 – HĐ cuối T11 chờ quyết toán.
    ◦ Sheet 8 – sổ đơn Shopee đã bán.
2.  Đọc sổ chi tiết bán hàng T12 và báo cáo sàn T12, chuẩn hóa theo mục 4.
3.  Mang khoản treo vào. Mỗi đơn của sheet 5 và sheet 2 được ghép với dữ liệu T12 theo mã đơn. Hg/Hd đã lập ở tháng trước được cộng vào đơn để phân loại, nhưng không cộng vào cột HĐ của T12.
4.  Phân loại từng đơn T12 theo mục 5.
5.  Khép sheet 5 (HĐ cuối T11):
    ◦ Đơn đã quyết toán trong T12 và khớp: tại dòng T11, chuyển số từ ② sang ⑤, lý do "HĐ cuối tháng trước đã quyết toán". Tại T12, phần sàn của đơn nằm ở ⑤ (số âm).
    ◦ Đơn đã quyết toán nhưng lệch giá trị (A6/A4): phần lệch chuyển từ ⑤ sang ④ ở tháng của HĐ gốc, đồng thời đưa đơn vào sheet 2.
    ◦ Đơn vẫn không thấy trên sàn: tại T11, chuyển từ ② sang ③, đưa vào sheet 2 với mã C3, kỳ phát hiện T11.
    ◦ Đơn có HĐ điều chỉnh về 0: tại T11, chuyển từ ② sang ③ (mã C2), không cần xử lý.
6.  Khép sheet 2 (đơn tồn):
    ◦ Đơn đã được xử lý trong T12 (đã xuất bổ sung, đã điều chỉnh, khách đã trả hàng): ghi cột "Tình trạng xử lý" = "Đã xử lý T12: <cách>", giữ nguyên cột Kỳ phát hiện.
    ◦ Đơn chưa xử lý: giữ nguyên, chuyển sang file mới.
7.  Cập nhật sheet 8: thêm các đơn Shopee bán trong T12 (mã đơn, tháng quyết toán, giá trị bán sau hoàn trong kỳ).
8.  Thêm dòng T12 cho mỗi sàn theo mục 6, tính lại dòng Cộng.
9.  Ghi nhật ký sheet 9:
    ◦ Nguồn: số dòng sổ; số dòng và doanh số bị bỏ qua do không có số đơn hàng sàn.
    ◦ Số HĐ treo đã khép / tổng số HĐ treo.
    ◦ Số đơn tồn đã xử lý.
    ◦ Số đơn mới cần xử lý, đếm theo từng mã.
    ◦ Bảng điều chỉnh tháng cũ, mỗi dòng 1 bút chuyển: Sàn, Tháng điều chỉnh, Chỉ tiêu, Số điều chỉnh, Lý do.
10.  Xuất file lũy kế T07–T12. File này là đầu vào (nguồn 1) của tháng 1/2027.
Khóa sổ: chạy lại cùng một tháng phải cho cùng một kết quả. Không cho chạy tháng N nếu file đầu vào chưa chốt đến tháng N−1. Phải lưu bản chốt của từng tháng, không ghi đè.
8. Báo cáo đầu ra
Mỗi lần chạy xuất 1 file Excel lũy kế, đặt tên theo mẫu "Đối chiếu hóa đơn với sàn Shopee TikTok T07–Tnn 2026". File gồm 9 sheet. Màn hình phần mềm nên có các bảng tương ứng, lọc được theo sàn, tháng, mã.
Sheet
Nội dung
Cột chính
1. Tổng hợp theo tháng
Bảng A–B–C và bảng D (mục 6)
Như mục 6. Số nguồn chữ xanh, số công thức chữ đen
2. Cần xử lý
Mọi đơn có mã cần xử lý, cả tồn và mới
STT, Mã, Tình trạng, Sàn, Gian hàng, Mã đơn hàng, Ngày đặt, Ngày quyết toán, Ngày hoàn/trả, Giá trị bán (sàn), Hoàn/trả (sàn), Net sàn, Số HĐ gốc, Ngày HĐ, Tổng tiền HĐ, Điều chỉnh, Net HĐ, Chênh (HĐ − sàn), Hướng xử lý, Kỳ phát hiện, Tình trạng xử lý
3. Đơn người bán cá nhân
Đơn bị loại ở mục 4.5
STT, Sàn, Gian hàng, Mã đơn hàng, Ngày đặt, Ngày quyết toán, Giá trị bán, Hoàn trong kỳ, Net sàn, GTGT sàn KT, TNCN sàn KT
4. Trùng khấu trừ cá nhân
Chi tiết bảng D
STT, Sàn, Gian hàng, Mã đơn hàng, Ngày đặt, Ngày quyết toán, Giá trị bán, Số HĐ, Ngày HĐ, Net HĐ Cty, GTGT sàn KT, TNCN sàn KT, Tình trạng
5. HĐ Tnn chờ đối chiếu Tnn+1
Danh sách mã C1 của tháng vừa chạy
STT, Sàn, Mã đơn hàng, Số HĐ, Ngày HĐ, Tổng tiền HĐ, Điều chỉnh, Net HĐ, Tình trạng (cập nhật tháng sau)
6. Phương pháp
Mô tả nguồn, cách ghép, loại trừ, quyết định đã chốt
Văn bản tự sinh theo kỳ
7. Shopee cộng 2 file
Chứng minh đã cộng đủ 2 file Shopee
Tháng; đơn và giá trị của Income.xlsx, Shopee.xlsx, cộng 2 file, sheet 1; Kiểm tra đơn = 0; Kiểm tra giá trị = 0
8. Đơn Shopee đã bán (ẩn)
Sổ tra cứu giá trị bán khi trả hàng sau quyết toán
Mã đơn hàng, Tháng quyết toán, Giá trị bán sau hoàn trong kỳ
9. Nhật ký cập nhật
Ghi chép của lần chạy (mục 7, bước 9)
Sàn, Tháng điều chỉnh, Chỉ tiêu, Số điều chỉnh, Lý do
Hướng xử lý soạn sẵn theo mã (sheet 2):
• A3: Đơn của Cty đã giao thành công nhưng chưa có HĐ → lập HĐ.
• A4: Kiểm tra voucher/giá trên HĐ; nếu sai thì lập HĐ điều chỉnh.
• A6: HĐ đã điều chỉnh giảm nhưng sàn ghi bán thành công → kiểm tra trả hàng thực tế; nếu không trả thì lập HĐ điều chỉnh tăng.
• B2: Đơn hủy/trả đã hoàn tiền → lập HĐ điều chỉnh giảm.
• B3, B4: Đối chiếu số lượng trả thực tế với HĐ điều chỉnh.
• C3: Kiểm tra mã đơn ghi trên HĐ/sổ; đơn có thể thuộc sàn hoặc gian hàng khác.
Phần mềm nên cho người dùng nhập tay cột Tình trạng xử lý. Lần chạy sau tự điền nếu tìm thấy HĐ bổ sung hoặc HĐ điều chỉnh.
9. Ví dụ chạy thực tế tháng 11/2026
Lần chạy thử T11 cập nhật cuốn chiếu từ file chốt T10. Kết quả khớp với bản tính toàn bộ T07–T11 về mọi tổng tiền, và dòng Kiểm tra = 0 ở tất cả các tháng. Dữ liệu dùng làm bộ test nghiệm thu cho lập trình viên.
Đầu vào T11
• Sổ chi tiết bán hàng T11: 31.661 dòng, gồm 30.452 dòng bán và 1.107 dòng trả lại có ký hiệu 1C26MVV. Bỏ qua 102 dòng HĐ MISA 1C26TVP, doanh số 328.541.024 đ.
• TikTok: 2 file "T11 - 26.xlsx", mỗi gian hàng 1 file.
• Shopee: Income.xlsx và Shopee.xlsx.
• File chốt T10: 3.137 HĐ cuối T10 đang chờ quyết toán.
Dòng T11 trên bảng tổng hợp (đồng, gồm thuế)
Chỉ tiêu
TikTok T11
Shopee T11
A. Đơn bán thành công / giá trị
27.563 / 4.774.432.912
2.698 / 533.931.911
A. Chưa xuất HĐ (đơn / tiền)
1 / 178.000
7 / 1.358.000
A. HĐ lệch giá trị (đơn / tiền)
5 / −892.000
6 / −1.178.600
B. Đơn hủy/trả / giá trị
7.190 / 1.274.345.660
205 / 42.467.279
B. Hủy trước khi xuất HĐ / đã ĐC đủ
6.176 / 1.001
48 / 155
B. Chưa ĐC (đơn / tiền)
13 / 2.450.000
0 / 0
B. ĐC 1 phần (đơn / tiền)
0 / 0
2 / 371.377
C. HĐ gốc
4.763.810.976
555.424.450
C. HĐ điều chỉnh
−166.943.550
−32.563.053
C. HĐ tổng
4.596.867.426
522.861.397
C. Sàn – doanh thu bán
6.013.867.284
567.836.930
C. Sàn – hoàn/trả
−1.274.345.660
−42.467.279
C. Sàn – net
4.739.521.624
525.369.651
Chênh lệch (HĐ − sàn)
−142.654.198
−2.508.254
① Chưa xuất HĐ
−178.000
−1.358.000
② HĐ cuối tháng chờ quyết toán T12
341.663.000
39.092.569
③ HĐ không thấy đơn
287.290
0
④ Lệch giá trị HĐ
1.558.000
−807.223
⑤ Lệch thời điểm
−485.984.488
−39.435.600
Kiểm tra
0
0
Ví dụ đọc TikTok: chênh lệch −142,7 triệu chủ yếu do ⑤ −486,0 triệu. Đây là các HĐ lập cuối T10 nhưng sàn quyết toán trong T11, bù lại bởi ② +341,7 triệu HĐ cuối T11 chờ quyết toán T12.
Một số đơn thật minh họa cách phân loại
Mã
Sàn
Mã đơn
Số liệu sàn
Số liệu HĐ
Chênh (HĐ − sàn)
A3
TikTok (Giày dép PN)
587079736278877451
Bán 178.000, quyết toán 14/11
Không có
−178.000 → ①
A4
Shopee
261117H0P491AT
Bán 184.000
HĐ 130150 ngày 19/11: 189.000
+5.000 → ④ (voucher)
A6
TikTok
587105395062572858
Bán 178.000, không hoàn
HĐ 122729: 178.000, ĐC −178.000
−178.000 → ④
B2
TikTok
586295667435210251
Trả sau quyết toán −199.000 ngày 01/11
Không có ĐC
+199.000 → ④
B3
Shopee
261103BX8PABGY
Bán 413.000, trả −413.000 ngày 18/11
HĐ 114990: 413.000, ĐC −230.623
+182.377 → ④
C3
TikTok
587189726071064001
Không thấy
HĐ 128102 ngày 17/11: 108.290
+108.290 → ③
C1
TikTok
587416852963952054
Chưa quyết toán trong T11
HĐ 140257 ngày 30/11: 178.000
+178.000 → ②, sheet 5
Nhật ký lần chạy T11 (sheet 9)
• Khép HĐ treo: 3.134/3.137 HĐ cuối T10 đã quyết toán trong T11. 3 HĐ vẫn không thấy đơn, chuyển sang sheet 2 với mã C3, kỳ T10.
• Đơn tồn: 25 đơn của sheet 2 đã được xử lý trong T11.
• Mới phát sinh cần xử lý: A3: 8, A4: 1, A6: 10, B2: 13, B3: 2, C3: 2.
• Điều chỉnh tháng cũ, ví dụ TikTok T10: ② −489.100.488 và ⑤ +489.100.488, lý do "HĐ cuối tháng trước đã quyết toán". Cột HĐ tổng và Sàn net của T10 giữ nguyên.
Lũy kế T07–T11 sau khi chạy
• TikTok: HĐ tổng 20.942.647.786; sàn net 20.538.465.697; chênh lệch 404.182.089.
• Shopee: HĐ tổng 2.810.757.601; sàn net 2.771.451.621; chênh lệch 39.305.980.
• Loại trừ: 29.835 đơn thời kỳ người bán cá nhân.
10. Kiểm tra, ngoại lệ và tiêu chí nghiệm thu
Kiểm tra bắt buộc mỗi lần chạy. Nếu có kiểm tra không đạt, phần mềm dừng lại, không xuất file chốt.
1.  Thiếu cột bắt buộc ở bất kỳ nguồn nào: báo tên file và tên cột.
2.  Dòng sổ có Số đơn hàng nhưng sai dạng tiktok_/shopee_: báo lỗi, liệt kê số HĐ. Dòng sổ ghi công nợ khách hàng sàn (mã 9000000084, 0106773786) mà không có Số đơn hàng: cảnh báo, vì có thể kế toán quên ghi số đơn.
3.  Tổng sổ (các dòng có Số đơn hàng sàn) của tháng = HĐ gốc + HĐ điều chỉnh trên bảng tổng hợp (sai số 0 đồng).
4.  Shopee: số đơn và giá trị bán của Income.xlsx cộng Shopee.xlsx = số trên bảng tổng hợp (sheet 7). Một mã đơn xuất hiện ở cả 2 file thì báo lỗi.
5.  Kiểm tra ①–⑤ = 0 ở mọi dòng sàn × tháng, kể cả tháng cũ sau khi chuyển số.
6.  Tháng cũ: HĐ tổng và Sàn net bằng đúng số đã chốt (bất biến ở mục 7).
7.  Mỗi đơn có đúng 1 mã. Tổng số đơn theo mã = tổng số đơn đã ghép.
Ngoại lệ đã gặp trong T07–T11, phần mềm phải xử lý được
Tình huống
Cách xử lý
Gian hàng TikTok "Dép da PN" vẫn bị sàn khấu trừ thuế cá nhân đến T11, trong khi công ty vẫn xuất HĐ
Đưa vào bảng D và sheet 4, giữ trong bảng chính. Theo quyết định 03/12/2026: không điều chỉnh HĐ. Nhắc cập nhật thông tin thuế gian hàng sang MST 0319001103
Đơn Shopee hủy trước khi giao thì không có trong file Income
Không coi là thiếu dữ liệu. Nếu đơn đó có HĐ thì phân loại theo dòng 15–21 của mục 5
Shopee trả hàng sau quyết toán, đơn bán từ tháng trước
Lấy giá trị từ sheet 8. Không tìm thấy thì đánh mã B4 và ghi chú "không xác định giá trị bán"
HĐ lập ngày cuối tháng, sàn quyết toán tháng sau
Mã C1, sheet 5, khép ở tháng sau (mục 7, bước 5)
HĐ điều chỉnh khác quý với HĐ gốc
Tính vào tháng của HĐ điều chỉnh. Sheet 9 liệt kê để kế toán kiểm tra lý do điều chỉnh
Một đơn có nhiều HĐ gốc (xuất trùng)
Cộng dồn vào Hg, khi đó đơn thành A4 (HĐ > sàn). Ghi chú "có n HĐ gốc" để phát hiện trùng
Khoản hoàn của đơn thuộc thời kỳ cá nhân (trước T07)
Mã X. Không đưa vào bảng chính, chỉ ghi nhật ký
Gian hàng hoặc sàn mới
Thêm ở màn hình cấu hình (mục 3), không sửa code
Tiêu chí nghiệm thu
[ ] Chạy T07–T10 từ đầu, kết quả bằng file chốt T10 hiện có, từng ô của bảng tổng hợp.
[ ] Cập nhật cuốn chiếu T11 từ file chốt T10. Dòng T11 khớp bảng ở mục 9, và lũy kế khớp: TikTok 20.942.647.786 / 20.538.465.697; Shopee 2.810.757.601 / 2.771.451.621.
[ ] Sheet 2 có đủ các đơn mẫu ở mục 9, đúng mã. Sheet 5 có 2.241 HĐ chờ T12. Sheet 9 ghi nhận 3.134/3.137 HĐ đã khép.
[ ] Kiểm tra = 0 ở mọi dòng; kiểm tra 2 file Shopee = 0.
[ ] Chạy lại T11 lần thứ hai cho kết quả giống hệt.
[ ] Bỏ bớt 1 cột bắt buộc trong file sàn → phần mềm báo lỗi rõ ràng, không xuất file.
Câu hỏi còn mở cho bên viết phần mềm: phần mềm lấy sổ chi tiết bán hàng bằng file Excel xuất từ MISA, hay đọc thẳng cơ sở dữ liệu hoặc API hóa đơn Mắt Bão? Nếu đọc thẳng, cần thống nhất cách lấy mã đơn sàn trên HĐ điều chỉnh.
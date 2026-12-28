# Kế hoạch triển khai

Mỗi dòng là một nhiệm vụ có thể giao riêng cho AI. Đánh dấu hoàn thành sau khi kiểm tra kết quả.

- [x] 01a. Nhóm chọn Phú Thọ. Cấu hình dùng `phu-tho`. [SRS](SRS.md) lấy mốc 01/07/2025 làm chuẩn đối chiếu.
- [x] 01b. Ghi nguồn dữ liệu thực vào data/sources.csv và kiểm tra khung nhìn bao trọn tỉnh sau khi tải địa giới.
- [x] 02. Thu thập địa giới tỉnh và xã/phường cùng thời điểm. Đối chiếu mã, số đơn vị, vùng chồng lấn và khoảng trống.
- [x] 03. Cắt đường theo ranh tỉnh, giữ đường nhỏ và ngõ. Kiểm tra mẫu ở đô thị và nông thôn, đo thời gian tải khi phóng to.
- [x] 04. Thu thập POI, chuẩn hóa nhóm ngành, loại trùng và gán xã bằng tọa độ. Thống kê điểm ngoài tỉnh.
- [x] 05. Ghép dân số theo mã xã. Báo cáo mã thiếu, năm, nguồn và chênh lệch với tổng tỉnh. Thêm chú giải màu theo phân bố thực.
- [x] 06. Thu thập doanh nghiệp có địa chỉ và tọa độ, kiểm tra mẫu vị trí. Tách bản ghi chưa xác minh, tránh coi mọi POI là doanh nghiệp.
- [x] 07. Thêm bảng thông tin khi chọn đối tượng, lọc theo xã và thống kê POI, doanh nghiệp trên 10.000 dân nếu đủ dữ liệu.
- [x] 08. Chạy kiểm tra nghiêm ngặt, bật tắt riêng từng lớp trên WeMap, kiểm tra màn hình nhỏ. Lưu ảnh, nguồn, hạn chế và kịch bản demo trong docs/.

Có thể thực hiện 03–06 độc lập sau 02. Mục 07 là đề xuất mở rộng.


## Sau kiểm thử 22/12/2026

Các mục đã đánh dấu áp dụng cho bộ dữ liệu mẫu đã xác minh với nguồn. [Báo cáo nghiệm thu](TEST-REPORT.md) ghi các giới hạn.

- [x] Xác nhận nền OSM Bright của WeMap tải được trên máy của nhóm (27/12/2026). Đạt 5/5 lượt bằng Chrome có cửa sổ. Lỗi 403 trước đây do WeMap từ chối trình duyệt chạy ẩn.
- [ ] Chạy lại `npm run check:wemap` trên mạng của phòng thuyết trình.
- [x] Thay 5 giá trị ngưỡng dưới bằng số chính xác theo yêu cầu của giảng viên (27/12/2026). Tổng 148 xã đúng bằng 4.022.638. Xem [quyết định](DECISIONS.md).
- [ ] Tìm văn bản của tỉnh để xác nhận 5 số dân đang lấy từ VnExpress.
- [ ] Thống nhất với giảng viên phạm vi mẫu doanh nghiệp.
- [ ] Nếu cần danh bạ đầy đủ, bổ sung nguồn đăng ký kinh doanh có quyền sử dụng và kiểm tra địa chỉ thực địa.

## Sau đợt làm ngày 27/12/2026

- [x] Lọc PoI theo nhóm, PoI hình tròn và công ty hình vuông (module 04).
- [x] Gom cụm công ty có số, lọc theo ngành, thêm trường trong hộp thông tin và CSV (module 06).
- [x] Gợi ý địa điểm theo ngành (module 07).
- [x] Quy trình nhập điểm từ bảng CSV và tải điểm mới từ OSM (module 08). Thêm 144 PoI và 10 công ty.
- [x] Đo khả năng bổ sung tên đường từ OSM (module 03). Chỉ được 5 đoạn nên không dùng.
- [ ] Tốc độ bật tắt lớp dao động 18 đến 20/20 lượt dưới 1 giây tùy lúc máy bận. Yêu cầu là 19/20. Lượt đo ngày 28/12/2026 đạt 20/20 trên Chrome và 19/20 trên Edge.
- [ ] Xem 60 đối tượng trong `data/import/osm-review-needed.csv`, điền `da_duyet` cho đối tượng đúng.
- [ ] Đối chiếu tay 10 công ty ngẫu nhiên và ghi kết quả vào `docs/evidence/company-samples.csv`.
- [ ] Xin danh sách công ty và nhập qua bảng. Hiện có 46 trên 18.817. Dữ liệu chưa có ngành nên danh sách lọc ngành chưa hiện trên app.
- [ ] Bổ sung nhà thuốc, ngân hàng, phòng khám. OSM chỉ có 5 điểm mỗi loại.
- [ ] Thống nhất trọng số và ngưỡng của phần gợi ý trong `src/config/industries.js`.
- [ ] Xem điều khoản lưu kết quả của WeMap trước khi dùng `scripts/geocode.py`.

## Làm thêm theo tài liệu WeMap ngày 28/12/2026

- [x] Tô màu PoI theo 6 họ (module 04).
- [x] Đổi giữa bốn kiểu nền WeMap (module 01).
- [x] Chỉ đường cho ô tô giữa hai điểm (module 09).
- [x] Vị trí của tôi và xã đang đứng (module 09).
- [ ] Chạy lại `npm run check:features` trên mạng của phòng thuyết trình.
- [ ] Thử nút "Vị trí của tôi" trên điện thoại thật. Cần mở web bằng https.
- [ ] Nếu đưa web lên mạng, hỏi WeMap cách giới hạn khóa theo tên miền, vì khóa nhìn thấy được trong trình duyệt.

## Theo tài liệu đề xuất cải thiện ngày 28/12/2026

- [x] Lớp khu công nghiệp: ranh, diện tích, xã (việc 3).
- [ ] Số lao động và danh sách doanh nghiệp từng khu, xin Ban Quản lý các khu công nghiệp tỉnh (việc 3, 6).
- [ ] Lọc xã theo tối đa 3 điều kiện, chặn nhóm có dưới 20 điểm. Tìm xã tương đồng (việc 18, 16).
- [ ] Vùng bán kính 1, 3, 5 km, dân số ghi rõ là ước tính (việc 9).
- [ ] Thẻ kết luận và báo cáo một trang A4. Không so với trung vị vì trung vị đối thủ đang bằng 0 (việc 10, 11).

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

- [ ] Xác nhận máy chủ nền OSM Bright của WeMap chấp nhận yêu cầu tại môi trường trình chiếu. Hiện dùng nền vector cục bộ với WeMap GL JS.
- [ ] Thống nhất với giảng viên việc dùng 5 giá trị ngưỡng dưới và phạm vi mẫu doanh nghiệp.
- [ ] Nếu cần danh bạ đầy đủ, bổ sung nguồn đăng ký kinh doanh có quyền sử dụng và kiểm tra địa chỉ thực địa.

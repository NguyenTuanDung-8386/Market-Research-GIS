# Log module 04: Điểm tiện ích

Mẫu: `[timestamp] - [bước] - [trạng thái: done/in-progress/blocked] - [ghi chú]`

[2026-12-27 23:25] - [1. Đọc yêu cầu, plan và kiểm tra API của wemap-gl-js 0.0.4] - [done] - [addImage, hasImage, setData và gom cụm đều có trong bản này]
[2026-12-27 23:26] - [2. Viết test trước] - [done] - [tests/filter.test.js và tests/points.test.js, thất bại vì chưa có mã]
[2026-12-27 23:27] - [3. Viết filter.js, points.js, category-filter.js và CSS] - [done] - [11/11 test đạt]
[2026-12-27 23:28] - [4. Thử trên Chrome bằng trang tạm với dữ liệu thật] - [done] - [Vẽ đủ 440 PoI và 36 công ty, lọc nhóm, bàn phím và điểm chồng nhau đều đúng, không có lỗi]
[2026-12-27 23:30] - [5. Chỉnh chiều cao danh sách nhóm và định dạng, chạy lại test] - [done] - [Còn lại: nối vào main.js do người điều phối làm. POI-F04 do module 08 làm]
[2026-12-27 23:39] - [Ghép vào main.js: biểu tượng, danh sách nhóm, tìm điểm đang ẩn, nút Đặt lại] - [done] - [e2e Chrome đạt]
[2026-12-28 00:04] - [Đưa PoI về lớp hình tròn có sẵn vì lớp ảnh bật chậm] - [done] - [Lần bật đầu từ 677 đến 1.296 ms còn 144 đến 147 ms]
[2026-12-28 17:37] - [POI-F05: yêu cầu, plan và chọn bộ màu] - [done] - [15 nhóm gộp thành 6 họ. Đo mọi cặp màu, kể cả mô phỏng mù màu và màu tím của công ty]
[2026-12-28 17:37] - [POI-F05: mã, unit test và e2e Chrome] - [done] - [78/78 test JS, e2e đạt, bật tắt lớp 19/20 lượt dưới 1 giây]
[2026-12-28 18:44] - [Gộp chú giải màu vào khung "Quy mô dân số"] - [done] - [Thanh ngang cũ che bản đồ. e2e kiểm tra vị trí ở 1366 x 768 và 390 x 844]

# Log module 01: Bản đồ nền

Mẫu: `[timestamp] - [bước] - [trạng thái: done/in-progress/blocked] - [ghi chú]`

Các bước 1 đến 3 được ghi lại sau khi làm xong, nên dùng chung giờ ghi.

[2026-12-27 23:29] - [1. Viết test cho phần chấm kết quả đo] - [done] - [4 test trong tests/startup.test.js]
[2026-12-27 23:29] - [2. Thêm chế độ --headed và lệnh check:wemap] - [done] - [Báo lỗi nếu có lượt nào không dùng nền WeMap]
[2026-12-27 23:29] - [3. Đo năm lượt với nền WeMap] - [done] - [5/5 đạt, ranh tỉnh hiện sau 1.910 đến 3.608 ms. Số đo cuối cùng nằm trong TEST-REPORT.md]
[2026-12-27 23:29] - [4. Thử WeMap không trả lời và mất mạng giữa chừng] - [done] - [Nền cục bộ thay thế, có thông báo, các lớp vẫn dùng được. e2e đạt trên Chrome và Edge]
[2026-12-27 23:29] - [5. Sửa kết luận về lỗi 403 và CORS trong tài liệu] - [done] - [TEST-REPORT, README, backlog, plan 01, DECISIONS]
[2026-12-28 17:49] - [MAP-F05: yêu cầu, plan và unit test] - [done] - [7 test cho trạng thái đổi nền]
[2026-12-28 17:49] - [MAP-F05: tách phần cài lớp, thêm bộ chọn kiểu nền] - [done] - [Sửa lỗi gọi vào nền đã bị gỡ do e2e phát hiện]
[2026-12-28 17:49] - [MAP-F05: thử với WeMap giả và WeMap thật] - [done] - [e2e đạt. WeMap thật đổi nền sau 0,9 đến 2,7 giây, đủ bốn kiểu]

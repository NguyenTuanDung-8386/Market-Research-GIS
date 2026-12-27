# Log module 03: Hệ thống đường phố

Mẫu: `[timestamp] - [bước] - [trạng thái: done/in-progress/blocked] - [ghi chú]`

[2026-12-27 23:26] - [1. Đọc yêu cầu, plan và viết test trước] - [done] - [Test dùng hình học và tên giả, chỉ nằm trong tests/python]
[2026-12-27 23:28] - [2. Tải đường có name hoặc ref từ Overpass] - [done] - [4 ô, dữ liệu OSM lúc 16:25 đến 16:26 UTC, bản thô ở data/raw/phu-tho/. Không gặp 429 hay 504]
[2026-12-27 23:28] - [3. Đo lần 1, vùng đệm 10 m theo plan] - [done] - [Thêm được 18 đoạn, dưới ngưỡng 500]
[2026-12-27 23:31] - [4. Đối chứng trên 3.293 đoạn đã có tên] - [done] - [Ghép lại được 3.220 đoạn, tên trùng cả 3.220. Trong bản chụp, trường name đã lấy ref khi đường không có name]
[2026-12-27 23:33] - [5. Sửa cấp của đường _link thành cấp 2, tăng tốc] - [done] - [Vẫn 18 đoạn, chạy khoảng 36 giây khi đã có bản thô]
[2026-12-27 23:34] - [6. Kiểm từng đoạn trong cả 18 đoạn] - [done] - [Nhiều đoạn sai hoặc không chắc: đoạn nối ở giao lộ, làn song song cách khoảng 8 m, đường dự kiến]
[2026-12-27 23:36] - [7. Siết quy tắc còn 4 m, hướng 0,9, bỏ đường dự kiến và đang xây] - [done] - [Còn 5 đoạn: 4 đúng, 1 không chắc. Đối chứng ghép lại được 3.245/3.293 đoạn, tên trùng hết. 15/15 test đạt]
[2026-12-27 23:37] - [8. Thử nới điều kiện] - [done] - [Mức 10 m, bỏ cả cấp đường và hướng được 598 đoạn, nhưng 438 đoạn chỉ cắt ngang hoặc chéo qua đường có tên, còn 160 đoạn cùng hướng]
[2026-12-27 23:38] - [Điểm dừng của plan] - [done] - [Dưới 500 đoạn nên không tạo data/road-names.json. ROAD-F02-AC3 chưa đạt, chờ nhóm đồng ý ghi là giới hạn dữ liệu]

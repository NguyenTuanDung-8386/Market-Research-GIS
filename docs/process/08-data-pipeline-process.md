# Log module 08: Thu thập và nhập dữ liệu

Mẫu: `[timestamp] - [bước] - [trạng thái: done/in-progress/blocked] - [ghi chú]`

Các dòng được ghi một lượt lúc 23:38. Giờ của từng dòng lấy theo giờ lưu file.

[2026-12-27 23:29] - [1. Bảng quy đổi nhóm, mẫu CSV và unit test] - [done] - [category-map.json có 17 nhóm và 23 thẻ OSM. Test viết trước phần xử lý]
[2026-12-27 23:29] - [2. points_lib.py, import_points.py, geocode.py] - [done] - [geocode.py chưa gọi WeMap, chỉ thử bằng hàm giả và khóa giả]
[2026-12-27 23:30] - [3. Tải từ Overpass] - [done] - [877 đối tượng, bản OSM lúc 16:28 UTC ngày 27/12/2026. Bản thô nằm trong data/raw/phu-tho, không đưa vào git]
[2026-12-27 23:31] - [4. prepare.py gộp ba nguồn, hồi quy với osm-points.json rỗng] - [done] - [5 lớp trùng SHA-256. pois.geojson chỉ khác nhóm của 45 khách sạn, từ Du lịch sang Lưu trú]
[2026-12-27 23:33] - [5. Quy tắc nhận điểm OSM, xem bằng mắt] - [done] - [Xem hết 10 công ty và 158 PoI của lần đầu, chuyển thêm 13 PoI sang danh sách cần xem. Còn nhận 155, cần xem 59]
[2026-12-27 23:35] - [6. audit.py tách điểm OSM và điểm nhập tay] - [done] - [Đạt với dữ liệu mới trong thư mục tạm: 585 PoI ở 103 xã, 46 công ty ở 23 xã]
[2026-12-27 23:37] - [7. Thử nhập, gộp và kiểm tra trong bản sao tạm] - [done] - [check:data strict và audit.py đạt khi có 2 điểm giả. Trùng mã thì prepare.py dừng, tệp cũ giữ nguyên. Dịch một điểm 0,00001 độ thì audit.py báo lỗi]
[2026-12-27 23:38] - [8. Sinh dữ liệu mới vào public/data/phu-tho, cập nhật tài liệu chung] - [in-progress] - [Chờ người điều phối ghép]
[2026-12-27 23:38] - [9. Đổi địa chỉ thành tọa độ bằng WeMap] - [blocked] - [Chờ nhóm xem điều khoản lưu kết quả]
[2026-12-27 23:43] - [Ghép dữ liệu: chạy prepare.py và audit.py vào thư mục thật] - [done] - [584 PoI, 46 công ty. Bốn lớp địa giới, dân số, đường giữ nguyên]
[2026-12-27 23:43] - [Sửa điểm nằm đúng trên ranh hai xã: vào danh sách rà soát] - [done] - [46 test Python đạt]

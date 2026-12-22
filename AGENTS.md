# Hướng dẫn cho AI làm việc trong repo

1. Đọc README.md, docs/backlog.md, data/README.md và kiểm tra git status trước khi sửa. Xác định nhiệm vụ, đầu vào và tiêu chí nghiệm thu.
2. Giữ WeMap Web SDK và sáu lớp theo đề. Tỉnh lấy từ src/config/province.js. Khi đổi tỉnh, tách thư mục theo slug.
3. Khai báo lớp trong src/map/layers.js, kiểm tra đầu vào ở src/data/validate.js, đặt mã thu thập và xử lý ở scripts/. Ghi cách chạy và nguồn để người khác tái tạo kết quả.
4. Không bịa tọa độ hoặc dân số. Phân biệt ước tính với thống kê chính thức. Dữ liệu giả chỉ dùng trong tests/.
5. Không in khóa, đưa .env.local vào Git hoặc gửi khóa cho dịch vụ khác. Không ghi đè dữ liệu gốc hay thay đổi chưa liên quan của người dùng.
6. Chạy npm test, npm run check:data và npm run build. Khi sửa giao diện, kiểm tra trên trình duyệt. Trước khi bàn giao đủ dữ liệu, chạy npm run check:data -- --strict.
7. Báo cáo tệp đã sửa, kết quả kiểm tra, số bản ghi bị loại và phần chưa xác minh. Cập nhật docs/backlog.md theo kết quả thực tế.

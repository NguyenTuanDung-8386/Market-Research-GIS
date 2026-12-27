# Log module 05: Dân số

Mẫu: `[timestamp] - [bước] - [trạng thái: done/in-progress/blocked] - [ghi chú]`

[2026-12-27 23:08] - [A. Thiết lập CLAUDE.md, hook ghi log, .gitignore] - [done] - [Hook thử bằng 6 đầu vào mẫu, luôn thoát mã 0]
[2026-12-27 23:09] - [B1. Môi trường Python và chạy prepare.py khi chưa sửa] - [done] - [shapely 2.2.0, numpy 2.5.5 trong .venv. Cả 6 lớp sinh lại giống hệt bản trong git]
[2026-12-27 23:10] - [B2. Viết test trước] - [done] - [3 test mới, đều thất bại vì tổng 4.022.546 và còn 5 xã ước tính]
[2026-12-27 23:09] - [B3. Tạo data/population-corrections.json] - [done] - [5 xã, kèm số gốc, nguồn VnExpress, liên kết và ngày]
[2026-12-27 23:09] - [B4. Sửa prepare.py và sinh lại dữ liệu] - [done] - [Chỉ 5 xã trong population.geojson đổi. Hình học và 5 lớp khác giữ nguyên]
[2026-12-27 23:09] - [B5. Sửa audit.py và sinh lại docs/coverage.csv] - [done] - [Tổng 4.022.638, 0 xã ước tính, 5 dòng CSV đổi]
[2026-12-27 23:09] - [B6. Tổng tỉnh và nguồn trong giao diện] - [done] - [provinceTotal trong load.js, 9/9 test đạt]
[2026-12-27 23:13] - [B7. Cập nhật phần nguồn và tài liệu] - [done] - [index.html, sources.csv, data/README.md, backlog.md, TEST-REPORT.md]
[2026-12-27 23:13] - [B8. Thêm ca kiểm tra xã Lâm Thao vào browser.mjs] - [done] - [Đạt trên Chrome và Edge chạy ẩn. Ảnh và số đo cũ trong docs/evidence được giữ nguyên vì hai trình duyệt chạy cùng lúc làm nhiễu thời gian]
[2026-12-27 23:13] - [B9. Cập nhật tài liệu yêu cầu và plan] - [done] - [POP-F03-AC4 chuyển sang Đã có, docx 05 lên phiên bản 1.2]
[2026-12-27 23:13] - [Kiểm tra cuối] - [done] - [9/9 test, check:data strict, audit.py, build, e2e và Chrome có cửa sổ với nền WeMap đều đạt. Còn thiếu văn bản của tỉnh cho 5 số]

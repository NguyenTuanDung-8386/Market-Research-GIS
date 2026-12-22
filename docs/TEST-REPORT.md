# Kết quả kiểm thử Market Research GIS Phú Thọ

Ngày thử 22/12/2026. Bản dựng Vite 8.4.5 với WeMap GL JS 0.0.4. Kiểm thử tự động bằng Node 26, Playwright, Python và Shapely. Máy Windows Intel Core i7-11850H, RAM 16 GB. Dữ liệu gồm sáu tệp GeoJSON khoảng 49 MB, lớn nhất là mạng đường khoảng 48 MB.

**Kết luận.** Bản trình chiếu cục bộ chạy được với đủ sáu lớp trên Chrome và Edge. Chưa xác nhận đạt toàn bộ SRS ở môi trường trực tuyến. Máy chủ apis.wemap.asia trả HTTP 403 khi đối chiếu yêu cầu kiểu bản đồ. Trình duyệt báo CORS. Chưa xác định nguyên nhân từ khóa, chính sách máy chủ hay mạng. WeMap GL JS tự vẽ hình học cục bộ khi nền trực tuyến lỗi. Cần thống nhất với giảng viên việc dùng 5 ngưỡng dân số và dữ liệu doanh nghiệp theo mẫu.

## Đối chiếu SRS

| Mã | Kết quả | Bằng chứng và giới hạn |
|---|---|---|
| TC01 | Đạt với nền cục bộ | [Toàn tỉnh](evidence/chrome-province.png), [bản chạy không mạng](evidence/chrome-offline.png). Kiểm tra thu phóng và bật tắt cả sáu lớp. Nền trực tuyến còn lỗi. |
| TC02 | Đạt theo danh mục | 148 mã và tên khớp mục 25 của [Quyết định 19/2025/QĐ-TTg](https://congbaocdn.chinhphu.vn/CongBaoCP/VanBan/2025/6/45430/57438-1-2025919-92019-2025-qd-ttg.pdf). 133 xã, 15 phường. Tìm 07894 trả phường Nông Trang. |
| TC03 | Đạt với bản trích OSM | Đã kiểm tra toàn bộ đoạn đường nằm trong tỉnh sau xử lý. [Việt Trì](evidence/chrome-street.png), [Pà Cò](evidence/chrome-rural.png), [Lâm Thao](evidence/lam-thao.png). Độ phủ đường nhỏ phụ thuộc nguồn. |
| TC04 | Đạt với mẫu đã thu thập | 476 điểm nằm trong đúng xã và tỉnh. Đối chiếu mã, tên và vị trí với OSM. Kiểm tra lại thông tin hiển thị của [10 POI và 10 địa điểm doanh nghiệp](evidence/samples.json), gồm trường hợp trùng tên ở hai xã. [Điểm POI](evidence/chrome-poi.png) và [điểm doanh nghiệp](evidence/chrome-company.png). |
| TC05 | Đủ mã, có số gần đúng | [Bảng theo xã](coverage.csv). Kiểm tra không đồng nhất số 0 và dữ liệu thiếu. Dân số lớp xã dùng ngưỡng dưới tại 5 xã, cần chấp thuận khi nghiệm thu. |
| TC06 | Đạt | Giả lập 404 cho POI, JSON sai cho doanh nghiệp, tệp đường rỗng và mất mạng nền. Trạng thái đúng, lớp dân số vẫn hoạt động. Lỗi 404 trong bài thử này do kịch bản chủ động tạo. |
| TC07 | Đạt trong môi trường đã thử | [Chrome](evidence/chrome.json), [Edge](evidence/msedge.json), [màn hình 390 × 844](evidence/msedge-mobile.png). Chưa đo được thời gian với nền WeMap trực tuyến. |
| TC08 | Đạt | So sánh Việt Trì và Nông Trang, lọc điểm, xuất CSV theo mã 07900. Kiểm thử 12 điểm trên 20.000 dân cho 6,0. Khi mẫu số bằng 0 hoặc thiếu dữ liệu trả “Không đủ dữ liệu”. |

## Kiểm tra dữ liệu

- Hình học của 148 xã hợp lệ. Đường bao tỉnh là hợp của các xã nên diện tích chênh với hợp bằng 0 theo cách dựng. Không có lỗ trong đa giác hợp. Tổng phần chồng ước tính 0,399 m² do sai khác nhỏ ở ranh giản lược. Phép đo gần đúng dùng tỷ lệ 103.950 m mỗi độ kinh và 111.195 m mỗi độ vĩ. Đây là kiểm tra nội bộ, chưa đối chiếu bản đồ địa chính độc lập.
- Từ 168.300 đoạn đường đầu vào, kiểm tra lại 223 đoạn vượt biên sau giản lược và làm tròn. Loại tổng cộng 6 đoạn không còn hình học tuyến hợp lệ. Còn 1.099 đoạn trục chính (khoảng 1.574 km), 2.766 đoạn liên khu vực (3.649 km) và 164.429 đoạn nhánh hoặc ngõ (26.274 km).
- [Nguồn dân số](https://phutho.dcs.vn/ContentDetail/OtherContentView?OtherContentId=da618fcc-7c2f-4278-bb01-426b78a0608e) ghi tổng tỉnh 4.022.638 người. Tổng từng địa bàn là 4.022.546 nếu lấy ngưỡng dưới tại Lâm Thao, Xuân Lũng, Hy Cương, Phùng Nguyên và Bản Nguyên. Chênh 92 người, chưa xác định phân bổ chính xác. Không tự cộng bù.
- POI phủ 98 xã/phường. Doanh nghiệp và nhà máy phủ 18 xã/phường. 9/36 có chi tiết đường hoặc khu vực, 27/36 ghi địa chỉ cấp xã. Không có mã OSM trùng hoặc điểm nằm sai xã trong tập bàn giao. Đã đối chiếu cả 177 node và 299 way với nguồn tại ngày kiểm thử. Không xác minh được tình trạng hoạt động hoặc đăng ký pháp nhân từ bản đồ.

## Hiệu năng và khả năng tái tạo

- Năm lượt mở trang Chrome trong ngữ cảnh mới đạt 802–1.771 ms đến khung hình có ranh tỉnh, [xem số đo](evidence/startup.json). Không tính thời gian tải toàn bộ mạng đường. Dữ liệu do Vite preview phục vụ trên máy, mạng ngoài chưa được chuẩn hóa theo SRS.
- Đo từ lúc bắt đầu thao tác bật tắt đến sự kiện idle của bản đồ sau thay đổi. Chrome 159.0.8154.108 đạt 20/20 lượt dưới 1 giây, lâu nhất 883 ms. Edge 159.0.4402.72 đạt 20/20 lượt, lâu nhất 931 ms. Đã thử bàn phím, bố cục 1366 × 768 và 390 × 844 bằng trình duyệt máy tính với WebGL phần mềm.
- Đã dựng lại hai lần từ cùng bộ đầu vào, cả sáu tệp có SHA-256 giống nhau. Kiểm tra bản HTML độc lập không chứa khóa. Bản web sử dụng khóa phía trình duyệt. Vite cảnh báo gói JS lớn do SDK bản đồ.
- Chạy lại bằng các lệnh trong [README](../README.md) và [quy trình dữ liệu](../data/README.md). Lệnh `node scripts/samples.mjs` kiểm tra 20 mẫu trong chế độ phát triển. Chạy `npm run build` trước khi thử phiên bản đóng gói.

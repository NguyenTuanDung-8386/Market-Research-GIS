# Kết quả kiểm thử Market Research GIS Phú Thọ

Ngày thử 22/12/2026. Bản dựng Vite 8.4.5 với WeMap GL JS 0.0.4. Kiểm thử tự động bằng Node 26, Playwright, Python và Shapely. Máy Windows Intel Core i7-11850H, RAM 16 GB. Dữ liệu gồm sáu tệp GeoJSON khoảng 49 MB, lớn nhất là mạng đường khoảng 48 MB.

**Kết luận.** Bản trình chiếu cục bộ chạy được với đủ sáu lớp trên Chrome và Edge. Ngày 27/12/2026, nền trực tuyến WeMap OSM Bright tải được ở cả 5/5 lượt mở bằng Chrome có cửa sổ. Lỗi HTTP 403 và CORS ghi nhận ngày 22/12/2026 chỉ xảy ra với trình duyệt chạy ẩn dùng để kiểm thử tự động, vì máy chủ WeMap từ chối trình duyệt loại này. Người dùng bình thường không gặp. Khi nền trực tuyến không phản hồi, ứng dụng chuyển sang nền cục bộ. Cần thống nhất với giảng viên về dữ liệu doanh nghiệp theo mẫu. Kiểm tra lại toàn bộ ngày 27 và 28/12/2026 sau khi thêm lọc nhóm, gom cụm công ty, gợi ý địa điểm và 154 điểm mới. Chiều 28/12/2026 kiểm tra thêm bốn phần mới: màu PoI theo nhóm, đổi kiểu nền, chỉ đường và vị trí của người dùng.

## Đối chiếu SRS

| Mã | Kết quả | Bằng chứng và giới hạn |
|---|---|---|
| TC01 | Đạt | [Nền WeMap](evidence/chrome-wemap.png), [toàn tỉnh với nền cục bộ](evidence/chrome-province.png), [bản chạy không mạng](evidence/chrome-offline.png). Kiểm tra thu phóng và bật tắt cả sáu lớp. |
| TC02 | Đạt theo danh mục | 148 mã và tên khớp mục 25 của [Quyết định 19/2025/QĐ-TTg](https://congbaocdn.chinhphu.vn/CongBaoCP/VanBan/2025/6/45430/57438-1-2025919-92019-2025-qd-ttg.pdf). 133 xã, 15 phường. Tìm 07894 trả phường Nông Trang. |
| TC03 | Đạt với bản trích OSM | Đã kiểm tra toàn bộ đoạn đường nằm trong tỉnh sau xử lý. [Việt Trì](evidence/chrome-street.png), [Pà Cò](evidence/chrome-rural.png), [Lâm Thao](evidence/lam-thao.png). Độ phủ đường nhỏ phụ thuộc nguồn. |
| TC04 | Đạt với mẫu đã thu thập | 630 điểm nằm trong đúng xã và tỉnh. Đối chiếu mã, tên và vị trí với OSM. PoI là hình tròn, công ty là hình vuông, công ty gần nhau gộp thành cụm có số. Kiểm tra lại thông tin hiển thị của [10 POI và 10 địa điểm doanh nghiệp](evidence/samples.json), gồm trường hợp trùng tên ở hai xã. [Điểm POI](evidence/chrome-poi.png) và [điểm doanh nghiệp](evidence/chrome-company.png). |
| TC05 | Đạt | [Bảng theo xã](coverage.csv). Kiểm tra không đồng nhất số 0 và dữ liệu thiếu. Đủ 148 xã, không còn số ước tính, tổng khớp 4.022.638. 5 xã dùng số của VnExpress. |
| TC06 | Đạt | Giả lập 404 cho POI, JSON sai cho doanh nghiệp, tệp đường rỗng và mất mạng nền. Trạng thái đúng, lớp dân số vẫn hoạt động. Khi WeMap không trả lời, nền cục bộ thay thế và hiện thông báo. Ngắt mạng sau khi bản đồ đã hiện thì có thông báo, các lớp và tìm kiếm vẫn dùng được. Lỗi 404 trong bài thử này do kịch bản chủ động tạo. |
| TC07 | Đạt trong môi trường đã thử | [Chrome](evidence/chrome.json), [Edge](evidence/msedge.json), [màn hình 390 × 844](evidence/msedge-mobile.png), [số đo với nền WeMap](evidence/wemap.json). |
| TC08 | Đạt | [Lọc nhóm PoI](evidence/chrome-category.png), [gợi ý địa điểm](evidence/chrome-suggest.png). So sánh Việt Trì và Nông Trang, lọc điểm, xuất CSV theo mã 07900. Kiểm thử 12 điểm trên 20.000 dân cho 6,0. Khi mẫu số bằng 0 hoặc thiếu dữ liệu trả “Không đủ dữ liệu”. |

## Kiểm tra dữ liệu

- Hình học của 148 xã hợp lệ. Đường bao tỉnh là hợp của các xã nên diện tích chênh với hợp bằng 0 theo cách dựng. Không có lỗ trong đa giác hợp. Tổng phần chồng ước tính 0,399 m² do sai khác nhỏ ở ranh giản lược. Phép đo gần đúng dùng tỷ lệ 103.950 m mỗi độ kinh và 111.195 m mỗi độ vĩ. Đây là kiểm tra nội bộ, chưa đối chiếu bản đồ địa chính độc lập.
- Từ 168.300 đoạn đường đầu vào, kiểm tra lại 223 đoạn vượt biên sau giản lược và làm tròn. Loại tổng cộng 6 đoạn không còn hình học tuyến hợp lệ. Còn 1.099 đoạn trục chính (khoảng 1.574 km), 2.766 đoạn liên khu vực (3.649 km) và 164.429 đoạn nhánh hoặc ngõ (26.274 km).
- [Nguồn dân số](https://phutho.dcs.vn/ContentDetail/OtherContentView?OtherContentId=da618fcc-7c2f-4278-bb01-426b78a0608e) ghi tổng tỉnh 4.022.638 người. Nguồn này chỉ ghi dạng “trên …” cho Lâm Thao, Xuân Lũng, Hy Cương, Phùng Nguyên và Bản Nguyên, nên cộng theo ngưỡng dưới thiếu 92 người. Từ 27/12/2026, 5 xã này dùng [số do VnExpress đăng ngày 28/06/2025](https://vnexpress.net/148-xa-phuong-cua-tinh-phu-tho-sau-sap-nhap-4907163.html) và tổng khớp đúng. Bài báo không ghi nguồn gốc số liệu, chưa đối chiếu được với văn bản của tỉnh.
- Có 584 POI ở 103 xã/phường, 46 doanh nghiệp và nhà máy ở 23 xã/phường. 44 xã chưa có điểm nào. 9/46 công ty có chi tiết đường hoặc khu vực, 37/46 ghi địa chỉ cấp xã. Không có mã OSM trùng hoặc điểm nằm sai xã trong tập bàn giao. Đã đối chiếu 177 node và 299 way với nguồn ngày 22/12/2026. 154 điểm thêm ngày 27/12/2026 được so với bản tải cùng ngày, chưa có nguồn độc lập. Khi tải có 877 đối tượng: nhận 154, chờ người xem 60, loại 663 (476 đã có, 95 ngoài tỉnh, 92 là cơ quan, khu công nghiệp hoặc trạm xe buýt). Chưa đối chiếu tay 10 công ty ngẫu nhiên. Không xác minh được tình trạng hoạt động hoặc đăng ký pháp nhân từ bản đồ.

## Hiệu năng và khả năng tái tạo

- Năm lượt mở trang Chrome chạy ẩn với nền cục bộ đạt 1.545 đến 4.053 ms đến khung hình có ranh tỉnh, [xem số đo](evidence/startup.json). Không tính thời gian tải toàn bộ mạng đường. Dữ liệu do Vite preview phục vụ trên máy.
- Năm lượt mở với nền WeMap trực tuyến bằng Chrome 159.0.8154.113 có cửa sổ, đo ngày 28/12/2026: ranh tỉnh hiện sau 1.442 đến 3.442 ms, nền tải xong hoàn toàn sau 5.184 đến 6.183 ms, cả 5 lượt dưới 8 giây, [xem số đo](evidence/wemap.json). Mỗi lượt có 27 yêu cầu tới WeMap, không yêu cầu nào lỗi. Kết quả phụ thuộc mạng, một lượt đo trước đó có lần mất 8.757 ms. Cần chạy lại `npm run check:wemap` tại phòng thuyết trình.
- Đo từ lúc bắt đầu thao tác bật tắt đến sự kiện idle của bản đồ. Yêu cầu là 19/20 lượt dưới 1 giây. Lượt đo lưu lại ngày 28/12/2026 đạt trên cả hai trình duyệt chạy ẩn: Chrome 20/20, lâu nhất 947 ms, Edge 159.0.4402.78 19/20, lâu nhất 1.348 ms. Các lượt đo trước dao động từ 18 đến 20/20, nên máy đang bận vẫn có thể không đạt. Trình duyệt có cửa sổ với nền WeMap: Chrome 18/20, Edge 19/20.
- Các lượt vượt 1 giây đều là lớp đường, chủ yếu ở lần bật đầu tiên, mất 1 đến 2 giây. Đo xen kẽ với bản trước khi sửa cho kết quả tương đương (cả hai đều 19 đến 20/20), nên đây là giới hạn có sẵn của lớp 168.294 đoạn. Khi thuyết trình nên bật lớp đường một lần trước.
- Với 5.000 công ty giả, bật tắt lớp công ty đạt 20/20 lượt dưới 1 giây, lâu nhất 551 ms. [Ảnh gom cụm](evidence/chrome-cluster.png) dùng dữ liệu giả này, không phải số công ty thật.
- Đã thử bàn phím, bố cục 1366 × 768 và 390 × 844.
- Kiểm thử tự động: 98 test JavaScript, 46 test Python, kiểm tra trình duyệt trên Chrome và Edge đều đạt.
- Đã dựng lại hai lần từ cùng bộ đầu vào, cả sáu tệp có SHA-256 giống nhau. Kiểm tra bản HTML độc lập không chứa khóa. Bản web sử dụng khóa phía trình duyệt. Vite cảnh báo gói JS lớn do SDK bản đồ.
- Chạy lại bằng các lệnh trong [README](../README.md) và [quy trình dữ liệu](../data/README.md). Lệnh `node scripts/samples.mjs` kiểm tra 20 mẫu trong chế độ phát triển. Chạy `npm run build` trước khi thử phiên bản đóng gói.

## Bốn phần làm thêm theo tài liệu WeMap

| Phần | Kết quả | Bằng chứng và giới hạn |
|---|---|---|
| Màu PoI theo nhóm | Đạt | [Ảnh](evidence/chrome-poi-colors.png), [chú giải khi bật mọi lớp](evidence/chrome-legend.png). 15 nhóm gộp thành 6 màu, đã đo khoảng cách màu cả với người mù màu. |
| Đổi kiểu nền | Đạt | WeMap thật: [Bright](evidence/wemap-osm-bright.png), [Liberty](evidence/wemap-osm-liberty.png), [TomTom](evidence/wemap-tomtom.png), [TomTom Dark](evidence/wemap-tomtom-night.png). [Thời gian đổi](evidence/wemap-features.json) dưới 4 giây trong các lượt thử. Kiểu mới hỏng thì quay về kiểu trước. |
| Chỉ đường | Đạt, chỉ cho ô tô | WeMap thật: [máy tính](evidence/wemap-route.png), [điện thoại](evidence/wemap-route-mobile.png). Giấy Việt Trì tới Tamron Vĩnh Phúc 29,1 km, 28 phút, chiều về 30,7 km, 30 phút. Máy chủ từ chối xe máy, xe đạp và đi bộ nên app ẩn các nút đó. Chưa đối chiếu quãng đường với nguồn khác. |
| Vị trí của tôi | Đạt với vị trí giả lập | [Ảnh](evidence/chrome-location.png). Đã thử trong tỉnh, ngoài tỉnh và khi bị từ chối quyền. Cả 46 công ty được xác định đúng xã. Chưa thử trên điện thoại thật. |

Trên Windows, chạy test Python có chuyển hướng kết quả cần đặt `PYTHONUTF8=1`, nếu không một test dừng vì cửa sổ lệnh không in được tiếng Việt.

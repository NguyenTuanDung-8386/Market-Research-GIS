# Đặc tả yêu cầu phần mềm nghiên cứu thị trường tỉnh Phú Thọ

SRS phiên bản 1.0 • 22/12/2026 • Bản dự thảo để nhóm rà soát

## 1 Mục tiêu và phạm vi

Hệ thống giúp người khảo sát tìm hiểu một địa bàn ở Phú Thọ trước khi đi thực địa. Trên cùng bản đồ WeMap, họ có thể xem dân số của một xã, đường tiếp cận, các điểm dịch vụ và vị trí doanh nghiệp đã thu thập. Kết quả giúp chọn nơi cần khảo sát thêm. Số điểm trên bản đồ chỉ phản ánh độ phủ của bộ dữ liệu.

### Phạm vi địa lý

Nhóm đã chọn tỉnh Phú Thọ. Phiên bản này lấy địa giới sau sắp xếp ngày 01/07/2025 làm mốc đối chiếu, bao gồm địa bàn Phú Thọ, Vĩnh Phúc và Hòa Bình trước sắp xếp. Danh mục chuẩn có 148 đơn vị cấp xã, gồm 133 xã và 15 phường [1] [2]. Khi đổi mốc, nhóm phải đối chiếu lại mã, ranh giới và số dân trước khi ghép dữ liệu.

### Phạm vi bàn giao

| Mức | Nội dung | Điều kiện áp dụng |
|---|---|---|
| Theo đề | Địa giới tỉnh, xã/phường, đường và ngõ, POI, dân số, doanh nghiệp có tọa độ. | Hiển thị cả sáu lớp trên WeMap Web SDK. |
| Bản cơ sở | Điều khiển lớp, chú giải, xem thuộc tính, xử lý lỗi và kiểm tra dữ liệu. | Tiêu chí kỹ thuật đề xuất để chứng minh từng lớp hoạt động. |
| Mở rộng | Lọc địa bàn, so sánh và tính chỉ số trên 10.000 dân. | Chỉ thực hiện sau khi kiểm tra các lớp cơ sở. |

### Người sử dụng và giới hạn

Người khảo sát và giảng viên truy cập bản đồ ở chế độ chỉ đọc. Thành viên phụ trách dữ liệu chuẩn hóa, kiểm tra và xuất bản tệp trước khi triển khai. Nhóm kiểm thử dùng các mã yêu cầu để ghi nhận kết quả.

Phiên bản này không yêu cầu đăng nhập, chỉnh sửa dữ liệu trực tuyến, chỉ đường, dự báo doanh thu hay mô hình AI. AI có thể hỗ trợ nhóm viết mã và kiểm thử. Thành viên nhóm chịu trách nhiệm xác minh dữ liệu và kết quả.

Cập nhật ngày 28/12/2026: nhóm làm thêm phần chỉ đường, nằm ngoài yêu cầu gốc ở trên. Xem [yêu cầu module 09](requirements/09-directions-module.docx).

## 2 Tình huống sử dụng và giao diện

### UC01 Khảo sát một xã hoặc phường

Người khảo sát muốn biết khu vực đông dân có đường tiếp cận và những dịch vụ nào. Điều kiện ban đầu là trình duyệt có kết nối mạng, WebGL hoạt động và nền WeMap tải được.

| Bước | Thao tác | Phản hồi dự kiến |
|---|---|---|
| 1 | Mở ứng dụng. | Bản đồ bao quát tỉnh Phú Thọ. Bảng điều khiển liệt kê sáu lớp và trạng thái tải. |
| 2 | Bật địa giới xã và dân số. Chọn một vùng có số liệu. | Vùng được chọn nổi bật. Bảng chi tiết hiển thị tên, mã, số người, năm và nguồn. |
| 3 | Phóng to, bật đường và POI. | Thấy đường nhỏ ở mức thu phóng phù hợp. Chọn POI để đọc tên và loại hình. |
| 4 | Bật doanh nghiệp và chọn một điểm. | Xem tên, địa chỉ, xã/phường và tọa độ. Có thể ẩn POI để xem các điểm chồng nhau. |
| 5 | Đóng chi tiết và trở về toàn tỉnh. | Khung nhìn trở về ranh tỉnh, giữ các lớp đang bật. |

Nếu xã chưa có số liệu, người dùng vẫn xem được ranh và tên xã. Giao diện ghi “Chưa có số liệu” và không xếp xã đó vào nhóm dân số thấp nhất.

### UC02 Cập nhật bộ dữ liệu

Thành viên phụ trách lưu bản gốc và ghi nguồn, chuẩn hóa mã và hình học, ghép dân số, cắt đường và gán điểm theo ranh xã. Sau đó thành viên chạy kiểm tra, so sánh số bản ghi trước và sau xử lý rồi xuất sáu tệp cùng báo cáo độ phủ.

Khi một kiểm tra bắt buộc thất bại, giữ bản đã đạt gần nhất nếu có. Ghi mã bản ghi, nguyên nhân và cách xử lý vào báo cáo. Không thay thế âm thầm bản ghi lỗi bằng giá trị giả.

### Bố cục và tương tác

Trên máy tính, bảng lớp nằm cạnh vùng bản đồ. Trên điện thoại, người dùng có thể thu gọn bảng để thao tác với bản đồ. Chú giải chỉ hiển thị ký hiệu của lớp đang bật. Khi nhiều điểm trùng vị trí, giao diện cho phép chọn từng bản ghi trong danh sách.

## 3 Yêu cầu chức năng

FR01 đến FR10 thuộc bản cơ sở. FR03 đến FR08 tương ứng trực tiếp với sáu lớp của đề bài. Mỗi yêu cầu có ít nhất một ca kiểm thử tại mục 6.

| Mã | Chức năng | Hành vi có thể kiểm tra |
|---|---|---|
| FR01 | Bản đồ nền | Dùng WeMap Web SDK [3]. Hiển thị toàn tỉnh, hỗ trợ kéo, thu phóng và trở về phạm vi tỉnh. |
| FR02 | Quản lý lớp | Bật và tắt độc lập sáu lớp. Hiển thị trạng thái tải, sẵn sàng, thiếu, rỗng hoặc lỗi. Chỉ cho bật lớp đã sẵn sàng. |
| FR03 | Địa giới tỉnh | Vẽ đường bao Phú Thọ rõ hơn ranh cấp xã. Khi chọn tỉnh, hiển thị tên và mã tỉnh. |
| FR04 | Xã và phường | Vẽ từng đơn vị theo ranh chuẩn. Cho phép chọn bên trong vùng, làm nổi ranh và hiển thị tên, loại đơn vị và mã. |
| FR05 | Đường và ngõ | Phân biệt đường chính với đường nhỏ bằng nét vẽ. Khi phóng to có thể xem ngõ, loại đường và tên nếu có. |
| FR06 | Điểm quan tâm | Hiển thị POI bằng ký hiệu riêng. Khi chọn điểm, hiển thị tên, nhóm dịch vụ và xã/phường. |
| FR07 | Dân số | Tô màu theo số người của từng xã/phường. Chú giải ghi khoảng giá trị và đơn vị người. Chi tiết ghi năm, nguồn và cờ ước tính. |
| FR08 | Doanh nghiệp | Hiển thị điểm doanh nghiệp bằng ký hiệu khác POI. Cho xem tên, địa chỉ, xã/phường, kinh độ, vĩ độ và nguồn tọa độ. |
| FR09 | Tra cứu nguồn | Cho xem nguồn, kỳ tham chiếu, ngày thu thập và giới hạn độ phủ từng lớp. Phân biệt số điểm ghi nhận với tổng số cơ sở thực tế. |
| FR10 | Xử lý lỗi | Lỗi một tệp chỉ vô hiệu hóa lớp liên quan. Nếu nền lỗi, báo cách kiểm tra mạng hoặc cấu hình và cho phép tải lại. |

### FR11 Phân tích mở rộng

Khi người dùng chọn một xã, lọc POI và doanh nghiệp theo mã xã. Tính riêng từng chỉ số bằng số điểm duy nhất thuộc nhóm chia cho số dân rồi nhân 10.000. Làm tròn một chữ số thập phân. Nếu thiếu dân số, dân số bằng 0 hoặc lớp điểm lỗi, hiển thị “Không đủ dữ liệu”. Ghi rõ kỳ dữ liệu khi so sánh hai xã.

## 4 Đặc tả dữ liệu và quy tắc kiểm tra

Ứng dụng đọc sáu tệp GeoJSON FeatureCollection mã hóa UTF-8 trong public/data/phu-tho/. Tọa độ WGS84 có thứ tự [kinh độ, vĩ độ]. Mỗi vùng dùng Polygon hoặc MultiPolygon, mỗi tuyến dùng LineString hoặc MultiLineString và mỗi điểm dùng Point.

| Tệp GeoJSON | Hình học | Thuộc tính và ràng buộc |
|---|---|---|
| province.geojson | Vùng | province_id, name. Một đối tượng cho toàn tỉnh, kể cả khi có nhiều phần rời. |
| communes.geojson | Vùng | province_id, commune_id, name. Tên đầy đủ gồm loại xã hoặc phường. Mỗi mã xuất hiện một lần. |
| roads.geojson | Tuyến | id, road_type, name. Nếu nguồn thiếu tên, cho phép name bằng null và ghi “Chưa có tên” trên giao diện. |
| pois.geojson | Điểm | id, name, category, commune_id. Chuẩn hóa nhóm dịch vụ và lưu bảng quy đổi khi gộp nhóm. |
| population.geojson | Vùng | commune_id, population, year, is_estimate. Hình học lấy từ lớp xã. Mỗi xã có tối đa một giá trị trong kỳ được chọn. |
| companies.geojson | Điểm | id, name, address, commune_id, coordinate_source. Mỗi điểm biểu diễn một địa điểm doanh nghiệp đã xác minh. |

### Quy tắc toàn vẹn

DR01. Lưu các mã dưới dạng chuỗi, giữ số 0 đầu. Mã xã gồm 5 chữ số và phải có trong danh mục [2]. Mã id duy nhất trong từng lớp. Kiểm tra tên và mã thay vì chỉ đếm số dòng.

DR02. Kiểm tra hình học hợp lệ, phần giao và khoảng hở giữa các xã. Đối chiếu hợp các xã với ranh tỉnh. Ghi diện tích sai khác, phương pháp đo và giải thích mọi sai lệch trước khi chấp nhận.

DR03. Cắt tuyến theo ranh tỉnh. Gán điểm bằng phép kiểm tra vị trí trong đa giác. Tách điểm ngoài tỉnh, điểm trên biên chưa phân định và tọa độ chưa xác minh để rà soát. Không lấy tâm xã làm địa chỉ doanh nghiệp.

DR04. Dân số là số nguyên không âm, năm là số nguyên bốn chữ số và is_estimate là giá trị logic. Chỉ ghi 0 khi có căn cứ. Không phân bổ đều dân số tỉnh cho các xã. Báo cáo mã thiếu và phương pháp ước tính nếu có.

DR05. Kiểm tra trùng theo mã nguồn, tên, địa chỉ và vị trí. Không tự động coi POI là doanh nghiệp hoặc gộp hai cơ sở chỉ vì trùng tọa độ.

## 5 Giao tiếp và yêu cầu phi chức năng

### Giao tiếp với các thành phần bên ngoài

Ứng dụng web dùng Vite và JavaScript. Trình duyệt tải tài nguyên nền qua WeMap Web SDK và đọc tệp GeoJSON qua HTTP hoặc HTTPS. Máy chủ tĩnh cung cấp các tệp ứng dụng. Bản cơ sở không phụ thuộc vào một máy chủ cơ sở dữ liệu riêng.

Người chuẩn bị dữ liệu ghi vào data/sources.csv tên lớp, tỉnh, URL, giấy phép, kỳ tham chiếu, ngày lấy, script xử lý và ghi chú. Khi xuất bản, chỉ đưa thông tin nguồn được phép công bố vào phần tra cứu của ứng dụng. Không hiển thị đường dẫn nội bộ hoặc khóa trong thông báo lỗi.

### Tiêu chí chất lượng đề xuất

Các ngưỡng dưới đây là mục tiêu thử nghiệm của nhóm. Chúng chưa phải kết quả đo. Dùng bản build, máy có 8 GB RAM, WebGL, mạng tối thiểu 20 Mbps và bộ dữ liệu bàn giao. Ghi rõ máy, trình duyệt, dung lượng tệp và ngày thử.

| Mã | Thuộc tính | Phương pháp đánh giá |
|---|---|---|
| NFR01 | Tốc độ mở | Từ lúc mở trang đến khi có nền và ranh tỉnh trong 8 giây ở ít nhất 4/5 lần tải không dùng bộ nhớ đệm, khi WeMap sẵn sàng. |
| NFR02 | Phản hồi | Sau khi dữ liệu đã tải, ít nhất 19/20 lần bật hoặc tắt lớp hoàn tất trong 1 giây. Thử đủ sáu lớp, bao gồm đường. |
| NFR03 | Khả dụng | Thử trên Chrome và Edge ở 1366 × 768 và 390 × 844 px. Đọc được tên lớp, đóng được chi tiết và kéo bản đồ mà không tràn ngang trang. |
| NFR04 | Dễ hiểu | Giao diện dùng tiếng Việt, có đơn vị, nhãn và ký hiệu ngoài màu sắc. Có thể bật tắt lớp bằng bàn phím và nhận biết vị trí đang được chọn. |
| NFR05 | Bảo vệ cấu hình | Đọc VITE_WEMAP_TOKEN từ cấu hình môi trường. Kiểm tra Git, nhật ký và ảnh minh chứng không chứa khóa. Khóa phía trình duyệt có thể bị xem trong bản build. |
| NFR06 | Tái tạo dữ liệu | Một thành viên khác chạy lại quy trình từ cùng bản nguồn và thu được cùng tập mã xã, số đối tượng và danh sách ngoại lệ. |

## 6 Ma trận nghiệm thu

Dùng bản phát hành thử nghiệm cho các ca bình thường. Các ca gây lỗi chạy trên bản sao cô lập. Lưu kết quả thực tế, trạng thái đạt hoặc chưa đạt, người thử, phiên bản dữ liệu và ảnh hoặc nhật ký cho từng mã.

| Ca thử | Yêu cầu | Thao tác và kết quả mong đợi |
|---|---|---|
| TC01 | FR01–03 | Mở ứng dụng, kéo, phóng to rồi về toàn tỉnh. Thấy trọn đường bao Phú Thọ. Tắt riêng ranh tỉnh, các lớp còn lại giữ nguyên. |
| TC02 | FR04, DR01–02 | So khớp toàn bộ 148 mã và tên với danh mục, gồm 133 xã và 15 phường. Chọn phường Nông Trang, kiểm tra mã 07894 [2]. Không còn sai lệch ranh chưa giải trình. |
| TC03 | FR05, DR03 | Chọn mẫu một khu đô thị và một khu nông thôn có đường nhỏ trong nguồn. Đối chiếu đường chính, nhánh và ngõ khi phóng to. Không còn đoạn vượt ranh tỉnh. |
| TC04 | FR06, FR08, DR03–05 | Kiểm tra tự động toàn bộ điểm. Đối chiếu thủ công 10 điểm mỗi lớp hoặc toàn bộ nếu ít hơn. Xác nhận vị trí, mã xã, ký hiệu và thông tin chi tiết. |
| TC05 | FR07, DR04 | Đối chiếu theo từng mã xã và tổng cùng kỳ. Thử riêng số 0, giá trị thiếu và ước tính. Ba trường hợp phải phân biệt được. |
| TC06 | FR09–10 | Xem nguồn từng lớp. Lần lượt thử thiếu tệp, JSON sai, lớp rỗng và mất kết nối nền. Trạng thái đúng nguyên nhân, các lớp hợp lệ vẫn dùng được khi chỉ một tệp lỗi. |
| TC07 | NFR01–06 | Thực hiện các phép đo và kiểm tra ở mục 5. Lưu kết quả từng lần, cấu hình, báo cáo tái tạo và kết luận theo từng ngưỡng. |
| TC08 | FR11 | Dữ liệu thử có 12 điểm và 20.000 dân phải cho 6,0 điểm trên 10.000 dân. Thay mẫu số bằng 0 phải báo thiếu dữ liệu. Chỉ áp dụng khi làm mở rộng. |

### Điều kiện bàn giao

Bàn giao bản cơ sở khi TC01–TC07 đạt, sáu lớp đều có dữ liệu và dân số phủ đủ 148 mã. Nếu thiếu mã hoặc dùng ước tính chưa được chấp thuận, ghi mức hoàn thành và nêu rõ ngoại lệ. Không tuyên bố đã hoàn thành đầy đủ chỉ dựa vào kết quả build.

## 7 Kế hoạch xác minh và tài liệu tham chiếu

### Bằng chứng cần lưu

| Hạng mục | Bằng chứng nhóm cần cung cấp |
|---|---|
| Bản đồ | Ảnh toàn tỉnh, ảnh từng lớp, ảnh chi tiết một xã và một doanh nghiệp. Ghi trạng thái lớp và mức thu phóng. |
| Địa giới và dân số | Bảng đối chiếu mã, tên, kỳ số liệu, nguồn, số xã có số liệu, số ước tính và chênh lệch tổng. Ghi rõ khi không có tổng cùng kỳ. |
| Đường và điểm | Tổng chiều dài đường theo loại, số POI và địa điểm doanh nghiệp theo xã. Liệt kê số trùng, số bị loại, số chưa xác minh và khu vực thiếu dữ liệu. |
| Mã nguồn | Phiên bản mã, hướng dẫn chạy, nhật ký kiểm thử và danh sách hạn chế còn tồn tại. Không kèm khóa thật. |

### Trình tự kiểm tra

Chạy npm test để kiểm tra logic, npm run check:data -- --strict để phát hiện tệp thiếu, rỗng hoặc sai cấu trúc cơ bản, sau đó chạy npm run build và npm run preview. Kiểm tra hình học và độ phủ riêng theo DR01–DR05. Thực hiện TC01–TC07 trên bản dựng đã chọn.

### Nội dung nhóm cần thống nhất trước nghiệm thu

Chọn năm dân số có thể đối chiếu theo địa giới đã chọn, quy định có chấp nhận ước tính hay không và thống nhất danh mục POI. Với doanh nghiệp, ghi rõ phạm vi nguồn, ngày chốt và cách xử lý chi nhánh. Nếu chưa có danh sách tổng thể, chỉ báo cáo số địa điểm thu thập được.

### Tài liệu tham chiếu

Đề bài cuối kỳ do nhóm cung cấp quy định sáu lớp dữ liệu và yêu cầu dùng WeMap. Các tài liệu sau dùng để tra cứu địa giới, mã hành chính và giao tiếp bản đồ.

[1] [Nghị quyết 1676/NQ-UBTVQH15 về sắp xếp đơn vị hành chính cấp xã tỉnh Phú Thọ](https://xaydungchinhsach.chinhphu.vn/toan-van-nghi-quyet-so-1676-nq-ubtvqh15-sap-xep-cac-dvhc-cap-xa-cua-tinh-phu-tho-nam-2025-119250616204317326.htm)

[2] [Quyết định 19/2025/QĐ-TTg về danh mục và mã số đơn vị hành chính Việt Nam](https://datafiles.chinhphu.vn/cpp/files/vbpq/2025/7/19ttg.signed.pdf#page=44)

[3] [WeMap Web SDK và hướng dẫn khởi tạo bản đồ](https://docs.wemap.asia/web-sdk)

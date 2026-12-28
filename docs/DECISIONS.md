# Các quyết định quan trọng

Chỉ ghi lý do và quyết định, không chép mã. Quyết định mới thêm ở cuối file.

## Dùng số dân của VnExpress cho 5 xã chỉ có số gần đúng

- Bối cảnh: Cổng thông tin Đảng bộ tỉnh chỉ ghi "trên 31.300", "trên 20.600"... cho 5 xã Lâm Thao, Xuân Lũng, Hy Cương, Phùng Nguyên, Bản Nguyên. Giảng viên không chấp nhận số gần đúng.
- Quyết định: Lấy số cụ thể của 5 xã này từ bài VnExpress ngày 28/06/2025, lưu trong một file riêng có ghi nguồn. 143 xã còn lại vẫn dùng số của Cổng thông tin.
- Lý do: Khi thay 5 số, tổng 148 xã khớp chính xác tổng tỉnh 4.022.638. Bản gốc `data/snapshot.zip` được giữ nguyên để đối chiếu, và script dừng nếu số gốc không còn khớp.
- Giới hạn: Bài báo không nói lấy số từ văn bản nào. App ghi nguồn là VnExpress, không gọi là thống kê chính thức. Nhóm nên tìm thêm văn bản của tỉnh để trích dẫn.
- File liên quan: `data/population-corrections.json`, `scripts/prepare.py`, `scripts/audit.py`

## Tổng dân số tỉnh được cộng từ dữ liệu

- Bối cảnh: Trước đây con số 4.022.638 viết cứng trong mã, trong khi cộng 148 xã chỉ được 4.022.546.
- Quyết định: App cộng tổng từ dữ liệu các xã. Nếu không đủ 148 xã thì để trống.
- Lý do: Số hiển thị luôn khớp dữ liệu đang có. Một tổng bị hụt dễ bị hiểu nhầm là số thật.
- File liên quan: `src/data/load.js`, `src/main.js`

## Giữ cơ chế hiển thị "ước tính"

- Bối cảnh: Hiện không còn xã nào là ước tính, nên phần hiển thị này không được dùng tới.
- Quyết định: Vẫn giữ trong giao diện.
- Lý do: Nếu sau này cập nhật số chưa chắc chắn, người xem phải phân biệt được với số chính xác. Script `audit.py` sẽ báo lỗi khi có xã ước tính, nên không thể lọt qua mà không biết.
- File liên quan: `src/main.js`, `scripts/audit.py`

## Kiểm tra nền WeMap bằng Chrome có cửa sổ

- Bối cảnh: WeMap trả HTTP 403 cho trình duyệt chạy ẩn, nên kiểm thử tự động luôn báo nền bị lỗi dù người dùng thật vẫn xem được.
- Quyết định: Có lệnh riêng `npm run check:wemap` mở Chrome có cửa sổ. Kiểm thử tự động chạy ẩn chỉ kết luận về nền cục bộ.
- Lý do: Đổi tên trình duyệt để vượt qua lớp chặn là lách quy định của WeMap, và kết quả sẽ không giống người dùng thật.
- File liên quan: `scripts/timing.mjs`, `scripts/startup-check.mjs`, `docs/evidence/wemap.json`

## Không bổ sung tên đường từ OpenStreetMap

- Bối cảnh: 165.001 trên 168.294 đoạn đường chưa có tên. Nhóm muốn lấy thêm `name` và `ref` từ bản OSM mới.
- Quyết định: Dừng lại, giữ "Chưa có tên". Script đo được giữ để chạy lại khi OSM có thêm dữ liệu.
- Lý do: Đo ngày 27/12/2026 chỉ thêm được 5 đoạn, thấp hơn ngưỡng 500. Nới điều kiện thì vượt ngưỡng, nhưng phần lớn là đường cắt ngang nên sẽ gán sai tên. Đây là giới hạn của nguồn.
- File liên quan: `scripts/road_names.py`, `docs/plan/03-road-module-plan.md`

## Bộ lọc nhớ nhóm bị ẩn, không nhớ nhóm được chọn

- Bối cảnh: Dữ liệu có thể có thêm nhóm mới sau mỗi lần cập nhật.
- Quyết định: Lưu danh sách nhóm người dùng đã ẩn. Tìm trúng điểm thuộc nhóm đang ẩn thì nhóm đó tự bật lại.
- Lý do: Nhóm mới tự hiện ra, không bị mất mà người dùng không biết.
- File liên quan: `src/data/filter.js`, `src/ui/category-filter.js`, `src/main.js`

## Gom cụm công ty nhưng không gom cụm PoI

- Bối cảnh: Công ty có thể tăng tới hàng nghìn điểm, nhiều công ty chung một khu công nghiệp nên trùng tọa độ.
- Quyết định: Công ty gần nhau gộp thành ô vuông có số. Bấm vào thì phóng to, còn nếu cùng một tọa độ thì hiện danh sách, tối đa 100 tên. PoI luôn hiện từng điểm.
- Lý do: Không xê dịch tọa độ để tách các công ty trùng chỗ, vì như vậy là tạo vị trí không có thật.
- File liên quan: `src/map/cluster.js`, `src/map/points.js`

## Cách tính điểm gợi ý địa điểm

- Bối cảnh: Đề mở, không có công thức sẵn.
- Quyết định: Điểm gồm dân số 40%, ít đối thủ 35%, tiện ích hỗ trợ 25%. Người dùng đổi được trọng số. Mỗi phần là thứ hạng so với các xã khác, từ 0 đến 100.
- Quyết định: Ngành có dưới 20 điểm đối thủ toàn tỉnh thì không xếp hạng. Xã có dưới 5 điểm ghi nhận thì gắn nhãn "Dữ liệu ít". Xã không có điểm nào thì xếp vào nhóm thiếu dữ liệu.
- Lý do: Không ghi nhận đối thủ thường do dữ liệu còn thiếu, không có nghĩa là không có đối thủ. Giao diện nói rõ điều này và chỉ dùng từ "nên khảo sát".
- Giới hạn: Trọng số, ngưỡng và cách ghép nhóm là đề xuất ban đầu, chưa có nghiên cứu làm căn cứ. Nhóm cần thống nhất trước khi thuyết trình.
- File liên quan: `src/config/industries.js`, `src/analysis/suggest.js`

## Thêm bốn nhóm PoI

- Bối cảnh: Bản cũ gộp khách sạn vào "Du lịch" và chưa có quán ăn, trường mầm non, bưu điện.
- Quyết định: Thêm Ăn uống, Lưu trú, Mầm non, Bưu điện. 45 khách sạn chuyển từ "Du lịch" sang "Lưu trú" theo thẻ OSM, không đoán theo tên.
- Lý do: Người muốn mở quán hoặc cửa hàng cần các nhóm này, và khách sạn không phải điểm tham quan.
- File liên quan: `data/category-map.json`, `scripts/prepare.py`

## Điểm mới chưa chắc chắn thì để người xem

- Bối cảnh: OSM có nhiều đối tượng trùng, tên chung chung, gắn sai loại hoặc nằm sát ranh xã.
- Quyết định: Chỉ đưa lên bản đồ điểm qua được mọi kiểm tra. Điểm nghi trùng, tên mơ hồ, không rõ loại, đã đóng, hoặc cách ranh dưới 30 m thì vào danh sách chờ duyệt. Bảng nhập tay theo cùng cách này.
- Lý do: Ranh xã là bản giản lược nên điểm sát ranh dễ bị gán sai xã. Trùng điểm làm sai số đối thủ trong phần gợi ý.
- Giới hạn: Kiểm tra tự động không xác nhận địa điểm còn hoạt động.
- File liên quan: `scripts/osm_fetch.py`, `scripts/points_lib.py`, `data/import/osm-review-needed.csv`

## Quy tắc cho công ty nhập tay

- Bối cảnh: Danh sách công ty thường chỉ có địa chỉ, có khi lẫn mã số thuế cá nhân.
- Quyết định: Công ty chỉ biết tới cấp xã thì không đưa lên bản đồ. Mã đã dùng không bị ghi đè. Mã số thuế chỉ dùng để tìm trùng, không xuất ra web. Dãy 12 số bị từ chối vì là mã cá nhân.
- Lý do: Đặt công ty tại tâm xã là bịa vị trí. App không cần thông tin cá nhân.
- File liên quan: `scripts/points_lib.py`, `scripts/import_points.py`

## Gộp 15 nhóm PoI thành 6 họ màu

- Bối cảnh: Tài liệu WeMap gợi ý tô màu điểm theo loại. Dữ liệu có 15 nhóm, dùng 15 màu thì không ai phân biệt được.
- Quyết định: Gộp thành Y tế, Giáo dục, Mua sắm, Ăn uống và du lịch, Trạm xăng, Dịch vụ. Y tế màu đỏ và giáo dục màu xanh dương như ví dụ của WeMap. Nhóm chưa xếp họ có màu xám. Lọc và gợi ý địa điểm vẫn theo 15 nhóm.
- Lý do: Không dùng màu xanh lá vì trùng nền dân số. Mọi cặp màu đã được đo khoảng cách, kể cả với người mù màu. Vàng và hồng hơi nhạt nên luôn có viền, chú giải và tên nhóm đi kèm.
- File liên quan: `src/config/poi-groups.js`

## Chỉ đường chỉ dành cho ô tô

- Bối cảnh: Plugin `WeRouting` có sáu phương tiện. Thử ngày 28/12/2026, máy chủ WeMap chỉ nhận ô tô. Xe máy, xe đạp và đi bộ báo lỗi, xe buýt và tàu hỏa bị tính như ô tô.
- Quyết định: Ẩn năm nút kia và ghi rõ "Đường cho ô tô". Không dùng nguồn Valhalla có sẵn trong SDK.
- Lý do: Nút bấm vào luôn lỗi hoặc cho kết quả sai thì không nên có. Valhalla là máy chủ thử nghiệm chạy `http`, sẽ gửi khóa của nhóm không mã hóa.
- File liên quan: `src/ui/routing.css`, `src/map/routing.js`

## Giữ ô tìm kiếm riêng, không dùng WeGeocoder

- Bối cảnh: Tài liệu WeMap giới thiệu ô tìm kiếm `WeGeocoder`. Thử tìm "Đền Hùng" thì ra một khu chợ và một trạm xe buýt ở miền Nam.
- Quyết định: Ô tìm kiếm chính chỉ tìm trong dữ liệu của nhóm. Khung chỉ đường ưu tiên dữ liệu của nhóm, sau đó mới tới kết quả WeMap nằm trong phạm vi tỉnh.
- Lý do: Người dùng cần tìm xã, PoI và công ty trong tỉnh. Ô tìm kiếm chính cũng phải chạy được khi không có mạng.
- File liên quan: `src/main.js`, `src/map/routing.js`

## Chỉ đường lỗi thì xóa tuyến cũ

- Bối cảnh: Khi máy chủ lỗi, plugin giữ nguyên tuyến của lần chọn trước.
- Quyết định: Xóa tuyến cũ và báo lỗi. Chờ tối đa 20 giây. Câu trả lời đến muộn của lần chọn trước bị bỏ qua.
- Lý do: Để người dùng không nhầm tuyến cũ là kết quả của hai điểm vừa chọn.
- File liên quan: `src/map/routing.js`

## Cách xử lý vị trí của người dùng

- Bối cảnh: Tài liệu WeMap gợi ý cho người dùng biết mình đang ở đâu. Vị trí là dữ liệu cá nhân.
- Quyết định: Chỉ hỏi khi người dùng bấm nút. Tọa độ nằm trong bộ nhớ của trang, không lưu lại, và chỉ gửi tới WeMap khi dùng để chỉ đường. Mỗi lần bấm đều hỏi vị trí mới. Luôn ghi sai số.
- Quyết định: Người ở ngoài tỉnh chỉ nhận thông báo, bản đồ đứng yên. Vị trí đó vẫn dùng được làm điểm đi.
- Lý do: Không dùng `GeolocateControl` vì nó kéo bản đồ ra khỏi tỉnh. Máy tính không có GPS có thể lệch vài km, nên phải ghi sai số để người dùng tự đánh giá.
- File liên quan: `src/map/my-location.js`, `src/main.js`, `index.html`

## Lớp khu công nghiệp là lớp bổ sung, chưa có số lao động

- Bối cảnh: Nhóm chọn người dùng chính là người mở quán ăn cho công nhân. Dân số chỉ cho biết nơi ở, không cho biết nơi làm việc.
- Quyết định: Thêm ranh 13 khu và 4 cụm công nghiệp có tên trên OSM, tắt sẵn. Số lao động ghi "Chưa có", không ước lượng. Phần khu nằm trong một xã dưới 5% diện tích khu thì không gán cho xã đó.
- Quyết định: Chưa đưa khu công nghiệp vào điểm gợi ý địa điểm.
- Lý do: Ranh xã là bản giản lược nên phần lấn nhỏ có thể là sai số. Chưa biết số lao động và chưa chốt trọng số thì đưa vào điểm là thiếu căn cứ.
- Giới hạn: OSM có thể thiếu khu. Diện tích đo từ ranh OSM, không phải diện tích quy hoạch.
- File liên quan: `scripts/industrial.py`, `src/data/industrial.js`, `src/main.js`

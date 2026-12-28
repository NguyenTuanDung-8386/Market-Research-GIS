# Market Research GIS Phú Thọ

Bản đồ nghiên cứu thị trường tỉnh Phú Thọ theo địa giới 01/07/2025. Dùng WeMap GL JS, Vite và sáu lớp GeoJSON. [SRS](docs/SRS.md) · [Bản Word](docs/SRS-Phu-Tho.docx) · [Kết quả kiểm thử](docs/TEST-REPORT.md) · [Độ phủ từng xã](docs/coverage.csv)

![Tổng quan Phú Thọ](docs/evidence/chrome-offline.png)

## Mở bản trình chiếu

Mở `PhuTho.html` bằng Chrome hoặc Edge có WebGL 2. Tệp này do lệnh build tạo ở thư mục gốc, đã nhúng dữ liệu và loại khóa. Có thể mở độc lập khi không có mạng. Đợi lớp đường chuyển sang “Sẵn sàng” trước khi xem ngõ.

## Kịch bản demo

1. Mở **Nguồn dữ liệu** để xem kỳ thống kê và trạng thái nền. Thử bật tắt đường bao tỉnh, ranh xã và dân số. Chuyển từ số dân sang mật độ để xem bảng xếp hạng thay đổi.
2. Tìm `viet tri`, nhấn Enter. Kiểm tra phường Việt Trì, mã 07900. Chọn phường Nông Trang trong ô so sánh. Số điểm trên 10.000 dân dùng số điểm quan sát được và dân số năm 2025.
3. Nhấn **Xem đường phố**, bật **Điểm tiện ích** (hình tròn) và **Doanh nghiệp** (hình vuông). Chọn một điểm hoặc một đoạn đường. Mở **Nhóm tiện ích** để chỉ hiện một nhóm, ví dụ Trường học. Khi thu nhỏ, các công ty gần nhau gộp thành một ô có số, bấm vào để phóng tới. Trên điện thoại, mở menu góc trái để điều khiển lớp và xem thống kê.
4. Tìm `Honda Vietnam` để xem địa chỉ, tọa độ và liên kết OSM. Tích ô lọc địa bàn để ẩn các điểm ở ngoài xã/phường đang chọn.
5. **Xuất CSV** tải dữ liệu địa bàn đang chọn. Nút **Toàn tỉnh** trả về toàn bộ địa bàn và giữ lớp đang bật. **Đặt lại** khôi phục cấu hình ban đầu. Khi mở CSV trong Excel, nhập cột mã xã dưới dạng văn bản để giữ số 0 đầu.

### Nền bản đồ, chỉ đường và vị trí

Phần này cần mạng và khóa WeMap. `PhuTho.html` không có đổi nền và chỉ đường.

1. Bấm ô vuông dưới cột nút bên phải để đổi giữa bốn kiểu nền của WeMap. Các lớp, bộ lọc và xã đang chọn được giữ nguyên.
2. Tìm `Giấy Việt Trì`, bấm **Đi từ đây**. Thu gọn khung bên trái, tìm `Tamron`, bấm **Chỉ đường tới đây**. Kết quả ngày 28/12/2026 là 29,1 km, 28 phút theo Quốc lộ 2. Máy chủ WeMap chỉ tính đường cho ô tô.
3. Bấm **Vị trí của tôi** và cho phép định vị. App báo xã đang đứng kèm sai số. Nếu đang ở ngoài tỉnh thì chỉ hiện thông báo. Máy tính không có GPS có thể lệch vài km.

### Gợi ý địa điểm

1. Mở mục **Gợi ý địa điểm** ở cuối bảng bên trái, giữ ngành Trạm xăng. Danh sách hiện 10 xã có điểm cao nhất và trọng số đang dùng (dân số 40, ít đối thủ 35, hỗ trợ 25).
2. Bấm xã đứng đầu. Bản đồ phóng tới xã, phần lý do nêu dân số, đối thủ và tiện ích hỗ trợ.
3. Kéo **Ít đối thủ** và **Hỗ trợ** về 0. Danh sách xếp lại theo số dân.
4. Bấm dòng **xã thiếu dữ liệu** để giải thích vì sao các xã đó không được coi là ít đối thủ.
5. Chọn ngành Nhà thuốc để xem thông báo thiếu dữ liệu, rồi bấm **Đặt lại**.

Khi trình bày cần nói rõ: danh sách chỉ gợi ý nơi nên khảo sát. Nhiều xã đông dân chưa ghi nhận trạm xăng nào, nhiều khả năng do OpenStreetMap còn thiếu.

## Phát triển và kiểm thử

Dùng Node.js 22.12+ hoặc 24/26. Từ thư mục gốc chạy lần lượt các lệnh sau.

```sh
npm ci
npm run dev
```

Bản web đọc VITE_WEMAP_TOKEN trong .env.local theo mẫu .env.example. Vite chèn khóa vào trang web phía người dùng. Không commit .env.local hoặc dist. Nếu thiếu khóa hoặc máy chủ kiểu bản đồ WeMap không phản hồi, SDK hiển thị nền vector cục bộ. Bản độc lập luôn dùng nền cục bộ.

```sh
npm test
python -m unittest discover tests/python
npm run check:data -- --strict
npm run build
npm run preview
```

Sau khi build, dùng `npm run e2e` với Chrome và Edge đã cài, hoặc `npm run e2e -- chrome`. Lệnh `node scripts/timing.mjs` đo năm lượt mở trang. Các lệnh này chạy trình duyệt ẩn nên chỉ kiểm tra nền cục bộ, vì WeMap từ chối trình duyệt ẩn. Các phần cần máy chủ WeMap được thử với máy chủ giả trong `tests/fake-wemap.js`. Để kiểm tra nền WeMap, chạy `npm run check:wemap` trên máy có `.env.local`. Lệnh này mở cửa sổ Chrome năm lượt và báo lỗi nếu có lượt nào không dùng được nền WeMap. Lệnh `npm run check:features` thử bốn kiểu nền và một tuyến đường thật. Xem [quy trình dữ liệu](data/README.md) để tái tạo và kiểm tra không gian.

## Phạm vi sử dụng

Số điểm không đại diện cho toàn bộ cơ sở đang hoạt động. Địa chỉ cấp xã suy từ ranh giới, điểm nhà máy có thể nằm trong khuôn viên. Không xem các điểm này là xác nhận đăng ký kinh doanh. Ranh GeoVN giản lược dùng cho bài tập, cần kiểm tra quyền phân phối trước khi công bố rộng rãi.

Dữ liệu đường và địa điểm © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), theo [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Xem [nhật ký nguồn](data/sources.csv), [hướng dẫn AI](AGENTS.md) và [kế hoạch](docs/backlog.md).

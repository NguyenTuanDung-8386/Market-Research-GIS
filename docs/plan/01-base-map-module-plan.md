# Plan 01: Bản đồ nền

Yêu cầu: [01-base-map-module.docx](../requirements/01-base-map-module.docx)

**Trạng thái: đã xong ngày 27/12/2026.** `npm run check:wemap` đạt 5/5 lượt. Xem [log](../process/01-base-map-process.md) và [số đo](../evidence/wemap.json).

## 1. Phạm vi

Cả bốn feature ban đầu MAP-F01 đến MAP-F04 **đã hoạt động, không cần viết thêm chức năng**. Việc còn lại là sửa cách kiểm thử và phần kết luận sai trong tài liệu.

### Kết luận mới về "lỗi nền WeMap"

Tài liệu trước ghi nền WeMap lỗi CORS và HTTP 403. Kiểm tra ngày 27/12/2026 cho kết quả khác:

| Cách thử | Kết quả |
|---|---|
| App mở bằng Chrome có cửa sổ | Nền OSM Bright hiển thị, 40 yêu cầu tới `apis.wemap.asia` đều trả 200, không có thông báo lỗi |
| Chrome chạy ẩn (Playwright mặc định) | Bị chặn, trình duyệt báo CORS |
| `curl` với tên trình duyệt `HeadlessChrome` | HTTP 403, không có header CORS |
| `curl` với tên trình duyệt thường | HTTP 200, có header CORS |

Nguyên nhân: Cloudflare của WeMap chặn trình duyệt chạy ẩn. Người dùng thật không bị ảnh hưởng.

**Không đổi User-Agent để vượt qua lớp chặn này.** Hãy kiểm thử bằng Chrome có cửa sổ.

## 2. Kiến trúc

`src/main.js` khởi tạo `gl.Map` với `wemap://osm-bright/style.json`, và gọi `fallbackToLocal()` khi có lỗi hoặc sau 4,5 giây.

`scripts/timing.mjs` đã đo năm lượt mở và ghi lại trạng thái nền, nên chỉ cần thêm chế độ có cửa sổ, không viết script mới.

## 3. Trình tự

| Bước | Việc | Đầu ra | Phụ thuộc |
|---|---|---|---|
| 1 | Thêm cờ `--headed` vào `scripts/timing.mjs`: mở Chrome có cửa sổ, báo lỗi nếu trạng thái nền không phải "WeMap OSM Bright", ghi kết quả ra tệp riêng | Chạy được cả hai chế độ | Không |
| 2 | Thêm lệnh `check:wemap` vào `package.json` | `npm run check:wemap` | 1 |
| 3 | Build, chạy lệnh, lưu số đo và một ảnh có nền WeMap | `docs/evidence/wemap.json`, `docs/evidence/chrome-wemap.png` | 2 |
| 4 | Sửa kết luận trong báo cáo kiểm thử, backlog và README | Tài liệu khớp thực tế | 3 |

## 4. File tạo và sửa

| File | Loại | Thay đổi |
|---|---|---|
| `scripts/timing.mjs` | Sửa | `headless: !headed`, kiểm tra trạng thái nền, chụp ảnh, chọn tệp ghi kết quả |
| `package.json` | Sửa | Thêm `"check:wemap": "node scripts/timing.mjs --headed"` |
| `docs/TEST-REPORT.md` | Sửa | TC01, TC07 và đoạn kết luận về CORS/403 |
| `docs/backlog.md` | Sửa | Đánh dấu xong mục "Xác nhận máy chủ nền OSM Bright" |
| `README.md` | Sửa | Ghi cách chạy `check:wemap` |
| `docs/evidence/wemap.json` | Tạo | Số đo năm lượt |
| `docs/evidence/chrome-wemap.png` | Tạo | Ảnh minh chứng |

## 5. Test plan

| Mã | Cách kiểm tra | Kết quả mong đợi |
|---|---|---|
| MAP-F01-AC1 | `npm run check:wemap` trên máy có `.env.local` | 5/5 lượt có "Đã tải kiểu bản đồ WeMap OSM Bright." và không hiện thông báo nền cục bộ |
| NFR01 | Cùng lệnh, đọc `data-drawn` | Ít nhất 4/5 lượt dưới 8.000 ms |
| MAP-F01-AC2, AC3 | `npm run e2e` như cũ | Nền cục bộ và thông báo vẫn đúng |
| MAP-F05-AC1 đến AC4 | e2e với WeMap giả | Đổi nền hai lần, đủ lớp, giữ bộ lọc và xã đang chọn, tệp đường chỉ tải một lần, dùng được bàn phím |
| MAP-F05-EC1 đến EC3 | Unit, e2e | Kiểu lỗi thì quay về kiểu trước; cả hai lỗi thì dùng nền cục bộ; nền cục bộ không có bộ chọn |
| MAP-F05 | Chrome có cửa sổ | Cả bốn kiểu tải được từ WeMap thật, xem ảnh từng kiểu |
| NFR05 | Tìm khóa trong ảnh, JSON và `PhuTho.html` | Không có |

## 6. Bổ sung ngày 28/12/2026: đổi kiểu nền (MAP-F05)

Dùng `WeStyleSelector` của SDK. Plugin gọi `map.setStyle`, nên mọi nguồn và lớp của app bị xóa. App phải tự thêm lại.

| Phần trong `src/main.js` | Chạy khi nào |
|---|---|
| Thêm nguồn, lớp, đường; khôi phục xã đang chọn, bộ lọc, trạng thái bật tắt | Sau **mỗi** `style.load` |
| Sự kiện `idle`, `sourcedata`, `styleimagemissing`, đo thời gian mở, tải lớp đường | Một lần |

- `setStyle` luôn chạy với `diff: false`, để lần nào cũng đi qua `style.load` theo cùng một cách.
- Trong lúc đổi nền, biến `ready` là `false` để không ai gọi vào lớp chưa có.
- Dữ liệu đường giữ trong bộ nhớ, không tải lại 48 MB.

| Tình huống | Xử lý |
|---|---|
| Kiểu mới lỗi hoặc quá 8 giây | Quay về kiểu trước, báo người dùng |
| Kiểu trước cũng lỗi | Nền cục bộ, bỏ bộ chọn |
| Không có khóa, nền cục bộ, `PhuTho.html` | Không tạo bộ chọn |

| File | Loại | Thay đổi |
|---|---|---|
| `src/map/base-style.js` | Tạo | Danh sách kiểu, trạng thái đổi nền, tạo bộ chọn |
| `src/ui/base-style.css` | Tạo | Thu nhỏ bộ chọn cho vừa cột công cụ |
| `src/map/cluster.js` | Sửa | Tách phần nghe `styleimagemissing` ra khỏi phần thêm lớp |
| `src/main.js`, `index.html` | Sửa | Tách phần cài lớp, thêm dòng thông báo `#message` |
| `tests/base-style.test.js` | Tạo | Unit test cho trạng thái đổi nền |
| `tests/fake-wemap.js`, `scripts/browser-wemap.mjs` | Tạo | e2e với máy chủ WeMap giả, vì WeMap chặn trình duyệt chạy ẩn |
| `scripts/wemap-features.mjs` | Tạo | Thử với WeMap thật bằng Chrome có cửa sổ |

## 7. Rủi ro và hoàn thành

- Lệnh mới mở cửa sổ Chrome thật, không dùng được trên máy chủ không có màn hình.
- WeMap có thể thay đổi quy tắc chặn. Nền dự phòng vẫn giữ nguyên để demo an toàn.
- Nên thử lại trên đúng mạng của phòng thuyết trình.

**Hoàn thành khi:** `check:wemap` đạt 5/5 và không tài liệu nào còn ghi nền WeMap bị lỗi.

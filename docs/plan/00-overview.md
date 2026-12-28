# Kế hoạch triển khai: tổng quan

Dành cho thành viên nhóm sẽ viết mã. Đọc file này trước, sau đó mở plan của module mình nhận. Yêu cầu gốc nằm ở [docs/requirements](../requirements/). Lập ngày 27/12/2026.

## Module nào cần làm

| Module | Tình trạng | Việc còn lại | Plan |
|---|---|---|---|
| 01 Bản đồ nền | **Đã xong** (27/12/2026), thêm đổi kiểu nền (28/12/2026) | Thử lại trên mạng phòng thuyết trình | [01](01-base-map-module-plan.md) |
| 02 Địa giới | **Đã xong** | Không | Không cần plan |
| 03 Đường phố | Đã đo, dừng theo plan (27/12/2026) | Tiêu chí tên đường chưa đạt do nguồn OSM không có thêm tên | [03](03-road-module-plan.md) |
| 04 PoI | Chức năng đã xong (27/12/2026), thêm tô màu theo nhóm (28/12/2026) | Chốt mục tiêu độ phủ, thêm nhà thuốc, ngân hàng, phòng khám | [04](04-poi-module-plan.md) |
| 05 Dân số | **Đã xong** (27/12/2026) | Không | [05](05-population-module-plan.md) |
| 06 Công ty | Chức năng đã xong (27/12/2026) | Dữ liệu: danh sách công ty, địa chỉ chi tiết, ngành, đối chiếu tay | [06](06-company-module-plan.md) |
| 07 Phân tích | **Đã xong** (27/12/2026) | Nhóm thống nhất trọng số và ngưỡng | [07](07-market-analysis-module-plan.md) |
| 08 Dữ liệu | **Đã xong** (27/12/2026) | Một thành viên khác thử nhập vài dòng thật | [08](08-data-pipeline-module-plan.md) |
| 09 Chỉ đường và vị trí | **Đã xong** (28/12/2026), làm thêm ngoài đề | Thử lại trên mạng phòng thuyết trình | [09](09-directions-module-plan.md) |

## Thứ tự triển khai

```
05 ─► 01 ─► 08 ─► 04 ─► 06 ─► 07
09: sau 01, 04 và 06, vì cần nền WeMap và hộp thông tin của điểm
03: độc lập, làm khi còn thời gian
```

| Bước | Module | Vì sao ở vị trí này | Nhánh |
|---|---|---|---|
| 1 | 05 | Nhỏ, đã có đủ số liệu. Dân số là đầu vào của module 07 | `feature/exact-population` |
| 2 | 01 | Có cách kiểm thử nền đúng trước khi sửa bản đồ | `feature/wemap-check` |
| 3 | 08 | 04 và 06 cần công cụ nhập dữ liệu | `feature/import-points` |
| 4 | 04 | Tạo lớp điểm và bộ lọc mà 06 dùng lại | `feature/poi-filter`, rồi `feature/poi-data` |
| 5 | 06 | Dùng công cụ của 08 và lớp điểm của 04 | `feature/company-cluster`, rồi `feature/company-data` |
| 6 | 07 | Cần dân số đúng và đủ PoI, công ty | `feature/suggest-location` |
| Tùy chọn | 03 | Không module nào phụ thuộc | `feature/road-names` |

Nếu có nhiều người làm: sau bước 3, một người viết mã cho 04, người khác bắt đầu thu thập bảng công ty.

## Kiến trúc chung

**Không thêm backend hay database.** Đề chỉ yêu cầu hiển thị sáu lớp bằng WeMap SDK. App không có đăng nhập và người dùng không ghi dữ liệu. Tệp tĩnh còn giúp `PhuTho.html` chạy khi không có mạng.

```
Nguồn (OSM, bảng CSV, số dân)
   │  scripts/*.py            chạy trên máy nhóm, không chạy khi người dùng mở web
   ▼
public/data/phu-tho/*.geojson đóng vai trò "database", chỉ đọc
   │  src/data/load.js        tải và kiểm tra từng lớp
   ▼
src/main.js                   nối dữ liệu với giao diện
   ├─ src/map/*               vẽ lớp bản đồ bằng WeMap GL JS
   ├─ src/data/filter.js      lọc điểm (module 04)
   └─ src/analysis/suggest.js tính gợi ý (module 07)
```

### Đường dẫn mà app gọi

| Địa chỉ | Dùng cho | Khi lỗi |
|---|---|---|
| `GET ./data/phu-tho/{province,communes,population,roads,pois,companies}.geojson` | Sáu lớp dữ liệu | Chỉ khóa lớp bị lỗi |
| `GET ./context.json` | Đường nét tỉnh lân cận của nền cục bộ | Bỏ qua |
| `apis.wemap.asia/v2/styles/{osm-bright,osm-liberty,tomtom,tomtom-night}/style.json` và các tệp liên quan | Nền WeMap, do SDK tự gọi | Quay về kiểu trước, hoặc chuyển sang nền cục bộ |
| `apis.wemap.asia/v2/route-api/route` | Chỉ đường, chỉ gọi khi đã chọn đủ hai điểm | Báo không tìm được đường |
| `apis.wemap.asia/v2/geocode-2/{search,reverse}` | Gợi ý và tên điểm trong khung chỉ đường | Chỉ dùng dữ liệu của nhóm |
| `apis.wemap.asia/v2/geocode-2/search` | Script nhập dữ liệu dùng để đổi địa chỉ thành tọa độ | Dòng đó vào danh sách rà soát |

### Schema dữ liệu

Bảng trường đầy đủ hiện có nằm ở [data/README.md](../../data/README.md). Các plan chỉ ghi trường mới. Trường mới đều **không bắt buộc với dữ liệu cũ**, để bản hiện tại vẫn hợp lệ trong lúc chuyển đổi.

## Quy ước khi viết mã

- [src/main.js](../../src/main.js) đã dài hơn 1.200 dòng. Viết logic mới thành hàm thuần ở file riêng, `main.js` chỉ gọi và gắn sự kiện.
- Mọi chuỗi lấy từ dữ liệu phải qua `esc()` trước khi đưa vào HTML.
- Không in khóa WeMap ra màn hình, nhật ký hoặc ảnh. Không commit `.env.local`.
- Không ghi đè `data/snapshot.zip`. Không bịa tọa độ, không đặt công ty tại tâm xã.
- Mỗi nhánh một tính năng, có test đi kèm. Chủ repo tự tạo nhánh, kiểm tra, commit và push. Tên nhánh ở bảng trên là gợi ý.
- Ghi tiến độ vào `docs/process/` và quyết định vào [DECISIONS.md](../DECISIONS.md), theo mẫu trong [CLAUDE.md](../../CLAUDE.md).

## Kiểm thử chung

Chạy trước khi báo xong mỗi nhánh:

```sh
npm test
npm run check:data -- --strict
python scripts/audit.py
npm run build
npm run e2e
```

- Unit test JavaScript đặt trong `tests/*.test.js`. Unit test Python đặt trong `tests/python/`, chạy bằng `python -m unittest discover tests/python`.
- `npm run e2e` chạy Chrome ẩn. WeMap chặn trình duyệt ẩn nên lệnh này kiểm thử với **nền cục bộ** và một máy chủ WeMap giả trong `tests/fake-wemap.js`. Phần đổi nền và chỉ đường với WeMap thật thử bằng `npm run check:features`. Kiểm tra nền WeMap theo [plan 01](01-base-map-module-plan.md).

### Chuẩn bị môi trường

`npm ci` cho JavaScript. Với Python, tạo môi trường riêng rồi cài đúng phiên bản trong `data/README.md`:

```sh
python -m venv .venv
.venv\Scripts\python -m pip install shapely==2.2.0 numpy==2.5.5
```

Thư mục `.venv/` đã có trong `.gitignore`.

## Điều kiện hoàn thành chung

- Mọi tiêu chí trong test plan của module đạt, các test cũ vẫn đạt.
- Cập nhật trạng thái trong file yêu cầu, `docs/backlog.md` và phần nguồn dữ liệu nếu số liệu thay đổi.
- Báo cáo ghi rõ số bản ghi thêm, bị loại và chưa xác minh.

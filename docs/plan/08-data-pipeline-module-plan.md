# Plan 08: Thu thập và nhập dữ liệu

Yêu cầu: [08-data-pipeline-module.docx](../requirements/08-data-pipeline-module.docx)

**Trạng thái:** đã xong ngày 27/12/2026, đã thử bằng dữ liệu giả. Chưa có thành viên khác nhập thử dòng thật, chưa gọi WeMap để tìm tọa độ. Xem [log](../process/08-data-pipeline-process.md).

## 1. Phạm vi

| Feature | Việc |
|---|---|
| DATA-F01, DATA-F02 | Đã xong. Chỉ mở rộng để nhận nguồn ngoài OSM |
| DATA-F03 | Đã xong. Thêm kiểm tra cho EC2 |
| DATA-F04 | Làm mới: quy trình nhập công ty và PoI từ bảng |

### Vì sao cần nhập từ bảng

Đếm trên OpenStreetMap ngày 27/12/2026, chỉ tính điểm có tên trong tỉnh:

| Loại | OSM có | App đang có | Nhận xét |
|---|---|---|---|
| Đối tượng dạng kinh doanh | 143 | 36 | 64 là cơ quan nhà nước, 31 là vùng đất công nghiệp. Còn khoảng 50 giống công ty hoặc nhà máy |
| Tiện ích | 710 | 440 | Có thêm nhà hàng, cà phê, nhà nghỉ, mầm non. Nhà thuốc và ngân hàng vẫn 5 mỗi loại |

OSM không đủ để có "tất cả công ty". Bảng nhập là nguồn chính cho module 06.

## 2. Kiến trúc

```
scripts/osm_fetch.py ──────────► data/osm-points.json ───────────┐
                                                                  │
data/import/*.csv ─► scripts/geocode.py ─► người rà soát          │
        │            (chỉ cho dòng thiếu tọa độ)   │              │
        └──────────────► scripts/import_points.py ◄┘              │
                            ├─► data/imported.json ───────────────┤
                            └─► data/import/report.csv            ▼
data/snapshot.zip ─────────────────────────────────► scripts/prepare.py
                                                       └─► pois.geojson, companies.geojson
```

| Thành phần | Trách nhiệm |
|---|---|
| `scripts/osm_fetch.py` | Tải điểm mới từ Overpass bằng `curl.exe`, quy đổi nhóm, lưu bản chụp có ngày |
| `scripts/geocode.py` | Đề xuất tọa độ cho dòng chỉ có địa chỉ. Không tự duyệt |
| `scripts/import_points.py` | Kiểm tra từng dòng, gán mã xã, tìm trùng, xuất dữ liệu sạch và báo cáo |
| `scripts/points_lib.py` | Hàm thuần dùng chung: chuẩn hóa tên, kiểm tra dòng, tìm xã, tìm trùng |
| `scripts/prepare.py` | Gộp ba nguồn điểm |

Dùng `curl.exe` vì Python 3.14 trên máy hiện tại báo lỗi chứng chỉ khi gọi Overpass. `scripts/osm-check.py` đã làm theo cách này. Không tắt kiểm tra chứng chỉ.

### Dịch vụ đổi địa chỉ thành tọa độ

`GET https://apis.wemap.asia/v2/geocode-2/search?q=…&format=json&limit=3&key=…`

Kết quả thử bảy địa chỉ: tìm đúng khu công nghiệp Thụy Vân và Bình Xuyên; hai truy vấn không có phản hồi trong 10 giây; truy vấn "2 Hai Bà Trưng, Phúc Yên" trả về địa điểm ở **Vĩnh Yên**, tức sai chỗ. Do đó:

- Kết quả luôn có trạng thái `cho_duyet`, một người phải xem trước khi nhập.
- Mỗi giây tối đa một truy vấn, thử lại tối đa hai lần, lưu kết quả để không hỏi lại.
- Đọc khóa từ `.env.local`. Che khóa trong mọi thông báo lỗi.
- **Trước khi chạy hàng loạt, nhóm phải kiểm tra điều khoản WeMap có cho lưu kết quả không.**

### Schema bảng nhập (`data/import/template.csv`)

| Cột | Bắt buộc | Quy tắc |
|---|---|---|
| `ma` | Có | Duy nhất, chữ thường, số và dấu gạch ngang. Thành mã `m/<ma>` |
| `loai` | Có | `cong_ty` hoặc `poi` |
| `ten` | Có | Không rỗng |
| `nhom` | Có | Có trong `data/category-map.json` |
| `dia_chi` | Có với công ty | Địa chỉ theo nguồn |
| `dia_chi_cu` | Không | Địa chỉ dùng tên xã, huyện trước sắp xếp |
| `kinh_do`, `vi_do` | Có khi nhập | Để trống được ở bước đổi địa chỉ |
| `do_chinh_xac` | Có | `diem`, `so_nha`, `tuyen_duong` hoặc `khu_cong_nghiep` |
| `nganh`, `nganh_khac` | Không | Ngành ghi trong nguồn, không đoán |
| `ma_so_thue` | Không | Dùng để tìm trùng |
| `tinh_trang` | Có | `hoat_dong` hoặc `chua_xac_minh` |
| `nguon`, `nguon_url` | Có | URL bắt đầu bằng `https://` hoặc `http://` |
| `ngay_lay` | Có | `YYYY-MM-DD` |
| `nguoi_nhap` | Có | Chỉ lưu trong bảng nội bộ, không xuất ra web |

Không có cột số điện thoại, email hay tên giám đốc. Không thu thập các thông tin này.

### Trường mới trong `pois.geojson` và `companies.geojson`

`source_url`, `retrieved_at`, `precision`, `status`; riêng công ty thêm `industry`, `industry_other`, `old_address`. Bản ghi cũ từ OSM không có các trường này vẫn hợp lệ. Bản ghi có mã `m/…` thì bắt buộc có bốn trường đầu.

## 3. Trình tự

| Bước | Việc | Đầu ra | Phụ thuộc |
|---|---|---|---|
| 1 | Viết `points_lib.py` kèm unit test | Test Python đạt | shapely |
| 2 | Tạo mẫu CSV và bảng quy đổi nhóm | Mẫu có 1 dòng ví dụ được đánh dấu để bỏ qua | Không |
| 3 | Viết `import_points.py` | `imported.json` và `report.csv` | 1, 2 |
| 4 | Cho `validate.js` nhận mã `m/…`; đổi liên kết nguồn trong hộp thông tin | App hiện được điểm nhập tay | Không |
| 5 | Sửa `prepare.py` để gộp ba nguồn, sửa `audit.py` để chỉ đối chiếu OSM với mã `n/`, `w/` | Hai script đạt | 3, 4 |
| 6 | Viết `osm_fetch.py` | `osm-points.json` | 2 |
| 7 | Viết `geocode.py` | Tệp đề xuất tọa độ | 1, điều khoản WeMap |
| 8 | Thêm kiểm tra phần nguồn khớp dữ liệu | `check:data` báo lỗi khi lệch | 5 |
| 9 | Viết hướng dẫn nhập liệu trong `data/README.md` | Thành viên khác tự làm được | 3, 7 |

Bước 6 và 7 độc lập với nhau. Khi chưa có dữ liệu thật, `imported.json` là danh sách rỗng và kết quả của `prepare.py` phải giống hệt hiện tại.

### Quy tắc xử lý từng dòng

| Tình huống | Kết quả |
|---|---|
| Thiếu cột bắt buộc, thiếu nguồn, nhóm lạ | `loi`, không nhập |
| Kinh độ nằm trong khoảng 20–22 và vĩ độ trong 104–106 | `loi`, gợi ý "có thể nhập ngược", không tự đổi |
| Ngoài ranh tỉnh | `loi` |
| Cách ranh giữa hai xã dưới 30 m | `ra_soat`, vì ranh hiện dùng là bản giản lược |
| Trùng mã số thuế, hoặc cùng tên chuẩn hóa trong vòng 200 m | `ra_soat`, nêu mã bản ghi nghi trùng |
| Còn lại | `dat`, gán mã xã theo vị trí |

30 m và 200 m là giá trị đề xuất, đặt thành hằng số ở đầu file. Dòng `ra_soat` chỉ được nhập khi người duyệt điền cột `da_duyet` là `co` kèm `ly_do`.

## 4. File tạo và sửa

| File | Loại | Thay đổi |
|---|---|---|
| `scripts/points_lib.py` | Tạo | Hàm dùng chung |
| `scripts/import_points.py` | Tạo | Nhập và báo cáo |
| `scripts/geocode.py` | Tạo | Đề xuất tọa độ |
| `scripts/osm_fetch.py` | Tạo | Tải điểm OSM mới |
| `data/import/template.csv` | Tạo | Mẫu nhập |
| `data/category-map.json` | Tạo | Nhóm gốc sang nhóm hệ thống, ví dụ `amenity=pharmacy` sang `Nhà thuốc` |
| `data/imported.json` | Tạo | Điểm đã duyệt, ban đầu là `[]` |
| `src/data/source.js` | Tạo | `sourceLink(p)`: OSM với `n/`, `w/`; `source_url` với `m/` |
| `tests/python/test_points.py` | Tạo | Unit test Python |
| `tests/source.test.js` | Tạo | Unit test liên kết nguồn |
| `scripts/prepare.py` | Sửa | Gộp `points.json`, `osm-points.json`, `imported.json`; trùng mã thì dừng |
| `scripts/audit.py` | Sửa | Tách phần đối chiếu OSM và phần kiểm tra điểm nhập tay |
| `src/data/validate.js` | Sửa | Mẫu mã `^([nw]\/\d+\|m\/[a-z0-9-]+)$`, trường bắt buộc của `m/` |
| `src/main.js` | Sửa | `point()` dùng `sourceLink`; CSV đổi cột "OSM" thành "Nguồn" |
| `scripts/check-data.js` | Sửa | Kiểm tra ngày trong `sources.csv` không cũ hơn dữ liệu |
| `tests/data.test.js` | Sửa | Test mã `m/` |
| `data/README.md`, `data/sources.csv`, `.gitignore` | Sửa | Hướng dẫn, nguồn, bỏ qua `.venv/` và bảng nội bộ |

Bảng đang nhập đặt ở `data/import/` và **không commit** vì có tên người nhập. Chỉ commit mẫu, `imported.json` và báo cáo đã bỏ cột `nguoi_nhap`.

## 5. Test plan

| Mã | Loại | Kiểm tra |
|---|---|---|
| DATA-F04-AC1 | Unit Python | Mẫu CSV có đủ cột trong bảng schema |
| DATA-F04-AC2 | Unit Python | Điểm (105,3446; 21,3389) được gán đúng xã; điểm giữa một đa giác giả được gán đúng mã |
| DATA-F04-AC3 | Unit Python | Bảng 3 dòng gồm 1 đúng, 1 lỗi, 1 cần rà soát cho ra đúng 3 trạng thái và lý do |
| DATA-F04-AC4 | Dữ liệu | Sau khi gộp dữ liệu thử trong thư mục tạm, `check:data --strict` và `audit.py` đạt |
| DATA-F04-EC1 | Unit Python | Tọa độ Hà Nội bị loại, có lý do |
| DATA-F04-EC2 | Unit Python | Điểm cách ranh 10 m vào `ra_soat` |
| DATA-F04-EC3 | Unit Python | Nhập ngược thì báo lỗi, tọa độ trong báo cáo giữ nguyên |
| DATA-F04-EC4 | Unit Python | Cùng tên cách 50 m vào `ra_soat`; cùng tên cách 5 km thì đạt; bản cũ không đổi |
| DATA-F04-EC5 | Unit Python | Thiếu `nguon_url` thì từ chối |
| DATA-F03-EC2 | Unit JS | Ngày dữ liệu mới hơn ngày trong `sources.csv` thì `check:data` báo lỗi |
| An toàn | Unit JS | `source_url` dạng `javascript:` bị từ chối |
| An toàn | Unit Python | Thông báo lỗi của `geocode.py` không chứa khóa |
| Hồi quy | Dữ liệu | `imported.json` rỗng thì SHA-256 của sáu lớp không đổi |

Dữ liệu giả chỉ đặt trong `tests/`.

## 6. Rủi ro, quyết định và hoàn thành

- Kết quả đổi địa chỉ sai chỗ: bắt buộc duyệt tay, so tên xã trong địa chỉ với xã tìm được.
- Overpass quá tải: lưu bản chụp, không gọi trong lúc build.

Nhóm cần quyết định: ai duyệt dữ liệu, ngày chốt dữ liệu, điều khoản lưu kết quả của WeMap.

**Hoàn thành khi:** một thành viên khác làm theo `data/README.md` nhập được 5 dòng thật từ đầu đến cuối mà không cần hỏi.

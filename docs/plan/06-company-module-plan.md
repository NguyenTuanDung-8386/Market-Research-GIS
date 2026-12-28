# Plan 06: Công ty và nhà máy

Yêu cầu: [06-company-module.docx](../requirements/06-company-module.docx)

**Trạng thái:** nhánh giao diện đã xong ngày 27/12/2026. Nhánh dữ liệu mới xong đợt 1 từ OSM (46 công ty), đợt 2, đợt 3 và đối chiếu tay chưa làm. Xem [log](../process/06-company-process.md).

## 1. Phạm vi

| Feature | Việc |
|---|---|
| COM-F01 | Còn AC3: hình dạng khác PoI. **Làm trong plan 04**, ở đây chỉ kiểm tra lại |
| COM-F02 | Còn AC4: thêm địa chỉ chi tiết |
| COM-F03 | Làm mới: bổ sung công ty và gom cụm |
| COM-F04 | Làm mới: phân loại ngành |

Hai nút chỉ đường trong hộp thông tin công ty thuộc [plan 09](09-directions-module-plan.md).

Chia hai nhánh: `feature/company-cluster` cho giao diện, sau đó `feature/company-data` cho dữ liệu.

### Hiểu mục tiêu "tất cả công ty"

Tỉnh có 18.817 doanh nghiệp đang hoạt động (kết quả sơ bộ, 31/12/2025). Chưa tìm thấy nguồn công khai nào có đủ công ty kèm tọa độ. Mục tiêu là mọi công ty lấy được từ nguồn hợp lệ và xác định được vị trí. Giao diện và báo cáo luôn ghi "đã có X trên 18.817".

## 2. Kiến trúc

Dùng lại `src/map/points.js`, `src/data/filter.js` của plan 04 và quy trình nhập của plan 08.

### Gom cụm

```js
map.addSource('biz', { type: 'geojson', data, cluster: true, clusterRadius: 45, clusterMaxZoom: 14 })
```

| Lớp | Hiển thị | Khi bấm |
|---|---|---|
| `biz-cluster` | Ảnh hình vuông có số công ty | Phóng tới mức mà cụm tách ra (`getClusterExpansionZoom`) |
| `biz` | Hình vuông, lọc `!has point_count` | Như hiện tại |

- **Số trên cụm phải là ảnh vẽ bằng canvas**, tạo khi có sự kiện `styleimagemissing`. Nền cục bộ không có bộ chữ (glyphs), nên lớp chữ thông thường sẽ không hiện số trong `PhuTho.html`.
- Các công ty cùng tọa độ không bao giờ tách ra. Nếu cụm vẫn còn ở mức 14, lấy danh sách bằng `getClusterLeaves` và hiện để chọn, tối đa 100 tên, có thanh cuộn.
- `hit()` và phần rê chuột trong `main.js` cần nhận thêm lớp `biz-cluster`. Rê chuột lên cụm hiện "N công ty".
- PoI không gom cụm, để vẫn thấy đủ từng điểm. Chỉ xem lại nếu không đạt yêu cầu tốc độ.

### Mức chính xác của tọa độ

| `precision` | Nghĩa | Giao diện ghi |
|---|---|---|
| `diem` | Tọa độ trực tiếp từ nguồn | Không ghi thêm |
| `so_nha` | Tìm được đúng số nhà | "Theo số nhà" |
| `tuyen_duong` | Chỉ tìm được tuyến đường | "Vị trí gần đúng theo tuyến đường" |
| `khu_cong_nghiep` | Chỉ biết khu công nghiệp | "Vị trí chung của khu công nghiệp" |

Chỉ xác định được tới cấp xã thì **không đưa lên bản đồ**, nằm lại danh sách chờ.

### Schema

`industry`: chuỗi hoặc null, null hiện là "Chưa rõ ngành". `industry_other`: danh sách chuỗi. `category` giữ hai giá trị "Doanh nghiệp" và "Nhà máy".

### Nguồn dữ liệu theo thứ tự

| Đợt | Nguồn | Kỳ vọng | Điều kiện |
|---|---|---|---|
| 1 | OSM, bộ lọc rộng hơn | Khoảng 50 điểm, tăng ít | ODbL, dùng được ngay |
| 2 | Danh sách doanh nghiệp trong khu, cụm công nghiệp | Nhiều công ty lớn, vị trí theo khu | Tài liệu công khai của ban quản lý |
| 3 | Danh sách đăng ký kinh doanh xin từ cơ quan của tỉnh | Nhiều nhất | Cần được đồng ý; phải đổi địa chỉ thành tọa độ |

Không lấy tự động từ các trang tra cứu doanh nghiệp khi chưa xác nhận điều khoản cho phép.

## 3. Trình tự

**Nhánh 1: giao diện, thử bằng dữ liệu giả trong `tests/`**

| Bước | Việc | Đầu ra | Phụ thuộc |
|---|---|---|---|
| 1 | Thêm tùy chọn cụm và ảnh số vào `points.js` | Cụm hiện số ở cả hai loại nền | 04 |
| 2 | Xử lý bấm và rê chuột trên cụm | Phóng to hoặc hiện danh sách | 1 |
| 3 | Hộp thông tin: ngành, mức chính xác, tình trạng, địa chỉ cũ | Đủ trường | 08 |
| 4 | Lọc theo ngành, dùng lại danh sách nhóm của plan 04 | Lọc được ngành | 1 |
| 5 | Đo tốc độ với 5.000 và 20.000 điểm giả | Số đo thật | 1 |

**Nhánh 2: dữ liệu**

| Bước | Việc | Đầu ra | Phụ thuộc |
|---|---|---|---|
| 6 | Đợt 1 từ OSM | Bản ghi đã rà soát | 08 |
| 7 | Đợt 2 từ khu công nghiệp | CSV đã duyệt | 08 |
| 8 | Đợt 3 nếu xin được danh sách | CSV đã duyệt | 08, giấy phép |
| 9 | Kiểm tra tay 10 công ty ngẫu nhiên mỗi đợt | Biên bản đối chiếu | 6, 7, 8 |
| 10 | Cập nhật tỷ lệ trên 18.817, nguồn, tài liệu | Số liệu khớp | 9 |

Bàn giao sau mỗi đợt. Không chờ đủ ba đợt mới gộp.

## 4. File tạo và sửa

| File | Loại | Thay đổi |
|---|---|---|
| `src/map/cluster.js` | Tạo | Vẽ ảnh số, quyết định phóng to hay hiện danh sách |
| `src/data/company.js` | Tạo | Nhãn mức chính xác, ngành và tình trạng |
| `tests/company.test.js` | Tạo | Unit test nhãn và lọc ngành |
| `tests/cluster.test.js` | Tạo | Unit test quyết định khi bấm cụm |
| `docs/evidence/company-samples.csv` | Tạo | Biên bản kiểm tra tay |
| `src/map/points.js` | Sửa (tạo ở plan 04) | Tùy chọn `cluster` |
| `src/ui/category-filter.js` | Sửa (tạo ở plan 04) | Dùng cho cả ngành |
| `src/main.js` | Sửa | `hit()`, sự kiện bấm, rê chuột, `point()`, cột CSV mới |
| `src/style.css` | Sửa | Danh sách dài trong hộp thông tin |
| `index.html` | Sửa | Phần nguồn: tỷ lệ độ phủ và giới hạn |
| `public/data/phu-tho/companies.geojson` | Sửa | Sinh lại bằng script |
| `scripts/browser.mjs` | Sửa | Ca bấm cụm và lọc ngành |

## 5. Test plan

| Mã | Loại | Kiểm tra |
|---|---|---|
| COM-F01-AC3 | e2e | Cùng ảnh thang xám với POI-F01-AC4 |
| COM-F02-AC4 | Dữ liệu | Hơn 9 công ty có địa chỉ chi tiết hơn cấp xã, mỗi địa chỉ có nguồn |
| COM-F03-AC1 | Dữ liệu | Báo cáo số công ty theo từng nguồn, số chờ duyệt và tỷ lệ trên 18.817 |
| COM-F03-AC2 | Unit JS, dữ liệu | Bản ghi `m/` thiếu nguồn, ngày hoặc mức chính xác bị từ chối |
| COM-F03-AC3 | Thủ công | 10 công ty ngẫu nhiên mỗi đợt, lưu vào `company-samples.csv` |
| COM-F03-AC4 | e2e | 5.000 điểm giả: tổng số trên các cụm bằng 5.000, phóng to thì tách, 19/20 lượt bật tắt dưới 1 giây |
| COM-F03-EC1 | Unit Python | Chỉ biết cấp xã thì không có trong `imported.json` |
| COM-F03-EC2 | Unit Python | `dia_chi_cu` được giữ, mã xã lấy theo tọa độ |
| COM-F03-EC3 | Unit Python | Hai chi nhánh cùng mã số thuế khác vị trí vào rà soát, duyệt xong thành hai bản ghi |
| COM-F03-EC4 | Unit JS | `chua_xac_minh` hiện "Chưa xác minh tình trạng" |
| COM-F03-EC5 | Unit JS, e2e | Các công ty cùng tọa độ hiện danh sách để chọn, thử ở mức 14 (cụm) và 16 (điểm chồng nhau) |
| COM-F04-AC1 | Unit JS | Có `industry` thì hộp thông tin hiện ngành |
| COM-F04-AC2 | Unit JS, e2e | Chọn ngành thì chỉ còn công ty ngành đó, số trên cụm đổi theo |
| COM-F04-EC1 | Unit JS | Thiếu ngành hiện "Chưa rõ ngành" |
| COM-F04-EC2 | Unit JS | Ngành phụ hiện trong chi tiết, lọc theo ngành chính |
| Offline | e2e | `PhuTho.html` vẫn hiện số trên cụm khi ngắt mạng |

## 6. Rủi ro, quyết định và hoàn thành

- **Rủi ro lớn nhất là không xin được danh sách của đợt 3.** Khi đó dừng ở đợt 2 và trình bày rõ tỷ lệ độ phủ.
- Nhiều công ty trong một khu có thể chung một tọa độ. Không xê dịch tọa độ để trông đẹp hơn.
- `PhuTho.html` lớn dần theo dữ liệu. Ghi lại dung lượng sau mỗi đợt.

Nhóm cần quyết định: ai xin danh sách, cách tính chi nhánh, giảng viên có đồng ý cách hiểu "tất cả" không.

**Hoàn thành khi:** nhánh giao diện đạt mọi test, mỗi đợt dữ liệu có biên bản kiểm tra và tỷ lệ độ phủ.

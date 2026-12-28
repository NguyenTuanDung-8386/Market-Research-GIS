# Plan 04: Điểm tiện ích (PoI)

Yêu cầu: [04-poi-module.docx](../requirements/04-poi-module.docx)

**Trạng thái:** chức năng đã xong ngày 27/12/2026. Thêm 144 PoI, tổng 584 ở 103 xã. Nhóm chưa chốt mục tiêu độ phủ. Xem [log](../process/04-poi-process.md).

## 1. Phạm vi

| Feature | Việc |
|---|---|
| POI-F02 | Đã xong, không làm. Phải giữ hoạt động khi đổi cách vẽ |
| POI-F01 | Chỉ còn AC4: PoI và công ty khác nhau về hình dạng |
| POI-F03 | Làm mới: lọc theo nhóm ngành |
| POI-F04 | Làm mới: bổ sung PoI |
| POI-F05 | Bổ sung ngày 28/12/2026: tô màu theo họ nhóm ngành, theo gợi ý trong tài liệu WeMap |

Chia hai nhánh: `feature/poi-filter` cho F01 và F03, sau đó `feature/poi-data` cho F04.

## 2. Kiến trúc

| Component | Trách nhiệm |
|---|---|
| `src/data/filter.js` | Hàm thuần: đếm nhóm, lọc điểm theo loại, nhóm và địa bàn |
| `src/map/points.js` | Tạo ảnh biểu tượng, thêm lớp điểm, cập nhật nguồn khi lọc |
| `src/ui/category-filter.js` | Vẽ danh sách nhóm và báo thay đổi |
| `src/main.js` | Giữ trạng thái lọc và gọi ba phần trên |

```js
// src/data/filter.js
countByGroup(points, { kind, code })          // [{ group, count }], sắp theo số điểm giảm dần
visiblePoints(points, { kind, code, groups }) // groups = null nghĩa là mọi nhóm

// src/map/points.js
addPointLayer(map, { kind, shape, color, cluster })
setPoints(map, kind, points)                  // gọi source.setData
```

### Hai điểm kỹ thuật cần chú ý

1. **Lọc ở nguồn, không lọc ở lớp.** `applyFilter` hiện dùng `map.setFilter`. Khi module 06 gom cụm, cách này làm số trên cụm bị sai. Đổi sang `source.setData` ngay từ module này.
2. **Lớp ký hiệu tự ẩn điểm chồng nhau.** Lớp đổi từ `circle` sang `symbol` phải đặt `icon-allow-overlap` và `icon-ignore-placement` là `true`, nếu không sẽ mất điểm và hỏng POI-F02.

Biểu tượng vẽ bằng canvas rồi `map.addImage`, không tải từ mạng: PoI hình tròn `#e65b3e`, công ty hình vuông `#6650ce`, đều có viền trắng. Chú giải `#symbols` dùng ● và ■.

Thuộc tính `i` của mỗi điểm phải giữ là vị trí trong mảng `points` gốc, vì hàm xử lý bấm và rê chuột đang tra theo số này.

### Schema

Không thêm trường riêng. Dùng các trường của [plan 08](08-data-pipeline-module-plan.md). Bảng quy đổi nhóm nằm ở `data/category-map.json`.

| Nhóm OSM | Nhóm hệ thống | Số điểm OSM có tên |
|---|---|---|
| `amenity=restaurant`, `cafe`, `fast_food` | Ăn uống (mới) | 68 |
| `tourism=guest_house`, `hotel`, `hostel`, `motel` | Lưu trú (mới) | 116 |
| `amenity=kindergarten` | Mầm non (mới) | 18 |
| `amenity=post_office` | Bưu điện (mới) | 7 |

45 khách sạn hiện nằm trong nhóm "Du lịch". Khi thêm nhóm "Lưu trú" thì chuyển chúng sang, để không lẫn với điểm tham quan.

## 3. Trình tự

**Nhánh 1: giao diện**

| Bước | Việc | Đầu ra | Phụ thuộc |
|---|---|---|---|
| 1 | Viết `filter.js` và unit test | Test đạt | Không |
| 2 | Viết `points.js`, thay lớp `circle` cho cả PoI và công ty | Hai hình dạng khác nhau | Không |
| 3 | Đổi `applyFilter` sang `setPoints(visiblePoints(...))` | Ô "Chỉ hiện điểm thuộc địa bàn này" vẫn đúng | 1, 2 |
| 4 | Thêm danh sách nhóm dưới dòng "Điểm tiện ích", dạng `<details>` có ô chọn | Lọc được nhóm | 3 |
| 5 | Xử lý không còn điểm, tìm thấy điểm đang ẩn, nút Đặt lại | Đủ edge case | 4 |

**Nhánh 2: dữ liệu** (sau khi plan 08 xong)

| Bước | Việc | Đầu ra | Phụ thuộc |
|---|---|---|---|
| 6 | Chạy `osm_fetch.py`, rà soát trùng và tên mơ hồ | Khoảng 710 điểm trước khi loại | 08 |
| 7 | Lập bảng nhà thuốc, ngân hàng, bán lẻ từ nguồn hợp lệ | CSV đã duyệt | 08 |
| 8 | Chạy nhập, `prepare.py`, `audit.py` | `pois.geojson` mới | 6, 7 |
| 9 | Cập nhật số liệu, nguồn, `coverage.csv` | Tài liệu khớp | 8 |

## 4. File tạo và sửa

| File | Loại | Thay đổi |
|---|---|---|
| `src/data/filter.js` | Tạo | Lọc và đếm nhóm |
| `src/map/points.js` | Tạo | Biểu tượng và lớp điểm |
| `src/ui/category-filter.js` | Tạo | Danh sách nhóm |
| `tests/filter.test.js` | Tạo | Unit test |
| `src/main.js` | Sửa | Vòng lặp tạo lớp `poi`, `biz`; `applyFilter`; `point()`; `#restore`; chú giải |
| `src/style.css` | Sửa | Danh sách nhóm, bố cục màn hình nhỏ |
| `scripts/browser.mjs` | Sửa | Ca lọc nhóm |
| `public/data/phu-tho/pois.geojson` | Sửa | Sinh lại bằng script ở nhánh 2 |
| `scripts/samples.mjs` | Sửa | Chọn mẫu theo mã thay vì vị trí, vì thứ tự điểm sẽ đổi |

## 5. Test plan

| Mã | Loại | Kiểm tra |
|---|---|---|
| POI-F01-AC4 | e2e | Bật cả hai lớp, chụp ảnh thang xám, người kiểm tra vẫn phân biệt được |
| POI-F03-AC1 | Unit, e2e | Chọn "Trường học" chỉ còn điểm nhóm đó |
| POI-F03-AC2 | Unit | Số điểm từng nhóm đúng; tổng bằng số điểm trong phạm vi đang xem |
| POI-F03-AC3 | Unit | Lọc nhóm và địa bàn cùng lúc cho đúng phần giao |
| POI-F03-AC4 | e2e | Bấm Đặt lại thì mọi nhóm được chọn |
| POI-F03-EC1 | e2e | Bỏ hết nhóm thì hiện "Không có điểm phù hợp" |
| POI-F03-EC2 | e2e | Ẩn "Bán lẻ" rồi tìm PHÚC YÊN PLAZA: nhóm tự bật, điểm hiện ra |
| POI-F03-EC3 | Unit | Thêm điểm nhóm "Nhóm thử" thì nhóm tự có trong danh sách |
| POI-F04-AC1 | Dữ liệu | Hơn 440 điểm và hơn 98 xã; so với mục tiêu nhóm chốt |
| POI-F04-AC2 | Dữ liệu | Mọi điểm mới đủ trường bắt buộc |
| POI-F04-AC3 | Unit Python | Mọi nhóm gốc trong dữ liệu đều có trong bảng quy đổi |
| POI-F04-EC1 | Unit Python | Điểm nghi trùng vào danh sách rà soát (dùng test của plan 08) |
| POI-F04-EC2 | Rà soát | Mỗi nguồn trong `sources.csv` có giấy phép; nguồn không rõ quyền thì không nhập |
| POI-F04-EC3 | e2e | Xã không có điểm: bảng ghi 0 kèm chú thích "điểm ghi nhận" |
| POI-F02 | e2e | Hai điểm chồng nhau vẫn hiện danh sách |
| POI-F05-AC1, EC1 | Unit | Mọi nhóm trong `pois.geojson` có họ màu; nhóm lạ nhận màu xám |
| POI-F05-AC2, AC3 | e2e | Chú giải đủ sáu họ, không đè lên các khung khác ở hai cỡ màn hình; mỗi dòng trong danh sách có chấm đúng màu |
| POI-F05-AC4 | Unit, e2e | Màu lấy theo tên nhóm, không theo thứ tự trong danh sách |
| POI-F05-EC2 | Công cụ | Đo khoảng cách màu của mọi cặp, kể cả khi mô phỏng mù màu |
| Hiệu năng | e2e | 19/20 lượt bật tắt lớp dưới 1 giây |

## 6. Bổ sung ngày 28/12/2026: tô màu theo nhóm (POI-F05)

Mười lăm màu thì không ai phân biệt được, nên gộp thành sáu họ. Bảng màu nằm ở `src/config/poi-groups.js`, đổi màu hoặc đổi họ chỉ sửa ở đó.

| Họ | Nhóm | Màu |
|---|---|---|
| Y tế | Bệnh viện, Phòng khám, Nhà thuốc | `#f84527` |
| Giáo dục | Mầm non, Trường học, Cao đẳng, Đại học | `#468fee` |
| Mua sắm | Chợ, Bán lẻ | `#c6b810` |
| Ăn uống, du lịch | Ăn uống, Lưu trú, Du lịch | `#9c0b9d` |
| Trạm xăng | Trạm xăng | `#8a4508` |
| Dịch vụ | Ngân hàng, Bưu điện | `#dc8ad0` |

| File | Loại | Thay đổi |
|---|---|---|
| `src/config/poi-groups.js` | Tạo | Họ màu, tra màu theo nhóm, biểu thức `match` |
| `src/map/points.js` | Sửa | Mỗi điểm mang thêm `group` để biểu thức đọc |
| `src/ui/category-filter.js`, `.css` | Sửa | Tham số `colorOf`, chấm màu cạnh tên nhóm |
| `src/main.js`, `src/style.css`, `index.html` | Sửa | Truyền màu, chú giải sáu họ. Chú giải nằm trong khung "Quy mô dân số", xếp hai cột, để không che ngang bản đồ |
| `tests/poi-groups.test.js` | Tạo | Unit test |

Vẫn dùng lớp `circle` có sẵn, vì vẽ bằng ảnh đã đo là chậm hơn.

## 7. Rủi ro, quyết định và hoàn thành

- Đổi từ `circle` sang `symbol` ảnh hưởng cả công ty. Chạy lại toàn bộ e2e sau bước 3.
- Bảng bên trái dài thêm. Danh sách nhóm phải thu gọn sẵn trên điện thoại.

Nhóm cần quyết định: mục tiêu số điểm và số xã; có thêm bốn nhóm mới ở trên không.

**Hoàn thành khi:** mọi dòng trong test plan đạt trên Chrome và Edge.

Hai nút chỉ đường trong hộp thông tin PoI thuộc [plan 09](09-directions-module-plan.md).

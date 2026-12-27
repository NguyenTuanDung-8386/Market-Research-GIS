# Plan 03: Hệ thống đường phố

Yêu cầu: [03-road-module.docx](../requirements/03-road-module.docx)

**Trạng thái:** đã đo ngày 27/12/2026 và dừng theo điều kiện trong plan. OSM chỉ thêm được 5 đoạn có tên, dưới ngưỡng 500. ROAD-F02-AC3 vẫn chưa đạt. Xem [log](../process/03-road-process.md).

## 1. Phạm vi

| Feature | Việc |
|---|---|
| ROAD-F01, ROAD-F03 | Đã xong, không làm |
| ROAD-F02 | Chỉ còn AC3: tăng số đoạn có tên so với mốc 3.293/168.294 |

Ưu tiên thấp. Phần lớn đoạn không tên là đường nhánh và ngõ (163.519 đoạn), nhiều khả năng nguồn cũng không có tên. Vì vậy plan **đo trước, chỉ làm tiếp khi có lợi**. Khi có mạng, nền WeMap đã hiển thị sẵn nhiều tên đường và số hiệu quốc lộ.

## 2. Kiến trúc

```
Overpass (đường có name hoặc ref) ─► scripts/road_names.py ─► data/road-names.json
                                                                   │
data/snapshot.zip (roads.json) ────────► scripts/prepare.py ◄──────┘
                                               └─► public/data/phu-tho/roads.geojson
```

Bản chụp đường hiện tại chỉ có `level` và `name`, không có mã OSM. Vì vậy phải ghép theo hình học: đoạn của ta nằm trong vùng đệm 10 m quanh đường OSM ở ít nhất 80% chiều dài.

**`data/road-names.json`**

| Trường | Kiểu | Ghi chú |
|---|---|---|
| khóa | chuỗi | `id` của đoạn trong `roads.geojson` |
| `name` | chuỗi hoặc null | Tên từ OSM |
| `ref` | chuỗi hoặc null | Số hiệu, ví dụ `QL.2` |
| `way` | chuỗi | Mã đường OSM dùng để đối chiếu |

`roads.geojson` thêm trường không bắt buộc `ref`. Giao diện hiện `name`, nếu không có thì hiện `ref`, nếu không có cả hai thì ghi "Chưa có tên".

## 3. Trình tự

| Bước | Việc | Đầu ra | Phụ thuộc |
|---|---|---|---|
| 1 | Viết phần tải và ghép trong `scripts/road_names.py`, chạy chế độ `--measure` | Số đoạn có thể thêm tên hoặc số hiệu | shapely |
| 2 | **Điểm dừng:** nếu thêm dưới 500 đoạn thì ghi kết quả đo vào báo cáo và kết thúc module | Quyết định | 1 |
| 3 | Ghi `data/road-names.json`, sửa `prepare.py` để gộp | `roads.geojson` mới | 2 |
| 4 | Hiện `ref` trên giao diện | Hộp thông tin và chú thích | 3 |
| 5 | Cập nhật nguồn, số liệu trong tài liệu | Tài liệu khớp | 4 |

Ngưỡng 500 đoạn là đề xuất, nhóm có thể đổi.

## 4. File tạo và sửa

| File | Loại | Thay đổi |
|---|---|---|
| `scripts/road_names.py` | Tạo | Tải bằng `curl.exe`, ghép hình học, chế độ `--measure` |
| `data/road-names.json` | Tạo | Kết quả ghép |
| `tests/python/test_road_names.py` | Tạo | Test phép ghép |
| `scripts/prepare.py` | Sửa | Gộp tên và số hiệu vào đoạn chưa có tên |
| `src/main.js` | Sửa | Hai chỗ đang ghi "Chưa có tên" dùng thêm `ref` |
| `data/sources.csv` | Sửa | Thêm nguồn và ngày lấy |

## 5. Test plan

| Mã | Loại | Kiểm tra |
|---|---|---|
| ROAD-F02-AC3 | Dữ liệu | Số đoạn có `name` hoặc `ref` lớn hơn 3.293 và mỗi mục có `way` |
| ROAD-F02-AC3 | Unit Python | Đường song song cách 30 m không được ghép; đoạn trùng 90% được ghép; hai đường cùng khớp thì lấy đường trùng dài nhất |
| ROAD-F02-EC1 | e2e | Đoạn không tên, không số hiệu vẫn ghi "Chưa có tên" |
| Hồi quy | Dữ liệu | Vẫn đủ 168.294 đoạn, tên cũ không bị ghi đè, `audit.py` đạt |

## 6. Rủi ro và hoàn thành

- Ghép nhầm giữa đường chính và đường gom chạy song song. Kiểm tra tay 20 đoạn ngẫu nhiên.
- Overpass có thể quá tải. Lưu kết quả thô vào `data/raw/phu-tho/` để không phải tải lại.

**Hoàn thành khi:** AC3 đạt, hoặc kết quả đo cho thấy nguồn không có thêm tên và nhóm đồng ý ghi là giới hạn dữ liệu.

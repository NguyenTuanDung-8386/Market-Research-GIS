# Plan 05: Dân số

Yêu cầu: [05-population-module.docx](../requirements/05-population-module.docx)

**Trạng thái: đã xong ngày 27/12/2026.** Tiến độ từng bước ở [log module 05](../process/05-population-process.md).

## 1. Phạm vi

| Feature | Việc |
|---|---|
| POP-F01, POP-F02 | Đã xong, không làm |
| POP-F03 | Chỉ còn AC4: thay 5 số gần đúng, tổng 148 xã đúng bằng 4.022.638 |

| Mã | Xã | Đang dùng | Thay bằng | Chênh |
|---|---|---|---|---|
| 08494 | Lâm Thao | trên 31.300 | 31.321 | 21 |
| 08500 | Xuân Lũng | trên 20.600 | 20.604 | 4 |
| 08515 | Hy Cương | trên 22.693 | 22.693 | 0 |
| 08521 | Phùng Nguyên | trên 41.046 | 41.046 | 0 |
| 08527 | Bản Nguyên | trên 33.600 | 33.667 | 67 |

Nguồn: [bảng 148 xã, phường của VnExpress](https://vnexpress.net/148-xa-phuong-cua-tinh-phu-tho-sau-sap-nhap-4907163.html), 28/06/2025. Bài báo không ghi nguồn gốc số liệu. Tổng chênh 92 người khớp đúng phần đang thiếu so với tổng của tỉnh.

## 2. Kiến trúc

Không sửa bản gốc trong `snapshot.zip`. Thêm một tệp hiệu chỉnh có nguồn riêng, `prepare.py` đối chiếu bản gốc như cũ rồi mới áp dụng.

```
snapshot.zip (population.txt) ─► đối chiếu như cũ ─► áp dụng hiệu chỉnh ─► population.geojson
data/population-corrections.json ──────────────────────┘
```

**`data/population-corrections.json`**: đối tượng, khóa là mã xã.

| Trường | Kiểu | Ví dụ |
|---|---|---|
| `name` | chuỗi | `Xã Lâm Thao` |
| `original` | chuỗi, đúng như Cổng thông tin ghi | `trên 31.300` |
| `population` | số nguyên | `31321` |
| `source` | chuỗi | `VnExpress` |
| `source_url` | chuỗi | địa chỉ bài báo |
| `source_date` | chuỗi | `2025-06-28` |

`population.geojson` thêm trường không bắt buộc `source`. Hộp thông tin hiện nguồn này; nếu không có thì giữ "Đảng bộ tỉnh Phú Thọ".

## 3. Trình tự

| Bước | Việc | Đầu ra | Phụ thuộc |
|---|---|---|---|
| 1 | Thêm test tổng dân số, chạy để thấy test thất bại | Test đỏ | Không |
| 2 | Tạo tệp hiệu chỉnh | JSON 5 mục | Không |
| 3 | Sửa `prepare.py`: sau dòng so với bản gốc, thay `n`, xóa `q` nếu mã có trong tệp. Dừng nếu `name` hoặc `original` không khớp | `population.geojson` mới | 2 |
| 4 | Sửa `audit.py`: bắt buộc tổng 4.022.638 và không còn số ước tính | Audit đạt, `coverage.csv` mới | 3 |
| 5 | Sửa `main.js`: tính tổng tỉnh từ dữ liệu thay cho số viết sẵn, hiện nguồn theo từng xã | Giao diện đúng | 3 |
| 6 | Cập nhật phần nguồn và tài liệu | Không còn câu "5 dòng ghi trên" | 5 |

## 4. File tạo và sửa

| File | Loại | Thay đổi |
|---|---|---|
| `data/population-corrections.json` | Tạo | 5 mục ở trên |
| `scripts/prepare.py` | Sửa | Đọc và áp dụng hiệu chỉnh |
| `scripts/audit.py` | Sửa | Kiểm tra tổng và cờ ước tính |
| `public/data/phu-tho/population.geojson` | Sửa | Sinh lại bằng script, không sửa tay |
| `docs/coverage.csv` | Sửa | Sinh lại bằng `audit.py` |
| `src/main.js` | Sửa | `total.pop` và dòng nguồn trong hộp thông tin |
| `index.html` | Sửa | Đoạn "Dân số" trong hộp Nguồn dữ liệu |
| `tests/data.test.js` | Sửa | Test tổng và 5 giá trị |
| `scripts/browser.mjs` | Sửa | Kiểm tra xã Lâm Thao |
| `data/sources.csv`, `docs/backlog.md`, `docs/TEST-REPORT.md` | Sửa | Nguồn mới, bỏ ghi chú số gần đúng |

## 5. Test plan

| Mã | Loại | Kiểm tra |
|---|---|---|
| POP-F03-AC4 | Unit | Đọc `population.geojson`: 148 mã, tổng 4.022.638, không có `is_estimate: true` |
| POP-F03-AC4 | Unit | 5 xã có đúng giá trị trong bảng |
| POP-F03-AC4 | e2e | Tìm "Lâm Thao": có `31.321`, không có "ước tính" hoặc "trên" |
| POP-F03-AC3 | e2e | Tổng quan tỉnh vẫn hiện 4.022.638 |
| POP-F03-EC2 | Unit | Thiếu một xã thì tổng tỉnh là null, giao diện hiện "—" |
| Hồi quy | Dữ liệu | So bản cũ và mới: chỉ 5 xã thay đổi số dân |

Để test EC2, tách phép tính tổng thành hàm `provinceTotal(features)` trong `src/data/load.js`, cạnh hàm `rate`.

## 6. Rủi ro và hoàn thành

- `prepare.py` sinh lại cả sáu lớp. Dùng `git diff --stat` để chắc năm lớp kia không đổi.
- Không xóa cơ chế "ước tính" trong giao diện, vì dữ liệu sau này có thể cần.
- Nhóm nên tìm thêm văn bản của tỉnh để trích dẫn trong báo cáo.

**Hoàn thành khi:** tổng khớp, không còn chữ "ước tính" trên giao diện, báo cáo và slide dùng số mới.

# Plan 07: Phân tích thị trường

Yêu cầu: [07-market-analysis-module.docx](../requirements/07-market-analysis-module.docx)

**Trạng thái:** đã xong ngày 27/12/2026. Trọng số và ngưỡng chờ nhóm thống nhất. Xem [log](../process/07-market-analysis-process.md).

## 1. Phạm vi

| Feature | Việc |
|---|---|
| ANA-F01 đến ANA-F04 | Đã xong, không làm |
| ANA-F05 | Làm mới: gợi ý xã nên khảo sát theo ngành, có giải thích |

Có thể viết và test phần tính toán ngay. Chỉ nên dùng kết quả để thuyết trình sau khi plan 04 và 06 bổ sung dữ liệu.

## 2. Kiến trúc

| Component | Trách nhiệm |
|---|---|
| `src/config/industries.js` | Khai báo ngành, nhóm đối thủ, nhóm hỗ trợ, trọng số mặc định, ngưỡng |
| `src/analysis/suggest.js` | Hàm thuần tính điểm và xếp hạng, không đụng tới bản đồ hay HTML |
| `src/ui/suggest-panel.js` | Chọn ngành, chỉnh trọng số, hiện danh sách và lý do |
| `src/main.js` | Truyền `areas`, `points` vào; khi chọn xã thì gọi `choose()` có sẵn |

```js
suggest({ areas, points, industry, weights })
// => {
//   status: 'ok' | 'it_du_lieu' | 'chua_chon_tieu_chi',
//   ranked:  [{ code, score, parts: { population, competition, support }, facts, lowData }],
//   missing: [{ code, reason: 'thieu_diem' | 'thieu_dan_so' }],
//   weights  // đã quy về tổng 100%
// }
```

### Cách tính điểm

Chỉ xếp hạng các xã có số dân và có ít nhất một điểm ghi nhận. Mỗi thành phần được đổi thành **thứ hạng phần trăm từ 0 đến 100** giữa các xã này. Cách này không bị vài xã quá lớn làm lệch, và dễ giải thích: "đông dân hơn 80% số xã".

| Thành phần | Công thức | Trọng số đề xuất |
|---|---|---|
| Dân số | hạng(số dân) | 40% |
| Ít đối thủ | 100 − hạng(số đối thủ × 10.000 / số dân) | 35% |
| Tiện ích hỗ trợ | hạng(số điểm hỗ trợ trong xã) | 25% |

- `hạng(x) = 100 × (số xã nhỏ hơn x + 0,5 × số xã khác bằng x) / (số xã − 1)`. Nếu chỉ có một xã thì là 50.
- `điểm = tổng(trọng số × thành phần) / tổng trọng số`.
- Sắp xếp theo điểm đã làm tròn 6 chữ số, sau đó theo số dân giảm dần, rồi theo mã xã. Hiển thị một chữ số thập phân.

**Trọng số là đề xuất ban đầu, chưa có nghiên cứu làm căn cứ.** Nhóm phải thống nhất và giải thích được khi thuyết trình.

### Ví dụ tính tay, dùng làm unit test

Ba xã, trọng số 40/35/25:

| Xã | Dân | Đối thủ | Đối thủ/10.000 dân | Hỗ trợ | Dân số | Ít đối thủ | Hỗ trợ | Điểm |
|---|---|---|---|---|---|---|---|---|
| A | 40.000 | 4 | 1,0 | 6 | 100 | 50 | 100 | 82,5 |
| B | 20.000 | 4 | 2,0 | 2 | 50 | 0 | 50 | 32,5 |
| C | 10.000 | 0 | 0,0 | 0 | 0 | 100 | 0 | 35,0 |

Thứ tự đúng: A, C, B.

### Cấu hình ngành

| Ngành | Đối thủ | Hỗ trợ | Số điểm hiện có | Xếp hạng được chưa |
|---|---|---|---|---|
| Trạm xăng | Trạm xăng | Doanh nghiệp, Nhà máy, Chợ | 83 | Được |
| Cửa hàng bán lẻ | Bán lẻ, Chợ | Trường học, Bệnh viện | 40 | Được, dữ liệu ít |
| Quán ăn, cà phê | Ăn uống | Trường học, Cao đẳng, Đại học, Du lịch | 0 (OSM có 68) | Sau plan 04 |
| Nhà thuốc | Nhà thuốc | Bệnh viện, Phòng khám | 5 | Sau khi nhập thêm |

- Dưới **20 điểm đối thủ toàn tỉnh**: không xếp hạng, trả `it_du_lieu`.
- Xã có dưới **5 điểm ghi nhận**: vẫn xếp hạng, gắn nhãn "Dữ liệu ít".

Hai ngưỡng này là đề xuất, đặt trong `industries.js`.

### Giao diện

Thêm mục "Gợi ý địa điểm" ở bảng bên trái, thu gọn sẵn:

1. Ô chọn ngành và ba thanh trọng số từ 0 đến 100.
2. Danh sách 10 xã đầu: tên, điểm, ba thanh nhỏ.
3. Bấm một xã: phóng tới xã và hiện lý do, ví dụ "Đông dân hơn 80% số xã, 1,2 đối thủ trên 10.000 dân, 6 tiện ích hỗ trợ".
4. Dòng "N xã thiếu dữ liệu", bấm để xem danh sách.
5. Câu cố định: "Chỉ gợi ý nơi nên khảo sát, dựa trên các điểm đã ghi nhận."

Không gọi API và không lưu dữ liệu người dùng.

## 3. Trình tự

| Bước | Việc | Đầu ra | Phụ thuộc |
|---|---|---|---|
| 1 | Viết unit test từ ví dụ trên và các edge case | Test đỏ | Không |
| 2 | Viết `suggest.js` | Test xanh | 1 |
| 3 | Khai báo ngành, test mọi nhóm đều có trong dữ liệu hoặc bảng quy đổi | Cấu hình hợp lệ | 04 (nhóm mới) |
| 4 | Viết bảng giao diện, nối với `choose()` | Dùng được trên máy tính | 2, 3 |
| 5 | Bố cục điện thoại, bàn phím | Đạt 390 × 844 | 4 |
| 6 | Chạy lại với dữ liệu mới, nhóm xem 10 xã đầu có hợp lý không | Biên bản nhận xét | 05, 04, 06 |
| 7 | Viết kịch bản demo một ngành | Mục mới trong README | 6 |

## 4. File tạo và sửa

| File | Loại | Thay đổi |
|---|---|---|
| `src/analysis/suggest.js` | Tạo | Tính điểm |
| `src/config/industries.js` | Tạo | Ngành, trọng số, ngưỡng |
| `src/ui/suggest-panel.js` | Tạo | Giao diện |
| `tests/suggest.test.js` | Tạo | Unit test |
| `index.html` | Sửa | Khung mục mới |
| `src/main.js` | Sửa | Khởi tạo bảng, truyền dữ liệu, nút Đặt lại đưa trọng số về mặc định |
| `src/style.css` | Sửa | Kiểu cho bảng gợi ý |
| `scripts/browser.mjs` | Sửa | Ca gợi ý trạm xăng |
| `README.md` | Sửa | Kịch bản demo |

## 5. Test plan

| Mã | Loại | Kiểm tra |
|---|---|---|
| ANA-F05-AC1 | Unit | Ví dụ ba xã cho A 82,5; C 35,0; B 32,5 theo đúng thứ tự |
| ANA-F05-AC2 | Unit, e2e | `parts` và `facts` đúng; giao diện hiện đủ ba thành phần |
| ANA-F05-AC3 | Unit, e2e | Trọng số 100/0/0 thì xếp đúng theo số dân; giao diện hiện trọng số đang dùng |
| ANA-F05-AC4 | Unit | Gọi 10 lần và đảo thứ tự đầu vào vẫn cho cùng kết quả |
| ANA-F05-AC5 | e2e | Bấm xã đầu tiên thì tiêu đề bảng đổi thành xã đó |
| ANA-F05-EC1 | Unit | Xã không có điểm nằm trong `missing`, không có trong `ranked` |
| ANA-F05-EC2 | Unit, e2e | Ngành 19 điểm trả `it_du_lieu`, 20 điểm thì xếp hạng |
| ANA-F05-EC3 | Unit | Số dân thiếu hoặc bằng 0 vào `missing` với lý do `thieu_dan_so` |
| ANA-F05-EC4 | Unit | Bằng điểm thì xã đông dân hơn đứng trước; bằng cả số dân thì theo mã xã |
| ANA-F05-EC5 | Unit, e2e | Ba trọng số bằng 0 trả `chua_chon_tieu_chi`, giao diện nhắc chọn tiêu chí |
| Hồi quy | e2e | Tìm kiếm, so sánh, lọc và xuất CSV vẫn đúng |

## 6. Rủi ro, quyết định và hoàn thành

- **Dữ liệu thiếu bị hiểu thành ít đối thủ.** Đây là rủi ro chính. Giảm bằng `missing`, nhãn "Dữ liệu ít", ngưỡng 20 điểm và câu cảnh báo cố định.
- Hiện 50/148 xã chưa có điểm nào, nên khoảng một phần ba số xã sẽ nằm ở mục thiếu dữ liệu.
- Không dùng các từ "tốt nhất" hoặc "nên mở" trên giao diện.

Nhóm cần quyết định: trọng số mặc định, nhóm hỗ trợ của từng ngành, hai ngưỡng dữ liệu, ngành dùng để demo.

**Hoàn thành khi:** mọi test đạt và nhóm giải thích được vì sao xã đứng đầu có điểm đó.

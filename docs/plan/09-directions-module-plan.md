# Plan 09: Chỉ đường và vị trí

Yêu cầu: [09-directions-module.docx](../requirements/09-directions-module.docx)

**Trạng thái:** DIR-F01 và DIR-F02 đã xong ngày 28/12/2026. Xem [log](../process/09-directions-process.md).

## 1. Phạm vi

Module làm thêm ngoài đề, theo tài liệu WeMap GL JS. Cần mạng và khóa WeMap.

| Feature | Việc |
|---|---|
| DIR-F01 | Chỉ đường giữa hai điểm bằng `WeRouting` |
| DIR-F02 | Vị trí của tôi |

## 2. Kiến trúc

| Component | Trách nhiệm |
|---|---|
| `src/map/routing.js` | Gọi máy chủ an toàn, tìm địa điểm, tạo và điều khiển `WeRouting` |
| `src/map/my-location.js` | Hỏi vị trí, đổi lỗi thành câu tiếng Việt, tìm xã chứa vị trí |
| `src/ui/routing.css` | Khung chỉ đường vừa hai cỡ màn hình, ẩn phương tiện không dùng được |
| `src/main.js` | Nút trong hộp thông tin, thông báo, thứ tự ưu tiên khi bấm bản đồ |

### Những điểm của plugin cần xử lý

| Plugin làm | App xử lý |
|---|---|
| Không có khóa thì dùng khóa chung `itte` của SDK | Từ chối gọi khi thiếu khóa của nhóm |
| Có sáu phương tiện, nhưng máy chủ chỉ nhận ô tô (`Available profiles: [car]`). Xe máy, xe đạp, đi bộ báo lỗi 400. Xe bus và Tàu hỏa bị tính như ô tô | Chỉ giữ nhãn "Đường cho ô tô", ẩn các nút còn lại |
| Màu tuyến chìm vào nền dân số | Đổi sang xanh đậm, thêm viền trắng |
| Yêu cầu trả lời sau sẽ đè lên kết quả mới hơn | Bỏ câu trả lời không phải của lần gọi cuối |
| Lỗi thì giữ nguyên tuyến cũ | Xóa tuyến cũ và báo lỗi |
| Không giới hạn thời gian chờ | Dừng chờ sau 20 giây |
| Ô nhập tìm trên toàn quốc | Tìm trong dữ liệu của nhóm trước, rồi mới tới WeMap trong phạm vi tỉnh |
| Vẽ tuyến lên trên mọi lớp, đè lên các điểm | Chuyển lớp tuyến xuống dưới lớp điểm |
| Tự đặt lại con trỏ chuột khi rê | Đăng ký lại hàm rê chuột của app để chạy sau |
| Đổi kiểu nền thì mất tuyến | Gọi `selectRoute` để vẽ lại sau `style.load` |

### Vị trí của tôi

```
Bấm nút ─► navigator.geolocation ─► communeAt(ranh xã, tọa độ)
                 │ lỗi                    ├─ có xã: đánh dấu, phóng tới, báo tên xã và sai số
                 ▼                        └─ không có: báo ở ngoài tỉnh, giữ nguyên bản đồ
          câu báo theo mã lỗi
```

- Tọa độ chỉ nằm trong một biến của trang. Bấm "Đặt lại" hoặc đóng trang là mất.
- "Chỉ đường tới đây" dùng vị trí này khi chưa có điểm đi.
- Dấu vị trí là `gl.Marker` nên vẫn còn sau khi đổi kiểu nền.
- Nút "Toàn tỉnh" đổi từ hình định vị sang hình ngôi nhà để khỏi nhầm.

### Địa chỉ được gọi

| Địa chỉ | Dùng cho | Khi lỗi |
|---|---|---|
| `apis.wemap.asia/v2/route-api/route` | Tính tuyến đường | Báo không tìm được đường |
| `apis.wemap.asia/v2/geocode-2/search` | Gợi ý khi gõ trong khung chỉ đường | Chỉ hiện kết quả từ dữ liệu của nhóm |
| `apis.wemap.asia/v2/geocode-2/reverse` | Tên của điểm khi kéo ghim | Hiện tọa độ |

Kết quả chỉ hiển thị, không lưu vào bộ dữ liệu.

## 3. Trình tự

| Bước | Việc | Phụ thuộc |
|---|---|---|
| 1 | Unit test, rồi viết phần gọi máy chủ và tìm địa điểm | Không |
| 2 | Tạo khung chỉ đường, nối vào hộp thông tin | 1 |
| 3 | Xử lý bấm, rê chuột, đổi nền, nút Đặt lại | 2, MAP-F05 |
| 4 | e2e với máy chủ giả, thử với WeMap thật | 3 |
| 5 | Unit test, rồi viết `my-location.js` | Không |
| 6 | Nút, dấu vị trí, nối với chỉ đường, ghi chú riêng tư | 2, 5 |
| 7 | e2e trong tỉnh, ngoài tỉnh, bị từ chối | 6 |

## 4. File tạo và sửa

| File | Loại | Thay đổi |
|---|---|---|
| `src/map/routing.js`, `src/ui/routing.css` | Tạo | Như mục 2 |
| `src/map/my-location.js`, `tests/my-location.test.js` | Tạo | DIR-F02 |
| `index.html`, `src/ui/base-style.css` | Sửa | Nút mới, ghi chú riêng tư, dời bộ chọn kiểu nền xuống một nút |
| `tests/routing.test.js` | Tạo | Unit test |
| `src/main.js` | Sửa | `point()`, `hit()`, bấm và rê chuột, `#restore` |
| `tests/fake-wemap.js`, `scripts/browser-wemap.mjs`, `scripts/wemap-features.mjs` | Sửa | Ca chỉ đường |

## 5. Test plan

| Mã | Loại | Kiểm tra |
|---|---|---|
| DIR-F01-AC1, AC2 | e2e | Chọn hai điểm qua hộp thông tin thì có tuyến, số km và thời gian |
| DIR-F01-AC3 | Unit, e2e | Kết quả của nhóm đứng trước, WeMap lỗi vẫn có gợi ý |
| DIR-F01-AC4 | e2e | Đảo chiều thì gọi lại với hai điểm đổi chỗ |
| DIR-F01-AC5 | e2e | Đổi kiểu nền xong tuyến vẫn còn |
| DIR-F01-EC1 | Unit, e2e | Thiếu khóa thì không gọi, `PhuTho.html` không có nút |
| DIR-F01-EC2, EC3 | Unit, e2e | Lỗi, quá giờ, trả lời sai thứ tự |
| DIR-F01-EC4, EC5 | e2e | Trùng điểm; chỉ thấy nhãn ô tô |
| DIR-F02-AC1 | e2e | Chưa bấm nút thì không gọi định vị |
| DIR-F02-AC2, EC5 | Unit, e2e | Báo đúng xã và sai số |
| DIR-F02-AC3, AC4 | e2e | Điểm đi là vị trí của người dùng; Đặt lại thì xóa |
| DIR-F02-EC1, EC2 | e2e | Ngoài tỉnh, từ chối quyền |
| DIR-F02-EC3, EC4 | Unit | Câu báo cho từng loại lỗi |
| DIR-F01 | Chrome có cửa sổ | Một tuyến giữa hai công ty với WeMap thật |

## 6. Rủi ro và hoàn thành

- Máy chủ WeMap có lúc trả lời chậm. Phải thử trên mạng của phòng thuyết trình.
- Mỗi lần chỉ đường dùng lượt gọi của khóa nhóm.

**Hoàn thành khi:** mọi dòng trong test plan đạt trên Chrome và Edge.

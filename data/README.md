# Quy ước dữ liệu

Giữ bản gốc trong raw/<slug>/, kết quả trung gian trong processed/<slug>/. Đặt mã xử lý có thể chạy lại trong scripts/. Chỉ đưa dữ liệu được phép phân phối vào public/data/<slug>/.

Mỗi tệp là GeoJSON FeatureCollection WGS84, thứ tự [kinh độ, vĩ độ]. Dùng mã hành chính dạng chuỗi để giữ số 0 đầu. Các trường dưới đây là quy ước khi chuẩn hóa.

| Tệp | Hình học | Thuộc tính dự kiến |
|---|---|---|
| province.geojson | Polygon hoặc MultiPolygon | province_id, name |
| communes.geojson | Polygon hoặc MultiPolygon | province_id, commune_id, name |
| roads.geojson | LineString hoặc MultiLineString | id, name, road_type |
| pois.geojson | Point | id, name, category, commune_id. Điểm nhập tay có thêm source_url, retrieved_at, precision, status |
| population.geojson | Polygon hoặc MultiPolygon từ communes | commune_id, population, year, is_estimate, source (không bắt buộc, chỉ có khi xã dùng nguồn khác Cổng thông tin tỉnh) |
| companies.geojson | Point | id, name, address, commune_id, coordinate_source. Điểm nhập tay có thêm các trường như PoI, cùng industry, industry_other, old_address |
| industrial.geojson | Polygon hoặc MultiPolygon | id, name, kind, area_ha, commune_ids, workers (null khi chưa có nguồn), retrieved_at. Lớp bổ sung, tạo bằng `python scripts/industrial.py` sau khi chạy osm_fetch.py |

Ghi nguồn trong sources.csv. Không gán 0 cho dân số chưa biết. Để xã thiếu số liệu ngoài lớp dân số và liệt kê trong báo cáo. Không dùng tâm xã làm vị trí doanh nghiệp.

Lệnh check:data kiểm tra cấu trúc cơ bản, loại hình học, miền tọa độ điểm và mã xã, số dân của lớp dân số. Cần kiểm tra riêng tính hợp lệ đa giác, độ phủ, nguồn và quan hệ không gian.


## Tái tạo bản đã bàn giao

Cài Python 3.14 và `python -m pip install shapely==2.2.0 numpy==2.5.5`. Chạy từ thư mục gốc, theo thứ tự sau.

```sh
python scripts/prepare.py
npm run check:data -- --strict
python scripts/audit.py
```

Bản chụp data/snapshot.zip chứa areas.json, roads.json, points.json đã trích từ bộ Phú Thọ ngày 15/12/2026 trên máy và danh sách dân số population.txt đối chiếu ngày 22/12/2026. Mốc 2025 là thời kỳ sắp xếp. Tệp data/official.json lưu mã và tên từ mục 25 của Quyết định 19/2025/QĐ-TTg. Đối chiếu tên sau khi chuẩn hóa dấu, giữ tên chính thức khi xuất. Không cần tải lại PBF để chạy các lệnh trên.

Tệp data/population-corrections.json chứa số dân của 5 xã mà Cổng thông tin chỉ ghi dạng “trên …”, kèm nguồn và ngày. Script prepare.py vẫn đối chiếu bản chụp trước, rồi mới thay số. Script dừng nếu tên xã hoặc số gốc không khớp. Script audit.py dừng nếu tổng khác 4.022.638 hoặc còn xã ước tính.

Đường đã giản lược từ bản Geofabrik ngày 14/12/2026. Các đoạn cắt biên được cắt lại với khoảng lùi 0,00000001 độ. Phân ba mức theo loại tuyến. Mức 2 gộp đường nhánh và ngõ, không phải mọi đoạn mức 2 đều là ngõ. Nguồn loại đường dự kiến, đang xây và một số tuyến phi cơ giới. POI có tên thuộc giáo dục, y tế, ngân hàng, du lịch, bán lẻ, chợ và nhiên liệu. Bản trích trước đã loại 16 điểm mơ hồ, trùng hoặc không phù hợp. Các con số nghiệm thu tính từ bản đã làm sạch này.

data/osm-review.json lưu thuộc tính công khai và hình học từ OSM. Tùy chọn chạy `python scripts/osm-check.py` trên Windows có curl.exe để làm mới tệp này. Nguồn trực tuyến có thể đổi. Rà soát thay đổi trước khi tái tạo lớp. Với node, điểm lấy từ tọa độ gốc. Với way, dùng điểm đại diện. Kiểm tra sai số tối đa 0,000001 độ giữa điểm và hình học nguồn. Địa chỉ gồm tên xã, tỉnh và trường đường rõ ràng nếu có. Trường street_known đánh dấu khi có chi tiết hơn cấp xã. Xem docs/coverage.csv cho từng đơn vị.

## Thêm điểm mới

prepare.py gộp ba nguồn: points.json trong snapshot.zip, osm-points.json và imported.json. Trùng mã thì dừng. Nhóm hợp lệ và cách quy đổi thẻ OSM nằm trong category-map.json. Khách sạn trong bản chụp được chuyển từ Du lịch sang Lưu trú theo thẻ tourism.

Điểm nhập tay có mã m/<ma>, bắt buộc có source_url, retrieved_at, precision (diem, so_nha, tuyen_duong, khu_cong_nghiep) và status (hoat_dong, chua_xac_minh). Công ty có thêm industry, industry_other, old_address.

### Nhập từ bảng

1. Chép data/import/template.csv thành tệp mới trong data/import/, mỗi dòng một điểm. Không nhập số điện thoại, email, tên giám đốc. Tệp này không đưa vào Git.
2. Kiểm tra thử: `python scripts/import_points.py data/import/<bang>.csv --thu`, rồi mở data/import/report.csv.
3. Sửa dòng loi. Với dòng ra_soat, đối chiếu nguồn, nếu đúng thì điền da_duyet là co và ghi ly_do.
4. Chạy lại không có --thu, sau đó chạy prepare.py, check:data và audit.py.
5. Thêm hoặc cập nhật dòng imported trong sources.csv. Lệnh check:data báo lỗi nếu dữ liệu mới hơn ngày ghi ở đó.

Muốn sửa bản ghi đã nhập thì xóa bản ghi đó trong imported.json rồi nhập lại. scripts/geocode.py đề xuất tọa độ cho dòng thiếu, kết quả luôn cần người duyệt. Script này chưa được thử với WeMap thật. Chưa dùng khi nhóm chưa xem điều khoản lưu kết quả của WeMap.

### Điểm mới từ OpenStreetMap

`python scripts/osm_fetch.py` dùng lại bản thô trong raw/phu-tho/, thêm --tai-lai để tải mới. Điểm chưa chắc nằm trong import/osm-review-needed.csv. Muốn nhận thì điền da_duyet là co, ly_do_duyet và nhom, rồi chạy lại. Script không lưu thông tin người đóng góp.

Kiểm tra trước khi ghi vào app: `python scripts/prepare.py <thư mục tạm>` rồi `python scripts/audit.py <thư mục tạm>`.

`python scripts/road_names.py --measure` đo số đoạn đường có thể bổ sung tên từ OSM. Lần đo 27/12/2026 chỉ được 5 đoạn nên không dùng.

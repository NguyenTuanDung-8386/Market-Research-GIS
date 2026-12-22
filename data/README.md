# Quy ước dữ liệu

Giữ bản gốc trong raw/<slug>/, kết quả trung gian trong processed/<slug>/. Đặt mã xử lý có thể chạy lại trong scripts/. Chỉ đưa dữ liệu được phép phân phối vào public/data/<slug>/.

Mỗi tệp là GeoJSON FeatureCollection WGS84, thứ tự [kinh độ, vĩ độ]. Dùng mã hành chính dạng chuỗi để giữ số 0 đầu. Các trường dưới đây là quy ước khi chuẩn hóa.

| Tệp | Hình học | Thuộc tính dự kiến |
|---|---|---|
| province.geojson | Polygon hoặc MultiPolygon | province_id, name |
| communes.geojson | Polygon hoặc MultiPolygon | province_id, commune_id, name |
| roads.geojson | LineString hoặc MultiLineString | id, name, road_type |
| pois.geojson | Point | id, name, category, commune_id |
| population.geojson | Polygon hoặc MultiPolygon từ communes | commune_id, population, year, is_estimate |
| companies.geojson | Point | id, name, address, commune_id, coordinate_source |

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

Đường đã giản lược từ bản Geofabrik ngày 14/12/2026. Các đoạn cắt biên được cắt lại với khoảng lùi 0,00000001 độ. Phân ba mức theo loại tuyến. Mức 2 gộp đường nhánh và ngõ, không phải mọi đoạn mức 2 đều là ngõ. Nguồn loại đường dự kiến, đang xây và một số tuyến phi cơ giới. POI có tên thuộc giáo dục, y tế, ngân hàng, du lịch, bán lẻ, chợ và nhiên liệu. Bản trích trước đã loại 16 điểm mơ hồ, trùng hoặc không phù hợp. Các con số nghiệm thu tính từ bản đã làm sạch này.

data/osm-review.json lưu thuộc tính công khai và hình học từ OSM. Tùy chọn chạy `python scripts/osm-check.py` trên Windows có curl.exe để làm mới tệp này. Nguồn trực tuyến có thể đổi. Rà soát thay đổi trước khi tái tạo lớp. Với node, điểm lấy từ tọa độ gốc. Với way, dùng điểm đại diện. Kiểm tra sai số tối đa 0,000001 độ giữa điểm và hình học nguồn. Địa chỉ gồm tên xã, tỉnh và trường đường rõ ràng nếu có. Trường street_known đánh dấu khi có chi tiết hơn cấp xã. Xem docs/coverage.csv cho từng đơn vị.

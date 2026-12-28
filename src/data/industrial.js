// Lớp bổ sung ngoài sáu lớp theo đề. Lỗi lớp này không ảnh hưởng các lớp khác.
export const industrialLayer = {
  id: 'industrial',
  key: 'industrial',
  name: 'Khu công nghiệp',
  geometry: ['Polygon', 'MultiPolygon'],
  icon: 'factory',
  color: '#6b4a2f',
}

// Các khu có phần đáng kể nằm trong một xã.
export const parksIn = (features = [], code) =>
  features.map((f) => f.properties).filter((p) => p.commune_ids.includes(code))

// Các dòng trong hộp thông tin. nameOf đổi mã xã thành tên.
export function parkDetails(park, nameOf) {
  return [
    park.kind,
    'Thuộc ' + park.commune_ids.map(nameOf).join(', '),
    'Khoảng ' + park.area_ha.toLocaleString('vi-VN') + ' ha, đo từ ranh OSM',
    Number.isInteger(park.workers)
      ? park.workers.toLocaleString('vi-VN') + ' lao động'
      : 'Chưa có số lao động',
  ]
}

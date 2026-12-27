// Công ty giả để thử gom cụm. Chỉ dùng trong kiểm thử, không đưa vào public/data.
export const samePlace = 30

export function fakeCompanies(wards, total = 5000) {
  const industries = ['Dệt may', 'Cơ khí', undefined]
  const centers = wards.features.map((f) => f.properties)
  const feature = (i, commune, xy) => ({
    type: 'Feature',
    geometry: { type: 'Point', coordinates: xy },
    properties: {
      id: 'm/thu-' + i,
      name: 'Công ty thử ' + i,
      category: 'Doanh nghiệp',
      commune_id: commune.commune_id,
      address: 'Khu công nghiệp thử, ' + commune.name,
      coordinate_source: 'Dữ liệu thử',
      source_url: 'https://example.com/',
      retrieved_at: '2026-12-27',
      precision: 'khu_cong_nghiep',
      status: 'chua_xac_minh',
      ...(industries[i % 3] && { industry: industries[i % 3] }),
    },
  })
  return {
    type: 'FeatureCollection',
    features: Array.from({ length: total }, (_, i) => {
      // Các công ty đầu tiên nằm chung một vị trí, phần còn lại rải quanh tâm xã.
      const commune = centers[i < samePlace ? 0 : i % centers.length]
      const [x, y] = commune.center
      const angle = i * 2.4
      const radius = i < samePlace ? 0 : 0.002 + (i % 97) * 0.0002
      return feature(i, commune, [
        x + radius * Math.cos(angle),
        y + radius * Math.sin(angle),
      ])
    }),
  }
}

import { webUrl } from './source.js'

const pointId = /^([nw]\/\d+|m\/[a-z0-9-]+)$/
const precisions = ['diem', 'so_nha', 'tuyen_duong', 'khu_cong_nghiep']
const statuses = ['hoat_dong', 'chua_xac_minh']
const isText = (s) => typeof s === 'string' && s.trim() !== ''

// Dựng lại ngày để loại ngày không có thật như 2026-02-30
function isDate(s) {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false
  const date = new Date(s + 'T00:00:00Z')
  return !Number.isNaN(+date) && date.toISOString().startsWith(s)
}
// Điểm nhập tay (mã m/) phải có nguồn, ngày, mức chính xác và tình trạng
const hasOrigin = (p) =>
  webUrl(p.source_url) !== null &&
  isDate(p.retrieved_at) &&
  precisions.includes(p.precision) &&
  statuses.includes(p.status)
const hasValidIndustry = (p) =>
  (p.industry == null || isText(p.industry)) &&
  (p.industry_other == null ||
    (Array.isArray(p.industry_other) &&
      p.industry_other.every((s) => typeof s === 'string')))

export function validate(data, layer) {
  if (data?.type !== 'FeatureCollection' || !Array.isArray(data.features))
    throw new Error('Cần FeatureCollection')
  const ids = new Set()
  for (const [i, f] of data.features.entries()) {
    const g = f?.geometry
    if (
      f?.type !== 'Feature' ||
      !layer.geometry.includes(g?.type) ||
      !Array.isArray(g.coordinates) ||
      !g.coordinates.length
    )
      throw new Error('Sai hình học tại phần tử ' + i)
    if (g.type === 'Point') {
      const [x, y] = g.coordinates
      if (
        !Number.isFinite(x) ||
        !Number.isFinite(y) ||
        Math.abs(x) > 180 ||
        Math.abs(y) > 90
      )
        throw new Error('Sai tọa độ điểm ' + i)
    }
    const p = f.properties
    const fail = () => {
      throw new Error('Sai thuộc tính hoặc trùng mã ở phần tử ' + i)
    }
    if (!p) fail()
    const id =
      layer.id === 'province'
        ? p.province_id
        : ['communes', 'population'].includes(layer.id)
          ? p.commune_id
          : p.id
    if (typeof id !== 'string' || !id || ids.has(id)) fail()
    ids.add(id)
    if (
      ['population', 'communes', 'pois', 'companies'].includes(layer.id) &&
      !/^\d{5}$/.test(p.commune_id)
    )
      fail()
    if (
      !['population', 'roads'].includes(layer.id) &&
      !(typeof p.name === 'string' && p.name.trim())
    )
      fail()
    if (layer.id === 'province' && p.province_id !== '25') fail()
    if (
      layer.id === 'communes' &&
      (!(p.area_km2 > 0) || !Array.isArray(p.center) || p.province_id !== '25')
    )
      fail()
    if (g.type === 'Point' && (!pointId.test(id) || !p.category)) fail()
    if (g.type === 'Point' && id.startsWith('m/') && !hasOrigin(p)) fail()
    if (g.type === 'Point' && !hasValidIndustry(p)) fail()
    if (layer.id === 'companies' && (!p.address || !p.coordinate_source)) fail()
    if (layer.id === 'roads' && (!p.road_type || ![0, 1, 2].includes(p.level)))
      fail()
    if (
      layer.id === 'population' &&
      (typeof p.is_estimate !== 'boolean' || p.year !== 2025)
    )
      fail()
    if (
      layer.id === 'population' &&
      (!p?.commune_id || !Number.isInteger(p.population) || p.population < 0)
    )
      throw new Error('Thiếu mã xã hoặc sai dân số tại phần tử ' + i)
  }
  return data.features.length
}

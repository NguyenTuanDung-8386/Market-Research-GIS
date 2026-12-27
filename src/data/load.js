import { province } from '../config/province.js'
import { validate } from './validate.js'
export const status = {}
export async function readLayer(layer) {
  const { id, key } = layer
  status[key] = 'Đang tải'
  try {
    let data
    if (window.localData) data = await window.localData[id]
    else {
      const res = await fetch(
        './data/' + province.slug + '/' + id + '.geojson',
        { signal: AbortSignal.timeout(60000) },
      )
      if (
        res.status === 404 ||
        res.headers.get('content-type')?.includes('text/html')
      ) {
        status[key] = 'Thiếu tệp'
        return
      }
      if (!res.ok) throw new Error()
      data = await res.json()
    }
    const count = validate(data, layer)
    status[key] = count ? 'Sẵn sàng' : 'Tệp rỗng'
    if (count) return data
  } catch {
    status[key] = 'Lỗi tải hoặc dữ liệu'
  }
}
// Cộng dân số các xã. Trả null khi chưa đủ 148 xã, để không hiện một tổng bị hụt.
export function provinceTotal(features = []) {
  const codes = new Set(features.map((f) => f.properties.commune_id))
  if (features.length !== 148 || codes.size !== 148) return null
  return features.reduce((sum, f) => sum + f.properties.population, 0)
}
export function rate(n, pop) {
  return Number.isInteger(n) && pop > 0
    ? ((n * 10000) / pop).toLocaleString('vi-VN', {
        minimumFractionDigits: 1,
        maximumFractionDigits: 1,
      })
    : 'Không đủ dữ liệu'
}

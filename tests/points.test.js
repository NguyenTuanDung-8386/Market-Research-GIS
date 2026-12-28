import test from 'node:test'
import assert from 'node:assert/strict'
import { pointCollection, setPoints } from '../src/map/points.js'

// Dữ liệu giả, chỉ dùng để thử phần dựng dữ liệu bản đồ
const points = [
  { i: 7, code: '1', kind: 'poi', name: 'A', group: 'Chợ', xy: [105.1, 21.1] },
  { i: 9, code: '2', kind: 'poi', name: 'B', group: 'Chợ', xy: [105.2, 21.2] },
]

test('Mỗi feature chỉ mang i gốc, mã xã và nhóm, tọa độ theo kinh độ, vĩ độ', () => {
  assert.deepEqual(pointCollection(points), {
    type: 'FeatureCollection',
    features: [
      {
        type: 'Feature',
        geometry: { type: 'Point', coordinates: [105.1, 21.1] },
        properties: { i: 7, code: '1', group: 'Chợ' },
      },
      {
        type: 'Feature',
        geometry: { type: 'Point', coordinates: [105.2, 21.2] },
        properties: { i: 9, code: '2', group: 'Chợ' },
      },
    ],
  })
})

test('Không có điểm nào thì trả FeatureCollection rỗng', () => {
  assert.deepEqual(pointCollection([]).features, [])
})

test('setPoints cập nhật đúng nguồn và bỏ qua khi nguồn chưa có', () => {
  const calls = []
  const sources = { poi: { setData: (data) => calls.push(data) } }
  const map = { getSource: (id) => sources[id] }
  setPoints(map, 'poi', points)
  setPoints(map, 'biz', points)
  assert.deepEqual(calls, [pointCollection(points)])
})

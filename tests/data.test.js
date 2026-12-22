import test from 'node:test'
import assert from 'node:assert/strict'
import { validate } from '../src/data/validate.js'
import { layers } from '../src/map/layers.js'

const collection = (type, coordinates, properties = {}) => ({
  type: 'FeatureCollection',
  features: [{ type: 'Feature', geometry: { type, coordinates }, properties }],
})
const layer = (id) => layers.find((l) => l.id === id)
test('Đủ sáu lớp của đề bài', () => {
  assert.deepEqual(layers.map((l) => l.id).sort(), [
    'communes',
    'companies',
    'pois',
    'population',
    'province',
    'roads',
  ])
})
const company = {
  name: 'A',
  commune_id: '07900',
  id: 'n/1',
  category: 'Doanh nghiệp',
  address: 'A',
  coordinate_source: 'OSM',
}
test('Điểm công ty theo thứ tự kinh độ, vĩ độ', () => {
  assert.equal(
    validate(collection('Point', [105, 21], company), layer('companies')),
    1,
  )
  assert.throws(() =>
    validate(collection('Point', [21, 105], company), layer('companies')),
  )
})
test('Không dùng điểm làm đoạn đường', () => {
  assert.throws(() => validate(collection('Point', [105, 21]), layer('roads')))
})
test('Phân biệt dân số bằng 0 và thiếu số liệu', () => {
  const coords = [
    [
      [105, 21],
      [106, 21],
      [106, 22],
      [105, 21],
    ],
  ]
  const p = { commune_id: '07900', year: 2025, is_estimate: false }
  assert.throws(() =>
    validate(collection('Polygon', coords, p), layer('population')),
  )
  assert.equal(
    validate(
      collection('Polygon', coords, { ...p, population: 0 }),
      layer('population'),
    ),
    1,
  )
})

import { rate } from '../src/data/load.js'
test('Tỷ lệ theo 10.000 dân và thiếu dữ liệu', () => {
  assert.equal(rate(12, 20000), '6,0')
  assert.equal(rate(0, 20000), '0,0')
  for (const values of [
    [null, 500],
    [1, 0],
    [1, undefined],
  ])
    assert.equal(rate(...values), 'Không đủ dữ liệu')
})
test('Từ chối hai điểm trùng mã', () => {
  const data = collection('Point', [105, 21], company)
  data.features.push(data.features[0])
  assert.throws(() => validate(data, layer('companies')))
})

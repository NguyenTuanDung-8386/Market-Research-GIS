import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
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

import { provinceTotal, rate } from '../src/data/load.js'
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

const readJson = (path) =>
  JSON.parse(readFileSync(new URL('../' + path, import.meta.url), 'utf8'))
const population = readJson('public/data/phu-tho/population.geojson').features
test('Dân số đủ 148 xã, là số chính xác và khớp tổng tỉnh', () => {
  const rows = population.map((f) => f.properties)
  assert.equal(new Set(rows.map((p) => p.commune_id)).size, 148)
  assert.deepEqual(
    rows.filter((p) => p.is_estimate || p.qualifier),
    [],
  )
  assert.equal(
    rows.reduce((sum, p) => sum + p.population, 0),
    4022638,
  )
})
test('Năm xã được thay số có ghi nguồn riêng', () => {
  const replaced = population
    .map((f) => f.properties)
    .filter((p) => p.source)
    .map((p) => [p.commune_id, p.population, p.source])
    .sort()
  assert.deepEqual(replaced, [
    ['08494', 31321, 'VnExpress'],
    ['08500', 20604, 'VnExpress'],
    ['08515', 22693, 'VnExpress'],
    ['08521', 41046, 'VnExpress'],
    ['08527', 33667, 'VnExpress'],
  ])
  const corrections = readJson('data/population-corrections.json')
  for (const [code, value] of replaced) {
    assert.equal(corrections[code].population, value)
    assert.match(corrections[code].source_url, /^https:/)
  }
})
test('Tổng tỉnh cộng từ các xã, để trống khi thiếu xã', () => {
  assert.equal(provinceTotal(population), 4022638)
  assert.equal(provinceTotal(population.slice(1)), null)
  assert.equal(provinceTotal([...population.slice(1), population[1]]), null)
  assert.equal(provinceTotal([]), null)
  assert.equal(provinceTotal(undefined), null)
})

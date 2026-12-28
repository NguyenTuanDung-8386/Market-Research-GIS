import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  industrialLayer,
  parkDetails,
  parksIn,
} from '../src/data/industrial.js'
import { validate } from '../src/data/validate.js'

// Dữ liệu giả, chỉ dùng trong test.
const park = (name, commune_ids, workers = null) => ({
  properties: {
    name,
    kind: 'Khu công nghiệp',
    area_ha: 1200,
    commune_ids,
    workers,
  },
})

test('tìm khu theo xã, kể cả khu nằm trên hai xã', () => {
  const all = [park('A', ['00001', '00002']), park('B', ['00002'])]
  const names = (code) => parksIn(all, code).map((p) => p.name)
  assert.deepEqual(names('00001'), ['A'])
  assert.deepEqual(names('00002'), ['A', 'B'])
  assert.deepEqual(names('00003'), [])
  assert.deepEqual(parksIn(undefined, '00001'), [])
})

test('không có số lao động thì nói rõ, không ghi 0', () => {
  const lines = (workers) =>
    parkDetails(park('A', ['00001'], workers).properties, () => 'Xã Giả')
  assert.equal(lines(null).at(-1), 'Chưa có số lao động')
  assert.equal(lines(2500).at(-1), '2.500 lao động')
  assert.equal(lines(null)[1], 'Thuộc Xã Giả')
  assert.match(lines(null)[2], /1\.200 ha/)
})

test('tệp dữ liệu thật hợp lệ và mã xã đều tồn tại', () => {
  const read = (id) =>
    JSON.parse(readFileSync(`public/data/phu-tho/${id}.geojson`, 'utf8'))
  const data = read('industrial')
  assert.equal(validate(data, industrialLayer), data.features.length)
  const codes = new Set(
    read('communes').features.map((f) => f.properties.commune_id),
  )
  for (const { properties: p } of data.features) {
    assert.ok(p.commune_ids.length, p.name)
    for (const code of p.commune_ids) assert.ok(codes.has(code), p.name)
  }
})

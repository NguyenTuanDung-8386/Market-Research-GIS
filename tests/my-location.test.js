import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { accuracyText, communeAt, locate } from '../src/map/my-location.js'

const read = (name) =>
  JSON.parse(
    fs.readFileSync(
      new URL('../public/data/phu-tho/' + name, import.meta.url),
      'utf8',
    ),
  )
const square = (x, y, size) => [
  [x, y],
  [x + size, y],
  [x + size, y + size],
  [x, y + size],
  [x, y],
]
const feature = (type, coordinates) => ({ geometry: { type, coordinates } })

test('Tìm đúng vùng chứa điểm, kể cả vùng có lỗ và vùng nhiều mảnh', () => {
  const ring = feature('Polygon', [square(0, 0, 10), square(4, 4, 2)])
  const parts = feature('MultiPolygon', [
    [square(20, 0, 2)],
    [square(30, 0, 2)],
  ])
  const all = [ring, parts]
  assert.equal(communeAt(all, [1, 1]), ring)
  assert.equal(communeAt(all, [5, 5]), undefined)
  assert.equal(communeAt(all, [21, 1]), parts)
  assert.equal(communeAt(all, [31, 1]), parts)
  assert.equal(communeAt(all, [25, 1]), undefined)
})

test('Dữ liệu thật: mọi công ty nằm đúng xã đã ghi, Hà Nội ở ngoài tỉnh', () => {
  const communes = read('communes.geojson').features
  for (const { geometry, properties } of read('companies.geojson').features)
    assert.equal(
      communeAt(communes, geometry.coordinates)?.properties.commune_id,
      properties.commune_id,
      properties.name,
    )
  assert.equal(communeAt(communes, [105.854, 21.028]), undefined)
})

test('Sai số viết bằng mét hoặc ki-lô-mét', () => {
  assert.equal(accuracyText(0.4), 'sai số khoảng 1 m')
  assert.equal(accuracyText(34.6), 'sai số khoảng 35 m')
  assert.equal(accuracyText(5230), 'sai số khoảng 5,2 km')
})

test('Trả về tọa độ theo thứ tự kinh độ, vĩ độ', async () => {
  const geolocation = {
    getCurrentPosition: (done) =>
      done({ coords: { longitude: 105.4, latitude: 21.3, accuracy: 20 } }),
  }
  assert.deepEqual(await locate({ geolocation, secure: true }), {
    xy: [105.4, 21.3],
    accuracy: 20,
  })
})

test('Mỗi loại lỗi có câu báo riêng', async () => {
  const fail = (code) => ({
    getCurrentPosition: (_, reject) => reject({ code }),
  })
  const run = (code) => locate({ geolocation: fail(code), secure: true })
  await assert.rejects(run(1), /chưa cho phép/)
  await assert.rejects(run(2), /không xác định được/)
  await assert.rejects(run(3), /quá lâu/)
  await assert.rejects(
    locate({ geolocation: null, secure: true }),
    /không hỗ trợ/,
  )
  await assert.rejects(locate({ geolocation: fail(1), secure: false }), /https/)
})

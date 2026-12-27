import test from 'node:test'
import assert from 'node:assert/strict'
import { staleSources } from '../src/data/source-dates.js'

const csv = (...rows) =>
  ['layer,province_slug,retrieved_at,notes', ...rows].join('\r\n')
const osmPoints = { retrieved_at: '2026-12-27', points: [{}] }

test('Ngày nguồn khớp với dữ liệu thì không báo', () => {
  assert.deepEqual(
    staleSources(csv('osm-points,phu-tho,2026-12-27,ghi chú, có phẩy'), {
      osmPoints,
      imported: [],
    }),
    [],
  )
})
test('Dữ liệu mới hơn ngày trong sources.csv thì báo', () => {
  const [message, ...rest] = staleSources(
    csv('osm-points,phu-tho,2026-12-01,'),
    { osmPoints, imported: [] },
  )
  assert.match(message, /osm-points ghi 2026-12-01/)
  assert.equal(rest.length, 0)
})
test('Có dữ liệu nhập tay mà thiếu dòng nguồn thì báo', () => {
  const messages = staleSources(csv('osm-points,phu-tho,2026-12-27,'), {
    osmPoints,
    imported: [{ retrieved_at: '2026-12-20' }, { retrieved_at: '2026-12-26' }],
  })
  assert.equal(messages.length, 1)
  assert.match(messages[0], /imported ghi chưa có.*2026-12-26/)
})
test('Chưa có điểm bổ sung thì không cần dòng nguồn', () => {
  assert.deepEqual(
    staleSources(csv(), { osmPoints: { points: [] }, imported: [] }),
    [],
  )
})

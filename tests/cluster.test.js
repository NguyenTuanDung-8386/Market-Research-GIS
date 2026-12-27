import test from 'node:test'
import assert from 'node:assert/strict'
import {
  badge,
  clusterAction,
  isSamePlace,
  openCluster,
} from '../src/map/cluster.js'

const leaf = (i, xy = [105, 21]) => ({
  geometry: { coordinates: xy },
  properties: { i },
})
// Nguồn giả: trả lời theo kiểu callback giống wemap-gl-js 0.0.4
function fakeMap(leaves, expansionZoom, { error = null, removed } = {}) {
  const calls = []
  const source = {
    serialize: () => ({ clusterMaxZoom: 14 }),
    getClusterExpansionZoom: (id, done) => done(error, expansionZoom),
    getClusterLeaves(id, limit, offset, done) {
      calls.push([limit, offset])
      done(error, leaves.slice(offset, offset + limit))
    },
  }
  return { calls, getSource: () => (removed ? undefined : source) }
}
function open(map, count) {
  const result = []
  const feature = {
    source: 'biz',
    geometry: { coordinates: [105.1, 21.1] },
    properties: { cluster_id: 7, point_count: count },
  }
  openCluster(map, feature, {
    onZoom: (...args) => result.push(['zoom', ...args]),
    onList: (...args) => result.push(['list', ...args]),
  })
  return result
}

test('Phóng to khi cụm còn tách được', () => {
  assert.equal(clusterAction(9, 14), 'zoom')
  assert.equal(clusterAction(14, 14), 'zoom')
  assert.equal(clusterAction(15, 14, false), 'zoom')
})
test('Hiện danh sách khi mọi điểm chung một vị trí', () => {
  assert.equal(clusterAction(15, 14, true), 'list')
  assert.equal(clusterAction(15, 14), 'list')
})
test('So vị trí theo tọa độ thật', () => {
  assert.equal(isSamePlace([leaf(1), leaf(2)]), true)
  assert.equal(isSamePlace([leaf(1), leaf(2, [105, 21.00001])]), false)
  assert.equal(isSamePlace([leaf(1), leaf(2, [105.00001, 21])]), false)
})
test('Nhãn và cỡ ảnh tăng theo số chữ số', () => {
  assert.equal(badge(36).text, '36')
  assert.equal(badge(5000).text, '5.000')
  assert.equal(badge(18817).text, '18.817')
  const sizes = [2, 36, 360, 5000, 18817].map((n) => badge(n).size)
  assert.deepEqual(
    sizes,
    [...new Set(sizes)].sort((a, b) => a - b),
  )
  assert.equal(badge(10).size, badge(99).size)
})

test('Bấm cụm tách được thì phóng tới mức tách', () => {
  const map = fakeMap([leaf(1), leaf(2, [105.2, 21])], 11)
  assert.deepEqual(open(map, 2), [['zoom', [105.1, 21.1], 11]])
  assert.deepEqual(map.calls, [])
})
test('Các điểm sát nhau nhưng khác tọa độ vẫn phóng to', () => {
  const map = fakeMap([leaf(1), leaf(2, [105.0001, 21])], 15)
  assert.deepEqual(open(map, 2), [['zoom', [105.1, 21.1], 15]])
})
test('Cụm trùng tọa độ trả danh sách tại đúng vị trí công ty', () => {
  const map = fakeMap([leaf(4), leaf(9), leaf(12)], 15)
  assert.deepEqual(open(map, 3), [['list', [4, 9, 12], 3, [105, 21]]])
})
test('Danh sách tối đa 100 tên và giữ tổng số thật', () => {
  const all = Array.from({ length: 250 }, (_, i) => leaf(i))
  const map = fakeMap(all, 15)
  const [[action, indices, total]] = open(map, 250)
  assert.equal(action, 'list')
  assert.equal(indices.length, 100)
  assert.equal(total, 250)
  assert.deepEqual(map.calls, [
    [100, 0],
    [100, 100],
    [100, 200],
  ])
})
test('Điểm khác vị trí nằm sau 100 điểm đầu vẫn được thấy', () => {
  const all = Array.from({ length: 150 }, (_, i) => leaf(i))
  all.push(leaf(150, [105.0002, 21]))
  assert.equal(open(fakeMap(all, 15), 151)[0][0], 'zoom')
})
test('Bỏ qua khi nguồn vừa đổi dữ liệu', () => {
  assert.deepEqual(open(fakeMap([], 15, { error: Error('x') }), 3), [])
  assert.deepEqual(open(fakeMap([], 15), 3), [])
  assert.deepEqual(open(fakeMap([], 15, { removed: true }), 3), [])
})

import test from 'node:test'
import assert from 'node:assert/strict'
import { countByGroup, visiblePoints } from '../src/data/filter.js'

// Dữ liệu giả, chỉ dùng để thử bộ lọc
const points = [
  { kind: 'poi', code: '1', group: 'Trường học' },
  { kind: 'poi', code: '1', group: 'Chợ' },
  { kind: 'poi', code: '2', group: 'Trường học' },
  { kind: 'poi', code: '2', group: 'Bán lẻ' },
  { kind: 'biz', code: '1', group: 'Doanh nghiệp', industry: 'Dệt may' },
  { kind: 'biz', code: '2', group: 'Doanh nghiệp', industry: null },
].map((p, i) => ({ ...p, i }))
const ids = (list) => list.map((p) => p.i)

test('POI-F03-AC1: chỉ còn điểm thuộc các nhóm không bị ẩn', () => {
  const hidden = new Set(['Chợ', 'Bán lẻ'])
  assert.deepEqual(ids(visiblePoints(points, { kind: 'poi', hidden })), [0, 2])
})

test('Không ẩn nhóm nào thì hiện đủ điểm của đúng loại', () => {
  assert.deepEqual(ids(visiblePoints(points, { kind: 'poi' })), [0, 1, 2, 3])
  assert.deepEqual(ids(visiblePoints(points, { kind: 'biz' })), [4, 5])
})

test('Ẩn hết nhóm thì không còn điểm nào', () => {
  const hidden = new Set(['Trường học', 'Chợ', 'Bán lẻ'])
  assert.deepEqual(visiblePoints(points, { kind: 'poi', hidden }), [])
})

test('POI-F03-AC2: đếm đúng từng nhóm, nhiều điểm xếp trước, bằng nhau thì theo tên', () => {
  assert.deepEqual(countByGroup(points, { kind: 'poi' }), [
    { group: 'Trường học', count: 2 },
    { group: 'Bán lẻ', count: 1 },
    { group: 'Chợ', count: 1 },
  ])
})

test('POI-F03-AC2: tổng các nhóm bằng số điểm trong phạm vi đang xem', () => {
  for (const code of ['', '1', '2', 'khong-co']) {
    const sum = countByGroup(points, { kind: 'poi', code }).reduce(
      (total, { count }) => total + count,
      0,
    )
    assert.equal(sum, visiblePoints(points, { kind: 'poi', code }).length)
  }
})

test('POI-F03-AC3: lọc nhóm và địa bàn cùng lúc cho phần giao', () => {
  const hidden = new Set(['Bán lẻ'])
  assert.deepEqual(
    ids(visiblePoints(points, { kind: 'poi', code: '2', hidden })),
    [2],
  )
})

test('POI-F03-EC3: nhóm mới tự có trong danh sách và tự hiện', () => {
  const more = [...points, { i: 6, kind: 'poi', code: '1', group: 'Nhóm thử' }]
  const hidden = new Set(['Chợ'])
  assert.ok(
    countByGroup(more, { kind: 'poi' }).some((c) => c.group === 'Nhóm thử'),
  )
  assert.ok(
    ids(visiblePoints(more, { kind: 'poi', code: '1', hidden })).includes(6),
  )
})

test('Lấy tên nhóm bằng hàm riêng, ví dụ ngành của công ty', () => {
  const by = (p) => p.industry || 'Chưa rõ ngành'
  assert.deepEqual(countByGroup(points, { kind: 'biz', by }), [
    { group: 'Chưa rõ ngành', count: 1 },
    { group: 'Dệt may', count: 1 },
  ])
  const hidden = new Set(['Chưa rõ ngành'])
  assert.deepEqual(ids(visiblePoints(points, { kind: 'biz', hidden, by })), [4])
})

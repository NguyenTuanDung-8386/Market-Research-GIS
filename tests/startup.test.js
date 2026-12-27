import test from 'node:test'
import assert from 'node:assert/strict'
import { checkWemap } from '../scripts/startup-check.mjs'

const wemap = 'Đã tải kiểu bản đồ WeMap OSM Bright.'
const runs = (...times) => times.map((ms) => ({ ms, base: wemap }))

test('Đạt khi đủ năm lượt dùng nền WeMap và ít nhất bốn lượt dưới 8 giây', () => {
  assert.deepEqual(checkWemap(runs(900, 1200, 1500, 2000, 7999)), [])
  assert.deepEqual(checkWemap(runs(900, 1200, 1500, 2000, 12000)), [])
})
test('Không đạt khi có hai lượt từ 8 giây trở lên', () => {
  assert.equal(checkWemap(runs(900, 1200, 1500, 8000, 12000)).length, 1)
})
test('Không đạt khi có lượt rơi về nền cục bộ', () => {
  const rows = runs(900, 1200, 1500, 2000, 2500)
  rows[2].base = 'WeMap GL JS · Nền vector cục bộ.'
  assert.equal(checkWemap(rows).length, 1)
})
test('Không đạt khi thiếu lượt đo hoặc số đo không hợp lệ', () => {
  assert.equal(checkWemap(runs(900, 1200, 1500, 2000)).length, 1)
  assert.equal(checkWemap([]).length, 1)
  assert.equal(checkWemap(runs(900, 1200, 1500, NaN, NaN)).length, 1)
})

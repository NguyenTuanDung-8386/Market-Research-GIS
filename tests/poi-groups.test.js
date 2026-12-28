import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  OTHER,
  families,
  familiesOf,
  familyOf,
  poiColor,
} from '../src/config/poi-groups.js'

const real = JSON.parse(
  readFileSync('public/data/phu-tho/pois.geojson', 'utf8'),
).features.map((f) => f.properties.category)

test('Mọi nhóm trong dữ liệu thật đều có họ màu', () => {
  for (const group of new Set(real))
    assert.notEqual(familyOf(group), OTHER, group)
})

test('Mỗi nhóm chỉ thuộc một họ và mỗi họ có màu riêng', () => {
  const groups = families.flatMap((f) => f.groups)
  assert.equal(new Set(groups).size, groups.length)
  const colors = [...families, OTHER].map((f) => f.color)
  assert.equal(new Set(colors).size, colors.length)
})

test('Nhóm lạ nhận màu xám', () => {
  assert.equal(familyOf('Nhóm thử'), OTHER)
})

test('Biểu thức match cho đúng màu của từng nhóm, cuối cùng là màu xám', () => {
  const [op, input, ...rest] = poiColor()
  assert.equal(op, 'match')
  assert.deepEqual(input, ['get', 'group'])
  assert.equal(rest.pop(), OTHER.color)
  assert.equal(rest.length, families.length * 2)
  for (let i = 0; i < rest.length; i += 2)
    for (const group of rest[i])
      assert.equal(rest[i + 1], familyOf(group).color)
})

test('Chú giải chỉ thêm "Nhóm khác" khi dữ liệu có nhóm lạ', () => {
  assert.deepEqual(familiesOf(real), families)
  assert.deepEqual(familiesOf([...real, 'Nhóm thử']), [...families, OTHER])
  assert.deepEqual(
    familiesOf(['Chợ', 'Bệnh viện']).map((f) => f.name),
    ['Y tế', 'Mua sắm'],
  )
})

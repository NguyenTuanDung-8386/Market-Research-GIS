import test from 'node:test'
import assert from 'node:assert/strict'
import {
  baseStyles,
  createStyleSwitch,
  styleName,
} from '../src/map/base-style.js'

const A = 'osm-bright'
const B = 'tomtom'
// select giả làm đúng việc của plugin: báo lại là kiểu đó bắt đầu tải
function setup(options = {}) {
  const log = []
  const note = (name) => (id) => log.push(name + ' ' + (id ?? ''))
  const state = createStyleSwitch({
    wait: 10_000,
    select(id) {
      log.push('chọn ' + id)
      state.start(id)
    },
    onStart: note('tải'),
    onLoaded: note('xong'),
    onFail: note('hỏng'),
    onLost: () => log.push('mất nền'),
    ...options,
  })
  return { state, log }
}

test('Bốn kiểu nền, kiểu đầu là OSM Bright, khóa không nằm trong địa chỉ', () => {
  assert.deepEqual(
    baseStyles.map((s) => s.id),
    ['osm-bright', 'osm-liberty', 'tomtom', 'tomtom-night'],
  )
  for (const s of baseStyles) assert.doesNotMatch(s.url + s.thumb, /key=/)
  assert.equal(styleName(B), 'TomTom')
})

test('Tải xong thì kiểu mới thành kiểu đang dùng', () => {
  const { state, log } = setup()
  state.start(B)
  assert.equal(state.pending, true)
  assert.equal(state.current, A)
  state.loaded()
  assert.equal(state.pending, false)
  assert.equal(state.current, B)
  assert.deepEqual(log, ['tải tomtom', 'xong tomtom'])
})

test('Kiểu mới hỏng thì quay về kiểu trước', () => {
  const { state, log } = setup()
  state.start(B)
  state.fail()
  assert.equal(state.pending, true)
  state.loaded()
  assert.equal(state.current, A)
  assert.deepEqual(log, [
    'tải tomtom',
    'hỏng tomtom',
    'chọn osm-bright',
    'tải osm-bright',
    'xong osm-bright',
  ])
})

test('Kiểu trước cũng hỏng thì báo mất nền, không lặp mãi', () => {
  const { state, log } = setup()
  state.start(B)
  state.fail()
  state.fail()
  state.fail()
  assert.equal(state.pending, false)
  assert.equal(log.at(-1), 'mất nền')
  assert.equal(log.filter((x) => x === 'mất nền').length, 1)
})

test('Quá thời gian chờ thì coi là hỏng', async () => {
  const { state, log } = setup({ wait: 5 })
  state.start(B)
  await new Promise((r) => setTimeout(r, 60))
  assert.ok(log.includes('hỏng tomtom'))
  assert.equal(log.at(-1), 'mất nền')
  assert.equal(state.pending, false)
})

test('Đổi liên tiếp thì chỉ tính kiểu chọn sau cùng', () => {
  const { state } = setup()
  state.start(B)
  state.start('tomtom-night')
  state.loaded()
  assert.equal(state.current, 'tomtom-night')
})

test('Lần tải đầu tiên của trang không bị tính là đổi nền', () => {
  const { state, log } = setup()
  state.loaded()
  state.fail()
  assert.deepEqual(log, [])
})

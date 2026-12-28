import test from 'node:test'
import assert from 'node:assert/strict'
import { guardProvider, placeSearch, samePoint } from '../src/map/routing.js'

const key = { apiKey: 'khoa-thu' }
const later = (value, ms) => new Promise((r) => setTimeout(r, ms, value))

test('Thiếu khóa thì không gọi máy chủ, để SDK không dùng khóa chung', async () => {
  let calls = 0
  const provider = guardProvider({ getRoute: async () => calls++ })
  await assert.rejects(provider.getRoute([], {}), /khóa/)
  await assert.rejects(provider.getRoute([], { apiKey: null }), /khóa/)
  assert.equal(calls, 0)
})

test('Trả lời đến sau của lần gọi cũ bị bỏ qua', async () => {
  const answers = [later(['cũ'], 40), later(['mới'], 5)]
  const provider = guardProvider({ getRoute: () => answers.shift() })
  const old = provider.getRoute([], key)
  const fresh = provider.getRoute([], key)
  assert.deepEqual(await fresh, ['mới'])
  assert.deepEqual(await old, [])
})

test('Lỗi của lần gọi cũ cũng bị bỏ qua, lỗi của lần cuối thì báo', async () => {
  const fail = (ms) => later(0, ms).then(() => Promise.reject(Error('hỏng')))
  const answers = [fail(20), fail(5)]
  const provider = guardProvider({ getRoute: () => answers.shift() })
  const old = provider.getRoute([], key)
  await assert.rejects(provider.getRoute([], key), /hỏng/)
  assert.deepEqual(await old, [])
})

test('Hủy khi đóng khung thì câu trả lời đang chờ không được dùng', async () => {
  const provider = guardProvider({ getRoute: () => later(['tuyến'], 5) })
  const waiting = provider.getRoute([], key)
  provider.cancel()
  assert.deepEqual(await waiting, [])
})

test('Quá thời gian chờ thì báo lỗi', async () => {
  const provider = guardProvider({ getRoute: () => later(['muộn'], 200) }, 10)
  await assert.rejects(provider.getRoute([], key), /quá lâu/)
})

test('Gợi ý lấy dữ liệu của nhóm trước, rồi tới WeMap trong phạm vi tỉnh', async () => {
  let asked
  const search = placeSearch({
    bbox: [104, 20, 106, 22],
    find: () => [{ place_name: 'Chợ A', center: [105, 21] }],
    remote: {
      search: async (text, options) => {
        asked = { text, ...options }
        return [
          { place_name: 'Quán B', center: [105.1, 21.1] },
          { place_name: 'Ở tỉnh khác', center: [106.7, 10.8] },
        ]
      },
    },
  })
  const names = (await search.search('chợ', key)).map((p) => p.place_name)
  assert.deepEqual(names, ['Chợ A', 'Quán B'])
  assert.equal(asked.viewbox, '104,22,106,20')
  assert.equal(asked.bounded, 1)
  assert.equal(asked.apiKey, 'khoa-thu')
})

test('WeMap lỗi thì vẫn có gợi ý từ dữ liệu của nhóm', async () => {
  const search = placeSearch({
    bbox: [104, 20, 106, 22],
    find: () => [{ place_name: 'Chợ A', center: [105, 21] }],
    remote: { search: () => Promise.reject(Error('mất mạng')) },
  })
  assert.equal((await search.search('chợ', key)).length, 1)
})

test('Hai điểm cách nhau dưới khoảng 10 mét được coi là trùng', () => {
  assert.equal(samePoint([105.4, 21.3], [105.40005, 21.30005]), true)
  assert.equal(samePoint([105.4, 21.3], [105.401, 21.3]), false)
  assert.equal(samePoint(null, [105.4, 21.3]), false)
})

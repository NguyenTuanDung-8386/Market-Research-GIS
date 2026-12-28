// Máy chủ WeMap giả cho e2e, vì WeMap thật chặn trình duyệt chạy ẩn.
// Chỉ dùng trong kiểm thử. Khóa cũng là khóa giả, không gửi đi đâu.
export const FAKE_KEY = 'khoa-gia-cho-kiem-thu'

export const backgrounds = {
  'osm-bright': '#f8f4f0',
  'osm-liberty': '#ffffff',
  tomtom: '#eef1e6',
  'tomtom-night': '#1b2436',
}
const pixel = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
  'base64',
)
const headers = { 'access-control-allow-origin': '*' }

// SDK gộp đường dẫn vào tham số pb: từng phần qua encodeURI rồi base64,
// phần cuối là khóa.
const text = (part) =>
  decodeURI(Buffer.from(part.replace(/[.~]/g, ''), 'base64url').toString())
export function readUrl(href) {
  const url = new URL(href)
  const pb = url.searchParams.get('pb')
  if (!pb) return { url, key: url.searchParams.get('key') }
  const parts = pb.split('!1s').slice(1)
  const key = text(parts.pop())
  // Phần cuối của đường dẫn còn dính mốc thời gian !1t
  const path = parts.map((s) => text(s.split('!')[0])).join('/')
  return { url: new URL('/' + path, url.origin), key }
}

// Nén tọa độ [kinh độ, vĩ độ] theo cách GraphHopper trả về (hệ số 5).
function encode(points) {
  let out = ''
  let last = [0, 0]
  for (const [lng, lat] of points) {
    const now = [Math.round(lat * 1e5), Math.round(lng * 1e5)]
    for (const i of [0, 1]) {
      const d = now[i] - last[i]
      let v = d < 0 ? ~(d << 1) : d << 1
      for (; v >= 32; v >>= 5) out += String.fromCharCode((32 | (v & 31)) + 63)
      out += String.fromCharCode(v + 63)
    }
    last = now
  }
  return out
}
// Hai tuyến giả: một tuyến thẳng và một tuyến vòng.
function fakePaths(from, to) {
  const middle = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2]
  return [0, 0.03].map((shift, i) => ({
    distance: 12300 + i * 2000,
    time: 1500000 + i * 300000,
    points: encode([from, [middle[0], middle[1] + shift], to]),
    instructions: [
      {
        text: 'Đi thẳng Đường thử ' + (i + 1),
        distance: 12300,
        time: 1500000,
        sign: 0,
        interval: [0, 2],
        street_name: 'Đường thử ' + (i + 1),
      },
    ],
  }))
}

// broken: các kiểu nền trả lỗi 500. route: 'ok', 'lỗi' hoặc 'treo'. calls: mọi yêu cầu đã nhận, đã giải mã.
export async function fakeWemap(page, url) {
  const server = { broken: new Set(), route: 'ok', calls: [] }
  await page.route(url, async (route) => {
    const response = await route.fetch()
    const html = (await response.text())
      .replace(/<meta\b[^>]*name="wemap-token"[^>]*>/gi, '')
      .replace(
        '</head>',
        '<meta name="wemap-token" content="' + FAKE_KEY + '"></head>',
      )
    await route.fulfill({ response, body: html })
  })
  await page.route(/wemap\.asia/, (route) => {
    const call = readUrl(route.request().url())
    server.calls.push(call)
    const { pathname } = call.url
    const style = pathname.match(/styles\/([\w-]+)\/style\.json$/)?.[1]
    if (style)
      return server.broken.has(style)
        ? route.fulfill({ status: 500, headers, body: 'hỏng' })
        : route.fulfill({
            headers,
            json: {
              version: 8,
              sources: {},
              layers: [
                {
                  id: 'nen-' + style,
                  type: 'background',
                  paint: { 'background-color': backgrounds[style] },
                },
              ],
            },
          })
    if (pathname.endsWith('/route-api/route')) {
      if (server.route === 'treo') return
      if (server.route === 'lỗi')
        return route.fulfill({ status: 500, headers, body: 'hỏng' })
      // Máy chủ thật cũng chỉ nhận car (thử ngày 28/12/2026).
      if (call.url.searchParams.get('profile') !== 'car')
        return route.fulfill({
          status: 400,
          headers,
          json: { message: 'Available profiles: [car]' },
        })
      const [from, to] = call.url.searchParams
        .getAll('point')
        .map((s) => s.split(',').map(Number).reverse())
      return route.fulfill({ headers, json: { paths: fakePaths(from, to) } })
    }
    if (pathname.endsWith('/geocode-2/search'))
      return route.fulfill({
        headers,
        json: [
          { place_id: 1, name: 'Quán giả', lon: '105.4', lat: '21.3' },
          { place_id: 2, name: 'Ở tỉnh khác', lon: '106.7', lat: '10.8' },
        ],
      })
    if (pathname.endsWith('.png'))
      return route.fulfill({ headers, contentType: 'image/png', body: pixel })
    return route.fulfill({ status: 404, headers, body: '' })
  })
  return server
}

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

// SDK gộp đường dẫn vào tham số pb: từng phần là base64, phần cuối là khóa.
const text = (part) =>
  Buffer.from(part.replace(/[.~]/g, ''), 'base64url').toString()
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

// broken: các kiểu nền trả lỗi 500. calls: mọi yêu cầu đã nhận, đã giải mã.
export async function fakeWemap(page, url) {
  const server = { broken: new Set(), calls: [] }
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
    if (pathname.endsWith('.png'))
      return route.fulfill({ headers, contentType: 'image/png', body: pixel })
    return route.fulfill({ status: 404, headers, body: '' })
  })
  return server
}

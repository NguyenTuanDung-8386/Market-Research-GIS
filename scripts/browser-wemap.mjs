// e2e cho các phần cần máy chủ WeMap, dùng máy chủ giả trong tests/.
import { chromium, expect } from '@playwright/test'
import { preview } from 'vite'
import { FAKE_KEY, fakeWemap } from '../tests/fake-wemap.js'

const server = await preview({ preview: { host: '127.0.0.1', port: 4368 } })
const url = server.resolvedUrls.local[0]
// Ví dụ: chrome testDirections chỉ chạy phần chỉ đường trên Chrome.
const args = process.argv.slice(2)
const channels = args.filter((a) => !a.startsWith('test'))
const wanted = args.filter((a) => a.startsWith('test'))
const errors = []

// Nhìn phần bản đồ không bị khung chỉ đường che. route là số điểm ảnh có đúng
// màu của tuyến (#0b57d0), green là tỉ lệ được tô màu dân số.
async function look(p) {
  const image = (await p.locator('article').screenshot()).toString('base64')
  return p.evaluate(async (src) => {
    const img = new Image()
    img.src = 'data:image/png;base64,' + src
    await img.decode()
    const c = document.createElement('canvas')
    c.width = img.width
    c.height = img.height
    const x = c.getContext('2d')
    x.drawImage(img, 0, 0)
    const { data } = x.getImageData(380, 0, c.width - 380, c.height)
    let route = 0
    let green = 0
    for (let i = 0; i < data.length; i += 4) {
      const [r, g, b] = data.subarray(i, i + 3)
      if (r === 11 && g === 87 && b === 208) route++
      if (g > r + 20 && b > r) green++
    }
    return { route, green: green / (data.length / 4) }
  }, image)
}

async function testStyles(context) {
  const p = await context.newPage()
  p.setDefaultTimeout(15000)
  const wemap = await fakeWemap(p, url)
  let roadLoads = 0
  p.on('request', (r) => {
    if (r.url().endsWith('/roads.geojson')) roadLoads++
  })
  await p.goto(url, { waitUntil: 'domcontentloaded' })
  await p.locator('body[data-base="osm-bright"]').waitFor()
  await expect(p.locator('#notice')).toBeHidden()
  expect(wemap.calls[0].key).toBe(FAKE_KEY)
  await expect(p.locator('#roads')).toBeEnabled({ timeout: 35000 })

  await p.check('#roads')
  await p.check('#poi')
  await p.check('#biz')
  const groups = p.locator('#groups-poi')
  await groups.locator('summary').click()
  await groups.getByLabel(/^Trạm xăng/).uncheck()
  await p.fill('.search input', '07894')
  await p.press('.search input', 'Enter')
  await expect(p.locator('.popup')).toContainText('07894')
  await p.waitForTimeout(1200)

  const items = p.locator('.we-style-selector-item')
  const open = () => p.click('.we-style-selector-trigger')
  const idle = async (base) => {
    await p.locator('body[data-base="' + base + '"]').waitFor()
    await p.locator('body[data-idle="true"]').waitFor()
  }
  // Mọi thứ người dùng đang xem phải còn nguyên sau khi đổi nền.
  const intact = async () => {
    for (const id of ['province', 'wards', 'pop', 'roads', 'poi', 'biz'])
      await expect(p.locator('#' + id)).toBeChecked()
    await expect(p.locator('h1')).toHaveText('Phường Nông Trang')
    await expect(p.locator('.popup')).toContainText('07894')
    await expect(groups.locator('summary')).toContainText('· 14/15')
    await expect(p.locator('#message')).toBeEmpty()
  }
  // Ảnh bản đồ nói lên lớp nào thật sự được vẽ lại.
  const article = p.locator('article')
  const pixels = async () => {
    // Đường nhỏ hiện sau cùng, nên chờ ảnh đứng yên khoảng ba giây.
    for (let last = 0, same = 0; ;) {
      const { length } = await article.screenshot()
      same = length === last ? same + 1 : 0
      if (same === 4) return length
      last = length
      await p.waitForTimeout(700)
    }
  }
  await intact()
  const before = await pixels()

  await open()
  await expect(items).toHaveCount(4)
  await expect(items.first()).toHaveAttribute('aria-pressed', 'true')
  await items.filter({ hasText: 'OSM Liberty' }).click()
  await idle('osm-liberty')
  await intact()
  await expect(p.locator('#baseStatus')).toContainText('OSM Liberty')
  expect(Math.abs((await pixels()) - before) / before).toBeLessThan(0.15)

  // Lần hai bằng bàn phím, sang nền tối.
  await p.focus('.we-style-selector-trigger')
  await p.keyboard.press('Enter')
  await items.filter({ hasText: 'TomTom Dark' }).focus()
  await p.keyboard.press('Enter')
  await idle('tomtom-night')
  await intact()

  // Bấm bản đồ sau khi đổi nền vẫn chọn được địa bàn.
  await p.click('#home')
  await p.waitForTimeout(900)
  await expect(p.locator('h1')).toHaveText('Tỉnh Phú Thọ')
  const box = await article.boundingBox()
  await p.uncheck('#roads')
  await p.uncheck('#poi')
  await p.uncheck('#biz')
  await p.locator('body[data-idle="true"]').waitFor()
  await p.mouse.click(box.x + box.width * 0.42, box.y + box.height * 0.45)
  await expect(p.locator('h1')).not.toHaveText('Tỉnh Phú Thọ')

  // Kiểu mới hỏng: quay về kiểu trước.
  wemap.broken.add('tomtom')
  await open()
  await items.filter({ hasText: /^TomTom$/ }).click()
  await expect(p.locator('#message')).toContainText('Không tải được nền TomTom')
  await expect(items.filter({ hasText: 'TomTom Dark' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await idle('tomtom-night')

  // Kiểu trước cũng hỏng: dùng nền cục bộ và bỏ bộ chọn.
  wemap.broken.add('tomtom-night')
  await open()
  await items.filter({ hasText: /^TomTom$/ }).click()
  await idle('local')
  await expect(p.locator('.we-style-selector-container')).toHaveCount(0)
  await expect(p.locator('#notice')).toBeVisible()
  expect(roadLoads).toBe(1)
  await p.close()
}

async function testDirections(context, channel) {
  const p = await context.newPage()
  p.setDefaultTimeout(15000)
  const wemap = await fakeWemap(p, url)
  const routeCalls = () =>
    wemap.calls.filter((c) => c.url.pathname.endsWith('/route'))
  await p.goto(url, { waitUntil: 'domcontentloaded' })
  await p.locator('body[data-base="osm-bright"]').waitFor()
  await expect(p.locator('#roads')).toBeEnabled({ timeout: 35000 })
  const search = async (text) => {
    await p.fill('.search input', text)
    await p.press('.search input', 'Enter')
    await expect(p.locator('.popup')).toContainText(text)
  }
  const panel = p.locator('.we-routing-wrapper')
  const message = p.locator('#message')
  const routes = panel.locator('.we-route-item')
  const inputs = panel.locator('.input-wrapper input')

  // Chọn hai điểm qua hộp thông tin.
  await search('Honda Vietnam')
  await p.click('#routeFrom')
  await expect(panel).toBeVisible()
  await expect(message).toContainText('chọn điểm đến')
  expect(routeCalls().length).toBe(0)
  await panel.locator('.we-routing-toggle-btn').click()
  await search('Honda Vietnam')
  await p.click('#routeTo')
  await expect(message).toContainText('trùng điểm đi')
  expect(routeCalls().length).toBe(0)
  await search('PHÚC YÊN PLAZA')
  await p.click('#routeTo')
  await expect(routes).toHaveCount(2)
  await expect(routes.first()).toContainText('12,3 km')
  await expect(routes.first()).toContainText('25 p')
  await expect(inputs.nth(0)).toHaveValue(/Honda Vietnam/)
  await expect(inputs.nth(1)).toHaveValue('PHÚC YÊN PLAZA')
  await expect(message).toBeEmpty()
  expect(routeCalls().every((c) => c.key === FAKE_KEY)).toBe(true)
  // WeMap chỉ tính đường cho ô tô.
  await expect(panel.locator('.vehicle-btn:visible')).toHaveCount(1)
  await expect(panel.locator('.vehicle-btn:visible')).toContainText('ô tô')
  await p.waitForTimeout(1200)
  await p.screenshot({ path: 'docs/evidence/' + channel + '-route.png' })

  // Đảo chiều thì tính lại với hai điểm đổi chỗ.
  const swap = panel.locator('.swap-btn')
  const ends = () => routeCalls().at(-1).url.searchParams.getAll('point')
  const forward = ends()
  await swap.click()
  await expect.poll(ends).toEqual([...forward].reverse())
  await expect(inputs.nth(0)).toHaveValue('PHÚC YÊN PLAZA')
  await expect(routes.first()).toBeVisible()
  await expect(message).toBeEmpty()

  // Gợi ý khi gõ: dữ liệu của nhóm trước, bỏ kết quả ngoài tỉnh.
  await inputs.nth(1).fill('big c')
  const hints = panel.locator('.we-geocoder-result-item')
  await expect(hints.last()).toContainText('Quán giả')
  await expect(hints.filter({ hasText: 'Ở tỉnh khác' })).toHaveCount(0)
  const before = routeCalls().length
  await hints.last().click()
  await expect.poll(() => routeCalls().length).toBe(before + 1)
  await expect(routes).toHaveCount(2)

  // Đổi kiểu nền thì tuyến vẫn còn, khung nhìn giữ nguyên.
  await p.waitForTimeout(1500)
  const drawn = (await look(p)).route
  expect(drawn).toBeGreaterThan(500)
  await p.click('.we-style-selector-trigger')
  await p.locator('.we-style-selector-item').nth(1).click()
  await p.locator('body[data-base="osm-liberty"]').waitFor()
  await p.waitForTimeout(1500)
  expect(Math.abs((await look(p)).route - drawn) / drawn).toBeLessThan(0.1)
  // Màu dân số và PoI phải hiện lại ngay, không đợi lớp đường 48 MB.
  await expect(p.locator('#symbols')).toContainText('Y tế')
  expect((await look(p)).green).toBeGreaterThan(0.3)

  // Máy chủ lỗi: báo và xóa tuyến cũ.
  wemap.route = 'lỗi'
  await swap.click()
  await expect(message).toContainText('Không tìm được đường')
  await expect(routes.first()).toBeHidden()
  await p.waitForTimeout(500)
  expect((await look(p)).route).toBeLessThan(100)

  // Đóng khung khi đang chờ: thông báo biến mất, trạng thái sạch.
  wemap.route = 'treo'
  await swap.click()
  await expect(message).toContainText('Đang tìm đường')
  await panel.locator('.we-routing-close').click()
  await expect(panel).toBeHidden()
  await expect(message).toBeEmpty()

  // Điện thoại: khung nằm ở nửa dưới, vẫn thấy bản đồ và ô tìm kiếm.
  wemap.route = 'ok'
  await p.setViewportSize({ width: 390, height: 844 })
  await search('Honda Vietnam')
  await p.click('#routeFrom')
  await search('PHÚC YÊN PLAZA')
  await p.click('#routeTo')
  await expect(routes).toHaveCount(2)
  await p.waitForTimeout(1500)
  await p.screenshot({ path: 'docs/evidence/' + channel + '-mobile-route.png' })
  const box = await panel.boundingBox()
  expect(box.width).toBeLessThanOrEqual(390)
  expect(box.y).toBeGreaterThan(400)
  await p.close()
}

async function testLocation(shared, channel) {
  // Tâm của Honda Vietnam trong dữ liệu, thuộc phường Phúc Yên.
  const here = { longitude: 105.721018, latitude: 21.235681, accuracy: 35 }
  const context = await shared.browser().newContext({
    viewport: { width: 1366, height: 768 },
    geolocation: here,
    permissions: ['geolocation'],
  })
  context.on('weberror', (e) => errors.push(e.error().message))
  // Đếm số lần app hỏi vị trí.
  await context.addInitScript(() => {
    const ask = Geolocation.prototype.getCurrentPosition
    window.asked = 0
    Geolocation.prototype.getCurrentPosition = function (...args) {
      window.asked++
      return ask.apply(this, args)
    }
  })
  const p = await context.newPage()
  p.setDefaultTimeout(15000)
  const wemap = await fakeWemap(p, url)
  const starts = () =>
    wemap.calls
      .filter((c) => c.url.pathname.endsWith('/route'))
      .map((c) => c.url.searchParams.getAll('point')[0])
  await p.goto(url, { waitUntil: 'domcontentloaded' })
  await p.locator('body[data-base="osm-bright"]').waitFor()
  const message = p.locator('#message')
  const mark = p.locator('.my-location')
  const goTo = async (text) => {
    await p.fill('.search input', text)
    await p.press('.search input', 'Enter')
    await expect(p.locator('.popup')).toContainText(text)
    await p.click('#routeTo')
  }
  expect(await p.evaluate(() => window.asked)).toBe(0)

  // Trong tỉnh: đánh dấu, phóng tới, báo xã.
  await p.click('#locate')
  await expect(message).toHaveText(
    'Bạn đang ở Phường Phúc Yên, sai số khoảng 35 m.',
  )
  await expect(mark).toHaveCount(1)
  await p.waitForTimeout(1500)
  const box = await mark.boundingBox()
  const area = await p.locator('article').boundingBox()
  expect(Math.abs(box.x + 9 - area.x - area.width / 2)).toBeLessThan(8)
  await p.screenshot({ path: 'docs/evidence/' + channel + '-location.png' })
  expect(starts()).toEqual([])

  // Chưa chọn điểm đi thì dùng vị trí này.
  await goTo('PHÚC YÊN PLAZA')
  await expect.poll(starts).toEqual(['21.235681,105.721018'])
  await expect(
    p.locator('.we-routing-wrapper .input-wrapper input').first(),
  ).toHaveValue('Vị trí của tôi')

  // Đặt lại thì quên vị trí.
  await p.click('#restore')
  await expect(mark).toHaveCount(0)
  await goTo('PHÚC YÊN PLAZA')
  await expect(message).toContainText('Chọn điểm đi')
  expect(starts().length).toBe(1)
  await p.click('#restore')

  // Ngoài tỉnh: chỉ báo, bản đồ đứng yên.
  await context.setGeolocation({ longitude: 105.854, latitude: 21.028 })
  await p.waitForTimeout(1500)
  const label = p.locator('.label', { hasText: 'Thanh Sơn' })
  const before = await label.boundingBox()
  await p.click('#locate')
  await expect(message).toContainText('ngoài Phú Thọ')
  await p.waitForTimeout(1000)
  expect(await label.boundingBox()).toEqual(before)
  await expect(mark).toHaveCount(0)

  // Bị từ chối quyền.
  await context.clearPermissions()
  await p.click('#locate')
  await expect(message).toContainText('chưa cho phép')
  await expect(p.locator('#locate')).toBeEnabled()

  // Điện thoại: nút mới không đè lên bộ chọn kiểu nền.
  await p.setViewportSize({ width: 390, height: 844 })
  const tools = await p.locator('.tools').boundingBox()
  const styles = await p.locator('.we-style-selector-trigger').boundingBox()
  expect(styles.y).toBeGreaterThan(tools.y + tools.height)
  await context.close()
}

try {
  for (const channel of channels.length ? channels : ['chrome', 'msedge']) {
    const browser = await chromium.launch({
      channel,
      args: ['--enable-unsafe-swiftshader'],
    })
    try {
      errors.length = 0
      const context = await browser.newContext({
        viewport: { width: 1366, height: 768 },
      })
      context.on('weberror', (e) => errors.push(e.error().message))
      for (const run of [testStyles, testDirections, testLocation]) {
        if (wanted.length && !wanted.includes(run.name)) continue
        await run(context, channel)
        console.log('đạt', run.name)
      }
      expect(errors).toEqual([])
      console.log('PASS', channel, browser.version())
    } finally {
      await browser.close()
    }
  }
} finally {
  await server.close()
}

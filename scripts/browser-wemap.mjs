// e2e cho các phần cần máy chủ WeMap, dùng máy chủ giả trong tests/.
import { chromium, expect } from '@playwright/test'
import { preview } from 'vite'
import { FAKE_KEY, fakeWemap } from '../tests/fake-wemap.js'

const server = await preview({ preview: { host: '127.0.0.1', port: 4368 } })
const url = server.resolvedUrls.local[0]
const channels = process.argv.slice(2)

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

try {
  for (const channel of channels.length ? channels : ['chrome', 'msedge']) {
    const browser = await chromium.launch({
      channel,
      args: ['--enable-unsafe-swiftshader'],
    })
    try {
      const errors = []
      const context = await browser.newContext({
        viewport: { width: 1366, height: 768 },
      })
      context.on('weberror', (e) => errors.push(e.error().message))
      for (const run of [testStyles]) {
        await run(context)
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

import { chromium, expect } from '@playwright/test'
import { preview } from 'vite'
import fs from 'node:fs'
import { pathToFileURL } from 'node:url'
import { fakeCompanies, samePlace } from '../tests/fake-companies.js'
import { families } from '../src/config/poi-groups.js'
const rgb = (name) => {
  const hex = families.find((f) => f.name === name).color
  return (
    'rgb(' +
    hex
      .match(/\w\w/g)
      .map((x) => parseInt(x, 16))
      .join(', ') +
    ')'
  )
}
const server = await preview({ preview: { host: '127.0.0.1', port: 4367 } })
const url = server.resolvedUrls.local[0]
const screenshots = 'docs/evidence/'
fs.mkdirSync(screenshots, { recursive: true })

// Khung chú giải chứa đủ ký hiệu và không đè lên các khung khác.
async function checkLegendBox(p) {
  const symbols = p.locator('#symbols')
  for (const text of ['Dịch vụ', 'Doanh nghiệp', 'Trục chính', 'cụm công'])
    await expect(symbols).toContainText(text)
  const box = await p.evaluate(() => {
    const rect = (s) => document.querySelector(s).getBoundingClientRect()
    const legend = rect('.legend')
    const cross = (s) => {
      const r = rect(s)
      return (
        r.left < legend.right &&
        r.right > legend.left &&
        r.top < legend.bottom &&
        r.bottom > legend.top
      )
    }
    const inside = [...document.querySelectorAll('#symbols div')].every((e) => {
      const r = e.getBoundingClientRect()
      return (
        r.left >= legend.left &&
        r.right <= legend.right &&
        r.top >= legend.top &&
        r.bottom <= legend.bottom &&
        e.scrollWidth <= e.clientWidth
      )
    })
    return { inside, covers: ['.search', '.tools', '.rank'].filter(cross) }
  })
  expect(box).toEqual({ inside: true, covers: [] })
}
// Bật hết để kiểm tra khung, tắt dần cho tới khi khung ẩn, rồi bật lại.
async function checkLegend(p) {
  const legend = p.locator('.legend')
  await p.check('#roads')
  await p.check('#biz')
  await p.check('#industrial')
  await checkLegendBox(p)
  await p.uncheck('#pop')
  await expect(p.locator('#popLegend')).toBeHidden()
  await expect(p.locator('#symbols')).toBeVisible()
  for (const id of ['#roads', '#biz', '#poi', '#industrial'])
    await p.uncheck(id)
  await expect(legend).toBeHidden()
  for (const id of ['#pop', '#poi', '#roads', '#biz']) await p.check(id)
  await expect(legend).toBeVisible()
  await p.locator('body[data-idle="true"]').waitFor()
}

const html = fs.readFileSync('PhuTho.html', 'utf8')
expect(/<meta[^>]+wemap-token/.test(html)).toBe(false)
const key =
  fs.existsSync('.env.local') &&
  fs.readFileSync('.env.local', 'utf8').trim().split('=')[1]
if (key && html.includes(key)) throw Error('Token detected')
try {
  for (const channel of process.argv.slice(2).length
    ? process.argv.slice(2)
    : ['chrome', 'msedge']) {
    const browser = await chromium.launch({
      channel,
      args: ['--enable-unsafe-swiftshader'],
    })
    try {
      const errors = []
      const p = await browser.newPage({
        viewport: { width: 1366, height: 768 },
      })
      p.on('pageerror', (e) => {
        errors.push(e.name)
        console.log('pageerror', e.message.split('http')[0].slice(0, 100))
      })
      p.on('response', (r) => {
        if (r.status() >= 400)
          console.log('HTTP', r.status(), new URL(r.url()).hostname)
      })
      const shot = async (name) =>
        p.screenshot({ path: screenshots + channel + '-' + name + '.png' })
      const ready = async () => {
        await p.locator('body[data-ready]').waitFor({ timeout: 18000 })
        await p.waitForTimeout(1100)
      }
      p.on('console', (m) => {
        if (m.text().includes('CORS')) console.log('CORS error')
      })
      p.setDefaultTimeout(7000)
      const start = Date.now()
      await p.goto(url, { waitUntil: 'domcontentloaded' })
      try {
        await ready()
      } catch (e) {
        await shot('failed')
        throw e
      }
      console.log(
        channel,
        Date.now() - start,
        await p.innerText('#baseStatus'),
        await p.innerText('#layers'),
      )

      await expect(p.locator('#roads')).toBeEnabled({ timeout: 35000 })
      await p.waitForTimeout(1200)
      await expect(p.locator('#stats')).toContainText('4.022.638')
      await shot('province')
      await p.focus('#poi')
      await p.keyboard.press('Space')
      await expect(p.locator('#poi')).toBeChecked()
      await p.keyboard.press('Space')
      await p.waitForTimeout(500)
      const times = []
      const ids = [
        'province',
        'wards',
        'pop',
        'roads',
        'poi',
        'biz',
        'pop',
        'wards',
        'poi',
        'roads',
      ]
      for (const id of ids) {
        for (let i = 0; i < 2; i++) {
          const start = Date.now()
          await p.locator('#' + id).click()
          await p.locator('body[data-idle="true"]').waitFor({ timeout: 15000 })
          times.push({ id, ms: Date.now() - start })
        }
      }
      console.log(
        'toggle',
        times.map((t) => t.ms),
      )
      fs.writeFileSync(
        screenshots + channel + '.json',
        JSON.stringify({ version: browser.version(), times }, null, 2),
      )
      await p.selectOption('#metric', 'density')
      await expect(p.locator('#rankTitle')).toContainText('mật độ')
      await p.selectOption('#metric', 'pop')
      const search = async (q) => {
        await p.fill('.search input', q)
        await p.press('.search input', 'Enter')
        await p.waitForTimeout(1100)
      }
      await search('07894')
      await expect(p.locator('h1')).toHaveText('Phường Nông Trang')
      await search('viet tri')
      await expect(p.locator('h1')).toHaveText('Phường Việt Trì')
      await search('08494')
      await expect(p.locator('h1')).toHaveText('Xã Lâm Thao')
      await expect(p.locator('.popup')).toContainText('31.321 người')
      await expect(p.locator('.popup')).toContainText('Nguồn: VnExpress')
      await expect(p.locator('.popup')).not.toContainText(/trên|ước tính/)
      // Lớp khu công nghiệp: tắt sẵn, bấm vào khu thì hiện thông tin.
      await expect(p.locator('#industrial')).not.toBeChecked()
      await search('08935')
      await expect(p.locator('.popup')).toContainText('Khu công nghiệp Bình X')
      await p.check('#industrial')
      await p.locator('body[data-idle="true"]').waitFor()
      await expect(p.locator('#symbols')).toContainText('Khu, cụm công nghiệp')
      await p.waitForTimeout(500)
      await shot('industrial')
      const canvas = await p
        .locator('.wemapgl-canvas, .mapboxgl-canvas, canvas')
        .first()
        .boundingBox()
      let opened = false
      for (let i = 1; i < 12 && !opened; i++)
        for (let j = 1; j < 12 && !opened; j++) {
          const at = [(canvas.width * i) / 12, (canvas.height * j) / 12]
          await p.mouse.move(canvas.x + at[0], canvas.y + at[1])
          if (!(await p.locator('#tip').textContent()).startsWith('Khu công'))
            continue
          await p.mouse.click(canvas.x + at[0], canvas.y + at[1])
          opened = true
        }
      expect(opened).toBe(true)
      await expect(p.locator('.popup')).toContainText('Chưa có số lao động')
      await shot('industrial-popup')
      await p.uncheck('#industrial')
      await search('viet tri')
      await expect(p.locator('.popup')).toContainText('Đảng bộ tỉnh Phú Thọ')
      const dl = p.waitForEvent('download')
      await p.click('#export')
      expect((await dl).suggestedFilename()).toBe('PhuTho-07900.csv')
      await p.selectOption('#compare', '07894')
      await expect(p.locator('#versus')).toContainText('57.770')
      await p.check('#only')
      await p.uncheck('#only')
      await search('viet tri')
      await shot('ward')
      await p.click('#streetView')
      await p.check('#poi')
      await p.check('#biz')
      await p.waitForTimeout(2200)
      await shot('street')
      await search('Honda Vietnam')
      await expect(p.locator('.popup')).toContainText('Kinh độ')
      await expect(p.locator('.popup')).toContainText('Hai Bà Trưng')
      await shot('company')
      await search('PHÚC YÊN PLAZA')
      await expect(p.locator('.popup')).toContainText('OpenStreetMap')
      await shot('poi')
      await p.click('#restore')
      await p.waitForTimeout(700)
      await search('Pà Cò')
      await p.click('#streetView')
      await p.waitForTimeout(1800)
      await shot('rural')
      await p.click('#restore')

      // Lọc PoI theo nhóm. Điểm tìm thấy phải tự hiện dù nhóm đang ẩn.
      const poiGroups = p.locator('#groups-poi')
      await p.check('#poi')
      await poiGroups.locator('summary').click()
      // Màu theo họ nhóm: chú giải đủ sáu họ, dòng trong danh sách cùng màu.
      const symbols = p.locator('#symbols')
      for (const { name } of families) await expect(symbols).toContainText(name)
      await expect(symbols).not.toContainText('Nhóm khác')
      const dot = (group) =>
        poiGroups
          .locator('.category-row', { hasText: group })
          .locator('.category-dot')
      await expect(dot('Bệnh viện')).toHaveCSS('background-color', rgb('Y tế'))
      await expect(dot('Chợ')).toHaveCSS('background-color', rgb('Mua sắm'))
      await p.locator('body[data-idle="true"]').waitFor()
      await shot('poi-colors')
      await checkLegend(p)
      await shot('legend')
      await p.uncheck('#roads')
      await p.uncheck('#biz')
      await poiGroups.getByText('Bỏ tất cả').click()
      await expect(poiGroups).toContainText('Không có điểm phù hợp')
      await poiGroups.getByLabel(/^Trường học/).check()
      await expect(poiGroups.locator('summary')).toContainText(/· 1\/\d+/)
      await p.locator('body[data-idle="true"]').waitFor()
      await p.waitForTimeout(500)
      await shot('category')
      await search('PHÚC YÊN PLAZA')
      await expect(poiGroups.locator('summary')).toContainText(/· 2\/\d+/)
      await expect(poiGroups.getByLabel(/^Bán lẻ/)).toBeChecked()
      await p.click('#restore')
      await expect(poiGroups.locator('summary')).toHaveText('Nhóm tiện ích')

      // Gợi ý địa điểm theo ngành.
      await p.click('.suggest-title')
      await expect(p.locator('.suggest-list > li')).toHaveCount(10)
      const first = p.locator('.suggest-list button').first()
      await first.click()
      await expect(first).toHaveAttribute('aria-expanded', 'true')
      await expect(p.locator('.suggest-reason').first()).toContainText(
        'đối thủ',
      )
      await expect(p.locator('.suggest-name').first()).toContainText(
        await p.innerText('h1'),
      )
      await p.waitForTimeout(1100)
      await shot('suggest')
      const weight = (key, value) =>
        p.locator('#suggest-weight-' + key).fill(String(value))
      await weight('competition', 0)
      await weight('support', 0)
      await expect(p.locator('.suggest-reason').first()).toContainText(
        'Đông dân hơn mọi xã',
      )
      await weight('population', 0)
      await expect(p.locator('.suggest-message')).toContainText(
        'ít nhất một tiêu chí',
      )
      await p.selectOption('#suggest-industry', 'nha-thuoc')
      await expect(p.locator('.suggest-message')).toContainText('thiếu dữ liệu')
      await p.click('#restore')
      await expect(p.locator('#suggest-industry')).toHaveValue('tram-xang')
      await expect(p.locator('.suggest-list > li')).toHaveCount(10)
      await p.click('.suggest-title')

      await p.setViewportSize({ width: 390, height: 844 })
      await p.waitForTimeout(500)
      await p.click('#home')
      await p.waitForTimeout(1000)
      await shot('mobile')
      const switchLayers = (on) =>
        p.evaluate((on) => {
          for (const id of ['roads', 'poi', 'biz', 'industrial']) {
            const input = document.getElementById(id)
            if (input.checked !== on) input.click()
          }
        }, on)
      await switchLayers(true)
      await checkLegendBox(p)
      await shot('mobile-legend')
      await p.click('#rankToggle')
      const topOfRank = await p.locator('#ranking button').first().boundingBox()
      expect(
        await p.evaluate(
          ({ x, y }) =>
            Boolean(document.elementFromPoint(x + 3, y + 3).closest('.rank')),
          topOfRank,
        ),
      ).toBe(true)
      await p.click('#rankToggle')
      await switchLayers(false)
      await search('Nông Trang')
      await expect(p.locator('.popup')).toContainText('07894')
      await p.locator('#map button[class*="popup-close"]').click()
      await p.click('#home')
      await p.click('#menu')
      await expect(p.locator('aside')).toBeVisible()
      expect(await p.evaluate(() => document.documentElement.scrollWidth)).toBe(
        390,
      )
      // Bấm một xã được gợi ý: hộp thông tin không được đè lên bảng.
      await p.click('.suggest-title')
      const pick = p.locator('.suggest-list button').first()
      await pick.click()
      await p.waitForTimeout(1100)
      await pick.scrollIntoViewIfNeeded()
      await shot('mobile-suggest')
      const covered = await p.evaluate(() => {
        const r = document.querySelector('.popup').getBoundingClientRect()
        const x = Math.max(r.left, 0) + 5
        const y = r.top + 5
        const inPanel = x < document.querySelector('aside').clientWidth
        return (
          inPanel && !document.elementFromPoint(x, y).closest('aside, header')
        )
      })
      expect(covered).toBe(false)
      await p.click('.suggest-title')
      await p.click('#info')
      await expect(p.locator('dialog')).toBeVisible()
      await p.click('#close')
      await p.setViewportSize({ width: 1366, height: 768 })
      await p.route('**/pois.geojson', (r) => r.fulfill({ status: 404 }))
      await p.route('**/companies.geojson', (r) => r.fulfill({ body: 'bad' }))
      await p.route('**/roads.geojson', (r) =>
        r.fulfill({ json: { type: 'FeatureCollection', features: [] } }),
      )
      await p.route('https://**', (r) => r.abort())
      await p.goto(url, { waitUntil: 'domcontentloaded' })
      await ready()
      for (const [k, v] of [
        ['poi', 'Thiếu tệp'],
        ['biz', 'Lỗi'],
        ['roads', 'Tệp rỗng'],
        ['pop', 'Sẵn sàng'],
      ])
        await expect(p.locator('#state-' + k)).toContainText(v)
      await expect(p.locator('#notice')).toBeVisible()
      // Máy chủ WeMap không trả lời: sau 4,5 giây phải tự chuyển sang nền cục bộ.
      if (key) {
        const slow = await browser.newPage()
        slow.on('pageerror', (e) => errors.push(e.name))
        let held = 0
        await slow.route(/wemap\.asia/, () => {
          held++
        })
        await slow.goto(url, { waitUntil: 'domcontentloaded' })
        await slow.locator('body[data-drawn]').waitFor({ timeout: 18000 })
        const drawn = await slow.getAttribute('body', 'data-drawn')
        expect(held).toBeGreaterThan(0)
        expect(Number(drawn)).toBeGreaterThan(4500)
        await expect(slow.locator('#baseStatus')).toContainText('cục bộ')
        await expect(slow.locator('#notice')).toBeVisible()
        await expect(slow.locator('#notice button')).toBeVisible()
        console.log('WeMap không trả lời, vẽ nền cục bộ sau', drawn, 'ms')
        await slow.close()
      }
      // Gom cụm công ty với 5.000 điểm giả.
      const many = await browser.newPage({
        viewport: { width: 1366, height: 768 },
      })
      many.on('pageerror', (e) => errors.push(e.name))
      const wards = JSON.parse(
        fs.readFileSync('public/data/phu-tho/communes.geojson', 'utf8'),
      )
      await many.route('**/companies.geojson', (r) =>
        r.fulfill({ json: fakeCompanies(wards) }),
      )
      await many.route(/wemap\.asia/, (r) => r.abort())
      await many.goto(url, { waitUntil: 'domcontentloaded' })
      await many.locator('body[data-ready]').waitFor({ timeout: 18000 })
      await expect(many.locator('#state-biz')).toContainText('5.000')
      // Lớp đường đang tải sẽ làm bản đồ vẽ lại chậm.
      await expect(many.locator('#roads')).toBeEnabled({ timeout: 35000 })
      await many.check('#biz')
      await many.waitForTimeout(1500)
      await many.screenshot({ path: screenshots + channel + '-cluster.png' })
      const industries = many.locator('#groups-biz')
      await industries.locator('summary').click()
      await expect(industries).toContainText('Chưa rõ ngành')
      await industries.getByLabel(/^Cơ khí/).uncheck()
      await expect(industries.locator('summary')).toContainText('· 2/3')
      await many.click('#restore')
      await many.fill('.search input', 'Công ty thử 1')
      await many.press('.search input', 'Enter')
      await many.waitForTimeout(1500)
      await expect(many.locator('.popup')).toContainText(
        'Vị trí chung của khu công nghiệp',
      )
      await expect(many.locator('.popup')).toContainText('example.com')
      const box = await many.locator('article').boundingBox()
      const center = [box.x + box.width / 2, box.y + box.height / 2]
      const choices = many.locator('.popup [data-point]')
      // Mức 15: các điểm chồng nhau. Mức 14: cụm không thể tách.
      await many.mouse.click(...center)
      await expect(choices).toHaveCount(samePlace)
      await many.click('#minus')
      await many.waitForTimeout(900)
      await many.mouse.move(center[0] + 1, center[1])
      await expect(many.locator('#tip')).toContainText('công ty')
      await many.locator('#map button[class*="popup-close"]').click()
      await many.mouse.click(...center)
      await expect(choices).toHaveCount(samePlace)
      await choices.nth(3).click()
      await expect(many.locator('.popup')).toContainText('Chưa xác minh')
      await many.close()

      await p.context().setOffline(true)
      const toWemap = []
      p.on('request', (r) => {
        if (r.url().includes('wemap.asia')) toWemap.push(1)
      })
      await p.goto(pathToFileURL('PhuTho.html').href)
      await ready()
      await expect(p.locator('#roads')).toBeEnabled({ timeout: 35000 })
      await p.waitForTimeout(2000)
      // Không có khóa thì không có bộ chọn kiểu nền.
      await expect(p.locator('.we-style-selector-container')).toHaveCount(0)
      await shot('offline')
      await p.check('#biz')
      await p.waitForTimeout(700)
      await shot('offline-cluster')
      // Bản mở trực tiếp không có khóa, nên không có chỉ đường.
      await p.fill('.search input', 'Honda Vietnam')
      await p.press('.search input', 'Enter')
      await expect(p.locator('.popup')).toContainText('Honda Vietnam')
      await expect(p.locator('#routeFrom, #routeTo')).toHaveCount(0)
      expect(toWemap).toEqual([])
      expect(errors).toEqual([])
      console.log('PASS', channel, browser.version())
    } finally {
      await browser.close()
    }
  }
} finally {
  await server.close()
}

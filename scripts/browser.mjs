import { chromium, expect } from '@playwright/test'
import { preview } from 'vite'
import fs from 'node:fs'
import { pathToFileURL } from 'node:url'
const server = await preview({ preview: { host: '127.0.0.1', port: 4367 } })
const url = server.resolvedUrls.local[0]
const screenshots = 'docs/evidence/'
fs.mkdirSync(screenshots, { recursive: true })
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
      await p.setViewportSize({ width: 390, height: 844 })
      await p.waitForTimeout(500)
      await p.click('#home')
      await p.waitForTimeout(1000)
      await shot('mobile')
      await search('Nông Trang')
      await expect(p.locator('.popup')).toContainText('07894')
      await p.locator('#map button[class*="popup-close"]').click()
      await p.click('#home')
      await p.click('#menu')
      await expect(p.locator('aside')).toBeVisible()
      expect(await p.evaluate(() => document.documentElement.scrollWidth)).toBe(
        390,
      )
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
      await p.context().setOffline(true)
      await p.goto(pathToFileURL('PhuTho.html').href)
      await ready()
      await expect(p.locator('#roads')).toBeEnabled({ timeout: 35000 })
      await p.waitForTimeout(2000)
      await shot('offline')
      expect(errors).toEqual([])
      console.log('PASS', channel, browser.version())
    } finally {
      await browser.close()
    }
  }
} finally {
  await server.close()
}

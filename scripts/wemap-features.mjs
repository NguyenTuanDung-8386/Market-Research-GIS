// Thử các phần dùng máy chủ WeMap thật. Phải mở Chrome có cửa sổ, vì WeMap
// chặn trình duyệt chạy ẩn. Kết quả và ảnh ghi vào docs/evidence.
import { chromium, expect } from '@playwright/test'
import { preview } from 'vite'
import fs from 'node:fs'
import { baseStyles } from '../src/map/base-style.js'

const shots = 'docs/evidence/'
const server = await preview({ preview: { host: '127.0.0.1', port: 4370 } })
const browser = await chromium.launch({ channel: 'chrome', headless: false })
const result = { version: browser.version() }

async function testStyles(p) {
  result.styles = []
  for (const { id, name } of baseStyles) {
    const start = Date.now()
    if (id !== baseStyles[0].id) {
      await p.click('.we-style-selector-trigger')
      if (id === baseStyles[1].id) {
        await p.waitForTimeout(1500)
        await p.screenshot({ path: shots + 'wemap-selector.png' })
      }
      await p
        .locator('.we-style-selector-item')
        .getByText(name, { exact: true })
        .click()
    }
    await p.locator('body[data-base="' + id + '"]').waitFor({ timeout: 20000 })
    const ms = Date.now() - start
    await p.locator('body[data-idle="true"]').waitFor({ timeout: 30000 })
    result.styles.push({ id, ms })
    await p.screenshot({ path: shots + 'wemap-' + id + '.png' })
  }
}

try {
  const errors = []
  const p = await browser.newPage({ viewport: { width: 1366, height: 768 } })
  p.on('pageerror', (e) => errors.push(e.message))
  await p.goto(server.resolvedUrls.local[0], { waitUntil: 'domcontentloaded' })
  await p.locator('body[data-ready]').waitFor({ timeout: 25000 })
  await expect(p.locator('#baseStatus')).toContainText('WeMap OSM Bright')
  await testStyles(p)
  expect(errors).toEqual([])
  console.log('ĐẠT', JSON.stringify(result))
  fs.writeFileSync(
    shots + 'wemap-features.json',
    JSON.stringify(result, null, 2),
  )
} finally {
  await browser.close()
  await server.close()
}

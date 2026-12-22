import { createServer } from 'vite'
import { chromium, expect } from '@playwright/test'
import fs from 'node:fs'
const server = await createServer({ server: { host: '127.0.0.1', port: 4389 } })
await server.listen()
try {
  const browser = await chromium.launch({
    channel: 'chrome',
    args: ['--enable-unsafe-swiftshader'],
  })
  try {
    const p = await browser.newPage({ viewport: { width: 1366, height: 768 } })
    p.setDefaultTimeout(15000)
    p.on('pageerror', (e) => console.log(e.name))
    await p.goto(server.resolvedUrls.local[0], {
      waitUntil: 'domcontentloaded',
    })
    await expect(p.locator('#roads')).toBeEnabled({ timeout: 45000 })
    const rows = []
    const codes = JSON.parse(fs.readFileSync('data/official.json', 'utf8'))
    for (const [name, ids] of [
      ['companies', [0, 4, 7, 8, 10, 16, 18, 22, 25, 32]],
      ['pois', [75, 100, 175, 200, 250, 325, 350, 375, 400, 425]],
    ]) {
      const features = JSON.parse(
        fs.readFileSync('public/data/phu-tho/' + name + '.geojson', 'utf8'),
      ).features
      for (const i of ids) {
        const { properties: x, geometry: g } = features[i]
        await p.fill('.search input', x.name)
        const ward = codes[x.commune_id].split(' ').slice(1).join(' ')
        await p
          .getByRole('button', { name: x.name + ' · ' + ward, exact: true })
          .click()
        const card = p.locator('.popup')
        await expect(card).toContainText(x.id)
        await expect(card).toContainText(String(g.coordinates[0]))
        await expect(card).toContainText(String(g.coordinates[1]))
        await expect(p.locator('.eyebrow')).toContainText(x.commune_id)
        await expect(
          p.locator(name === 'companies' ? '#biz' : '#poi'),
        ).toBeChecked()
        rows.push([x.commune_id, await card.innerText()])
      }
    }
    fs.writeFileSync(
      'docs/evidence/samples.json',
      JSON.stringify(rows, null, 2),
    )
    await p.fill('.search input', 'Lâm Thao')
    await p.press('.search input', 'Enter')
    await p.click('#streetView')
    await p.waitForTimeout(2600)
    await p.screenshot({ path: 'docs/evidence/lam-thao.png' })
    console.log('Dev mode samples:', rows.length)
  } finally {
    await browser.close()
  }
} finally {
  await server.close()
}

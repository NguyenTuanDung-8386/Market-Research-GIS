import { chromium } from '@playwright/test'
import { preview } from 'vite'
import fs from 'node:fs'
const server = await preview({ preview: { host: '127.0.0.1', port: 4369 } })
try {
  const browser = await chromium.launch({
    channel: 'chrome',
    args: ['--enable-unsafe-swiftshader'],
  })
  try {
    const rows = []
    for (let i = 0; i < 5; i++) {
      const p = await browser.newPage({
        viewport: { width: 1366, height: 768 },
      })
      await p.goto(server.resolvedUrls.local[0], {
        waitUntil: 'domcontentloaded',
      })
      const ms = Number(
        await p
          .locator('body[data-drawn]')
          .getAttribute('data-drawn', { timeout: 25000 }),
      )
      rows.push({ ms, base: await p.innerText('#baseStatus') })
      await p.close()
    }
    console.log(rows)
    fs.writeFileSync(
      'docs/evidence/startup.json',
      JSON.stringify(rows, null, 2),
    )
  } finally {
    await browser.close()
  }
} finally {
  await server.close()
}

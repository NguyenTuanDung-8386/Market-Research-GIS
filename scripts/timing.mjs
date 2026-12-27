import { chromium } from '@playwright/test'
import { preview } from 'vite'
import fs from 'node:fs'
import { checkWemap } from './startup-check.mjs'
// WeMap chặn trình duyệt chạy ẩn, nên muốn đo với nền WeMap phải mở cửa sổ thật.
const headed = process.argv.includes('--headed')
const server = await preview({ preview: { host: '127.0.0.1', port: 4369 } })
try {
  const browser = await chromium.launch({
    channel: 'chrome',
    headless: !headed,
    args: headed ? [] : ['--enable-unsafe-swiftshader'],
  })
  try {
    const rows = []
    for (let i = 0; i < 5; i++) {
      // Mỗi trang có ngữ cảnh riêng nên không dùng lại bộ nhớ đệm của lượt trước.
      const p = await browser.newPage({
        viewport: { width: 1366, height: 768 },
      })
      const wemap = { ok: 0, failed: 0 }
      p.on('response', (r) => {
        if (new URL(r.url()).hostname.endsWith('wemap.asia'))
          wemap[r.ok() ? 'ok' : 'failed']++
      })
      await p.goto(server.resolvedUrls.local[0], {
        waitUntil: 'domcontentloaded',
      })
      const ms = Number(
        await p
          .locator('body[data-drawn]')
          .getAttribute('data-drawn', { timeout: 25000 }),
      )
      const row = { ms, base: await p.innerText('#baseStatus') }
      if (headed) {
        // Lúc này nền và lớp đang bật đã vẽ xong hẳn.
        await p.locator('body[data-idle="true"]').waitFor({ timeout: 30000 })
        row.idle = Math.round(await p.evaluate(() => performance.now()))
        row.wemap = wemap
        if (i === 4)
          await p.screenshot({ path: 'docs/evidence/chrome-wemap.png' })
      }
      rows.push(row)
      await p.close()
    }
    console.log(rows)
    fs.writeFileSync(
      'docs/evidence/' + (headed ? 'wemap' : 'startup') + '.json',
      JSON.stringify(
        headed ? { version: browser.version(), runs: rows } : rows,
        null,
        2,
      ),
    )
    if (headed) {
      const problems = checkWemap(rows)
      console.log(problems.length ? 'KHÔNG ĐẠT: ' + problems.join('. ') : 'ĐẠT')
      if (problems.length) process.exitCode = 1
    }
  } finally {
    await browser.close()
  }
} finally {
  await server.close()
}

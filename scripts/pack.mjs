import fs from 'node:fs'
import { gzipSync } from 'node:zlib'
const read = (f) => fs.readFileSync('dist/' + f, 'utf8')
const embedded = {}
for (const k of [
  'province',
  'communes',
  'population',
  'companies',
  'pois',
  'roads',
  'industrial',
  'context',
]) {
  embedded[k] = gzipSync(
    read(k === 'context' ? 'context.json' : 'data/phu-tho/' + k + '.geojson'),
  ).toString('base64')
}
let html = read('index.html').replace(
  /<meta\b[^>]*name="wemap-token"[^>]*>/gi,
  '',
)
const js = read(html.match(/src="\/(assets\/[^"]+.js)"/)[1])
html = html
  .replace(/<script type="module"[^>]+><\/script>/, '')
  .replace(
    /<link rel="stylesheet"[^>]*href="\/([^"]+)"[^>]*>/,
    (_, url) => '<style>' + read(url) + '</style>',
  )
const code =
  'window.localData={};for(const [k,v] of Object.entries(' +
  JSON.stringify(embedded) +
  ')){const bytes=Uint8Array.from(atob(v),c=>c.charCodeAt(0));window.localData[k]=new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"))).json()}'
fs.writeFileSync(
  'PhuTho.html',
  html.replace(
    '</body>',
    () =>
      '<script type="module">' +
      code +
      ';\n' +
      js.replace(/<\/script/gi, '<\\/script') +
      '</script></body>',
  ),
)

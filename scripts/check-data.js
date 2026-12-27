import { readFileSync, existsSync } from 'node:fs'
import { layers } from '../src/map/layers.js'
import { province } from '../src/config/province.js'
import { validate } from '../src/data/validate.js'
import { staleSources } from '../src/data/source-dates.js'

for (const layer of layers) {
  const file = 'public/data/' + province.slug + '/' + layer.id + '.geojson'
  if (!existsSync(file)) {
    console.warn(file, 'chưa có tệp')
    if (process.argv.includes('--strict')) process.exitCode = 1
    continue
  }
  try {
    const n = validate(JSON.parse(readFileSync(file, 'utf8')), layer)
    console.log(file, n)
    if (!n && process.argv.includes('--strict')) process.exitCode = 1
  } catch (error) {
    console.error(file, error.message)
    process.exitCode = 1
  }
}

const read = (file) => readFileSync('data/' + file, 'utf8')
for (const message of staleSources(read('sources.csv'), {
  osmPoints: JSON.parse(read('osm-points.json')),
  imported: JSON.parse(read('imported.json')),
})) {
  console.error(message)
  process.exitCode = 1
}

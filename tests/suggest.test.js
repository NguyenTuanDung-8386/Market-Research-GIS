import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { countCompetitors, suggest } from '../src/analysis/suggest.js'
import {
  defaultWeights,
  industries,
  minCompetitors,
  minPoints,
} from '../src/config/industries.js'
import { explain, percent } from '../src/ui/suggest-panel.js'

const fuel = industries.find((i) => i.id === 'tram-xang')
let nextId = 0
const many = (code, group, count) =>
  Array.from({ length: count }, () => ({
    id: 'n/' + ++nextId,
    name: 'Điểm thử',
    code,
    group,
    kind: ['Doanh nghiệp', 'Nhà máy'].includes(group) ? 'biz' : 'poi',
    xy: [105, 21],
  }))
const area = (code, pop) => ({ code, fullName: 'Xã ' + code, name: code, pop })
const run = (areas, points, weights = defaultWeights, industry = fuel) =>
  suggest({ areas, points, industry, weights })
const codes = (result) => result.ranked.map((r) => r.code)

// Ví dụ tính tay trong plan 07. Xã Z thiếu số dân nên không được xếp hạng,
// chỉ góp thêm trạm xăng để cả tỉnh vừa đủ ngưỡng.
const example = () => ({
  areas: [area('A', 40000), area('B', 20000), area('C', 10000), area('Z')],
  points: [
    ...many('A', 'Trạm xăng', 4),
    ...many('A', 'Chợ', 6),
    ...many('B', 'Trạm xăng', 4),
    ...many('B', 'Nhà máy', 2),
    ...many('C', 'Trường học', 1),
    ...many('Z', 'Trạm xăng', minCompetitors - 8),
  ],
})

test('AC1: ví dụ ba xã cho A 82,5; C 35,0; B 32,5', () => {
  const { areas, points } = example()
  const result = run(areas, points)
  assert.equal(result.status, 'ok')
  assert.deepEqual(
    result.ranked.map((r) => [r.code, r.score]),
    [
      ['A', 82.5],
      ['C', 35],
      ['B', 32.5],
    ],
  )
})

test('AC2: từng thành phần và số liệu gốc đúng với ví dụ', () => {
  const { areas, points } = example()
  const byCode = Object.fromEntries(
    run(areas, points).ranked.map((r) => [r.code, r]),
  )
  assert.deepEqual(byCode.A.parts, {
    population: 100,
    competition: 50,
    support: 100,
  })
  assert.deepEqual(byCode.B.parts, {
    population: 50,
    competition: 0,
    support: 50,
  })
  assert.deepEqual(byCode.C.parts, {
    population: 0,
    competition: 100,
    support: 0,
  })
  assert.deepEqual(byCode.B.facts, {
    population: 20000,
    populationAbove: 50,
    competitors: 4,
    competitorsPer10k: 2,
    support: 2,
    points: 6,
  })
})

test('AC3: trọng số 100/0/0 xếp đúng theo số dân', () => {
  const { areas, points } = example()
  const result = run(areas, points, {
    population: 100,
    competition: 0,
    support: 0,
  })
  assert.deepEqual(codes(result), ['A', 'B', 'C'])
})

test('AC3: trọng số được quy về tổng 100%', () => {
  const { areas, points } = example()
  const result = run(areas, points, {
    population: 80,
    competition: 70,
    support: 50,
  })
  assert.deepEqual(result.weights, {
    population: 40,
    competition: 35,
    support: 25,
  })
  assert.equal(result.ranked[0].score, 82.5)
  const equal = run(areas, points, {
    population: 10,
    competition: 10,
    support: 10,
  }).weights
  assert.ok(Math.abs(equal.population - 100 / 3) < 1e-9)
})

test('AC4: gọi lại và đảo thứ tự đầu vào vẫn cùng kết quả', () => {
  const { areas, points } = example()
  const first = run(areas, points)
  for (let i = 0; i < 10; i++) assert.deepEqual(run(areas, points), first)
  assert.deepEqual(run([...areas].reverse(), [...points].reverse()), first)
})

test('Không làm thay đổi đầu vào', () => {
  const { areas, points } = example()
  const weights = { ...defaultWeights }
  const before = structuredClone({ areas, points, fuel, weights })
  run(areas, points, weights)
  assert.deepEqual({ areas, points, fuel, weights }, before)
})

test('EC1: xã không có điểm nằm trong missing, không được xếp hạng', () => {
  const { areas, points } = example()
  const result = run([...areas, area('D', 90000)], points)
  assert.ok(!codes(result).includes('D'))
  assert.deepEqual(
    result.missing.find((m) => m.code === 'D'),
    { code: 'D', reason: 'thieu_diem' },
  )
  // Xã bị loại không được làm lệch thứ hạng của các xã còn lại.
  assert.equal(result.ranked[0].score, 82.5)
})

test('EC2: dưới ngưỡng điểm đối thủ thì không xếp hạng', () => {
  const areas = [area('A', 40000), area('B', 20000)]
  const below = many('A', 'Trạm xăng', minCompetitors - 1)
  const result = run(areas, below)
  assert.equal(result.status, 'it_du_lieu')
  assert.deepEqual(result.ranked, [])
  assert.equal(countCompetitors(areas, below, fuel), minCompetitors - 1)
  const enough = [...below, ...many('B', 'Trạm xăng', 1)]
  assert.equal(run(areas, enough).status, 'ok')
})

test('EC2: điểm nằm ngoài các xã của tỉnh không được tính vào ngưỡng', () => {
  const areas = [area('A', 40000)]
  const points = [
    ...many('A', 'Trạm xăng', minCompetitors - 1),
    ...many('X', 'Trạm xăng', 5),
  ]
  assert.equal(run(areas, points).status, 'it_du_lieu')
})

test('EC3: số dân thiếu hoặc bằng 0 vào missing với lý do riêng', () => {
  const areas = [area('A', 40000), area('B'), area('C', 0), area('D', null)]
  const points = [
    ...many('A', 'Trạm xăng', minCompetitors),
    ...many('B', 'Chợ', 1),
    ...many('C', 'Chợ', 1),
  ]
  const result = run(areas, points)
  assert.deepEqual(codes(result), ['A'])
  assert.deepEqual(result.missing, [
    { code: 'B', reason: 'thieu_dan_so' },
    { code: 'C', reason: 'thieu_dan_so' },
    { code: 'D', reason: 'thieu_dan_so' },
  ])
})

test('EC4: bằng điểm thì xã đông dân hơn đứng trước, rồi tới mã xã', () => {
  const weights = { population: 0, competition: 0, support: 100 }
  const areas = [
    area('03', 10000),
    area('02', 10000),
    area('01', 5000),
    area('04', 20000),
  ]
  const points = areas.flatMap((a) => many(a.code, 'Trạm xăng', 5))
  const result = run(areas, points, weights)
  assert.equal(new Set(result.ranked.map((r) => r.score)).size, 1)
  assert.deepEqual(codes(result), ['04', '02', '03', '01'])
})

test('Giá trị bằng nhau nhận cùng thứ hạng ở giữa', () => {
  const areas = [area('A', 10000), area('B', 10000), area('C', 30000)]
  const points = areas.flatMap((a) => many(a.code, 'Trạm xăng', 10))
  const parts = Object.fromEntries(
    run(areas, points).ranked.map((r) => [r.code, r.parts.population]),
  )
  assert.deepEqual(parts, { A: 25, B: 25, C: 100 })
})

test('Chỉ có một xã thì mỗi thành phần là 50', () => {
  const result = run([area('A', 9000)], many('A', 'Trạm xăng', minCompetitors))
  assert.deepEqual(result.ranked[0].parts, {
    population: 50,
    competition: 50,
    support: 50,
  })
  assert.equal(result.ranked[0].score, 50)
})

test('EC5: ba trọng số bằng 0 thì yêu cầu chọn tiêu chí', () => {
  const { areas, points } = example()
  const zero = { population: 0, competition: 0, support: 0 }
  const result = run(areas, points, zero)
  assert.equal(result.status, 'chua_chon_tieu_chi')
  assert.deepEqual(result.ranked, [])
  assert.deepEqual(result.weights, zero)
})

test('Trọng số âm hoặc không phải số được coi là 0', () => {
  const { areas, points } = example()
  assert.deepEqual(
    run(areas, points, { population: 50, competition: -5, support: NaN })
      .weights,
    { population: 100, competition: 0, support: 0 },
  )
})

test('Nhãn dữ liệu ít theo ngưỡng điểm ghi nhận của xã', () => {
  const areas = [area('A', 40000), area('B', 20000), area('C', 10000)]
  const points = [
    ...many('A', 'Trạm xăng', minCompetitors),
    ...many('B', 'Nhà thuốc', minPoints),
    ...many('C', 'Nhà thuốc', minPoints - 1),
  ]
  const low = Object.fromEntries(
    run(areas, points).ranked.map((r) => [r.code, r.lowData]),
  )
  assert.deepEqual(low, { A: false, B: false, C: true })
})

test('Cấu hình ngành hợp lệ', () => {
  const known = [
    ['Trường học', 'Trạm xăng', 'Du lịch', 'Bệnh viện', 'Cao đẳng'],
    ['Bán lẻ', 'Chợ', 'Đại học', 'Phòng khám', 'Nhà thuốc', 'Ngân hàng'],
    ['Doanh nghiệp', 'Nhà máy'],
    ['Ăn uống', 'Lưu trú', 'Mầm non', 'Bưu điện'],
  ].flat()
  assert.equal(new Set(industries.map((i) => i.id)).size, industries.length)
  assert.deepEqual(
    industries.map((i) => i.name),
    ['Trạm xăng', 'Cửa hàng bán lẻ', 'Quán ăn và cà phê', 'Nhà thuốc'],
  )
  for (const { name, competitors, support } of industries) {
    assert.ok(competitors.length && support.length, name)
    for (const group of [...competitors, ...support])
      assert.ok(known.includes(group), name + ': ' + group)
    assert.ok(!support.some((g) => competitors.includes(g)), name)
  }
  assert.deepEqual(defaultWeights, {
    population: 40,
    competition: 35,
    support: 25,
  })
  assert.equal(minCompetitors, 20)
  assert.equal(minPoints, 5)
})

test('Lý do bằng lời khớp với số liệu', () => {
  const facts = {
    population: 40000,
    populationAbove: 80,
    competitors: 5,
    competitorsPer10k: 1.25,
    support: 6,
    points: 11,
  }
  assert.equal(
    explain(facts, 98),
    'Đông dân hơn 80% số xã được xếp hạng, 1,3 đối thủ trên 10.000 dân, 6 tiện ích hỗ trợ.',
  )
  // 0 đối thủ có thể do thiếu dữ liệu, nên không ghi là "0,0 đối thủ".
  assert.equal(
    explain(
      {
        ...facts,
        populationAbove: 100,
        competitors: 0,
        competitorsPer10k: 0,
        support: 0,
      },
      98,
    ),
    'Đông dân hơn mọi xã khác được xếp hạng, chưa ghi nhận đối thủ, chưa ghi nhận tiện ích hỗ trợ.',
  )
  assert.match(explain({ ...facts, populationAbove: 0 }, 98), /^Ít dân nhất/)
  assert.match(explain({ ...facts, populationAbove: 0 }, 1), /^Xã duy nhất/)
  assert.equal(percent(100 / 3), '33,3%')
  assert.equal(percent(40), '40%')
})

test('Dữ liệu thật: ngành trạm xăng xếp hạng được và không có NaN', () => {
  const read = (id) =>
    JSON.parse(
      readFileSync(
        new URL('../public/data/phu-tho/' + id + '.geojson', import.meta.url),
        'utf8',
      ),
    ).features
  const pop = new Map(
    read('population').map((f) => [
      f.properties.commune_id,
      f.properties.population,
    ]),
  )
  const areas = read('communes').map(({ properties: p }) => ({
    code: p.commune_id,
    fullName: p.name,
    pop: pop.get(p.commune_id),
  }))
  const points = [
    ['pois', 'poi'],
    ['companies', 'biz'],
  ].flatMap(([id, kind]) =>
    read(id).map(({ properties: p, geometry }) => ({
      id: p.id,
      name: p.name,
      code: p.commune_id,
      group: p.category,
      kind,
      xy: geometry.coordinates,
    })),
  )
  const result = run(areas, points)
  assert.equal(result.status, 'ok')
  assert.equal(result.ranked.length + result.missing.length, areas.length)
  assert.ok(result.ranked.length >= 10)
  for (const r of result.ranked)
    for (const value of [
      r.score,
      ...Object.values(r.parts),
      r.facts.populationAbove,
    ])
      assert.ok(value >= 0 && value <= 100, r.code + ': ' + value)
  const scores = result.ranked.map((r) => r.score)
  assert.deepEqual(
    scores,
    [...scores].sort((a, b) => b - a),
  )
})

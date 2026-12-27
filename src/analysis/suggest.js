import {
  defaultWeights,
  minCompetitors,
  minPoints,
} from '../config/industries.js'

const criteria = ['population', 'competition', 'support']

// Đếm số điểm, số đối thủ và số tiện ích hỗ trợ của từng xã.
function countByArea(areas, points, { competitors, support }) {
  const counts = new Map(
    areas.map((a) => [a.code, { points: 0, competitors: 0, support: 0 }]),
  )
  for (const { code, group } of points) {
    const count = counts.get(code)
    if (!count) continue
    count.points++
    if (competitors.includes(group)) count.competitors++
    if (support.includes(group)) count.support++
  }
  return counts
}

const sumCompetitors = (counts) =>
  [...counts.values()].reduce((sum, c) => sum + c.competitors, 0)

// Tổng điểm đối thủ toàn tỉnh, để giao diện nói rõ còn thiếu bao nhiêu.
export function countCompetitors(areas, points, industry) {
  return sumCompetitors(countByArea(areas, points, industry))
}

// Tỷ lệ phần trăm số xã khác có giá trị nhỏ hơn. `tie` là phần tính cho mỗi xã
// bằng giá trị: 0,5 khi tính điểm, 0 khi cần câu "hơn x% số xã" đúng nghĩa đen.
function rank(value, values, tie = 0.5) {
  if (values.length === 1) return 50
  let smaller = 0
  let equal = -1 // không tính chính xã đang xét
  for (const other of values) {
    if (other < value) smaller++
    else if (other === value) equal++
  }
  return (100 * (smaller + tie * equal)) / (values.length - 1)
}

function normalize(weights) {
  const raw = criteria.map((key) =>
    Number.isFinite(weights[key]) ? Math.max(0, weights[key]) : 0,
  )
  const total = raw.reduce((sum, w) => sum + w, 0)
  return Object.fromEntries(
    criteria.map((key, i) => [key, total ? (100 * raw[i]) / total : 0]),
  )
}

const compareCode = (a, b) => (a.code < b.code ? -1 : a.code > b.code ? 1 : 0)

// Xếp hạng các xã nên khảo sát cho một ngành. Hàm thuần, không đụng bản đồ.
export function suggest({ areas, points, industry, weights = defaultWeights }) {
  const counts = countByArea(areas, points, industry)
  const used = normalize(weights)
  const missing = []
  const rows = []
  for (const { code, pop } of areas) {
    const count = counts.get(code)
    // Xã không có điểm nào là thiếu dữ liệu, không phải là "không có đối thủ".
    if (!(pop > 0)) missing.push({ code, reason: 'thieu_dan_so' })
    else if (!count.points) missing.push({ code, reason: 'thieu_diem' })
    else
      rows.push({
        code,
        population: pop,
        ...count,
        competitorsPer10k: (count.competitors * 10000) / pop,
      })
  }
  missing.sort(compareCode)

  const stop = (status) => ({ status, ranked: [], missing, weights: used })
  if (sumCompetitors(counts) < minCompetitors) return stop('it_du_lieu')
  if (criteria.every((key) => !used[key])) return stop('chua_chon_tieu_chi')

  const populations = rows.map((r) => r.population)
  const rates = rows.map((r) => r.competitorsPer10k)
  const supports = rows.map((r) => r.support)
  const ranked = rows.map(({ code, ...facts }) => {
    const parts = {
      population: rank(facts.population, populations),
      competition: 100 - rank(facts.competitorsPer10k, rates),
      support: rank(facts.support, supports),
    }
    const score = criteria.reduce((sum, k) => sum + used[k] * parts[k], 0) / 100
    return {
      code,
      // Làm tròn để sai số số thực không quyết định thứ hạng.
      score: Math.round(score * 1e6) / 1e6,
      parts,
      facts: {
        ...facts,
        populationAbove: rank(facts.population, populations, 0),
      },
      lowData: facts.points < minPoints,
    }
  })
  ranked.sort(
    (a, b) =>
      b.score - a.score ||
      b.facts.population - a.facts.population ||
      compareCode(a, b),
  )
  return { status: 'ok', ranked, missing, weights: used }
}

// Hàm thuần để đếm và lọc điểm. Không đụng DOM hay bản đồ.
const byCategory = (p) => p.group
const inScope = (p, kind, code) => p.kind === kind && (!code || p.code === code)

// code rỗng nghĩa là toàn tỉnh. Số đếm không phụ thuộc nhóm đang ẩn.
export function countByGroup(points, { kind, code, by = byCategory }) {
  const counts = new Map()
  for (const p of points) {
    if (!inScope(p, kind, code)) continue
    const group = by(p)
    counts.set(group, (counts.get(group) || 0) + 1)
  }
  return [...counts]
    .map(([group, count]) => ({ group, count }))
    .sort((a, b) => b.count - a.count || a.group.localeCompare(b.group, 'vi'))
}

// Dùng danh sách nhóm bị ẩn, nên nhóm mới trong dữ liệu tự được hiện.
export function visiblePoints(
  points,
  { kind, code, hidden = new Set(), by = byCategory },
) {
  return points.filter((p) => inScope(p, kind, code) && !hidden.has(by(p)))
}

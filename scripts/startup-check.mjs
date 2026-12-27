// Chấm kết quả đo mở trang với nền WeMap theo MAP-F01-AC1 và NFR01.
// Trả về danh sách lỗi, danh sách rỗng nghĩa là đạt.
export function checkWemap(rows) {
  if (rows.length !== 5) return ['Cần đủ 5 lượt đo, hiện có ' + rows.length]
  const problems = []
  const local = rows.filter((r) => !r.base.includes('WeMap OSM Bright')).length
  if (local) problems.push(local + '/5 lượt không dùng nền WeMap')
  const fast = rows.filter((r) => r.ms < 8000).length
  if (fast < 4) problems.push('Chỉ có ' + fast + '/5 lượt dưới 8 giây')
  return problems
}

// Danh sách lỗi khi dữ liệu mới hơn ngày ghi trong data/sources.csv.
// Các cột trước notes không được chứa dấu phẩy.
export function staleSources(csv, { osmPoints, imported }) {
  const [head, ...rows] = csv
    .replace(/^\uFEFF/, '')
    .trim()
    .split(/\r?\n/)
    .map((line) => line.split(','))
  const at = head.indexOf('retrieved_at')
  const listed = Object.fromEntries(rows.map((r) => [r[0], r[at]]))
  const newest = {
    'osm-points': osmPoints.points.length ? osmPoints.retrieved_at : '',
    imported:
      imported
        .map((p) => p.retrieved_at)
        .sort()
        .at(-1) ?? '',
  }
  return Object.entries(newest)
    .filter(([layer, date]) => date && !(listed[layer] >= date))
    .map(
      ([layer, date]) =>
        `data/sources.csv: dòng ${layer} ghi ${listed[layer] ?? 'chưa có'}, dữ liệu lấy ngày ${date}`,
    )
}

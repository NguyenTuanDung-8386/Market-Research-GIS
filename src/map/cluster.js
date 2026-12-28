const LIST_LIMIT = 100
const PIXEL_RATIO = 2

// Chữ và cỡ ảnh (px trên màn hình) của một cụm, to dần theo số chữ số
export const badge = (count) => ({
  text: count.toLocaleString('vi-VN'),
  size: 18 + 6 * String(count).length,
})

// Vẽ bằng canvas vì nền cục bộ không có glyphs để dùng text-field
function drawBadge(count, color) {
  const { text, size } = badge(count)
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size * PIXEL_RATIO
  const ctx = canvas.getContext('2d')
  ctx.scale(PIXEL_RATIO, PIXEL_RATIO)
  ctx.beginPath()
  ctx.roundRect(1, 1, size - 2, size - 2, 6)
  ctx.fillStyle = color
  ctx.fill()
  ctx.lineWidth = 2
  ctx.strokeStyle = 'white'
  ctx.stroke()
  ctx.fillStyle = 'white'
  ctx.font = 'bold 13px system-ui, "Segoe UI", Arial, sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(text, size / 2, size / 2 + 0.5)
  return ctx.getImageData(0, 0, canvas.width, canvas.height)
}

const imagePrefix = (kind) => kind + '-cluster-'

// Vẽ ảnh số khi bản đồ cần tới. Chỉ gọi một lần, vẫn đúng sau khi đổi kiểu nền.
export function drawClusterImages(map, { kind, color }) {
  const prefix = imagePrefix(kind)
  map.on('styleimagemissing', (e) => {
    if (!e.id.startsWith(prefix) || map.hasImage(e.id)) return
    const count = Number(e.id.slice(prefix.length))
    map.addImage(e.id, drawBadge(count, color), { pixelRatio: PIXEL_RATIO })
  })
}

export function addClusterLayer(map, { kind }) {
  map.addLayer({
    id: kind + '-cluster',
    source: kind,
    type: 'symbol',
    filter: ['has', 'point_count'],
    layout: {
      'icon-image': [
        'concat',
        imagePrefix(kind),
        ['to-string', ['get', 'point_count']],
      ],
      'icon-allow-overlap': true,
      'icon-ignore-placement': true,
      'icon-padding': 0,
    },
  })
}

export function isSamePlace(leaves) {
  const [x, y] = leaves[0].geometry.coordinates
  return leaves.every(
    ({ geometry: { coordinates: c } }) => c[0] === x && c[1] === y,
  )
}

// Ở mức clusterMaxZoom + 1 mọi cụm đều rã, nên phóng to chỉ vô ích
// khi các điểm chung đúng một vị trí
export const clusterAction = (
  expansionZoom,
  clusterMaxZoom,
  samePlace = true,
) => (expansionZoom > clusterMaxZoom && samePlace ? 'list' : 'zoom')

export function openCluster(map, feature, { onZoom, onList }) {
  const { cluster_id: id, point_count: total } = feature.properties
  const source = map.getSource(feature.source)
  if (!source) return
  // Khi không khai báo, thư viện tự lấy mức lớn nhất của nguồn trừ 1
  const { clusterMaxZoom = source.maxzoom - 1 } = source.serialize()

  // Cụm cũ không còn khi nguồn vừa đổi dữ liệu, lúc đó API trả lỗi
  source.getClusterExpansionZoom(id, (error, zoom) => {
    if (error) return
    const goZoom = () => onZoom(feature.geometry.coordinates, zoom)
    if (clusterAction(zoom, clusterMaxZoom) === 'zoom') return goZoom()

    // Đọc từng trang tới khi gặp điểm khác vị trí hoặc hết cụm
    const read = (offset, first) =>
      source.getClusterLeaves(id, LIST_LIMIT, offset, (error, leaves) => {
        if (error || !leaves?.length) return
        const list = first || leaves
        const same = isSamePlace([list[0], ...leaves])
        if (clusterAction(zoom, clusterMaxZoom, same) === 'zoom')
          return goZoom()
        const next = offset + leaves.length
        if (next < total) return read(next, list)
        onList(
          list.map((leaf) => leaf.properties.i),
          total,
          list[0].geometry.coordinates,
        )
      })
    read(0)
  })
}

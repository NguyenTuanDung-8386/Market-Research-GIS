// Biểu tượng vẽ ở cỡ lớn nhất (z14), các mức nhỏ hơn thu lại bằng icon-size
const RADIUS = 7
const STROKE = 1.4
const PIXEL_RATIO = 2
const FULL = RADIUS + STROKE

// i là vị trí trong mảng points gốc, để hàm bấm và rê chuột tra lại được.
// group để biểu thức tô màu đọc.
export function pointCollection(points) {
  return {
    type: 'FeatureCollection',
    features: points.map((p) => ({
      type: 'Feature',
      geometry: { type: 'Point', coordinates: p.xy },
      properties: { i: p.i, code: p.code, group: p.group },
    })),
  }
}

function drawSquare(color) {
  const size = Math.ceil(FULL * 2) * PIXEL_RATIO
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')
  ctx.translate(size / 2, size / 2)
  ctx.scale(PIXEL_RATIO, PIXEL_RATIO)
  const fill = (radius, style) => {
    ctx.fillStyle = style
    ctx.fillRect(-radius, -radius, radius * 2, radius * 2)
  }
  fill(FULL, 'white')
  fill(RADIUS, color)
  return ctx.getImageData(0, 0, size, size)
}

// Hình tròn dùng lớp có sẵn vì nhanh hơn nhiều so với vẽ bằng ảnh.
function circleStyle(color) {
  return {
    type: 'circle',
    paint: {
      'circle-radius': ['interpolate', ['linear'], ['zoom'], 7, 3, 14, RADIUS],
      'circle-color': color,
      'circle-stroke-color': 'white',
      'circle-stroke-width': STROKE,
    },
  }
}

function squareStyle(map, kind, color) {
  const image = kind + '-icon'
  if (!map.hasImage(image))
    map.addImage(image, drawSquare(color), { pixelRatio: PIXEL_RATIO })
  return {
    type: 'symbol',
    layout: {
      'icon-image': image,
      // Bán kính kể cả viền: 3 ở z7 lên 7 ở z14, cộng viền 1.4
      'icon-size': [
        'interpolate',
        ['linear'],
        ['zoom'],
        7,
        (3 + STROKE) / FULL,
        14,
        1,
      ],
      // Thiếu hai dòng này thì các điểm chồng nhau sẽ bị ẩn bớt
      'icon-allow-overlap': true,
      'icon-ignore-placement': true,
      // Vùng bấm vừa khít biểu tượng
      'icon-padding': 0,
    },
  }
}

// points là các điểm cần hiện của riêng loại này, đã lọc sẵn
export function addPointLayer(
  map,
  { kind, shape, color, points = [], cluster },
) {
  if (!map.getSource(kind))
    map.addSource(kind, {
      type: 'geojson',
      data: pointCollection(points),
      ...(cluster && { ...cluster, cluster: true }),
    })
  map.addLayer({
    id: kind,
    source: kind,
    ...(shape === 'square'
      ? squareStyle(map, kind, color)
      : circleStyle(color)),
    ...(cluster && { filter: ['!', ['has', 'point_count']] }),
  })
}

export function setPoints(map, kind, points) {
  map.getSource(kind)?.setData(pointCollection(points))
}

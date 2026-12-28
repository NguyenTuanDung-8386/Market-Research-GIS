const WAIT = 20000
const SOURCE = 'wemap-routing'
const CASING = 'route-casing'
export const ROUTE_LAYERS = ['wemap-route-line', 'wemap-route-line-alt']

// Khoảng 10 mét ở vĩ độ của Phú Thọ
export const samePoint = (a, b) =>
  Boolean(a && b) &&
  Math.abs(a[0] - b[0]) < 0.0001 &&
  Math.abs(a[1] - b[1]) < 0.0001

// Bọc phần gọi máy chủ chỉ đường. Bỏ câu trả lời của lần gọi cũ, dừng khi chờ
// quá lâu, và từ chối khi thiếu khóa vì SDK sẽ tự dùng một khóa chung.
export function guardProvider(provider, wait = WAIT) {
  let last = 0
  return {
    cancel: () => last++,
    async getRoute(points, options) {
      if (!options?.apiKey) throw Error('Thiếu khóa WeMap')
      const id = ++last
      let timer
      try {
        const routes = await Promise.race([
          provider.getRoute(points, options),
          new Promise((_, reject) => {
            timer = setTimeout(
              () => reject(Error('Máy chủ trả lời quá lâu')),
              wait,
            )
          }),
        ])
        return id === last ? routes : []
      } catch (error) {
        // Plugin bỏ qua danh sách rỗng, nên lần gọi cũ không gây ra thông báo.
        if (id !== last) return []
        throw error
      } finally {
        clearTimeout(timer)
      }
    },
  }
}

// Gợi ý khi gõ trong khung chỉ đường. find tìm trong dữ liệu của nhóm.
export function placeSearch({ find, remote, bbox: [w, s, e, n] }) {
  const inside = ({ center: [x, y] }) => x >= w && x <= e && y >= s && y <= n
  return {
    async search(text, options, signal) {
      const found = await remote
        .search(
          text,
          { ...options, viewbox: [w, n, e, s].join(), bounded: 1 },
          signal,
        )
        .catch(() => [])
      return [...find(text), ...found.filter(inside)]
    },
    reverse: (...args) => remote.reverse(...args),
  }
}

// Khung chỉ đường. Chỉ tạo plugin khi người dùng cần tới lần đầu.
export function createDirections(
  map,
  gl,
  { find, bbox, belowLayer, say, onOpen, onCreate },
) {
  let routing
  let from = null
  let to = null
  let shown = null // Thứ tự của tuyến đang chọn, null khi chưa có tuyến
  const provider = guardProvider(gl.weRoutingProvider({ version: 2 }))

  // Plugin vẽ tuyến lên trên cùng, làm che mất các điểm. Màu của plugin cũng
  // chìm vào nền dân số, nên đổi màu và thêm viền trắng.
  function styleRoute() {
    const [line, alternative] = ROUTE_LAYERS
    if (!map.getLayer(CASING))
      map.addLayer({
        id: CASING,
        type: 'line',
        source: SOURCE,
        layout: { 'line-join': 'round', 'line-cap': 'round' },
        paint: { 'line-color': 'white', 'line-width': 10 },
      })
    map.setPaintProperty(line, 'line-color', '#0b57d0')
    map.setPaintProperty(line, 'line-opacity', 1)
    for (const id of [CASING, alternative, line]) map.moveLayer(id, belowLayer)
  }
  // Plugin chừa sẵn 510px bên trái, không vừa màn hình điện thoại.
  function fit({ geometry: { coordinates } }) {
    const box = coordinates.reduce(
      (b, c) => b.extend(c),
      new gl.LngLatBounds(coordinates[0], coordinates[0]),
    )
    const { clientWidth, clientHeight } = map.getContainer()
    map.fitBounds(box, {
      padding:
        clientWidth < 780
          ? { top: 75, right: 60, bottom: clientHeight * 0.5, left: 25 }
          : { top: 80, right: 110, bottom: 60, left: 420 },
      maxZoom: 16,
      duration: 600,
    })
  }
  function clearRoute() {
    shown = null
    map.getSource(SOURCE)?.setData({ type: 'FeatureCollection', features: [] })
    const list = map.getContainer().querySelector('.wemap-route-alternate')
    if (list) list.style.display = 'none'
  }
  function create() {
    routing = new gl.WeRouting({
      provider,
      geoCodingProvider: placeSearch({
        find,
        bbox,
        remote: gl.weGeoCoderProvider({ version: 2 }),
      }),
      profile: 'driving',
      alternatives: true,
      language: 'vi',
    })
    routing.on('route:ready', (e) => {
      from = e.from.coordinates
      to = e.to.coordinates
      say('Đang tìm đường…', 0)
    })
    routing.on('route', ({ route, routes }) => {
      shown = routes.indexOf(route)
      say('')
      styleRoute()
      fit(route)
    })
    routing.on('error', () => {
      clearRoute()
      say('Không tìm được đường. Kiểm tra mạng rồi thử lại.')
    })
    routing.on('hide', () => {
      if (from && to && shown === null) say('')
      provider.cancel()
      from = to = shown = null
    })
    map.addControl(routing, 'top-left')
    const root = map.getContainer().querySelector('.we-routing-wrapper')
    root.setAttribute('aria-label', 'Chỉ đường')
    root.querySelector('.we-routing-close').setAttribute('aria-label', 'Đóng')
    // Các phương tiện khác bị ẩn trong routing.css, nên nút này chỉ là nhãn.
    root.querySelector('.vehicle-btn-driving').append('Đường cho ô tô')
    onCreate?.()
  }
  function open() {
    if (!routing) create()
    routing.show()
    map
      .getContainer()
      .querySelector('.we-routing-wrapper')
      .classList.remove('collapsed')
    onOpen?.()
  }

  return {
    get origin() {
      return from
    },
    setOrigin(xy, name) {
      if (samePoint(xy, to))
        return say('Điểm đi trùng điểm đến. Chọn điểm khác.')
      open()
      from = xy
      routing.setOrigin(xy, name)
      if (!to) say('Đã chọn điểm đi. Bấm một điểm khác để chọn điểm đến.')
    },
    setDestination(xy, name) {
      if (samePoint(xy, from))
        return say('Điểm đến trùng điểm đi. Chọn điểm khác.')
      open()
      to = xy
      routing.setDestination(xy, name)
      if (!from) say('Đã chọn điểm đến. Chọn điểm đi trong khung bên trái.')
    },
    // Gọi sau khi đổi kiểu nền, vì lúc đó tuyến cũ đã bị xóa.
    redraw() {
      if (shown === null) return
      const camera = { center: map.getCenter(), zoom: map.getZoom() }
      routing.selectRoute(shown)
      map.jumpTo(camera)
    },
    close: () => routing?.hide(),
  }
}

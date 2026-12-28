// Các kiểu nền lấy từ máy chủ WeMap. Kiểu đầu là kiểu mặc định khi mở trang.
const STYLES = 'https://apis.wemap.asia/v2/styles/'
export const baseStyles = [
  { id: 'osm-bright', name: 'OSM Bright' },
  { id: 'osm-liberty', name: 'OSM Liberty' },
  { id: 'tomtom', name: 'TomTom' },
  { id: 'tomtom-night', name: 'TomTom Dark' },
].map((s) => ({
  ...s,
  url: STYLES + s.id + '/style.json',
  // Một ô bản đồ thật để xem trước
  thumb: STYLES + s.id + '/12/3252/1802.png',
}))
export const styleName = (id) => baseStyles.find((s) => s.id === id)?.name || id

// Theo dõi một lần đổi nền. Kiểu mới hỏng thì gọi select để quay về kiểu trước,
// kiểu trước cũng hỏng thì gọi onLost. Không đụng tới bản đồ hay DOM.
export function createStyleSwitch({
  current = baseStyles[0].id,
  wait = 8000,
  select,
  onStart,
  onLoaded,
  onFail,
  onLost,
}) {
  let pending = null
  let timer
  const settle = () => {
    clearTimeout(timer)
    const id = pending
    pending = null
    return id
  }
  function fail() {
    const id = settle()
    if (!id) return
    if (id === current) return onLost?.()
    onFail?.(id, current)
    select(current)
  }
  return {
    get current() {
      return current
    },
    get pending() {
      return pending !== null
    },
    start(id) {
      clearTimeout(timer)
      pending = id
      timer = setTimeout(fail, wait)
      onStart?.(id)
    },
    loaded() {
      const id = settle()
      if (!id) return
      current = id
      onLoaded?.(id)
    },
    fail,
  }
}

// Plugin chỉ nhận chuột, nên thêm vai trò nút và phím cho từng ô.
function makeAccessible(root) {
  const trigger = root.querySelector('.we-style-selector-trigger')
  trigger.title = 'Đổi kiểu bản đồ nền'
  trigger.setAttribute('aria-label', trigger.title)
  root.querySelector('.we-style-selector-close').title = 'Đóng'
  for (const item of root.querySelectorAll('.we-style-selector-item')) {
    item.tabIndex = 0
    item.setAttribute('role', 'button')
    item.setAttribute('aria-pressed', item.classList.contains('active'))
    item.onkeydown = (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return
      e.preventDefault()
      item.click()
      trigger.focus()
    }
  }
}

// Gắn bộ chọn kiểu nền của WeMap vào bản đồ và trả về trạng thái đổi nền.
export function addStyleSelector(map, gl, callbacks) {
  // Mặc định setStyle so sánh hai kiểu rồi vá phần khác nhau, lúc được lúc không.
  // Luôn dựng lại từ đầu thì lần nào cũng có style.load để thêm lại lớp của app.
  const setStyle = map.setStyle
  map.setStyle = (style, options) =>
    setStyle.call(map, style, { ...options, diff: false })

  const selector = new gl.WeStyleSelector({
    selectedId: baseStyles[0].id,
    styleList: baseStyles,
  })
  const state = createStyleSwitch({
    ...callbacks,
    select: (id) => selector.selectStyle(id),
    onLost() {
      map.removeControl(selector)
      callbacks.onLost?.()
    },
  })
  map.addControl(selector, 'top-right')
  const root = map.getContainer().querySelector('.we-style-selector-container')
  makeAccessible(root)
  selector.on('select', ({ styleId }) => {
    makeAccessible(root)
    state.start(styleId)
  })
  return state
}

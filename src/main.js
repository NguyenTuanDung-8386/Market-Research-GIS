import gl from 'wemap-gl-js'
import 'wemap-gl-js/dist/wemap-gl.css'
import './style.css'
import './ui/category-filter.css'
import './ui/suggest-panel.css'
import './ui/base-style.css'
import './ui/routing.css'
import {
  createIcons,
  Menu,
  MapPin,
  Info,
  Download,
  Scan,
  Layers,
  MousePointerClick,
  Search,
  Plus,
  Minus,
  House,
  LocateFixed,
  Maximize,
  ChartNoAxesColumn,
  ChevronDown,
  Users,
  Map,
  Building2,
  Route,
  LandPlot,
  Shapes,
  MapPinned,
  UsersRound,
  Factory,
} from 'lucide'
const icons = {
  Menu,
  MapPin,
  Info,
  Download,
  Scan,
  Layers,
  MousePointerClick,
  Search,
  Plus,
  Minus,
  House,
  LocateFixed,
  Maximize,
  ChartNoAxesColumn,
  ChevronDown,
  Users,
  Map,
  Building2,
  Route,
  LandPlot,
  Shapes,
  MapPinned,
  UsersRound,
  Factory,
}
const $ = (s) => document.querySelector(s),
  fmt = (n) => (n == null ? '—' : n.toLocaleString('vi-VN'))
const esc = (s) =>
  String(s)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
const icon = (s) => '<i data-lucide="' + s + '"></i>'
import { layers } from './map/layers.js'
import { provinceTotal, readLayer, status, rate } from './data/load.js'
import { familiesOf, familyOf, poiColor } from './config/poi-groups.js'
import { province } from './config/province.js'
import {
  companyDetails,
  industryOf,
  precisionLabel,
  statusLabel,
} from './data/company.js'
import { countByGroup, visiblePoints } from './data/filter.js'
import { industrialLayer, parkDetails, parksIn } from './data/industrial.js'
import { sourceLink } from './data/source.js'
import { addStyleSelector, baseStyles, styleName } from './map/base-style.js'
import {
  addClusterLayer,
  drawClusterImages,
  openCluster,
} from './map/cluster.js'
import { accuracyText, communeAt, locate } from './map/my-location.js'
import { addPointLayer, setPoints } from './map/points.js'
import { ROUTE_LAYERS, createDirections } from './map/routing.js'
import { createCategoryFilter } from './ui/category-filter.js'
import { createSuggestPanel } from './ui/suggest-panel.js'
$('#retry').onclick = () => location.reload()
const enabled = (id) => $('#' + id).checked
const kinds = ['poi', 'biz']
const BIZ_COLOR = '#6650ce'
// Dòng thông báo trên bản đồ. seconds = 0 thì giữ tới khi có thông báo khác.
let messageTimer
function say(text, seconds = 6) {
  clearTimeout(messageTimer)
  $('#message').textContent = text
  if (text && seconds)
    messageTimer = setTimeout(
      () => ($('#message').textContent = ''),
      seconds * 1000,
    )
}
let selected = null,
  metric = 'pop',
  ready = false,
  labels = [],
  popup
// Sáu lớp theo đề, cộng lớp bổ sung.
const allLayers = [...layers, industrialLayer]
$('#layers').innerHTML = allLayers
  .map(
    ({ key: id, name, icon: ic, color }) =>
      '<label class="row"><span class="icon" style="--c:' +
      color +
      '">' +
      icon(ic) +
      '</span><span>' +
      name +
      '<small id="state-' +
      id +
      '">Đang tải</small></span><input disabled type="checkbox" id="' +
      id +
      '"></label>' +
      (id === 'pop'
        ? '<select id="metric" aria-label="Chỉ số dân số"><option value="pop">Quy mô dân số</option><option value="density">Mật độ dân số</option></select>'
        : kinds.includes(id)
          ? '<div id="groups-' + id + '"></div>'
          : ''),
  )
  .join('')
function state({ key, on }, count) {
  const input = $('#' + key)
  input.disabled = !count
  input.checked = !!(count && on)
  $('#state-' + key).textContent =
    status[key] + (count ? ' · ' + fmt(count) : '')
}
const data = {}
await Promise.all(
  allLayers
    .filter((l) => l.id !== 'roads')
    .map(async (l) => {
      data[l.key] = await readLayer(l)
      state(l, data[l.key]?.features.length)
    }),
)
const empty = { type: 'FeatureCollection', features: [] }
const wards = data.wards || data.pop || empty
const region = data.province?.features[0] || empty
const popIndex = new globalThis.Map(
  data.pop?.features.map((f) => [f.properties.commune_id, f.properties]),
)
const areas = wards.features.map((f) => {
  const p = f.properties,
    code = p.commune_id,
    n = popIndex.get(code)
  const fullName = p.name || 'Địa bàn ' + code
  return (f.properties = {
    fullName,
    name: fullName.split(' ').slice(1).join(' '),
    code,
    center: p.center || f.geometry.coordinates.flat(Infinity).slice(0, 2),
    areaKm2: p.area_km2,
    pop: n?.population,
    qual: n?.qualifier || (n?.is_estimate ? 'ước tính' : ''),
    source: n?.source || 'Đảng bộ tỉnh Phú Thọ',
    density:
      n && p.area_km2 ? Math.round(n.population / p.area_km2) : undefined,
    poi: data.poi ? 0 : null,
    biz: data.biz ? 0 : null,
  })
})
const byCode = new globalThis.Map(areas.map((a) => [a.code, a]))
const points = kinds.flatMap((kind) =>
  (data[kind]?.features || []).map((f) => {
    const p = f.properties,
      code = p.commune_id
    if (byCode.has(code)) byCode.get(code)[kind]++
    return { ...p, code, group: p.category, xy: f.geometry.coordinates, kind }
  }),
)
// Các lớp bản đồ và danh sách chọn tra ngược điểm theo vị trí này.
points.forEach((p, i) => (p.i = i))
// PoI lọc theo nhóm, công ty lọc theo ngành.
const groupOf = { poi: (p) => p.group, biz: industryOf }
const filters = Object.fromEntries(
  kinds.map((kind) => {
    const root = $('#groups-' + kind)
    const filter = createCategoryFilter({
      root,
      title: kind === 'poi' ? 'Nhóm tiện ích' : 'Ngành công ty',
      colorOf: kind === 'poi' ? (group) => familyOf(group).color : null,
      onChange() {
        popup?.remove()
        applyFilter()
      },
    })
    const counts = countByGroup(points, { kind, by: groupOf[kind] })
    filter.render(counts)
    filter.setDisabled(true)
    // Chỉ có một nhóm thì không có gì để lọc.
    root.hidden = counts.length < 2
    return [kind, filter]
  }),
)
const poiFamilies = familiesOf(
  points.filter((p) => p.kind === 'poi').map((p) => p.group),
)
const scope = () => (selected && $('#only').checked ? selected.code : '')
const shownPoints = (kind) =>
  visiblePoints(points, {
    kind,
    code: scope(),
    hidden: filters[kind].hidden,
    by: groupOf[kind],
  })
const total = {
  fullName: 'Tỉnh Phú Thọ',
  pop: provinceTotal(data.pop?.features),
  poi: data.poi?.features.length,
  biz: data.biz?.features.length,
}
$('#bizTotal').textContent = fmt(total.biz)
function stats(a = total) {
  $('h1').textContent = a.fullName
  $('.eyebrow').textContent = a.code
    ? 'CHI TIẾT ĐỊA BÀN · ' + a.code
    : 'TỔNG QUAN THỊ TRƯỜNG'
  $('#stats').innerHTML = [
    [
      'users',
      'Dân số',
      (!a.code ? '' : a.qual ? a.qual + ' ' : '') + fmt(a.pop),
      '#008676',
    ],
    a.code
      ? ['land-plot', 'Diện tích (km²)', fmt(a.areaKm2), '#2478d7']
      : ['map', 'Xã, phường', data.wards ? areas.length : '—', '#2478d7'],
    ['map-pin', 'Điểm POI', fmt(a.poi), '#df6547'],
    ['building-2', 'Điểm DN / NM', fmt(a.biz), '#6654cd'],
  ]
    .map(
      ([ic, name, v, c]) =>
        '<div class="stat" style="--c:' +
        c +
        '"><span>' +
        icon(ic) +
        name +
        '</span><b>' +
        v +
        '</b></div>',
    )
    .join('')
  $('#compare').hidden = !a.code
  if (a.code) {
    $('#compare').innerHTML =
      '<option value="">So sánh với địa bàn khác…</option>' +
      areas
        .filter((b) => b.code !== a.code)
        .sort((x, y) => x.name.localeCompare(y.name, 'vi'))
        .map(
          (b) =>
            '<option value="' + b.code + '">' + esc(b.fullName) + '</option>',
        )
        .join('')
  }
  $('#versus').textContent = ''
  $('#density').textContent = a.code
    ? 'Điểm ghi nhận trên 10.000 dân · POI ' +
      rate(a.poi, a.pop) +
      ' · DN/NM ' +
      rate(a.biz, a.pop)
    : 'Mã tỉnh 25 · Dân số 2025 · Điểm ghi nhận từ OSM'
  $('#filter').hidden = !a.code
  createIcons({ icons })
}
$('#compare').onchange = () => {
  const b = byCode.get($('#compare').value)
  $('#versus').textContent = b
    ? b.qual +
      ' ' +
      fmt(b.pop) +
      ' người · ' +
      fmt(b.poi) +
      ' POI · ' +
      fmt(b.biz) +
      ' DN/NM · Trên 10.000 dân: ' +
      rate(b.poi, b.pop) +
      ' POI, ' +
      rate(b.biz, b.pop) +
      ' DN/NM'
    : ''
}
// Tạo trước stats() để createIcons vẽ luôn biểu tượng của bảng này.
const suggestPanel = createSuggestPanel({
  root: $('#suggest'),
  areas,
  points,
  onPick: (code) => ready && choose(byCode.get(code)),
})
stats()
const palette = [
  '#c8eee3',
  '#8ddbc8',
  '#4ec4af',
  '#1b9f91',
  '#087970',
  '#055458',
]
function colors() {
  const pop = metric === 'pop',
    breaks = pop
      ? [15000, 20000, 30000, 40000, 50000]
      : [100, 250, 500, 1000, 2000]
  $('#unit').textContent = pop ? 'Quy mô dân số' : 'Mật độ dân số'
  $('#measure').textContent = pop ? 'người' : 'người/km²'
  $('#scale').innerHTML = palette
    .map((c) => '<div style="background:' + c + '"></div>')
    .join('')
  $('#values').innerHTML = breaks
    .map((n) => '<span>' + (pop ? n / 1000 + 'k' : fmt(n)) + '</span>')
    .join('')
  $('#rankTitle').textContent = pop ? 'Top 5 đông dân' : 'Top 5 mật độ cao'
  const top = areas
    .filter((a) => a[metric] != null)
    .sort((a, b) => b[metric] - a[metric])
    .slice(0, 5)
  $('#ranking').innerHTML = top
    .map(
      (a, i) =>
        '<button data-code="' +
        a.code +
        '"><small>0' +
        (i + 1) +
        '</small>' +
        a.name +
        '<strong>' +
        fmt(a[metric]) +
        '</strong><div style="--w:' +
        (100 * a[metric]) / top[0][metric] +
        '%"></div></button>',
    )
    .join('')
  return [
    'case',
    ['has', metric],
    [
      'step',
      ['get', metric],
      palette[0],
      ...breaks.flatMap((v, i) => [v, palette[i + 1]]),
    ],
    '#b6bfc3',
  ]
}
const ring = region.geometry
  ? region.geometry.type === 'Polygon'
    ? region.geometry.coordinates[0]
    : region.geometry.coordinates.flatMap((poly) => poly[0])
  : [
      [104.7, 20.3],
      [105.9, 21.8],
    ]
const bounds = ring.reduce((b, p) => b.extend(p), new gl.LngLatBounds())
const accessToken = document.querySelector('meta[name="wemap-token"]')?.content
const localStyle = {
  version: 8,
  sources: {},
  layers: [
    { id: 'bg', type: 'background', paint: { 'background-color': '#e6eeec' } },
  ],
}
let useWeMap = Boolean(accessToken)
if (!gl.supported()) {
  $('#map').textContent = 'Trình duyệt cần hỗ trợ WebGL 2 để hiển thị bản đồ.'
  throw Error('WebGL 2')
}
const map = new gl.Map({
  container: 'map',
  ...(useWeMap
    ? { accessToken, style: 'wemap://osm-bright/style.json' }
    : { style: localStyle }),
  center: province.center,
  zoom: province.zoom,
  minZoom: 5,
  maxZoom: 19,
  dragRotate: false,
  touchPitch: false,
  attributionControl: false,
  // Bỏ hiệu ứng mờ dần để điểm hiện ngay khi bật lớp hoặc đổi bộ lọc.
  fadeDuration: 0,
})
map.addControl(
  new gl.AttributionControl({
    compact: false,
    customAttribution:
      'WeMap GL JS · <a href="https://www.openstreetmap.org/copyright">© OpenStreetMap</a>',
  }),
)
function useLocalStyle() {
  useWeMap = false
  map.setStyle(localStyle, { diff: false })
}
function fallbackToLocal() {
  if (!ready && useWeMap) useLocalStyle()
}
// Có giá trị khi đang dùng nền WeMap, vì chỉ lúc đó mới đổi được kiểu nền.
let baseSwitch = null
const styleTimeout = useWeMap ? setTimeout(fallbackToLocal, 4500) : null
map.on('error', (event) => {
  const styleError = !event.sourceId && !event.tile
  if (baseSwitch?.pending) {
    if (styleError) baseSwitch.fail()
  } else if (!ready && styleError) fallbackToLocal()
  else if (ready && useWeMap) $('#notice').hidden = false
})
map.touchZoomRotate.disableRotation()
function fit(b, duration = 550) {
  const w = $('article').clientWidth,
    h = $('article').clientHeight
  const pad =
    w < 600
      ? { top: 75, bottom: 108, left: 14, right: 25 }
      : {
          top: Math.min(70, h * 0.16),
          bottom: Math.min(66, h * 0.15),
          left: 40,
          right: w > 840 ? 100 : 45,
        }
  map.fitBounds(b, {
    padding: pad,
    duration,
    maxZoom: 15,
    retainPadding: false,
  })
}
fit(bounds, 0)
function add(id, data, type, paint, options = {}) {
  if (!map.getSource(id))
    map.addSource(id, { type: 'geojson', data, tolerance: 0.25 })
  map.addLayer({ id, source: id, type, paint, ...options })
}
const visible = (id, on) =>
  map.getLayer(id) &&
  map.setLayoutProperty(id, 'visibility', on ? 'visible' : 'none')
const only = (area) => ['==', ['get', 'code'], area?.code || '']
const none = only(null)
// Đổi kiểu nền sẽ xóa mọi lớp của app, nên hàm này chạy lại sau mỗi style.load.
function installLayers() {
  baseSwitch?.loaded()
  const base = baseSwitch?.current || baseStyles[0].id
  document.body.dataset.base = useWeMap ? base : 'local'
  $('#baseStatus').textContent = useWeMap
    ? 'Đã tải kiểu bản đồ WeMap ' + styleName(base) + '.'
    : 'WeMap GL JS · Nền vector cục bộ.'
  if (!useWeMap) {
    if (!window.localData) $('#notice').hidden = false
    Promise.resolve(
      window.localData?.context ||
        fetch('./context.json').then((r) => r.json()),
    )
      .then((c) => {
        map.addSource('context', { type: 'geojson', data: c })
        map.addLayer(
          {
            id: 'context',
            source: 'context',
            type: 'line',
            paint: { 'line-color': '#bed0cc', 'line-width': 0.75 },
            maxzoom: 11,
          },
          'areas',
        )
      })
      .catch(() => {})
  }
  add('areas', wards, 'fill', { 'fill-color': colors(), 'fill-opacity': 0.87 })
  map.addLayer({
    id: 'lines',
    source: 'areas',
    type: 'line',
    paint: { 'line-color': 'white', 'line-width': 1.1 },
  })
  add('border', region, 'line', { 'line-color': '#095c5b', 'line-width': 2.3 })
  if (data.industrial) {
    add('industrial', data.industrial, 'fill', {
      'fill-color': industrialLayer.color,
      'fill-opacity': 0.7,
    })
    map.addLayer({
      id: 'industrial-line',
      source: 'industrial',
      type: 'line',
      paint: { 'line-color': industrialLayer.color, 'line-width': 2 },
    })
  }
  map.addLayer({
    id: 'hover',
    source: 'areas',
    type: 'fill',
    filter: none,
    paint: { 'fill-color': '#ffe29b', 'fill-opacity': 0.43 },
  })
  map.addLayer({
    id: 'selection',
    source: 'areas',
    type: 'line',
    filter: only(selected),
    paint: { 'line-color': '#f59b1a', 'line-width': 3.5 },
  })
  addPointLayer(map, {
    kind: 'poi',
    shape: 'circle',
    color: poiColor(),
    points: shownPoints('poi'),
  })
  addPointLayer(map, {
    kind: 'biz',
    shape: 'square',
    color: BIZ_COLOR,
    points: shownPoints('biz'),
    cluster: { clusterRadius: 45, clusterMaxZoom: 14 },
  })
  addClusterLayer(map, { kind: 'biz' })
  ready = true
  update()
  // Lớp đường rất nặng, thêm cùng lúc sẽ làm màu dân số và PoI hiện chậm.
  if (roadData) map.once('idle', readdRoads)
  directions.redraw()
}
map.on('style.load', installLayers)
map.once('style.load', () => {
  clearTimeout(styleTimeout)
  drawClusterImages(map, { kind: 'biz', color: BIZ_COLOR })
  if (useWeMap) addBaseSwitch()
  document.body.dataset.ready = 'true'
  map.on('idle', () => {
    document.body.dataset.idle = 'true'
    // Vị trí cụm chỉ biết sau khi vẽ xong. Chỉ xếp lại nhãn khi cụm đã đổi.
    const key = clusterSpots()
      .map(({ x, y }) => Math.round(x) + ',' + Math.round(y))
      .sort()
      .join(';')
    if (key === spotKey) return
    spotKey = key
    renderLabels()
  })
  const recordDraw = () => {
    if (!map.queryRenderedFeatures({ layers: ['border'] }).length) return
    document.body.dataset.drawn = String(Math.round(performance.now()))
    map.off('render', recordDraw)
  }
  if (data.province) map.on('render', recordDraw)
  loadRoads()
})

function addBaseSwitch() {
  let returning = false
  baseSwitch = addStyleSelector(map, gl, {
    onStart(id) {
      // Nền cũ đã bị gỡ, từ đây tới style.load không được gọi vào lớp nào.
      ready = false
      unhover()
      document.body.dataset.idle = 'false'
      if (!returning) say('Đang đổi nền sang ' + styleName(id) + '…', 0)
    },
    onLoaded() {
      if (!returning) say('')
      returning = false
    },
    onFail(id, previous) {
      returning = true
      say(
        'Không tải được nền ' +
          styleName(id) +
          '. Đang quay về ' +
          styleName(previous) +
          '.',
      )
    },
    onLost() {
      baseSwitch = null
      say('')
      directions.close()
      useLocalStyle()
    },
  })
}

// Giữ lại để thêm vào kiểu nền mới mà không tải lại tệp 48 MB.
let roadData = null
async function loadRoads() {
  const layer = layers.find((l) => l.key === 'roads')
  roadData = await readLayer(layer)
  if (!roadData) {
    state(layer)
    return
  }
  const count = roadData.features.length
  map.on('sourcedata', (e) => {
    if (e.sourceId === 'network' && e.isSourceLoaded && $('#roads').disabled) {
      state(layer, count)
      if ($('#streetView')) $('#streetView').textContent = 'Xem đường phố →'
    }
  })
  // Đang đổi nền thì installLayers sẽ thêm khi kiểu mới tải xong.
  if (ready) addRoads()
}
function readdRoads() {
  if (!ready || map.getSource('network')) return
  document.body.dataset.idle = 'false'
  addRoads()
}
function addRoads() {
  map.addSource('network', { type: 'geojson', data: roadData, tolerance: 0.4 })
  for (let i = 0; i < 3; i++) {
    const id = 'road' + i
    map.addLayer(
      {
        id,
        source: 'network',
        type: 'line',
        minzoom: [5, 9, 12][i],
        filter: ['==', ['get', 'level'], i],
        paint: {
          'line-color': ['#df8922', '#dbad59', '#9a8973'][i],
          'line-width': ['interpolate', ['linear'], ['zoom'], 7, 0.85, 15, 2.2],
          'line-opacity': 0.86,
        },
      },
      'selection',
    )
    visible(id, enabled('roads'))
  }
}
function update() {
  for (const kind of kinds) filters[kind].setDisabled(!enabled(kind))
  if (!ready) return
  document.body.dataset.idle = 'false'
  for (const [id, key] of [
    ['border', 'province'],
    ['lines', 'wards'],
    ['poi', 'poi'],
    ['biz', 'biz'],
    ['biz-cluster', 'biz'],
    ['industrial', 'industrial'],
    ['industrial-line', 'industrial'],
  ])
    visible(id, enabled(key))
  const pop = enabled('pop'),
    street = enabled('roads')
  map.setPaintProperty('areas', 'fill-color', pop ? colors() : '#86cabe')
  map.setPaintProperty(
    'areas',
    'fill-opacity',
    pop
      ? street
        ? ['interpolate', ['linear'], ['zoom'], 8, 0.72, 13, 0.16]
        : 0.88
      : 0,
  )
  $('#popLegend').hidden = $('.rank').hidden = $('#metric').hidden = !pop

  for (let i = 0; i < 3; i++)
    if (map.getLayer('road' + i)) visible('road' + i, street)
  visible('selection', enabled('wards'))
  visible('hover', enabled('wards'))
  const symbol = (color, sign, text, wide) =>
    '<div' +
    (wide ? ' class="wide"' : '') +
    '><b style="color:' +
    color +
    '">' +
    sign +
    '</b> ' +
    esc(text) +
    '</div>'
  const symbols = []
  if (enabled('poi'))
    for (const f of poiFamilies) symbols.push(symbol(f.color, '●', f.name))
  if (enabled('biz'))
    symbols.push(
      symbol(
        BIZ_COLOR,
        '■',
        'Doanh nghiệp / nhà máy, số là cụm gần nhau',
        true,
      ),
    )
  if (street)
    symbols.push(
      symbol('#ce7416', '━', 'Trục chính · Nhánh từ z9 · Ngõ từ z12', true),
    )
  if (enabled('industrial'))
    symbols.push(
      symbol(industrialLayer.color, '▰', 'Khu, cụm công nghiệp', true),
    )
  $('#symbols').innerHTML = symbols.join('')
  $('.legend').hidden = !pop && !symbols.length
  renderLabels()
}
const cities = ['Việt Trì', 'Hòa Bình', 'Vĩnh Phúc']
const towns = [
  'Đoan Hùng',
  'Cẩm Khê',
  'Thanh Sơn',
  'Mai Châu',
  'Lạc Sơn',
  'Tam Đảo',
  'Phú Thọ',
  'Lập Thạch',
  'Tân Lạc',
  'Xuân Sơn',
  'Yên Thủy',
]
const clusterSpots = () =>
  ready && enabled('biz')
    ? map
        .queryRenderedFeatures({ layers: ['biz-cluster'] })
        .map((f) => map.project(f.geometry.coordinates))
    : []
let spotKey = ''
function renderLabels() {
  for (const label of labels) label.remove()
  labels = []
  if (!enabled('wards')) return
  // Nhãn đè lên cụm công ty thì không đọc được số, nên bỏ nhãn đó.
  const taken = clusterSpots()
  if (map.getZoom() < 9.4 && innerWidth > 780) {
    for (const [text, x, y] of [
      ['SƠN LA', 104.62, 20.92],
      ['HÀ NỘI', 105.78, 21.02],
      ['TUYÊN QUANG', 105.65, 21.65],
      ['LÀO CAI', 104.68, 21.59],
      ['THANH HÓA', 105.02, 20.38],
    ]) {
      const el = document.createElement('span')
      el.className = 'neighbor'
      el.textContent = text
      labels.push(new gl.Marker({ element: el }).setLngLat([x, y]).addTo(map))
    }
  }
  for (const a of [...areas].sort((a, b) => b.pop - a.pop)) {
    const city = cities.includes(a.name)
    if (!city && !towns.includes(a.name) && map.getZoom() < 9.3) continue
    const { x, y } = map.project(a.center)
    if (
      x < 0 ||
      y < 0 ||
      x > $('article').clientWidth ||
      y > $('article').clientHeight ||
      taken.some(
        (p) =>
          Math.abs(p.x - x) < (innerWidth < 780 ? 63 : 88) &&
          Math.abs(p.y - y) < 24,
      )
    )
      continue
    taken.push({ x, y })
    const el = document.createElement('span')
    el.className = 'label' + (city ? ' city' : '')
    el.textContent = a.name
    labels.push(new gl.Marker({ element: el }).setLngLat(a.center).addTo(map))
  }
}
map.on('moveend', renderLabels)
function show(xy, html) {
  popup?.remove()
  popup = new gl.Popup({
    offset: 12,
    focusAfterOpen: false,
    closeOnClick: false,
    maxWidth: '290px',
  })
    .setLngLat(xy)
    .setHTML('<div class="popup">' + html + '</div>')
    .addTo(map)
}

// Tìm trong địa bàn, PoI và công ty. Trùng tên hoàn toàn thì đứng trước.
function findPlaces(text) {
  const q = norm(text.trim())
  if (!q) return []
  return [...areas, ...points]
    .filter((p) => norm(p.fullName || p.name).includes(q) || p.code === q)
    .sort((a, b) => Number(norm(b.name) === q) - Number(norm(a.name) === q))
}
const placeName = (p) =>
  p.fullName || p.name + ' · ' + (byCode.get(p.code)?.name || p.code)
const directions = createDirections(map, gl, {
  // Tâm xã không phải là một địa chỉ, nên chỉ gợi ý PoI và công ty.
  find: (text) =>
    findPlaces(text)
      .filter((p) => p.xy)
      .slice(0, 6)
      .map((p) => ({ place_name: placeName(p), center: p.xy })),
  bbox: bounds.toArray().flat(),
  belowLayer: 'poi',
  say,
  onOpen: () => popup?.remove(),
  // Plugin tự đặt lại con trỏ khi rê chuột, nên hàm của app phải chạy sau.
  onCreate: () => map.off('mousemove', hover).on('mousemove', hover),
})

// Vị trí của người dùng. Chỉ nằm trong biến này, không lưu lại.
let mine = null
let mineMarker
function forgetLocation() {
  mine = null
  mineMarker?.remove()
}
$('#locate').onclick = async () => {
  const button = $('#locate')
  button.disabled = true
  say('Đang xác định vị trí… Hãy bấm cho phép nếu trình duyệt hỏi.', 0)
  try {
    const { xy, accuracy } = await locate()
    forgetLocation()
    mine = xy
    const commune = communeAt(wards.features, xy)
    if (!commune) {
      say(
        'Bạn đang ở ngoài Phú Thọ.' +
          (useWeMap
            ? ' Vẫn dùng được vị trí này làm điểm đi khi chỉ đường.'
            : ''),
        10,
      )
      return
    }
    const element = document.createElement('div')
    element.className = 'my-location'
    element.title = 'Vị trí của tôi'
    mineMarker = new gl.Marker({ element }).setLngLat(xy).addTo(map)
    map.flyTo({ center: xy, zoom: 14, duration: 700 })
    say(
      'Bạn đang ở ' +
        commune.properties.fullName +
        ', ' +
        accuracyText(accuracy) +
        '.',
      10,
    )
  } catch (error) {
    say(error.message, 10)
  } finally {
    button.disabled = false
  }
}

function applyFilter() {
  document.body.dataset.idle = 'false'
  for (const kind of kinds) {
    filters[kind].render(
      countByGroup(points, { kind, code: scope(), by: groupOf[kind] }),
    )
    if (ready) setPoints(map, kind, shownPoints(kind))
  }
}
$('#only').onchange = applyFilter
function select(a) {
  selected = a
  stats(a || total)
  applyFilter()
  map.setFilter('selection', only(a))
}
function choose(a, zoom = true, xy = a.center) {
  select(a)
  if (zoom) {
    const geom = wards.features.find((f) => f.properties === a).geometry
    fit(
      (geom.type === 'Polygon'
        ? geom.coordinates[0]
        : geom.coordinates.flatMap((c) => c[0])
      ).reduce((b, p) => b.extend(p), new gl.LngLatBounds()),
    )
  }
  const population =
    a.pop == null
      ? 'Chưa có số liệu'
      : a.qual + ' ' + fmt(a.pop) + ' người' + (a.qual ? ' (ước tính)' : '')
  const parks = parksIn(data.industrial?.features, a.code)
  show(
    xy,
    '<b>' +
      esc(a.fullName) +
      ' · ' +
      esc(a.code) +
      '</b><br>Dân số 2025 · ' +
      population +
      '<br>Nguồn: ' +
      esc(a.source) +
      '<br>' +
      fmt(a.areaKm2) +
      ' km² · ' +
      fmt(a.density) +
      ' người/km²<br>' +
      fmt(a.poi) +
      ' POI · ' +
      fmt(a.biz) +
      ' điểm DN/NM' +
      parks.map((p) => '<br>' + esc(p.name)).join('') +
      '<button id="streetView">Xem đường phố →</button>',
  )
  $('#streetView').onclick = () => {
    if ($('#roads').disabled) {
      $('#streetView').textContent = $('#state-roads').textContent
      return
    }
    $('#roads').checked = true
    update()
    popup.remove()
    map.flyTo({ center: xy, zoom: 14, duration: 700 })
  }
}
function point(p, zoom) {
  const a = byCode.get(p.code)
  // Điểm tìm được có thể thuộc nhóm đang ẩn.
  filters[p.kind].show(groupOf[p.kind](p))
  select(a)
  if (zoom) {
    $('#' + p.kind).checked = true
    update()
    map.flyTo({ center: p.xy, zoom: 15, duration: 650 })
  }
  const addr = p.address
    ? (p.id.startsWith('m/')
        ? 'Địa chỉ · '
        : p.street_known
          ? 'Địa chỉ OSM · '
          : 'Địa chỉ cấp xã · ') + esc(p.address)
    : esc(a?.fullName || p.code)
  const { href, label } = sourceLink(p)
  show(
    p.xy,
    '<b>' +
      esc(p.name) +
      '</b><br>' +
      esc(p.group) +
      '<br>' +
      addr +
      '<br>Kinh độ ' +
      p.xy[0] +
      ' · Vĩ độ ' +
      p.xy[1] +
      companyDetails(p)
        .map((line) => '<br>' + esc(line))
        .join('') +
      '<br>' +
      (href
        ? '<a target="_blank" rel="noopener" href="' +
          esc(href).replaceAll('"', '&quot;') +
          '">' +
          esc(label) +
          '</a>'
        : esc(label)) +
      // Chỉ đường cần khóa và máy chủ WeMap.
      (useWeMap
        ? '<div class="route-actions"><button id="routeFrom">Đi từ đây</button><button id="routeTo">Chỉ đường tới đây</button></div>'
        : ''),
  )
  if (!useWeMap) return
  $('#routeFrom').onclick = () => directions.setOrigin(p.xy, p.name)
  $('#routeTo').onclick = () => {
    if (mine && !directions.origin) directions.setOrigin(mine, 'Vị trí của tôi')
    directions.setDestination(p.xy, p.name)
  }
}
function reset() {
  popup?.remove()
  if (ready) select(null)
  fit(bounds)
}
// Hiện danh sách để chọn khi nhiều điểm nằm chồng nhau.
function chooseFrom(xy, indices, total = indices.length) {
  show(
    xy,
    (total > indices.length
      ? '<small>Hiện ' + indices.length + '/' + fmt(total) + ' điểm</small>'
      : '') +
      indices
        .map(
          (i) =>
            '<button data-point="' +
            i +
            '">' +
            esc(points[i].name) +
            '</button>',
        )
        .join(''),
  )
  document
    .querySelectorAll('[data-point]')
    .forEach((b) => (b.onclick = () => point(points[b.dataset.point], false)))
}
function hit(e) {
  const names = [
    'biz-cluster',
    'poi',
    'biz',
    ...[...ROUTE_LAYERS, 'road0', 'road1', 'road2', 'industrial'].filter((id) =>
      map.getLayer(id),
    ),
  ]
  if (enabled('wards') || enabled('pop')) names.push('areas')
  names.push('border')
  return map.queryRenderedFeatures(e.point, { layers: names })
}
map.on('click', (e) => {
  if (!ready) return
  unhover()
  $('aside').classList.remove('open')
  const hits = hit(e)
  if (hits[0]?.layer.id === 'biz-cluster') {
    popup?.remove()
    return openCluster(map, hits[0], {
      onZoom: (center, zoom) => map.easeTo({ center, zoom, duration: 500 }),
      onList: (indices, total, center) => chooseFrom(center, indices, total),
    })
  }
  const indices = [
    ...new Set(hits.map((f) => f.properties.i).filter(Number.isInteger)),
  ]
  if (indices.length > 1)
    return chooseFrom(e.lngLat, indices.slice(0, 100), indices.length)
  if (indices.length) return point(points[indices[0]], false)
  // Plugin tự chọn tuyến vừa bấm.
  if (ROUTE_LAYERS.includes(hits[0]?.layer.id)) return
  const road = hits.find((f) => f.layer.id.startsWith('road'))
  if (road)
    return show(
      e.lngLat,
      '<b>' +
        esc(road.properties.name || 'Chưa có tên') +
        '</b><br>' +
        esc(road.properties.road_type),
    )
  const parkHit = hits.find((f) => f.layer.id === 'industrial')
  if (parkHit) {
    const park = data.industrial.features.find(
      (f) => f.properties.id === parkHit.properties.id,
    ).properties
    const { href, label } = sourceLink(park)
    return show(
      e.lngLat,
      '<b>' +
        esc(park.name) +
        '</b><br>' +
        parkDetails(park, (code) => byCode.get(code)?.fullName || code)
          .map(esc)
          .join('<br>') +
        '<br><a target="_blank" rel="noopener" href="' +
        href +
        '">' +
        esc(label) +
        '</a>',
    )
  }
  if (hits.some((f) => f.layer.id === 'border'))
    return show(e.lngLat, '<b>Tỉnh Phú Thọ · 25</b>')
  const area = byCode.get(hits[0]?.properties.code)
  if (area) choose(area, false, e.lngLat)
  else popup?.remove()
})
const tip = $('#tip')
let hovered = ''
function unhover() {
  tip.hidden = true
  hovered = ''
  if (ready) map.setFilter('hover', none)
}
map.on('mousemove', hover)
function hover(e) {
  if (!ready) return
  const f = hit(e)[0]
  map.getCanvas().style.cursor = f ? 'pointer' : ''
  if (!f || ROUTE_LAYERS.includes(f.layer.id)) {
    unhover()
    return
  }
  const road = f.layer.id.startsWith('road')
  const cluster = f.properties.point_count
  const a = f.layer.id === 'areas' ? byCode.get(f.properties.code) : null
  if (hovered !== a?.code) {
    hovered = a?.code
    map.setFilter('hover', only(a))
  }
  tip.innerHTML = a
    ? '<b>' +
      a.fullName +
      '</b><br>' +
      (a[metric] == null ? 'Chưa có số liệu' : a.qual + ' ' + fmt(a[metric])) +
      (metric === 'pop' ? ' người' : ' người/km²')
    : road
      ? esc(f.properties.name || 'Chưa có tên') +
        ' · ' +
        esc(f.properties.road_type)
      : cluster
        ? fmt(cluster) + ' công ty, bấm để xem'
        : esc(
            f.layer.id === 'industrial'
              ? f.properties.name
              : points[f.properties.i]?.name || 'Phú Thọ · 25',
          )
  tip.hidden = false
  tip.style.left =
    Math.max(
      0,
      Math.min(e.point.x + 15, $('article').clientWidth - tip.offsetWidth - 5),
    ) + 'px'
  tip.style.top = Math.max(0, e.point.y - tip.offsetHeight - 10) + 'px'
}
map.on('mouseout', unhover)
map.on('movestart', unhover)
$('#layers').onchange = (e) => {
  // Danh sách nhóm tự gọi applyFilter.
  if (e.target.closest('.category-filter')) return
  popup?.remove()
  unhover()
  metric = $('#metric').value
  update()
}
$('#restore').onclick = () => {
  $('#only').checked = false
  for (const { key, on } of allLayers)
    $('#' + key).checked = !!on && !$('#' + key).disabled
  metric = $('#metric').value = 'pop'
  suggestPanel.reset()
  directions.close()
  forgetLocation()
  for (const kind of kinds) filters[kind].reset()
  update()
  reset()
}
$('#home').onclick = $('#reset').onclick = reset
$('#plus').onclick = () => map.zoomIn()
$('#minus').onclick = () => map.zoomOut()
$('#full').onclick = () =>
  document.fullscreenElement
    ? document.exitFullscreen()
    : document.documentElement.requestFullscreen()
$('#menu').onclick = () => $('aside').classList.toggle('open')
$('#info').onclick = () => $('dialog').showModal()
$('#close').onclick = () => $('dialog').close()
$('#rankToggle').onclick = () => {
  if (innerWidth <= 930) $('.rank').classList.toggle('expanded')
  else $('#ranking').hidden = !$('#ranking').hidden
  $('#rankToggle svg:last-child').style.transform = $('#ranking').offsetHeight
    ? ''
    : 'rotate(180deg)'
}
$('#ranking').onclick = (e) => {
  const b = e.target.closest('button')
  if (b && ready) {
    choose(byCode.get(b.dataset.code))
    $('.rank').classList.remove('expanded')
  }
}
const input = $('.search input'),
  results = $('#results')
const norm = (s) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replaceAll('đ', 'd')
function clear() {
  input.value = ''
  results.hidden = true
}
$('#clear').onclick = clear
input.oninput = () => {
  results.hidden = !input.value.trim()
  results.replaceChildren()
  const matches = findPlaces(input.value)
  for (const p of matches.slice(0, 30)) {
    const b = document.createElement('button')
    b.textContent = placeName(p)
    b.onclick = () => {
      if (ready) {
        p.xy ? point(p, true) : choose(p)
        clear()
        $('aside').classList.remove('open')
      }
    }
    results.append(b)
  }
  if (!matches.length) results.textContent = 'Không tìm thấy kết quả'
}
input.onfocus = input.oninput
input.onkeydown = (e) => {
  if (e.key === 'Enter') {
    e.preventDefault()
    results.querySelector('button')?.click()
  }
  if (e.key === 'Escape') clear()
}
document.addEventListener('click', (e) => {
  if (!e.target.closest('.search')) results.hidden = true
})
$('#export').onclick = () => {
  const rows = [
    [
      'Mã',
      'Xã/phường',
      'Dân số',
      'Ghi chú',
      'km²',
      'Người/km²',
      'POI',
      'Doanh nghiệp',
      'Điểm',
      'Loại',
      'Vĩ độ',
      'Kinh độ',
      'Mã điểm',
      'Địa chỉ',
      'Ngành',
      'Mức chính xác',
      'Tình trạng',
      'Địa chỉ cũ',
      'Nguồn',
      'Ngày lấy',
    ],
  ]
  for (const a of selected ? [selected] : areas) {
    rows.push([
      a.code,
      a.fullName,
      a.pop,
      a.qual,
      a.areaKm2,
      a.density,
      a.poi,
      a.biz,
      ...Array(12).fill(''),
    ])
    for (const p of points.filter((p) => p.code === a.code))
      rows.push([
        a.code,
        a.fullName,
        '',
        '',
        '',
        '',
        '',
        '',
        p.name,
        p.group,
        p.xy[1],
        p.xy[0],
        p.id,
        p.address || a.fullName,
        p.kind === 'biz' ? industryOf(p) : '',
        precisionLabel(p),
        statusLabel(p),
        p.old_address,
        sourceLink(p).href,
        p.retrieved_at,
      ])
  }
  const data = rows
    .map((r) =>
      r
        .map(
          (v) =>
            '"' +
            String(v ?? '')
              .replace(/^[=+@-]/, "'$&")
              .replaceAll('"', '""') +
            '"',
        )
        .join(','),
    )
    .join('\r\n')
  const a = document.createElement('a')
  a.href = URL.createObjectURL(
    new Blob(['\ufeff' + data], { type: 'text/csv;charset=utf-8' }),
  )
  a.download = 'PhuTho-' + (selected?.code || 'toan-tinh') + '.csv'
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 2000)
}

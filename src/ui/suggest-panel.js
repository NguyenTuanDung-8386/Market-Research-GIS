import { countCompetitors, suggest } from '../analysis/suggest.js'
import {
  defaultWeights,
  industries,
  minCompetitors,
  minPoints,
} from '../config/industries.js'

const criteria = [
  ['population', 'Dân số'],
  ['competition', 'Ít đối thủ'],
  ['support', 'Hỗ trợ'],
]
const listSize = 10
const decimal = (n) =>
  n.toLocaleString('vi-VN', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  })
export const percent = (n) =>
  n.toLocaleString('vi-VN', { maximumFractionDigits: 1 }) + '%'

// Viết lý do bằng lời cho một xã. `total` là số xã được xếp hạng.
export function explain(facts, total) {
  const above = Math.round(facts.populationAbove)
  const population =
    total === 1
      ? 'Xã duy nhất được xếp hạng'
      : above === 100
        ? 'Đông dân hơn mọi xã khác được xếp hạng'
        : above === 0
          ? 'Ít dân nhất trong các xã được xếp hạng'
          : 'Đông dân hơn ' + above + '% số xã được xếp hạng'
  const competition = facts.competitors
    ? decimal(facts.competitorsPer10k) + ' đối thủ trên 10.000 dân'
    : 'chưa ghi nhận đối thủ'
  const support = facts.support
    ? facts.support.toLocaleString('vi-VN') + ' tiện ích hỗ trợ'
    : 'chưa ghi nhận tiện ích hỗ trợ'
  return population + ', ' + competition + ', ' + support + '.'
}

// Tạo phần tử. Chữ trong `children` luôn là văn bản thuần, không phải HTML.
function el(tag, props = {}, ...children) {
  const node = document.createElement(tag)
  for (const [key, value] of Object.entries(props))
    if (key in node) node[key] = value
    else node.setAttribute(key, value)
  node.append(...children)
  return node
}

export function createSuggestPanel({ root, areas, points, onPick }) {
  const byCode = new Map(areas.map((a) => [a.code, a]))
  // Thiếu một trong hai lớp điểm thì mọi con số đều hụt, nên không gợi ý.
  const lostLayer = areas.some((a) => a.poi === null || a.biz === null)
  let stale = true
  let openCode = null

  const industrySelect = el(
    'select',
    { id: 'suggest-industry', className: 'suggest-select' },
    ...industries.map((i) => el('option', { value: i.id }, i.name)),
  )
  const groups = el('p', { className: 'suggest-note' })
  const sliders = criteria.map(([key, label]) => {
    const id = 'suggest-weight-' + key
    const input = el('input', {
      id,
      type: 'range',
      min: '0',
      max: '100',
      step: '5',
    })
    const output = el('output', { htmlFor: id })
    const row = el(
      'div',
      { className: 'suggest-weight' },
      el('label', { htmlFor: id }, label),
      input,
      output,
    )
    return { key, input, output, row }
  })
  const message = el('p', { className: 'suggest-message', role: 'status' })
  const head = el(
    'div',
    { className: 'suggest-head', 'aria-hidden': 'true' },
    ...criteria.map(([key, label]) =>
      el('span', { className: 'suggest-' + key }, label),
    ),
  )
  const list = el('ol', { className: 'suggest-list' })
  const missingTitle = el('summary')
  const missingBody = el('div')
  const missing = el(
    'details',
    { className: 'suggest-missing' },
    missingTitle,
    missingBody,
  )
  const details = el(
    'details',
    { className: 'suggest' },
    el(
      'summary',
      { className: 'suggest-title' },
      el('h2', {}, el('i', { 'data-lucide': 'map-pinned' }), 'Gợi ý địa điểm'),
      el('i', { 'data-lucide': 'chevron-down' }),
    ),
    el(
      'p',
      { className: 'suggest-caution' },
      'Chỉ gợi ý nơi nên khảo sát, dựa trên các điểm đã ghi nhận.',
    ),
    el('label', { htmlFor: 'suggest-industry' }, 'Ngành muốn khảo sát'),
    industrySelect,
    groups,
    el(
      'fieldset',
      { className: 'suggest-weights' },
      el('legend', {}, 'Trọng số, trong ngoặc là phần trăm thực dùng'),
      ...sliders.map((s) => s.row),
    ),
    message,
    head,
    list,
    missing,
    el(
      'p',
      { className: 'suggest-note' },
      'Mỗi thanh là thứ hạng từ 0 đến 100 giữa các xã được xếp hạng. Điểm là trung bình ba thanh theo trọng số. Dân số năm 2025. Đối thủ và tiện ích đếm trong phạm vi xã.',
    ),
  )
  root.classList.add('suggest-root')
  root.replaceChildren(details)

  const industry = () => industries.find((i) => i.id === industrySelect.value)
  const setDefaults = () => {
    industrySelect.value = industries[0].id
    for (const { key, input } of sliders) input.value = defaultWeights[key]
  }

  function toggleRows() {
    for (const item of list.children) {
      const open = item.dataset.code === openCode
      item.firstChild.setAttribute('aria-expanded', open)
      item.lastChild.hidden = !open
    }
  }

  function createRow({ code, score, parts, facts, lowData }, total) {
    const name = el(
      'span',
      { className: 'suggest-name' },
      byCode.get(code).fullName,
    )
    if (lowData)
      name.append(el('span', { className: 'suggest-low' }, 'Dữ liệu ít'))
    const bars = el(
      'span',
      { className: 'suggest-bars', 'aria-hidden': 'true' },
      ...criteria.map(([key]) => {
        const bar = el('span', { className: 'suggest-bar suggest-' + key })
        bar.style.setProperty('--w', parts[key] + '%')
        return bar
      }),
    )
    const reasonId = 'suggest-reason-' + code
    const button = el(
      'button',
      { type: 'button', 'aria-controls': reasonId },
      name,
      el('strong', { title: 'Điểm gợi ý, tối đa 100' }, decimal(score)),
      bars,
    )
    button.onclick = () => {
      openCode = code
      toggleRows()
      onPick(code)
    }
    const reason = el(
      'div',
      { id: reasonId, className: 'suggest-reason' },
      el('p', {}, explain(facts, total)),
      el(
        'p',
        {},
        'Điểm thành phần: ' +
          criteria
            .map(
              ([key, label]) => label.toLowerCase() + ' ' + decimal(parts[key]),
            )
            .join('; ') +
          '.',
      ),
    )
    if (!facts.competitors)
      reason.append(
        el('p', {}, 'Chưa ghi nhận đối thủ có thể do dữ liệu còn thiếu.'),
      )
    if (lowData)
      reason.append(
        el(
          'p',
          {},
          'Xã mới có ' +
            facts.points +
            ' điểm ghi nhận, dưới mức ' +
            minPoints +
            ', nên cần kiểm tra thêm.',
        ),
      )
    return el('li', { 'data-code': code }, button, reason)
  }

  function renderMissing(rows) {
    missing.hidden = !rows.length
    missingTitle.textContent = rows.length + ' xã thiếu dữ liệu'
    missingBody.replaceChildren(
      ...[
        ['thieu_diem', 'Chưa có điểm ghi nhận nào'],
        ['thieu_dan_so', 'Chưa có số dân'],
      ].flatMap(([reason, label]) => {
        const names = rows
          .filter((r) => r.reason === reason)
          .map((r) => byCode.get(r.code).fullName)
          .sort((a, b) => a.localeCompare(b, 'vi'))
        return names.length
          ? [
              el(
                'p',
                {},
                el('b', {}, label + ' (' + names.length + '): '),
                names.join(', ') + '.',
              ),
            ]
          : []
      }),
    )
  }

  function messageFor({ status, ranked }) {
    if (lostLayer)
      return 'Lớp PoI hoặc doanh nghiệp chưa tải được nên chưa thể gợi ý.'
    if (status === 'it_du_lieu')
      return (
        'Ngành này còn thiếu dữ liệu: mới có ' +
        countCompetitors(areas, points, industry()) +
        ' điểm đối thủ toàn tỉnh, cần tối thiểu ' +
        minCompetitors +
        ' điểm để xếp hạng.'
      )
    if (status === 'chua_chon_tieu_chi')
      return 'Hãy chọn ít nhất một tiêu chí: kéo một thanh trọng số lớn hơn 0.'
    if (!ranked.length) return 'Chưa có xã nào đủ dữ liệu để xếp hạng.'
    return (
      Math.min(listSize, ranked.length) +
      ' xã có điểm cao nhất trong ' +
      ranked.length +
      ' xã được xếp hạng'
    )
  }

  function render() {
    stale = false
    const { competitors, support } = industry()
    groups.textContent =
      'Đối thủ: ' +
      competitors.join(', ') +
      '. Tiện ích hỗ trợ: ' +
      support.join(', ') +
      '.'
    const result = suggest({
      areas,
      points,
      industry: industry(),
      weights: Object.fromEntries(
        sliders.map(({ key, input }) => [key, Number(input.value)]),
      ),
    })
    for (const { key, input, output } of sliders) {
      const used = percent(result.weights[key])
      output.textContent = input.value + ' (' + used + ')'
      input.setAttribute('aria-valuetext', input.value + ', thực dùng ' + used)
    }
    const ok = !lostLayer && result.status === 'ok' && result.ranked.length > 0
    const text = messageFor(result)
    // Chỉ ghi khi đổi, để trình đọc màn hình không đọc lại lúc kéo thanh.
    if (message.textContent !== text) message.textContent = text
    message.classList.toggle('suggest-warning', !ok)
    head.hidden = list.hidden = !ok
    list.replaceChildren(
      ...(ok
        ? result.ranked
            .slice(0, listSize)
            .map((row) => createRow(row, result.ranked.length))
        : []),
    )
    toggleRows()
    renderMissing(!lostLayer && result.status === 'ok' ? result.missing : [])
  }

  // Khi mục đang đóng thì chỉ đánh dấu, tới lúc mở mới tính.
  const refresh = () => {
    if (details.open) render()
    else stale = true
  }
  details.addEventListener('toggle', () => {
    if (details.open && stale) render()
  })
  industrySelect.onchange = () => {
    openCode = null
    refresh()
  }
  for (const { input } of sliders) input.oninput = refresh
  setDefaults()

  return {
    reset() {
      setDefaults()
      openCode = null
      refresh()
    },
  }
}

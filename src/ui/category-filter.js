// Danh sách nhóm để lọc điểm. Dùng chung cho nhóm tiện ích và ngành công ty.
// colorOf (không bắt buộc) trả màu của nhóm để vẽ chấm màu trước tên.
function el(tag, className, text) {
  const node = document.createElement(tag)
  if (className) node.className = className
  if (text) node.textContent = text
  return node
}
function button(text, onclick) {
  const node = el('button', '', text)
  node.type = 'button'
  node.onclick = onclick
  return node
}

export function createCategoryFilter({ root, title, onChange, colorOf }) {
  const hidden = new Set()
  const rows = new Map() // tên nhóm -> { row, input, count, total }

  const box = el('details', 'category-filter')
  const summary = el('summary', 'category-summary', title)
  // fieldset để khóa mọi ô và nút cùng lúc
  const fieldset = el('fieldset', 'category-body')
  fieldset.setAttribute('aria-label', title)
  const actions = el('div', 'category-actions')
  const list = el('div', 'category-list')
  const message = el('p', 'category-message')
  message.setAttribute('role', 'status')
  actions.append(
    button('Chọn tất cả', () => change(() => hidden.clear())),
    button('Bỏ tất cả', () =>
      change(() => rows.forEach((_, group) => hidden.add(group))),
    ),
  )
  fieldset.append(actions, list)
  box.append(summary, fieldset)
  // Dòng báo nằm ngoài details để vẫn thấy khi danh sách đang thu gọn
  root.replaceChildren(box, message)

  function sync() {
    let shown = 0
    let visible = 0
    for (const [group, { input, total }] of rows) {
      input.checked = !hidden.has(group)
      if (!input.checked) continue
      shown++
      visible += total
    }
    const filtered = shown < rows.size
    summary.textContent = filtered
      ? title + ' · ' + shown + '/' + rows.size
      : title
    summary.classList.toggle('category-active', filtered)
    const empty = rows.size > 0 && !visible && !fieldset.disabled
    message.textContent = empty
      ? 'Không có điểm phù hợp' +
        (filtered ? '. Bấm "Chọn tất cả" để bỏ lọc.' : '')
      : ''
  }
  function change(action) {
    action()
    sync()
    onChange?.()
  }
  function addRow(group) {
    const row = el('label', 'category-row')
    const input = el('input')
    input.type = 'checkbox'
    input.onchange = () =>
      change(() => (input.checked ? hidden.delete(group) : hidden.add(group)))
    const count = el('span', 'category-count')
    row.append(input)
    if (colorOf) {
      const dot = el('span', 'category-dot')
      dot.style.background = colorOf(group)
      row.append(dot)
    }
    row.append(el('span', 'category-name', group), count)
    rows.set(group, { row, input, count, total: 0 })
  }

  return {
    hidden,
    // counts là kết quả countByGroup. Nhóm đã biết mà không có trong counts
    // vẫn được giữ với số 0, để bộ lọc không mất nhóm khi đổi địa bàn.
    render(counts) {
      const totals = new Map(counts.map((c) => [c.group, c.count]))
      for (const group of totals.keys()) if (!rows.has(group)) addRow(group)
      for (const [group, item] of rows) {
        item.total = totals.get(group) || 0
        item.count.textContent = item.total.toLocaleString('vi-VN')
      }
      const order = [...new Set([...totals.keys(), ...rows.keys()])].map(
        (group) => rows.get(group).row,
      )
      // Chỉ xếp lại khi thứ tự đổi, để ô đang chọn không mất tiêu điểm bàn phím
      if (order.some((row, i) => row !== list.children[i]))
        list.replaceChildren(...order)
      sync()
    },
    // show và reset do mã gọi nên không báo onChange
    show(group) {
      hidden.delete(group)
      sync()
    },
    reset() {
      hidden.clear()
      sync()
    },
    setDisabled(disabled) {
      fieldset.disabled = disabled
      box.classList.toggle('category-disabled', disabled)
      sync()
    },
  }
}

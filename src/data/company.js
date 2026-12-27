const precisions = {
  so_nha: 'Theo số nhà',
  tuyen_duong: 'Vị trí gần đúng theo tuyến đường',
  khu_cong_nghiep: 'Vị trí chung của khu công nghiệp',
}

// Không đoán ngành theo tên công ty
export const industryOf = (p) => p.industry?.trim() || 'Chưa rõ ngành'

export const precisionLabel = (p) => precisions[p.precision] || ''

export const statusLabel = (p) =>
  p.status === 'chua_xac_minh' ? 'Chưa xác minh tình trạng' : ''

// Các dòng chữ thường cho hộp thông tin, nơi hiển thị phải tự esc
export function companyDetails(p) {
  const others = (p.industry_other || []).filter((name) => name.trim())
  return [
    p.industry?.trim()
      ? 'Ngành: ' + industryOf(p)
      : p.kind === 'poi'
        ? ''
        : industryOf(p),
    others.length ? 'Ngành phụ: ' + others.join(', ') : '',
    precisionLabel(p),
    statusLabel(p),
    p.old_address ? 'Địa chỉ cũ: ' + p.old_address : '',
  ].filter(Boolean)
}

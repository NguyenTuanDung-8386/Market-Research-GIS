// Gộp các nhóm PoI thành ít họ màu, vì quá nhiều màu thì không phân biệt được.
// Bộ màu đã đo khoảng cách của mọi cặp, kể cả với người mù màu đỏ và lục,
// và với màu tím của công ty. Đổi một màu thì phải đo lại cả bộ.
export const families = [
  {
    name: 'Y tế',
    color: '#f84527',
    groups: ['Bệnh viện', 'Phòng khám', 'Nhà thuốc'],
  },
  {
    name: 'Giáo dục',
    color: '#468fee',
    groups: ['Mầm non', 'Trường học', 'Cao đẳng', 'Đại học'],
  },
  { name: 'Mua sắm', color: '#c6b810', groups: ['Chợ', 'Bán lẻ'] },
  {
    name: 'Ăn uống, du lịch',
    color: '#9c0b9d',
    groups: ['Ăn uống', 'Lưu trú', 'Du lịch'],
  },
  { name: 'Trạm xăng', color: '#8a4508', groups: ['Trạm xăng'] },
  { name: 'Dịch vụ', color: '#dc8ad0', groups: ['Ngân hàng', 'Bưu điện'] },
]

// Dành cho nhóm mới trong dữ liệu mà chưa ai xếp họ.
export const OTHER = { name: 'Nhóm khác', color: '#64748b', groups: [] }

export const familyOf = (group) =>
  families.find((f) => f.groups.includes(group)) || OTHER

// Biểu thức của WeMap GL JS: đọc thuộc tính group của điểm rồi chọn màu.
export const poiColor = () => [
  'match',
  ['get', 'group'],
  ...families.flatMap((f) => [f.groups, f.color]),
  OTHER.color,
]

// Các họ có mặt trong danh sách nhóm, theo thứ tự cố định để vẽ chú giải.
export function familiesOf(groups) {
  const used = new Set([...groups].map(familyOf))
  return [...families, OTHER].filter((f) => used.has(f))
}

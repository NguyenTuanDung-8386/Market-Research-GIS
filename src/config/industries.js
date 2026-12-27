// Mọi con số và cách ghép nhóm trong file này là đề xuất của nhóm, chưa có
// nghiên cứu làm căn cứ. Muốn đổi thì chỉ cần sửa ở đây.

// Tầm quan trọng của từng tiêu chí, từ 0 đến 100.
export const defaultWeights = { population: 40, competition: 35, support: 25 }

// Cả tỉnh phải có ít nhất chừng này điểm đối thủ thì mới xếp hạng ngành đó.
export const minCompetitors = 20

// Xã có ít điểm ghi nhận hơn mức này vẫn được xếp hạng, kèm nhãn "Dữ liệu ít".
export const minPoints = 5

// competitors: nhóm cạnh tranh trực tiếp. support: nhóm kéo khách tới.
// Tên nhóm phải đúng chính tả với trường category trong dữ liệu.
export const industries = [
  {
    id: 'tram-xang',
    name: 'Trạm xăng',
    competitors: ['Trạm xăng'],
    support: ['Doanh nghiệp', 'Nhà máy', 'Chợ'],
  },
  {
    id: 'ban-le',
    name: 'Cửa hàng bán lẻ',
    competitors: ['Bán lẻ', 'Chợ'],
    support: ['Trường học', 'Bệnh viện'],
  },
  {
    id: 'an-uong',
    name: 'Quán ăn và cà phê',
    competitors: ['Ăn uống'],
    support: ['Trường học', 'Cao đẳng', 'Đại học', 'Du lịch', 'Lưu trú'],
  },
  {
    id: 'nha-thuoc',
    name: 'Nhà thuốc',
    competitors: ['Nhà thuốc'],
    support: ['Bệnh viện', 'Phòng khám'],
  },
]

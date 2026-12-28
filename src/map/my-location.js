// Đa giác chứa điểm hay không, theo cách đếm số lần tia ngang cắt cạnh.
// Đếm chung cả vòng ngoài và lỗ thủng thì điểm trong lỗ tự bị loại.
function contains(rings, [x, y]) {
  let inside = false
  for (const ring of rings)
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [ax, ay] = ring[i]
      const [bx, by] = ring[j]
      if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax)
        inside = !inside
    }
  return inside
}

// Xã chứa tọa độ, hoặc undefined khi ở ngoài tỉnh.
export const communeAt = (features, xy) =>
  features.find(({ geometry: { type, coordinates } }) =>
    (type === 'Polygon' ? [coordinates] : coordinates).some((rings) =>
      contains(rings, xy),
    ),
  )

export const accuracyText = (meters) =>
  'sai số khoảng ' +
  (meters < 1000
    ? Math.max(1, Math.round(meters)) + ' m'
    : (meters / 1000).toLocaleString('vi-VN', { maximumFractionDigits: 1 }) +
      ' km')

// Mã lỗi theo chuẩn Geolocation: 1 từ chối, 2 không xác định được, 3 quá giờ.
const messages = {
  1: 'Bạn chưa cho phép định vị. Bấm biểu tượng bên trái thanh địa chỉ để bật lại quyền Vị trí.',
  2: 'Máy không xác định được vị trí. Kiểm tra mạng hoặc dịch vụ vị trí của máy.',
  3: 'Chờ định vị quá lâu. Bấm lại để thử lần nữa.',
}

// Hỏi vị trí một lần. Lỗi trả về luôn là một câu báo cho người dùng.
export function locate({
  geolocation = navigator.geolocation,
  secure = isSecureContext,
} = {}) {
  if (!secure)
    return Promise.reject(
      Error('Trình duyệt chỉ cho định vị khi mở trang bằng https.'),
    )
  if (!geolocation)
    return Promise.reject(Error('Trình duyệt này không hỗ trợ định vị.'))
  return new Promise((resolve, reject) =>
    geolocation.getCurrentPosition(
      ({ coords }) =>
        resolve({
          xy: [coords.longitude, coords.latitude],
          accuracy: coords.accuracy,
        }),
      ({ code }) => reject(Error(messages[code] || messages[2])),
      { enableHighAccuracy: true, timeout: 10000 },
    ),
  )
}

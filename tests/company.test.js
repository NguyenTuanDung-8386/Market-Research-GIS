import test from 'node:test'
import assert from 'node:assert/strict'
import {
  companyDetails,
  industryOf,
  precisionLabel,
  statusLabel,
} from '../src/data/company.js'
import { visiblePoints } from '../src/data/filter.js'

test('Ngành lấy từ nguồn, thiếu thì ghi chưa rõ', () => {
  assert.equal(industryOf({ industry: 'Dệt may' }), 'Dệt may')
  for (const p of [{}, { industry: null }, { industry: '' }, { industry: ' ' }])
    assert.equal(industryOf(p), 'Chưa rõ ngành')
  assert.equal(industryOf({ name: 'Công ty May A' }), 'Chưa rõ ngành')
})
test('Lọc theo ngành chính, không theo ngành phụ', () => {
  const points = [
    { id: 'm/a', industry: 'Dệt may', industry_other: ['Bao bì'] },
    { id: 'm/b', industry: 'Bao bì' },
    { id: 'n/1' },
  ].map((p) => ({ ...p, kind: 'biz' }))
  const shown = (...hidden) =>
    visiblePoints(points, {
      kind: 'biz',
      hidden: new Set(hidden),
      by: industryOf,
    }).map((p) => p.id)
  assert.deepEqual(shown('Dệt may', 'Chưa rõ ngành'), ['m/b'])
  assert.deepEqual(shown('Dệt may', 'Bao bì'), ['n/1'])
  assert.deepEqual(shown('Bao bì'), ['m/a', 'n/1'])
})
test('Nhãn mức chính xác của tọa độ', () => {
  assert.equal(precisionLabel({}), '')
  assert.equal(precisionLabel({ precision: 'diem' }), '')
  assert.equal(precisionLabel({ precision: 'so_nha' }), 'Theo số nhà')
  assert.equal(
    precisionLabel({ precision: 'tuyen_duong' }),
    'Vị trí gần đúng theo tuyến đường',
  )
  assert.equal(
    precisionLabel({ precision: 'khu_cong_nghiep' }),
    'Vị trí chung của khu công nghiệp',
  )
})
test('Chỉ ghi chú khi chưa xác minh tình trạng', () => {
  assert.equal(
    statusLabel({ status: 'chua_xac_minh' }),
    'Chưa xác minh tình trạng',
  )
  assert.equal(statusLabel({ status: 'hoat_dong' }), '')
  assert.equal(statusLabel({}), '')
})
test('Chi tiết công ty đủ dòng và đúng thứ tự', () => {
  assert.deepEqual(
    companyDetails({
      kind: 'biz',
      industry: 'Dệt may',
      industry_other: ['Bao bì', 'In ấn'],
      precision: 'khu_cong_nghiep',
      status: 'chua_xac_minh',
      old_address: 'Xã Cũ, huyện Cũ',
    }),
    [
      'Ngành: Dệt may',
      'Ngành phụ: Bao bì, In ấn',
      'Vị trí chung của khu công nghiệp',
      'Chưa xác minh tình trạng',
      'Địa chỉ cũ: Xã Cũ, huyện Cũ',
    ],
  )
})
test('Bỏ dòng trống, công ty luôn có dòng ngành', () => {
  assert.deepEqual(companyDetails({ kind: 'biz' }), ['Chưa rõ ngành'])
  assert.deepEqual(
    companyDetails({
      kind: 'biz',
      industry: null,
      industry_other: [''],
      precision: 'diem',
      status: 'hoat_dong',
      old_address: null,
    }),
    ['Chưa rõ ngành'],
  )
})
test('Điểm tiện ích không có dòng ngành', () => {
  assert.deepEqual(companyDetails({ kind: 'poi' }), [])
  assert.deepEqual(companyDetails({ kind: 'poi', precision: 'so_nha' }), [
    'Theo số nhà',
  ])
})

import test from 'node:test'
import assert from 'node:assert/strict'
import { sourceLink } from '../src/data/source.js'
import { validate } from '../src/data/validate.js'
import { layers } from '../src/map/layers.js'

const imported = {
  id: 'm/cong-ty-a1',
  name: 'A',
  commune_id: '07900',
  category: 'Doanh nghiệp',
  address: 'A',
  coordinate_source: 'Danh sách khu công nghiệp',
  source_url: 'https://example.com/danh-sach?trang=1',
  retrieved_at: '2026-12-27',
  precision: 'khu_cong_nghiep',
  status: 'chua_xac_minh',
}
const osm = {
  id: 'n/1',
  name: 'A',
  commune_id: '07900',
  category: 'Doanh nghiệp',
  address: 'A',
  coordinate_source: 'OSM',
}
const check = (properties, id = 'companies') =>
  validate(
    {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [105, 21] },
          properties,
        },
      ],
    },
    layers.find((l) => l.id === id),
  )

test('Mã OSM mở đúng bản ghi OpenStreetMap', () => {
  assert.deepEqual(sourceLink({ id: 'n/123' }), {
    href: 'https://www.openstreetmap.org/node/123',
    label: 'OpenStreetMap · n/123',
  })
  assert.deepEqual(sourceLink({ id: 'w/45' }), {
    href: 'https://www.openstreetmap.org/way/45',
    label: 'OpenStreetMap · w/45',
  })
})
test('Điểm nhập tay dùng liên kết nguồn, nhãn là tên miền', () => {
  assert.deepEqual(sourceLink(imported), {
    href: 'https://example.com/danh-sach?trang=1',
    label: 'example.com',
  })
  assert.equal(
    sourceLink({ ...imported, source_url: 'http://a.vn/x' }).href,
    'http://a.vn/x',
  )
})
test('Liên kết nguồn không hợp lệ thì không có href', () => {
  for (const source_url of [
    undefined,
    null,
    '',
    'abc',
    'https://',
    'javascript:alert(1)',
    ' JavaScript:alert(1)',
    'data:text/html,x',
    'ftp://a.vn/x',
    ['https://a.vn'],
  ])
    assert.equal(sourceLink({ ...imported, source_url }).href, null)
  for (const id of [undefined, 'r/1', 'n/1/../2', 'n/abc'])
    assert.equal(sourceLink({ id }).href, null)
})
test('Liên kết không thoát được khỏi thuộc tính href', () => {
  const { href } = sourceLink({
    ...imported,
    source_url: 'https://a.vn/"onclick="x?q="1"#"2"',
  })
  assert.ok(!href.includes('"'))
})

test('Nhận bản ghi nhập tay đủ trường ở cả hai lớp điểm', () => {
  assert.equal(check(imported), 1)
  assert.equal(check(imported, 'pois'), 1)
  for (const precision of ['diem', 'so_nha', 'tuyen_duong'])
    assert.equal(check({ ...imported, precision, status: 'hoat_dong' }), 1)
})
test('Bản ghi OSM không cần các trường mới', () => {
  assert.equal(check(osm), 1)
  assert.equal(check({ ...osm, id: 'w/2' }), 1)
})
test('Từ chối mã sai mẫu', () => {
  for (const id of ['m/', 'm/A', 'm/a_b', 'm/a b', 'r/1', 'n/a', 'x/m/a'])
    assert.throws(() => check({ ...imported, id }), id)
})
test('Từ chối bản ghi nhập tay thiếu hoặc sai trường', () => {
  const wrong = {
    source_url: ['abc', 'javascript:alert(1)', 'ftp://a.vn', '', null],
    retrieved_at: ['27/12/2026', '2026-02-30', '2026-13-01', '2026-1-1', null],
    precision: ['cap_xa', '', null],
    status: ['da_dong', '', null],
  }
  for (const [key, values] of Object.entries(wrong))
    for (const value of [undefined, ...values])
      assert.throws(
        () => check({ ...imported, [key]: value }),
        /Sai thuộc tính/,
        key + ' = ' + value,
      )
})
test('Kiểm tra kiểu của ngành chính và ngành phụ', () => {
  const good = { industry: 'Dệt may', industry_other: ['Bao bì'] }
  assert.equal(check({ ...imported, ...good }), 1)
  assert.equal(check({ ...osm, ...good }), 1)
  assert.equal(check({ ...osm, industry: null, industry_other: [] }), 1)
  for (const industry of ['', ' ', 5, ['Dệt may']])
    assert.throws(() => check({ ...osm, industry }))
  for (const industry_other of ['Bao bì', [1], [null], {}])
    assert.throws(() => check({ ...osm, industry_other }))
})

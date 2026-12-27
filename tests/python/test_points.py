"""Test cho quy trình nhập điểm. Mọi tên, tọa độ và khóa dưới đây là dữ liệu giả, trừ ranh xã trong bản chụp."""
import csv, json, subprocess, sys, tempfile, unittest, zipfile
from datetime import date
from pathlib import Path
import shapely as sh
from shapely.geometry import shape

root = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(root/'scripts'))
import geocode, import_points, osm_fetch
import points_lib as lib

categories = json.loads((root/'data/category-map.json').read_text('utf8'))
official = json.loads((root/'data/official.json').read_text('utf8'))
snapshot = zipfile.ZipFile(root/'data/snapshot.zip')
today = date(2026, 12, 27)
# Hai xã giả hình chữ nhật, chung cạnh ở kinh độ 105,1.
zones = lib.Zones({'00001': sh.box(105, 20.95, 105.1, 21.1), '00002': sh.box(105.1, 20.95, 105.2, 21.1)})
LON, LAT = lib.METRES


def row(**changes):
    base = dict(ma='thu-1', loai='cong_ty', ten='Công ty TNHH Thử Một', nhom='Doanh nghiệp', dia_chi='Số 1 Đường Thử, Xã Giả',
        kinh_do='105.05', vi_do='21.05', do_chinh_xac='diem', tinh_trang='hoat_dong', nguon='Nguồn thử',
        nguon_url='https://example.com/1', ngay_lay='2026-12-20', nguoi_nhap='Người Thử')
    return {**{c: '' for c in lib.COLUMNS}, **base, **changes}


def check(*rows, existing=()):
    return lib.check_table(list(rows), zones, categories, list(existing), today)


class Template(unittest.TestCase):
    def test_columns_f04_ac1(self):
        with open(root/'data/import/template.csv', encoding='utf-8-sig', newline='') as f:
            table = csv.DictReader(f)
            rows = list(table)
        self.assertEqual(table.fieldnames, lib.COLUMNS)
        for c in 'ma loai ten nhom dia_chi dia_chi_cu kinh_do vi_do do_chinh_xac nganh nganh_khac ma_so_thue tinh_trang nguon nguon_url ngay_lay nguoi_nhap'.split():
            self.assertIn(c, table.fieldnames)
        self.assertEqual(len(rows), 1)
        self.assertEqual(check(*rows), [])


class Commune(unittest.TestCase):
    def test_find_f04_ac2(self):
        self.assertEqual(zones.find(105.05, 21.05), '00001')
        self.assertEqual(zones.find(105.15, 21.05), '00002')
        self.assertIsNone(zones.find(105.5, 21.05))
        areas = json.loads(snapshot.read('areas.json'))['wards']['features']
        real = lib.Zones({f['properties']['code']: shape(f['geometry']) for f in areas})
        code = real.find(105.3446, 21.3389)
        self.assertEqual((code, official[code]), ('07894', 'Phường Nông Trang'))


class Table(unittest.TestCase):
    def test_three_states_f04_ac3(self):
        good, bad, unsure = check(row(), row(ma='thu-2', ten='Công ty Thử Hai', nhom='Nhóm lạ'),
            row(ma='thu-3', ten='Công ty Thử Ba', kinh_do=str(105.1-10/LON)))
        self.assertEqual([r['state'] for r in (good, bad, unsure)], ['dat', 'loi', 'ra_soat'])
        self.assertEqual((good['reasons'], good['code']), ([], '00001'))
        self.assertIn('nhom', bad['reasons'][0])
        self.assertIn('ranh', unsure['reasons'][0])
        self.assertIsNone(bad['record'])
        self.assertIsNone(unsure['record'])

    def test_outside_f04_ec1(self):
        r, = check(row(kinh_do='105.8542', vi_do='21.0285'))
        self.assertEqual((r['state'], r['record']), ('loi', None))
        self.assertIn('ngoài ranh tỉnh', r['reasons'][0])

    def test_near_border_f04_ec2(self):
        exact, = check(row(kinh_do='105.1'))
        self.assertEqual((exact['state'], exact['record']), ('ra_soat', None))
        self.assertIn('đúng trên ranh', exact['reasons'][0])
        near, far = check(row(kinh_do=str(105.1-10/LON)), row(ma='thu-2', ten='Khác hẳn', kinh_do=str(105.1-50/LON)))
        self.assertEqual((near['state'], far['state']), ('ra_soat', 'dat'))

    def test_swapped_f04_ec3(self):
        r, = check(row(kinh_do='21.05', vi_do='105.05'))
        self.assertEqual(r['state'], 'loi')
        self.assertIn('nhập ngược', r['reasons'][0])
        self.assertEqual((r['row']['kinh_do'], r['row']['vi_do']), ('21.05', '105.05'))

    def test_duplicate_name_f04_ec4(self):
        old = dict(id='n/1', name='CTY TNHH THỬ MỘT', group='Doanh nghiệp', code='00001', xy=[105.05, 21.05])
        before = json.dumps(old, ensure_ascii=False)
        near, = check(row(vi_do=str(21.05+50/LAT)), existing=[old])
        far, = check(row(vi_do=str(21.05+5000/LAT)), existing=[old])
        self.assertEqual((near['state'], far['state']), ('ra_soat', 'dat'))
        self.assertIn('n/1', near['reasons'][0])
        self.assertEqual(json.dumps(old, ensure_ascii=False), before)

    def test_missing_source_f04_ec5(self):
        for change in (dict(nguon_url=''), dict(nguon=''), dict(nguon_url='javascript:alert(1)'), dict(nguon_url='https://')):
            r, = check(row(**change))
            self.assertEqual((r['state'], r['record']), ('loi', None), change)
            self.assertIn('nguon', r['reasons'][0])

    def test_required_and_format(self):
        for change in (dict(ten=' '), dict(dia_chi=''), dict(ma='Có Dấu'), dict(ma=''), dict(loai='khac'), dict(ngay_lay='27/12/2026'),
                dict(ngay_lay='2027-01-01'), dict(tinh_trang=''), dict(do_chinh_xac=''), dict(nguoi_nhap=''), dict(kinh_do=''),
                dict(kinh_do='105,05'), dict(kinh_do='nan'), dict(loai='poi'), dict(ma_so_thue='001099000001')):
            r, = check(row(**change))
            self.assertEqual(r['state'], 'loi', change)
        poi, = check(row(loai='poi', nhom='Bưu điện', dia_chi=''))
        self.assertEqual(poi['state'], 'dat')

    def test_same_code_twice(self):
        states = [r['state'] for r in check(row(), row(ten='Tên khác', vi_do='21.02'))]
        self.assertEqual(states, ['loi', 'loi'])

    def test_import_again(self):
        first, = check(row())
        again, = check(row(), existing=[first['record']])
        self.assertEqual((again['state'], again['record']), ('dat', None))
        changed, = check(row(ten='Tên mới'), existing=[first['record']])
        self.assertEqual((changed['state'], changed['record']), ('loi', None))

    def test_approval_needs_reason(self):
        near = dict(kinh_do=str(105.1-10/LON))
        self.assertEqual(check(row(**near, da_duyet='co'))[0]['state'], 'ra_soat')
        r, = check(row(**near, da_duyet='co', ly_do='Đã đối chiếu bản đồ'))
        self.assertEqual((r['state'], r['record']['code']), ('dat', '00001'))
        self.assertEqual(check(row(nhom='Nhóm lạ', da_duyet='co', ly_do='x'))[0]['state'], 'loi')


class Company(unittest.TestCase):
    def test_commune_only_com_f03_ec1(self):
        r, = check(row(do_chinh_xac='cap_xa', da_duyet='co', ly_do='x'))
        self.assertEqual((r['state'], r['record']), ('loi', None))
        self.assertIn('cấp xã', r['reasons'][0])
        centre = zones.shapes['00001'].representative_point()
        r, = check(row(kinh_do=str(centre.x), vi_do=str(centre.y)))
        self.assertEqual(r['state'], 'ra_soat')

    def test_old_address_com_f03_ec2(self):
        r, = check(row(dia_chi_cu='Xã Cũ, Huyện Cũ', kinh_do='105.15'))
        self.assertEqual((r['record']['old_address'], r['record']['code']), ('Xã Cũ, Huyện Cũ', '00002'))

    def test_branches_com_f03_ec3(self):
        a = row(ma='cn-1', ma_so_thue='0100000001', ten='Chi nhánh Một')
        b = row(ma='cn-2', ma_so_thue='0100000001-002', ten='Chi nhánh Hai', kinh_do='105.15')
        waiting = check(a, b)
        self.assertEqual([r['state'] for r in waiting], ['ra_soat', 'ra_soat'])
        self.assertIn('m/cn-2', waiting[0]['reasons'][0])
        ok = dict(da_duyet='co', ly_do='Hai chi nhánh khác nơi')
        done = check({**a, **ok}, {**b, **ok})
        self.assertEqual([r['record']['id'] for r in done], ['m/cn-1', 'm/cn-2'])

    def test_record_fields(self):
        r, = check(row(nganh='May mặc', nganh_khac='Dệt; In', ma_so_thue='0100000001'))
        p = lib.properties(r['record'], 'Xã Giả')
        self.assertEqual(p, dict(id='m/thu-1', name='Công ty TNHH Thử Một', category='Doanh nghiệp', commune_id='00001',
            address='Số 1 Đường Thử, Xã Giả', street_known=True, coordinate_source='Nguồn thử', source_url='https://example.com/1',
            retrieved_at='2026-12-20', precision='diem', status='hoat_dong', industry='May mặc', industry_other=['Dệt', 'In'], old_address=None))
        self.assertNotIn('Người Thử', json.dumps(r['record'], ensure_ascii=False))
        lib.check_manual(r['record'], p)
        for key in ('source_url', 'retrieved_at', 'precision', 'status'):
            with self.assertRaises(ValueError):
                lib.check_manual(r['record'], {**p, key: None})


class Files(unittest.TestCase):
    def test_import_writes_clean_files(self):
        with tempfile.TemporaryDirectory() as d:
            table, out, report = Path(d)/'bang.csv', Path(d)/'imported.json', Path(d)/'report.csv'
            old = dict(id='m/cu', name='Bản cũ', group='Chợ', code='00002', xy=[105.18, 21.08])
            out.write_text(json.dumps([old], ensure_ascii=False), 'utf8')
            with open(table, 'w', encoding='utf-8-sig', newline='') as f:
                w = csv.DictWriter(f, lib.COLUMNS+['so_dien_thoai'], delimiter=';')
                w.writeheader()
                w.writerows([{**row(), 'so_dien_thoai': '0900000000'}, {**row(ma='thu-2', nguon=''), 'so_dien_thoai': ''}])
            counts = import_points.run(table, out, report, zones, {'00001': 'Xã Giả', '00002': 'Xã Hai'}, categories, [old], today)
            self.assertEqual(counts, dict(dat=1, ra_soat=0, loi=1))
            saved = json.loads(out.read_text('utf8'))
            self.assertEqual([p['id'] for p in saved], ['m/cu', 'm/thu-1'])
            self.assertEqual(saved[0], old)
            text = report.read_text('utf-8-sig')
            for secret in ('Người Thử', 'nguoi_nhap', '0900000000'):
                self.assertNotIn(secret, text+out.read_text('utf8'))
            self.assertIn('Xã Giả', text)

    def test_missing_column_stops(self):
        with tempfile.TemporaryDirectory() as d:
            table = Path(d)/'bang.csv'
            table.write_text('ma,ten\na,b\n', 'utf8')
            with self.assertRaisesRegex(ValueError, 'nguon_url'):
                import_points.read_table(table)

    def test_merge_stops_on_same_id(self):
        a, b = dict(id='n/1'), dict(id='m/a')
        self.assertEqual(lib.merge_points([a], [], [b]), [a, b])
        with self.assertRaisesRegex(ValueError, 'n/1'):
            lib.merge_points([a], [dict(id='n/1')], [b])


class Categories(unittest.TestCase):
    def test_every_source_group_is_mapped_poi_f04_ac3(self):
        allowed = categories['groups']['poi']+categories['groups']['cong_ty']
        self.assertLessEqual(set(categories['osm'].values()), set(allowed))
        tags = json.loads((root/'data/osm-review.json').read_text('utf8'))
        for p in json.loads(snapshot.read('points.json')):
            self.assertIn(p['group'], allowed)
            if p['group'] not in categories['groups']['cong_ty']:
                self.assertEqual(lib.regroup(p['group'], tags[p['id']], categories), lib.osm_group(tags[p['id']], categories), p['id'])
        for p in lib.read_osm_points(root/'data/osm-points.json'):
            self.assertIn(p['group'], allowed)

    def test_regroup_uses_tags_not_names(self):
        self.assertEqual(lib.regroup('Du lịch', {'tourism': 'hotel'}, categories), 'Lưu trú')
        self.assertEqual(lib.regroup('Du lịch', {'tourism': 'attraction', 'name': 'Khách sạn thử'}, categories), 'Du lịch')
        self.assertEqual(lib.regroup('Trường học', {'tourism': 'hotel'}, categories), 'Trường học')


class Osm(unittest.TestCase):
    def classify(self, elements, existing=(), recent=None):
        ids = {osm_fetch.key(e) for e in elements}
        return osm_fetch.classify(elements, ids if recent is None else recent, zones, categories, list(existing))

    def node(self, id, x=105.05, y=21.05, **tags):
        return dict(type='node', id=id, lon=x, lat=y, tags={k.replace('__', ':'): v for k, v in tags.items()})

    def test_duplicate_goes_to_review_poi_f04_ec1(self):
        old = dict(id='n/9', name='Quán Thử', group='Ăn uống', code='00001', xy=[105.05, 21.05])
        points, review, _ = self.classify([self.node(1, y=21.05+50/LAT, amenity='cafe', name='QUÁN THỬ'),
            self.node(2, y=21.09, amenity='cafe', name='Quán Thử'), self.node(3, x=105.15, y=21.05, amenity='cafe', name='Tiệm Khác')], [old])
        self.assertEqual([p['id'] for p in points], ['n/2', 'n/3'])
        self.assertEqual(review[0]['id'], 'n/1')
        self.assertIn('n/9', review[0]['reason'])

    def test_review_reasons(self):
        cases = [self.node(1, amenity='cafe', name='Cà phê'), self.node(2, x=105.1-10/LON, amenity='bank', name='Ngân hàng Thử'),
            self.node(3, amenity='cafe', name='Quán Đóng', disused='yes'), self.node(4, office='insurance', name='Văn phòng Lạ', y=21.02),
            self.node(5, tourism='guest_house', name='nha ghi guest house', y=21.03)]
        points, review, _ = self.classify(cases)
        self.assertEqual(points, [])
        self.assertEqual([r['kind'] for r in review], ['ten_mo_ho', 'gan_ranh', 'da_dong', 'khong_ro_loai', 'ten_mo_ho'])

    def test_old_object_of_known_group(self):
        points, review, _ = self.classify([self.node(1, amenity='school', name='Trường Thử Nghiệm')], recent=set())
        self.assertEqual((points, review[0]['kind']), ([], 'da_loai_truoc'))
        points, review, _ = self.classify([self.node(1, amenity='cafe', name='Quán Thử Nghiệm')], recent=set())
        self.assertEqual((len(points), review), (1, []))

    def test_company_rules(self):
        take = [self.node(1, office='company', name='Alpha Thử', y=21.01), self.node(2, name='Công ty TNHH Beta', y=21.02),
            self.node(3, man_made='works', name='Gamma', y=21.03), self.node(4, name='Nhà máy Delta', landuse='industrial', y=21.04)]
        drop = [self.node(5, landuse='industrial', name='Khu công nghiệp Thử'), self.node(6, office='government', name='Chi cục Thử'),
            self.node(7, highway='bus_stop', name='Công ty Beta'), self.node(8, x=106, name='Công ty Xa')]
        vague = [self.node(9, landuse='industrial', name='Vùng Thử', y=21.06), self.node(10, name='công ty thử, phường giả', y=21.07),
            self.node(11, office='company', name='Khu làm việc Thử', y=21.08)]
        points, review, dropped = self.classify(take+drop+vague)
        self.assertEqual([(p['id'], p['group']) for p in points],
            [('n/1', 'Doanh nghiệp'), ('n/2', 'Doanh nghiệp'), ('n/3', 'Nhà máy'), ('n/4', 'Nhà máy')])
        self.assertEqual([r['kind'] for r in review], ['khong_ro_loai', 'ten_mo_ho', 'ten_mo_ho'])
        self.assertEqual(sum(dropped.values()), 4)

    def test_similar_names_and_shapes(self):
        square = [dict(lon=x, lat=y) for x, y in [(105.05, 21.05), (105.051, 21.05), (105.051, 21.051), (105.05, 21.051), (105.05, 21.05)]]
        hotel = dict(type='way', id=1, geometry=square, tags=dict(tourism='hotel', name='Khách sạn Thử Vàng'))
        points, review, _ = self.classify([hotel, self.node(2, x=105.0505, y=21.0505, tourism='guest_house', name='Tên Khác Hẳn'),
            self.node(3, y=21.052, tourism='guest_house', name='Thử Vàng Homestay')])
        # Điểm được xét trước vùng, nên vùng trùng với hai điểm mới là đối tượng phải xem lại.
        self.assertEqual([p['id'] for p in points], ['n/2', 'n/3'])
        self.assertEqual(points[0]['group'], 'Lưu trú')
        self.assertEqual([(r['id'], r['kind']) for r in review], [('w/1', 'nghi_trung')])
        self.assertIn('nằm trong cùng một vùng', review[0]['reason'])
        self.assertIn('n/3 Thử Vàng Homestay: tên gần giống', review[0]['reason'])

    def test_name_against_type_and_place(self):
        cases = [self.node(1, y=21.01, amenity='cafe', name='Thử Homestay'), self.node(2, y=21.02, tourism='hostel', name='Vĩnh Yên , Vĩnh Phúc'),
            self.node(3, y=21.03, tourism='hostel', name='Nhà riêng'), self.node(4, y=21.04, amenity='restaurant', name='Local restaurant. Cheap and good!'),
            self.node(5, y=21.05, tourism='hostel', name='Quán Thử Homestay'), self.node(6, y=21.053, tourism='motel', name='quán thử homestay')]
        points, review, _ = self.classify(cases)
        self.assertEqual([p['id'] for p in points], ['n/5'])
        self.assertEqual([r['kind'] for r in review], ['khong_ro_loai', 'ten_mo_ho', 'ten_mo_ho', 'ten_mo_ho', 'nghi_trung'])

    def test_person_can_approve(self):
        near = self.node(2, x=105.1-10/LON, amenity='bank', name='Ngân hàng Thử')
        approved = {'n/2': dict(group='Ngân hàng', reason='Đã đối chiếu')}
        points, review, _ = osm_fetch.classify([near], {'n/2'}, zones, categories, [], approved)
        self.assertEqual([p['id'] for p in points], ['n/2'])
        self.assertEqual(review[0]['kind'], 'gan_ranh')


class Geocode(unittest.TestCase):
    key = 'KHOA+GIA/123=='

    def test_errors_hide_key(self):
        def broken(url):
            raise OSError('không mở được '+url+' với '+self.key)
        waits = []
        with self.assertRaises(geocode.GeocodeError) as error:
            geocode.ask('1 Đường Thử', self.key, broken, waits.append)
        text = str(error.exception)
        self.assertIn('***', text)
        for form in geocode.key_forms(self.key):
            self.assertNotIn(form, text)
        self.assertIsNone(error.exception.__cause__)
        self.assertTrue(error.exception.__suppress_context__)
        self.assertEqual(len(waits), 2)

    def test_curl_failure_hides_key(self):
        class Result:
            returncode, stdout, stderr = 22, b'', ('curl: (22) https://x/?key='+Geocode.key).encode()
        seen = []
        original = subprocess.run
        subprocess.run = lambda command, **options: seen.append(command) or Result
        try:
            with self.assertRaises(geocode.GeocodeError) as error:
                geocode.ask('1 Đường Thử', self.key, wait=lambda s: None)
        finally:
            subprocess.run = original
        self.assertNotIn(self.key, str(error.exception)+str(seen))

    def test_result_waits_for_approval(self):
        answer = [dict(lon='105.15', lat='21.05', display_name='Nơi Thử', type='house')]
        rows, cache = [row(kinh_do='', vi_do='', dia_chi='1 Đường Thử, Xã Một'), row(ma='co-san')], {}
        calls = []
        def ask(q):
            calls.append(q)
            return answer
        names = {'00001': 'Xã Một', '00002': 'Xã Hai'}
        found = geocode.propose(rows, ask, cache, zones, names)
        self.assertEqual(len(found), 1)
        r = found[0]
        self.assertEqual((r['trang_thai'], r['khop_xa'], r['kinh_do'], r['de_xuat_kinh_do']), ('cho_duyet', 'khong', '', 105.15))
        geocode.propose(rows, ask, cache, zones, names)
        self.assertEqual(len(calls), 1)
        self.assertNotIn('nguoi_nhap', r)


if __name__ == '__main__':
    unittest.main()

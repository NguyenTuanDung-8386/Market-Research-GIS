"""Test phép ghép tên đường. Mọi tên và hình học trong file này là dữ liệu giả."""
import sys, unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / 'scripts'))
import road_names as rn

LON, LAT = 105.3, 21.3


def line(*points):
    """Đổi điểm tính bằng mét quanh một gốc trong tỉnh sang kinh vĩ độ."""
    return [[LON + x / rn.METRES[0], LAT + y / rn.METRES[1]] for x, y in points]


def road(points, level=1, name=None, id='1'):
    return dict(type='Feature', properties=dict(id=id, level=level, name=name),
                geometry=dict(type='LineString', coordinates=line(*points)))


def way(id, points, highway='secondary', **tags):
    return dict(type='way', id=id, tags=dict(highway=highway, **tags),
                geometry=[dict(lon=x, lat=y) for x, y in line(*points)])


class MatchTest(unittest.TestCase):
    def test_parallel_30_m_is_rejected(self):
        got = rn.match([road([(0, 30), (100, 30)])], [way(1, [(0, 0), (100, 0)], name='Giả A')])
        self.assertEqual(got, {})

    def test_90_percent_overlap_is_accepted(self):
        got = rn.match([road([(0, 0), (100, 0)])], [way(1, [(0, 0), (86, 0)], name='Giả A', ref='X.1')])
        # Vùng đệm kéo dài thêm 4 m ở đầu đường nên phần trùng là 90 m.
        self.assertEqual(got, {'1': dict(name='Giả A', ref='X.1', way='w/1')})

    def test_70_percent_overlap_is_rejected(self):
        got = rn.match([road([(0, 0), (100, 0)])], [way(1, [(0, 0), (66, 0)], name='Giả A')])
        self.assertEqual(got, {})

    def test_longest_overlap_wins(self):
        short = way(1, [(0, 0), (85, 0)], name='Giả ngắn')
        long = way(2, [(0, 2), (100, 2)], name='Giả dài')
        for ways in ([short, long], [long, short]):
            self.assertEqual(rn.match([road([(0, 0), (100, 0)])], ways)['1']['way'], 'w/2')

    def test_equal_overlap_takes_the_nearer_way(self):
        near = way(9, [(0, 1), (100, 1)], name='Giả gần')
        far = way(2, [(0, 3), (100, 3)], name='Giả xa')
        for ways in ([near, far], [far, near]):
            self.assertEqual(rn.match([road([(0, 0), (100, 0)])], ways)['1']['way'], 'w/9')

    def test_existing_name_is_kept(self):
        got = rn.match([road([(0, 0), (100, 0)], name='Tên cũ')], [way(1, [(0, 0), (100, 0)], name='Giả A')])
        self.assertEqual(got, {})

    def test_reverse_direction_is_accepted(self):
        got = rn.match([road([(100, 0), (0, 0)])], [way(1, [(0, 0), (100, 0)], ref='X.1')])
        self.assertEqual(got, {'1': dict(name=None, ref='X.1', way='w/1')})

    def test_short_crossing_road_is_rejected(self):
        got = rn.match([road([(50, 0), (50, 4)])], [way(1, [(0, 0), (100, 0)], name='Giả A')])
        self.assertEqual(got, {})

    def test_alley_beside_highway_is_rejected(self):
        got = rn.match([road([(0, 3), (100, 3)], level=2)], [way(1, [(0, 0), (100, 0)], 'trunk', name='Giả A')])
        self.assertEqual(got, {})

    def test_parallel_carriageway_8_m_is_rejected(self):
        got = rn.match([road([(0, 8), (100, 8)])], [way(1, [(0, 0), (100, 0)], name='Giả A')])
        self.assertEqual(got, {})

    def test_proposed_road_is_skipped(self):
        got = rn.match([road([(0, 0), (100, 0)], level=2)], [way(1, [(0, 0), (100, 0)], 'proposed', name='Giả A')])
        self.assertEqual(got, {})

    def test_link_belongs_to_level_2(self):
        ways = [way(1, [(0, 0), (100, 0)], 'primary_link', name='Giả A')]
        self.assertEqual(rn.match([road([(0, 0), (100, 0)], level=0)], ways), {})
        self.assertIn('1', rn.match([road([(0, 0), (100, 0)], level=2)], ways))

    def test_fingerprint_follows_order_but_not_names(self):
        a, b = road([(0, 0), (100, 0)]), road([(0, 30), (100, 30)], id='2')
        first = rn.fingerprint([a, b])
        self.assertNotEqual(first, rn.fingerprint([b, a]))
        a['properties']['name'] = 'Giả A'
        self.assertEqual(first, rn.fingerprint([a, b]))

    def test_multilinestring_is_matched(self):
        item = road([(0, 0), (100, 0)])
        item['geometry'] = dict(type='MultiLineString', coordinates=[line((0, 0), (40, 0)), line((50, 0), (100, 0))])
        self.assertIn('1', rn.match([item], [way(1, [(0, 0), (100, 0)], name='Giả A')]))

    def test_no_ways(self):
        self.assertEqual(rn.match([road([(0, 0), (100, 0)])], []), {})


if __name__ == '__main__':
    unittest.main()

"""Test lớp khu công nghiệp. Mọi tên và hình học trong file này là dữ liệu giả."""
import sys, unittest
from pathlib import Path

from shapely.geometry import box

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / 'scripts'))
import industrial as ind

COMMUNES = [('00001', box(105, 21, 105.1, 21.1)), ('00002', box(105.1, 21, 105.2, 21.1))]


def way(x1, x2, name='Khu công nghiệp Giả', id=1, landuse='industrial'):
    ring = [(x1, 21.02), (x2, 21.02), (x2, 21.03), (x1, 21.03), (x1, 21.02)]
    return dict(type='way', id=id, tags=dict(name=name, landuse=landuse), geometry=[dict(lon=x, lat=y) for x, y in ring])


def build(*ways): return [f['properties'] for f in ind.build(ways, COMMUNES, '2026-01-01')]


class IndustrialTest(unittest.TestCase):
    def test_split_park_lists_larger_commune_first(self):
        self.assertEqual(build(way(105.09, 105.13))[0]['commune_ids'], ['00002', '00001'])

    def test_small_overlap_is_ignored(self):
        self.assertEqual(build(way(105.05, 105.101))[0]['commune_ids'], ['00001'])

    def test_clipped_to_province(self):
        inside, crossing = build(way(105, 105.01), way(104.99, 105.01, id=2))
        self.assertEqual(inside['area_ha'], crossing['area_ha'])
        self.assertEqual(build(way(104, 104.01)), [])

    def test_only_named_parks(self):
        self.assertEqual(build(way(105.01, 105.02, 'Nhà máy Giả'), way(105.01, 105.02, landuse='retail')), [])
        self.assertEqual(build(way(105.01, 105.02, 'Cụm công nghiệp Giả'))[0]['kind'], 'Cụm công nghiệp')

    def test_workers_are_never_guessed(self):
        self.assertIsNone(build(way(105.01, 105.02))[0]['workers'])


if __name__ == '__main__': unittest.main()

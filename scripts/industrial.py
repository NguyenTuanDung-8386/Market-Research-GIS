"""Tạo lớp khu và cụm công nghiệp từ bản thô OSM. Cách dùng: python scripts/industrial.py [thư mục ra]

Đọc data/raw/phu-tho/overpass-points.json do osm_fetch.py tải về. Chỉ lấy ranh có tên, không ước lượng số lao động.
"""
import json, math, sys
from pathlib import Path
from shapely import STRtree, make_valid
from shapely.geometry import Polygon, mapping, shape
from shapely.ops import unary_union

RAW = Path('data/raw/phu-tho/overpass-points.json')
DATA = Path('public/data/phu-tho')
KINDS = {'khu công nghiệp': 'Khu công nghiệp', 'cụm công nghiệp': 'Cụm công nghiệp'}
# Ranh xã là bản giản lược. Phần lấn sang xã bên dưới mức này coi là sai số ranh.
MIN_SHARE = 0.05


def kind_of(tags):
    name = tags.get('name', '').strip().lower()
    if tags.get('landuse') != 'industrial': return None
    return next((v for k, v in KINDS.items() if name.startswith(k)), None)


def hectares(g):
    """Diện tích gần đúng, đủ cho vùng nhỏ vài km."""
    return g.area * 111.32 * math.cos(math.radians(g.centroid.y)) * 110.7 * 100


def build(elements, communes, retrieved):
    """communes: danh sách (mã xã, hình). Trả về các đối tượng GeoJSON, xếp theo mã OSM."""
    codes, shapes = zip(*communes)
    tree, province = STRtree(shapes), unary_union(shapes)
    out = []
    for e in sorted(elements, key=lambda e: e['id']):
        kind = kind_of(e.get('tags', {}))
        if not kind or e['type'] != 'way' or len(e.get('geometry', [])) < 4: continue
        g = make_valid(Polygon([(p['lon'], p['lat']) for p in e['geometry']])).intersection(province)
        if g.geom_type not in ('Polygon', 'MultiPolygon') or not g.area: continue
        shares = [(g.intersection(shapes[i]).area / g.area, codes[i]) for i in tree.query(g, 'intersects')]
        inside = [code for share, code in sorted(shares, reverse=True) if share >= MIN_SHARE]
        out.append(dict(type='Feature', properties=dict(id=f"w/{e['id']}", name=e['tags']['name'].strip(), kind=kind,
            area_ha=round(hectares(g)), commune_ids=inside, workers=None, retrieved_at=retrieved), geometry=mapping(g)))
    return out


if __name__ == '__main__':
    raw = json.loads(RAW.read_text('utf8'))
    communes = [(f['properties']['commune_id'], shape(f['geometry'])) for f in json.loads((DATA/'communes.geojson').read_text('utf8'))['features']]
    features = build(raw['elements'], communes, raw['osm3s']['timestamp_osm_base'][:10])
    target = Path(sys.argv[1]) if len(sys.argv) > 1 else DATA
    (target/'industrial.geojson').write_text(json.dumps(dict(type='FeatureCollection', features=features), ensure_ascii=False), 'utf8')
    print(len(features), 'khu và cụm công nghiệp')

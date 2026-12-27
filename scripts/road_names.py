"""Đo và ghép tên, số hiệu đường từ OpenStreetMap cho các đoạn chưa có tên. Cần shapely 2.x và curl.exe.

Dùng: python scripts/road_names.py [--measure]
--measure chỉ in số đo, không ghi data/road-names.json.
"""
import hashlib, json, subprocess, sys, time
from collections import Counter
from pathlib import Path

import numpy as np
import shapely as sh

ROADS = Path('public/data/phu-tho/roads.geojson')
RAW = Path('data/raw/phu-tho')
OUT = Path('data/road-names.json')
API = 'https://overpass-api.de/api/interpreter'
AGENT = 'road-name-check/1.0'
MIN_ADDED = 500

# Cùng phép chiếu gần đúng với audit.py: mét trên một độ kinh và một độ vĩ.
METRES = np.array([103950, 111195])
# Plan đề xuất vùng đệm 10 m. Kiểm từng đoạn thấy mức đó nhận nhầm làn song song cách khoảng 8 m
# và đoạn nối ngắn ở giao lộ, nên siết còn 4 m.
BUFFER = 4       # mét
OVERLAP = 0.8    # tỷ lệ chiều dài đoạn nằm trong vùng đệm
ALONG = 0.9      # quãng tiến dọc đường OSM so với phần trùng, chặn đường cắt ngang hoặc chéo
SKIP = {'proposed', 'construction'}  # đường dự kiến hoặc đang xây nằm ngoài phạm vi module
# Cấp đường của bản chụp ứng với thẻ highway, đối chiếu từ các đoạn trùng mọi đỉnh với đường OSM.
# Nhánh nối (motorway_link, primary_link...) và mọi loại còn lại thuộc cấp 2.
LEVELS = dict(motorway=0, trunk=0, primary=0, secondary=1, tertiary=1)


def level_of(highway):
    return LEVELS.get(highway, 2)


def project(geometries):
    return sh.transform(geometries, lambda xy: xy * METRES)


def parse_ways(elements):
    """Bỏ đường trùng mã giữa các ô tải, đường không có tên lẫn số hiệu, và sắp theo mã."""
    ways = {}
    for e in elements:
        tags = e.get('tags', {})
        name = (tags.get('name') or '').strip() or None
        ref = (tags.get('ref') or '').strip() or None
        points = [(p['lon'], p['lat']) for p in e.get('geometry', []) if p]
        if (name or ref) and len(points) > 1 and tags['highway'] not in SKIP:
            ways[e['id']] = dict(id=e['id'], name=name, ref=ref, highway=tags['highway'], points=points)
    return [ways[k] for k in sorted(ways)]


def candidates(features, ways):
    """Mọi cặp (đoạn, đường) đạt đủ điều kiện hình học và cấp đường, tốt nhất đứng trước."""
    if not features or not ways:
        return np.empty((0, 5))
    segments = project(sh.from_geojson([json.dumps(f['geometry']) for f in features]))
    lines = project(np.array([sh.LineString(w['points']) for w in ways]))
    s, w = sh.STRtree(lines).query(segments, predicate='dwithin', distance=BUFFER)
    level = np.array([f['properties']['level'] for f in features])
    same = level[s] == np.array([level_of(x['highway']) for x in ways])[w]
    s, w = s[same], w[same]
    length = sh.length(segments)
    zones = np.empty(len(lines), dtype=object)
    used = np.unique(w)
    zones[used] = sh.buffer(lines[used], BUFFER)
    shared = sh.length(sh.intersection(segments[s], zones[w]))
    keep = shared >= OVERLAP * length[s]
    s, w, shared = s[keep], w[keep], shared[keep]
    # Quãng tiến dọc đường OSM giữa hai đầu mỗi phần của đoạn. Trị tuyệt đối nên không phụ thuộc chiều vẽ.
    parts, owner = sh.get_parts(segments[s], return_index=True)
    ends = [sh.line_locate_point(lines[w][owner], sh.get_point(parts, i)) for i in (0, -1)]
    along = np.bincount(owner, np.abs(ends[0] - ends[1]), minlength=len(s))
    # Đoạn nằm lệch bao xa: khoảng cách lớn nhất tại các đỉnh.
    xy, index = sh.get_coordinates(segments[s], return_index=True)
    away = np.zeros(len(s))
    np.maximum.at(away, index, sh.distance(sh.points(xy), lines[w][index]))
    keep = along >= ALONG * shared
    rows = np.column_stack([s, w, shared / length[s], along / shared, away])[keep]
    # Trùng dài nhất trước (làm tròn 0,1 m), rồi gần hơn, rồi mã đường nhỏ hơn.
    return rows[np.lexsort((w[keep], np.round(away[keep], 2), -np.round(shared[keep], 1), s[keep]))]


def match(features, elements):
    """Trả về {id đoạn: {name, ref, way}} cho các đoạn chưa có tên."""
    ways = parse_ways(elements)
    unnamed = [f for f in features if not f['properties']['name']]
    result = {}
    for s, w, *_ in candidates(unnamed, ways):
        way = ways[int(w)]
        result.setdefault(unnamed[int(s)]['properties']['id'],
                          dict(name=way['name'], ref=way['ref'], way='w/' + str(way['id'])))
    return result


def fingerprint(features):
    """Mã băm của id và hình học. Không tính tên, nên thêm tên không làm đổi mã."""
    digest = hashlib.sha256()
    for f in features:
        digest.update((f['properties']['id'] + json.dumps(f['geometry']['coordinates'])).encode())
    return digest.hexdigest()


def download(bounds):
    """Tải theo bốn ô. Ô nào đã có bản thô thì dùng lại."""
    RAW.mkdir(parents=True, exist_ok=True)
    west, south, east, north = bounds
    x, y = (west + east) / 2, (south + north) / 2
    boxes = [(south, west, y, x), (south, x, y, east), (y, west, north, x), (y, x, north, east)]
    elements = []
    for i, box in enumerate(boxes, 1):
        file = RAW / f'road-names-{i}.json'
        if not file.exists():
            query = ('[out:json][timeout:120];way["highway"][~"^(name|ref)$"~"."](%s);out tags geom;'
                     % ','.join(f'{v:.6f}' for v in box))
            for attempt in range(5):
                run = subprocess.run(['curl.exe', '-fsS', '--compressed', '--max-time', '180', '-A', AGENT,
                                      '--data-urlencode', 'data=' + query, API], capture_output=True)
                if run.returncode == 0 and b'"remark"' not in run.stdout:
                    break
                print('Overpass chưa trả lời, chờ rồi thử lại:', run.stderr.decode('utf8', 'replace').strip(), flush=True)
                time.sleep(30 * (attempt + 1))
            else:
                raise SystemExit('Không tải được ô ' + str(i))
            json.loads(run.stdout)
            file.write_bytes(run.stdout)
            time.sleep(5)
        data = json.loads(file.read_text('utf8'))
        print('Ô', i, len(data['elements']), 'đường, OSM lúc', data['osm3s']['timestamp_osm_base'], flush=True)
        elements += data['elements']
    return elements


def main():
    features = json.loads(ROADS.read_text('utf8'))['features']
    bounds = sh.total_bounds(sh.from_geojson([json.dumps(f['geometry']) for f in features]))
    names = match(features, download(bounds))
    levels = {f['properties']['id']: f['properties']['road_type'] for f in features}
    print('Thêm được', len(names), 'đoạn')
    for label, test in [('có name', lambda v: v['name']), ('có ref', lambda v: v['ref']),
                        ('chỉ có ref', lambda v: not v['name'])]:
        print(label, dict(Counter(levels[k] for k, v in names.items() if test(v))))
    if '--measure' in sys.argv:
        return
    if len(names) < MIN_ADDED:
        print('Dưới ngưỡng', MIN_ADDED, 'đoạn nên không ghi', OUT)
        return
    # id là số thứ tự, nên kèm số đoạn và mã băm hình học để phát hiện khi roads.geojson đổi thứ tự.
    data = dict(roads=dict(count=len(features), sha256=fingerprint(features)), names=names)
    OUT.write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':')) + '\n', 'utf8')
    print('Đã ghi', OUT)


if __name__ == '__main__':
    main()

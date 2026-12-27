"""Tải điểm mới từ OpenStreetMap qua Overpass. Cách dùng: python scripts/osm_fetch.py [--tai-lai]

Bản thô nằm trong data/raw/phu-tho/, có sẵn thì dùng lại. Kết quả: data/osm-points.json và data/import/osm-review-needed.csv.
Gọi curl.exe vì Python 3.14 trên Windows có thể báo lỗi chứng chỉ, giống osm-check.py. Không lấy thông tin người đóng góp.
"""
import argparse, csv, json, re, subprocess, sys, time
from collections import Counter
from datetime import date
from pathlib import Path
import shapely as sh
import points_lib as lib

SERVER = 'https://overpass-api.de/api/interpreter'
RAW = Path('data/raw/phu-tho')
SNAPSHOT_TIME = '2026-12-13T20:00:00Z'  # Trước mốc của bản OSM đã dùng cho data/snapshot.zip.
WAITS = [30, 60, 120, 180]
REVIEW_FILE = Path('data/import/osm-review-needed.csv')
REVIEW = ['ma_osm', 'ten', 'nhom', 'ten_xa', 'kinh_do', 'vi_do', 'loai_ly_do', 'ly_do', 'the_osm', 'lien_ket', 'da_duyet', 'ly_do_duyet']
# Chỉ giữ thẻ cần cho phân nhóm và địa chỉ. Không giữ số điện thoại, email.
KEEP = ['addr:housenumber', 'addr:street', 'addr:full', 'office', 'amenity', 'shop', 'tourism', 'man_made', 'industrial', 'landuse', 'power']
# Các loại đã được trích hết trong bản chụp.
KNOWN = ['amenity='+v for v in 'school fuel hospital college marketplace university clinic pharmacy bank'.split()]
KNOWN += ['tourism='+v for v in 'attraction museum hotel'.split()]+['shop='+v for v in 'supermarket convenience mall'.split()]
COMPANY = {'Doanh nghiệp', 'Nhà máy'}
SCHOOLS = {'Trường học', 'Mầm non', 'Cao đẳng', 'Đại học'}
COMPANY_M = 2000  # Tọa độ công ty trong OSM hay lệch xa, nên tìm tên gần giống trong khoảng rộng hơn.
SAME_NAME_M = 1000  # Cùng tên, cùng nhóm, cùng xã trong khoảng này cũng nghi là một nơi được vẽ hai lần.
NOT_BUSINESS = {'government', 'political_party', 'union', 'association', 'ngo', 'diplomatic', 'educational_institution', 'religion'}
TYPES = r'\b(khach san|nha nghi|nha khach|hotel|motel|hostel|homestay|home stay|guest ?house|resort|nha hang|restaurant|quan an|quan com|quan|an uong|com binh dan'\
    r'|com pho|com|pho|bun|cafe|caffe|ca phe|cf|coffee|tra sua|bia hoi|truong|mam non|mau giao|mam|non|tieu hoc|thcs|thpt|buu dien|buu cuc|post office'\
    r'|ngan hang|bank|nha thuoc|hieu thuoc|quay thuoc|cho|cay xang|tram xang|xang dau|sieu thi|tap hoa|nha may|xi nghiep|nha xuong|xuong|nuoc|va)\b'
GENERIC = r'\b(nga nghi|nha ghi|nha rieng|sign|local|cheap|food|places?|good|and|karaoke|breakfast|banh mi|banh my|house)\b'
LODGING = r'\b(khach san|nha nghi|hotel|motel|hostel|homestay|home stay|guest ?house|resort)\b'
EATING = r'\b(nha hang|restaurant|quan an|quan|cafe|ca phe|coffee)\b'
PLACES = {'vinh yen', 'vinh phuc', 'viet tri', 'phu tho', 'phuc yen', 'hoa binh', 'tam dao', 'mai chau', 'viet nam', 'vietnam'}
NAME = 'công ty|cong ty|cty|tnhh|nhà máy|nha may|xí nghiệp|xi nghiep|company|factory|co\\\\.,? ?ltd|jsc'


def query(area, categories, extra='', output='out tags geom;'):
    """Truy vấn trong đa giác area, danh sách [kinh độ, vĩ độ]."""
    place = '(poly:"'+' '.join(f'{y:.4f} {x:.4f}' for x, y in area)+'")'
    values = {}
    for k in categories['osm']: values.setdefault(k.split('=')[0], []).append(k.split('=')[1])
    rules = [f'["{k}"~"^({"|".join(v)})$"]' for k, v in values.items()]
    rules += ['["office"]', '["man_made"="works"]', '["industrial"]', '["landuse"="industrial"]', '["building"~"^(industrial|factory)$"]', f'["name"~"{NAME}",i]']
    body = ''.join(f'nwr["name"]{r}{extra}{place};' for r in rules)
    return f'[out:json][timeout:170];({body});{output}'


def download(text, path):
    """Hỏi Overpass một lần rồi lưu. Khi máy chủ bận thì chờ lâu dần."""
    for wait in [*WAITS, None]:
        p = subprocess.run(['curl.exe', '-sS', '--max-time', '200', '-A', 'osm-point-fetch/1.0', '-w', '\n%{http_code}', '--data-urlencode', 'data@-', SERVER],
            input=text.encode(), capture_output=True)
        raw, _, code = p.stdout.rpartition(b'\n')
        if code == b'200':
            data = json.loads(raw)
            if 'remark' not in data: break
            code = data['remark'].encode()
        elif code not in (b'429', b'504', b'000', b''): sys.exit(f'Overpass trả mã {code.decode()}: {raw[:300].decode("utf8", "replace")}')
        if wait is None: sys.exit('Overpass vẫn bận, hãy chạy lại sau: '+code.decode()+' '+p.stderr.decode('utf8', 'replace'))
        print('Overpass bận,', code.decode(), 'chờ', wait, 'giây', flush=True)
        time.sleep(wait)
    data['retrieved_at'] = date.today().isoformat()
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, ensure_ascii=False), 'utf8')
    return data


def key(e):
    return e['type'][0]+'/'+str(e['id'])


def is_closed(tags):
    if any(tags.get(k) == 'yes' for k in ('disused', 'abandoned', 'demolished')) or tags.get('opening_hours') in ('closed', 'off'): return True
    if any(k.startswith(('disused:', 'abandoned:', 'was:', 'demolished:', 'razed:')) for k in tags): return True
    return bool(re.search(r'\b(bo hoang|da dong cua|dong cua|ngung hoat dong|da giai the)\b', lib.plain(tags['name'])))


def company_group(tags):
    """Trả (nhóm, cách xử lý). Cách xử lý: nhan, loai hoặc xem."""
    name = lib.plain(tags['name'])
    if tags.get('office') in NOT_BUSINESS or 'government' in tags: return None, 'loai'
    if 'highway' in tags or 'public_transport' in tags: return None, 'loai'
    if re.match(r'(khu|cum|ban quan ly( cac)? khu) cong nghiep\b|(kcn|ccn)\b', name): return None, 'loai'
    works = tags.get('man_made') in ('works', 'water_works') or tags.get('power') == 'plant' or tags.get('industrial') == 'factory'
    if works or re.match(r'(nha may|xi nghiep|xuong)\b', name):
        clear = works or not ('man_made' in tags or 'amenity' in tags)
        return 'Nhà máy', 'nhan' if clear else 'xem'
    named = re.match(r'(cong ty|cty|ctcp|cttnhh|tap doan|tong cong ty)\b', name) or re.search(r'\b(tnhh|company|co ltd|jsc|factory)\b', name)
    made = tags.get('industrial') not in (None, 'port', 'depot', 'warehouse', 'yes')
    if named or made or tags.get('office') == 'company': return 'Doanh nghiệp', 'nhan'
    return None, 'xem'


def is_vague(tags, group):
    """Tên chỉ là loại hình, quá ngắn, là tên kho nhập hàng loạt hoặc lẫn địa chỉ."""
    name = lib.plain(tags['name'])
    if len(name) < 3 or not re.search('[a-z]', name) or name.startswith('warehouse'): return True
    if not core(re.sub(GENERIC, ' ', name)) or not re.sub(GENERIC, ' ', re.sub(TYPES, ' ', name)).strip(): return True
    if group == 'Lưu trú' and re.match(r'nha (rieng|o)\b', name): return True
    # Tên chỉ là địa danh, ví dụ "Vĩnh Yên, Vĩnh Phúc".
    if ',' in tags['name'] and group not in COMPANY and all(lib.plain(t) in PLACES for t in tags['name'].split(',') if t.strip()): return True
    if group in COMPANY: return ',' in tags['name'] or bool(re.match(r'(khu|ctrinh|cong trinh)\b', name))
    return False


def wrong_type(tags, group):
    """Tên cho thấy loại khác với thẻ, ví dụ homestay nhưng gắn thẻ nhà hàng."""
    name = lib.plain(tags['name'])
    sleep, eat = re.search(LODGING, name), re.search(EATING, name)
    return bool(group == 'Ăn uống' and sleep or group == 'Lưu trú' and eat and not sleep)


def core(name):
    """Các từ riêng trong tên, bỏ từ chỉ loại hình."""
    return set(re.sub(TYPES, ' ', lib.norm_name(name)).split())


def similar(p, outline, q, other):
    """Nghi cùng một nơi dù tên không giống hẳn: cùng nhóm, ở gần, tên này chứa tên kia hoặc điểm nằm trong vùng của nhau."""
    if p['group'] != q['group'] and not {p['group'], q['group']} <= COMPANY: return None
    far = lib.distance(p['xy'], q['xy'])
    if lib.norm_name(p['name']) == lib.norm_name(q['name']) and p['code'] == q['code'] and far <= SAME_NAME_M: return f'cùng tên trong cùng xã, cách {far:.0f} m'
    if far > (COMPANY_M if p['group'] in COMPANY else lib.DUPLICATE_M): return None
    a, b = ((lib.norm_name(t['name']) if p['group'] in SCHOOLS else ' '.join(core(t['name']))).split() for t in (p, q))
    if a and b and (set(a) <= set(b) or set(b) <= set(a)): return f'tên gần giống, cách {far:.0f} m'
    if any(g is not None and g.geom_type == 'Polygon' and g.covers(sh.Point(t['xy'])) for g, t in ((outline, q), (other, p))): return 'nằm trong cùng một vùng'


def position(e):
    """Trả (tọa độ, hình học dạng danh sách hoặc None). Way dùng điểm đại diện như bản chụp."""
    if e['type'] == 'node': return [round(e['lon'], 6), round(e['lat'], 6)], None
    if e['type'] == 'relation': return [round(e['center']['lon'], 6), round(e['center']['lat'], 6)] if 'center' in e else None, None
    path = [[g['lon'], g['lat']] for g in e['geometry']]
    return [round(v, 6) for v in outline_of(path).representative_point().coords[0]], path


def outline_of(path):
    return None if path is None else sh.Polygon(path) if path[0] == path[-1] and len(path) > 3 else sh.LineString(path)


def classify(elements, changed, zones, categories, existing, approved=None):
    """Chia đối tượng OSM thành điểm nhận, điểm cần người xem và số bị loại theo lý do.

    changed: mã các đối tượng đã đổi sau bản chụp. approved: {mã: dict(group, reason)} do người duyệt điền.
    """
    approved = approved or {}
    allowed = sum(categories['groups'].values(), [])
    have = {p['id'] for p in existing}
    taken = [(p, None) for p in existing]
    points, review, dropped = [], [], Counter()
    for e in sorted(elements, key=lambda e: (e['type'], e['id'])):
        id, tags = key(e), e.get('tags', {})
        if id in have: dropped['đã có trong bản chụp'] += 1
        if id in have or not tags.get('name', '').strip(): continue
        xy, path = position(e)
        code = xy and zones.find(*xy)
        if not code:
            dropped['ngoài tỉnh'] += 1
            continue
        group, action = lib.osm_group(tags, categories), 'nhan'
        if not group: group, action = company_group(tags)
        if action == 'loai':
            dropped['cơ quan, khu công nghiệp hoặc trạm xe buýt'] += 1
            continue
        p = dict(id=id, name=' '.join(tags['name'].split()), group=group, code=code, xy=xy, tags={k: tags[k] for k in KEEP if k in tags})
        if path: p['shape'] = path
        outline = outline_of(path)
        doubts = []
        if id[0] == 'r': doubts.append(('khong_ro_loai', 'đối tượng dạng relation, app chưa nhận mã này'))
        if is_closed(tags): doubts.append(('da_dong', 'thẻ hoặc tên cho biết đã đóng'))
        if action == 'xem': doubts.append(('khong_ro_loai', 'thẻ và tên chưa cho thấy rõ là công ty hoặc nhà máy'))
        if is_vague(tags, group): doubts.append(('ten_mo_ho', 'tên chung chung hoặc lẫn địa chỉ'))
        if wrong_type(tags, group): doubts.append(('khong_ro_loai', 'tên và thẻ không cùng loại hình'))
        exact = dict(lib.find_duplicates(p['name'], xy, [q for q, _ in taken]))
        for q, other in taken:
            why = exact.get(q['id']) or similar(p, outline, q, other)
            if why: doubts.append(('nghi_trung', f'nghi trùng {q["id"]} {q["name"]}: {why}'))
        gap = zones.border_distance(*xy, code)
        if gap < lib.BORDER_M: doubts.append(('gan_ranh', f'cách ranh xã {gap:.0f} m'))
        if any(tags.get(k.split('=')[0]) == k.split('=')[1] for k in KNOWN) and id not in changed:
            doubts.append(('da_loai_truoc', 'bản chụp đã trích loại này nhưng không có điểm này, có thể đã bị loại khi làm sạch'))
        ok = approved.get(id)
        if ok and ok['group'] in allowed and id[0] != 'r': p.update(group=ok['group'], approved=ok['reason'])
        if not doubts or 'approved' in p:
            points.append(p)
            taken.append((p, outline))
        if doubts: review.append(dict(id=id, name=p['name'], group=p['group'] or '', code=code, xy=xy, kind=doubts[0][0], reason='; '.join(w for _, w in doubts), tags=tags))
    return points, review, dropped


def read_review(path):
    """Giữ lại phần người duyệt đã điền ở lần trước."""
    if not Path(path).exists(): return {}
    return {r['ma_osm']: r for r in lib.read_csv(path)[1]}


def write_review(path, review, names, before):
    with open(path, 'w', encoding='utf-8-sig', newline='') as f:
        w = csv.writer(f)
        w.writerow(REVIEW)
        for r in review:
            old = before.get(r['id'], {})
            shown = '; '.join(f'{k}={v}' for k, v in r['tags'].items() if k in KEEP and not k.startswith('addr:'))
            w.writerow([r['id'], r['name'], r['group'], names[r['code']], *r['xy'], r['kind'], r['reason'], shown,
                'https://www.openstreetmap.org/'+{'n': 'node', 'w': 'way', 'r': 'relation'}[r['id'][0]]+r['id'][1:], old.get('da_duyet', ''), old.get('ly_do_duyet', '')])


def main():
    sys.stdout.reconfigure(encoding='utf8')
    a = argparse.ArgumentParser(description=__doc__)
    a.add_argument('--tai-lai', action='store_true', help='tải lại từ Overpass dù đã có bản thô')
    args = a.parse_args()
    categories = json.loads(Path('data/category-map.json').read_text('utf8'))
    zones = lib.load_zones()
    area = sh.union_all(list(zones.shapes.values())).buffer(.01).simplify(.01).exterior.coords

    def load(name, *options):
        path = RAW/name
        if path.exists() and not args.tai_lai: return json.loads(path.read_text('utf8'))
        return download(query(area, categories, *options), path)

    data = load('overpass-points.json')
    changed = load('overpass-changed.json', f'(newer:"{SNAPSHOT_TIME}")', 'out ids;')
    names = json.loads(Path('data/official.json').read_text('utf8'))
    imported = json.loads(Path('data/imported.json').read_text('utf8'))
    review_tags = json.loads(Path('data/osm-review.json').read_text('utf8'))
    old = [{**p, 'group': lib.regroup(p['group'], review_tags[p['id']], categories)} for p in lib.read_snapshot_points()]
    existing = lib.merge_points(old, imported)
    before = read_review(REVIEW_FILE)
    approved = {k: dict(group=r['nhom'], reason=r['ly_do_duyet'].strip()) for k, r in before.items()
        if r['da_duyet'].strip().lower() in ('co', 'có') and r['ly_do_duyet'].strip()}
    allowed = sum(categories['groups'].values(), [])
    for k, r in approved.items():
        if r['group'] not in allowed: print('Chưa nhận', k, 'dù đã duyệt, vì cột nhom không hợp lệ:', r['group'] or '(trống)')
    points, review, dropped = classify(data['elements'], {key(e) for e in changed['elements']}, zones, categories, existing, approved)
    result = dict(source=SERVER, license='ODbL-1.0', osm_base=data['osm3s']['timestamp_osm_base'], retrieved_at=data['retrieved_at'], points=points)
    Path('data/osm-points.json').write_text(json.dumps(result, ensure_ascii=False, indent=1)+'\n', 'utf8')
    write_review(REVIEW_FILE, review, names, before)
    print('OSM có', len(data['elements']), 'đối tượng, nhận', len(points), 'cần xem', len(review), 'loại', sum(dropped.values()))
    for title, count in (('Nhận theo nhóm', Counter(p['group'] for p in points)), ('Cần xem theo lý do chính', Counter(r['kind'] for r in review)), ('Loại', dropped)):
        print(title+':', dict(count.most_common()))


if __name__ == '__main__':
    main()

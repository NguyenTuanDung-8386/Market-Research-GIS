"""Hàm dùng chung cho các script nhập điểm. Không đọc mạng, không ghi tệp. Cần shapely 2.x."""
import csv, io, json, math, re, unicodedata, zipfile
from collections import Counter
from datetime import date
from pathlib import Path
import shapely as sh
from shapely.geometry import shape

BORDER_M = 30        # Gần ranh xã hơn mức này thì cần người xem, vì ranh đang dùng là bản giản lược.
DUPLICATE_M = 200    # Cùng tên trong khoảng này thì nghi trùng.
CENTRE_M = 1         # Trùng điểm đại diện của xã thì nghi là lấy tâm xã.
METRES = (103950, 111195)  # Số mét của một độ kinh, một độ vĩ tại Phú Thọ, giống audit.py.
COLUMNS = ['ma', 'loai', 'ten', 'nhom', 'dia_chi', 'dia_chi_cu', 'kinh_do', 'vi_do', 'do_chinh_xac', 'nganh', 'nganh_khac', 'ma_so_thue',
    'tinh_trang', 'nguon', 'nguon_url', 'ngay_lay', 'nguoi_nhap', 'da_duyet', 'ly_do']
REQUIRED = ['ma', 'loai', 'ten', 'nhom', 'do_chinh_xac', 'tinh_trang', 'nguon', 'nguon_url', 'ngay_lay', 'nguoi_nhap']
PRECISION = ['diem', 'so_nha', 'tuyen_duong', 'khu_cong_nghiep']
STATUS = ['hoat_dong', 'chua_xac_minh']
ON_BORDER = 'nằm đúng trên ranh xã, cần xem lại vị trí và sửa tọa độ'
EXAMPLE = 'vi-du'    # Dòng có mã bắt đầu như vậy là dòng mẫu, bỏ qua khi nhập.


def plain(text):
    """Bỏ dấu, chữ thường, chỉ giữ chữ và số."""
    text = unicodedata.normalize('NFD', str(text).lower()).replace('đ', 'd')
    return ' '.join(re.findall('[a-z0-9]+', re.sub('[\u0300-\u036f]', '', text)))


LEGAL = r'\b(cong ty|cty|ctcp|cttnhh|trach nhiem huu han|tnhh|co phan|cp|mot thanh vien|1 thanh vien|mtv|company|co ltd|ltd|jsc)\b'


def norm_name(name):
    """Tên để so trùng: bỏ dấu và loại hình công ty."""
    text = plain(name)
    return ' '.join(re.sub(LEGAL, ' ', text).split()) or text


def distance(a, b):
    return math.hypot((a[0]-b[0])*METRES[0], (a[1]-b[1])*METRES[1])


class Zones:
    """Tìm xã theo vị trí. shapes: mã xã -> đa giác WGS84."""
    def __init__(self, shapes):
        self.shapes = shapes
        self.codes = list(shapes)
        self.tree = sh.STRtree([shapes[c] for c in self.codes])
        self.borders = {c: sh.transform(g.boundary, lambda xy: xy*METRES) for c, g in shapes.items()}

    def find(self, x, y):
        hits = self.tree.query(sh.Point(x, y), predicate='within')
        return self.codes[hits[0]] if len(hits) == 1 else None

    def on_border(self, x, y):
        return len(self.tree.query(sh.Point(x, y), predicate='intersects')) > 0

    def border_distance(self, x, y, code):
        return self.borders[code].distance(sh.Point(x*METRES[0], y*METRES[1]))

    def centre_distance(self, x, y, code):
        return distance((x, y), self.shapes[code].representative_point().coords[0])


def load_zones(path='data/snapshot.zip'):
    with zipfile.ZipFile(path) as z:
        areas = json.loads(z.read('areas.json'))['wards']['features']
    return Zones({f['properties']['code']: shape(f['geometry']) for f in areas})


def read_snapshot_points(path='data/snapshot.zip'):
    with zipfile.ZipFile(path) as z:
        return json.loads(z.read('points.json'))


def read_csv(path):
    """Đọc CSV UTF-8, phân cách bằng phẩy hoặc chấm phẩy (Excel tiếng Việt). Trả (tên cột, các dòng)."""
    text = Path(path).read_text('utf-8-sig')
    header = text.split('\n', 1)[0]
    table = csv.DictReader(io.StringIO(text, newline=''), delimiter=';' if header.count(';') > header.count(',') else ',')
    return table.fieldnames or [], list(table)


def read_osm_points(path='data/osm-points.json'):
    """Điểm do osm_fetch.py tạo. Tệp chưa có thì coi như rỗng."""
    path = Path(path)
    return json.loads(path.read_text('utf8'))['points'] if path.exists() else []


def merge_points(*sources):
    """Nối các nguồn theo thứ tự. Trùng mã thì dừng."""
    points = [p for s in sources for p in s]
    twice = [k for k, n in Counter(p['id'] for p in points).items() if n > 1]
    if twice: raise ValueError('Trùng mã điểm giữa các nguồn: '+', '.join(twice))
    return points


def osm_group(tags, categories):
    return next((g for k, g in categories['osm'].items() if tags.get(k.split('=')[0]) == k.split('=')[1]), None)


def regroup(group, tags, categories):
    """Chuyển nhóm của điểm cũ theo thẻ OSM, ví dụ khách sạn từ Du lịch sang Lưu trú. Không xét tên."""
    for k in categories['regroup'].get(group, []):
        if tags.get(k.split('=')[0]) == k.split('=')[1]: return categories['osm'][k]
    return group


def find_duplicates(name, xy, points, tax=''):
    """Bản ghi nghi trùng: [(mã, lý do)]."""
    key = norm_name(name)
    found = []
    for p in points:
        if tax and p.get('tax_code', '')[:10] == tax[:10]: found.append((p['id'], 'cùng mã số thuế'))
        elif abs(p['xy'][1]-xy[1])*METRES[1] <= DUPLICATE_M and distance(p['xy'], xy) <= DUPLICATE_M and norm_name(p['name']) == key:
            found.append((p['id'], f'cùng tên, cách {distance(p["xy"], xy):.0f} m'))
    return found


def is_url(text):
    return isinstance(text, str) and bool(re.fullmatch(r'https?://[^\s/?#]+\S*', text))


def is_date(text, today):
    try: return bool(re.fullmatch(r'\d{4}-\d\d-\d\d', str(text))) and date.fromisoformat(text) <= today
    except ValueError: return False


def row_errors(r, categories, today):
    """Lỗi không cho nhập, trừ phần tọa độ."""
    errors = ['thiếu '+c for c in REQUIRED if not r[c]]
    kinds = categories['groups']
    if r['ma'] and not re.fullmatch('[a-z0-9-]+', r['ma']): errors.append('ma chỉ gồm chữ thường không dấu, số và dấu gạch ngang')
    if r['loai'] and r['loai'] not in kinds: errors.append('loai phải là cong_ty hoặc poi')
    if r['loai'] in kinds and r['nhom'] and r['nhom'] not in kinds[r['loai']]: errors.append('nhom không có trong category-map.json cho loại '+r['loai'])
    if r['loai'] == 'cong_ty' and not r['dia_chi']: errors.append('thiếu dia_chi, công ty phải có địa chỉ')
    if r['do_chinh_xac'] == 'cap_xa': errors.append('chỉ biết tới cấp xã thì không đưa lên bản đồ')
    elif r['do_chinh_xac'] and r['do_chinh_xac'] not in PRECISION: errors.append('do_chinh_xac phải là một trong: '+', '.join(PRECISION))
    if r['tinh_trang'] and r['tinh_trang'] not in STATUS: errors.append('tinh_trang phải là một trong: '+', '.join(STATUS))
    if r['nguon_url'] and not is_url(r['nguon_url']): errors.append('nguon_url phải bắt đầu bằng https:// hoặc http://')
    if r['ngay_lay'] and not is_date(r['ngay_lay'], today): errors.append('ngay_lay phải theo dạng YYYY-MM-DD và không ở tương lai')
    if r['ma_so_thue'] and not re.fullmatch(r'\d{10}(-\d{3})?', r['ma_so_thue']):
        errors.append('ma_so_thue phải có 10 số, chi nhánh thêm -001. Dãy 12 số là mã cá nhân, không được nhập')
    return errors


def read_position(r, zones):
    """Trả (tọa độ, mã xã, lỗi). Không bao giờ tự đổi thứ tự hay sửa số."""
    if not r['kinh_do'] or not r['vi_do']: return None, None, 'thiếu kinh_do hoặc vi_do, xem geocode.py'
    try: x, y = float(r['kinh_do']), float(r['vi_do'])
    except ValueError: return None, None, 'kinh_do, vi_do phải là số, dùng dấu chấm thập phân'
    if not (math.isfinite(x) and math.isfinite(y)): return None, None, 'kinh_do, vi_do phải là số hữu hạn'
    if 20 <= x <= 22 and 104 <= y <= 106: return None, None, 'có thể nhập ngược kinh_do và vi_do, hãy kiểm tra thứ tự'
    code = zones.find(x, y)
    if not code and zones.on_border(x, y): return None, None, ON_BORDER
    if not code: return None, None, 'tọa độ nằm ngoài ranh tỉnh Phú Thọ'
    return [x, y], code, None


def make_record(r, xy, code):
    """Bản ghi lưu trong imported.json. Không chứa người nhập."""
    p = dict(id='m/'+r['ma'], name=r['ten'], group=r['nhom'], code=code, xy=xy, address=r['dia_chi'] or None, old_address=r['dia_chi_cu'] or None,
        precision=r['do_chinh_xac'], status=r['tinh_trang'], source=r['nguon'], source_url=r['nguon_url'], retrieved_at=r['ngay_lay'])
    if r['loai'] == 'cong_ty':
        p.update(industry=r['nganh'] or None, industry_other=[t.strip() for t in r['nganh_khac'].split(';') if t.strip()])
        if r['ma_so_thue']: p['tax_code'] = r['ma_so_thue']
    return p


def check_table(rows, zones, categories, existing, today=None):
    """Kiểm tra cả bảng. existing: mọi điểm đã có (bản chụp, OSM mới, đã nhập). Không sửa existing.

    Mỗi kết quả có state (dat, ra_soat, loi), reasons, code và record. record là None khi không có gì mới để ghi.
    """
    today = today or date.today()
    rows = [{c: (r.get(c) or '').strip() for c in COLUMNS} for r in rows]
    rows = [r for r in rows if any(r.values()) and not r['ma'].startswith(EXAMPLE)]
    used = Counter(r['ma'] for r in rows)
    known = {p['id']: p for p in existing}
    results = []
    for r in rows:
        errors = row_errors(r, categories, today)
        if r['ma'] and used[r['ma']] > 1: errors.append('ma bị dùng nhiều lần trong bảng')
        xy, code, wrong = read_position(r, zones)
        if wrong: errors.append(wrong)
        results.append(dict(row=r, state='ra_soat' if errors == [ON_BORDER] else 'loi' if errors else 'dat', reasons=errors, code=code, record=None if errors else make_record(r, xy, code)))
    fresh = []
    for item in results:
        old = item['record'] and known.get(item['record']['id'])
        if old == item['record'] and old: item.update(record=None, reasons=['đã nhập từ trước, giữ nguyên'])
        elif old: item.update(state='loi', record=None, reasons=['ma đã dùng cho bản ghi khác, không ghi đè bản cũ'])
        elif item['record']: fresh.append(item)
    batch = [item['record'] for item in fresh]
    for item in fresh:
        p, r = item['record'], item['row']
        doubts = []
        gap = zones.border_distance(*p['xy'], p['code'])
        if gap < BORDER_M: doubts.append(f'cách ranh xã {gap:.0f} m, dưới {BORDER_M} m')
        if zones.centre_distance(*p['xy'], p['code']) < CENTRE_M: doubts.append('trùng tâm xã, không dùng tâm xã làm vị trí')
        others = existing+[q for q in batch if q is not p]
        doubts += [f'nghi trùng {id}: {why}' for id, why in find_duplicates(p['name'], p['xy'], others, p.get('tax_code', ''))]
        if not doubts: continue
        if r['da_duyet'].lower() in ('co', 'có') and r['ly_do']:
            item['reasons'] = ['đã duyệt: '+r['ly_do']]+doubts
        else:
            if r['da_duyet']: doubts.append('muốn duyệt thì điền da_duyet là co và ghi ly_do')
            item.update(state='ra_soat', reasons=doubts, record=None)
    return results


def has_street(address):
    """Địa chỉ có chi tiết hơn cấp xã không."""
    first = plain((address or '').split(',')[0])
    return bool(first) and not re.match(r'(xa|phuong|thi tran|huyen|thi xa|thanh pho|tinh|phu tho)\b', first)


def properties(p, commune_name):
    """Thuộc tính GeoJSON của điểm nhập tay."""
    out = dict(id=p['id'], name=p['name'], category=p['group'], commune_id=p['code'])
    company = 'industry' in p
    if p['address']: out['address'] = p['address']
    if company: out.update(street_known=has_street(p['address']), coordinate_source=p['source'])
    out.update({k: p[k] for k in ('source_url', 'retrieved_at', 'precision', 'status')})
    if company: out.update({k: p[k] for k in ('industry', 'industry_other', 'old_address')})
    return out


def check_manual(record, props):
    """Đối chiếu điểm m/ đã xuất với imported.json. Sai thì báo ValueError."""
    id = props['id']
    wrong = [k for k, ok in dict(
        id=re.fullmatch('m/[a-z0-9-]+', id), source_url=is_url(props.get('source_url')), retrieved_at=is_date(props.get('retrieved_at'), date.today()),
        precision=props.get('precision') in PRECISION, status=props.get('status') in STATUS).items() if not ok]
    wrong += [k for k in ('source_url', 'retrieved_at', 'precision', 'status') if props.get(k) != record[k] and k not in wrong]
    if (props['name'], props['category'], props['commune_id']) != (record['name'], record['group'], record['code']): wrong.append('name, category, commune_id')
    if 'industry' in record and not (props.get('address') and props.get('coordinate_source')): wrong.append('address, coordinate_source')
    if wrong: raise ValueError(id+' sai: '+', '.join(wrong))

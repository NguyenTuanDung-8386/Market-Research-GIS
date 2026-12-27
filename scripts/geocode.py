"""Đề xuất tọa độ cho dòng chỉ có địa chỉ. Cách dùng: python scripts/geocode.py data/import/<bang>.csv --da-xem-dieu-khoan

Kết quả luôn là cho_duyet. Người nhập tự kiểm tra rồi chép tọa độ vào bảng, script không sửa bảng.
Chưa chạy hàng loạt khi chưa biết WeMap có cho lưu kết quả hay không.
"""
import argparse, csv, json, re, subprocess, sys, time
from pathlib import Path
from urllib.parse import quote, quote_plus
import points_lib as lib
from import_points import read_table

URL = 'https://apis.wemap.asia/v2/geocode-2/search'
RETRIES = 2     # Số lần thử lại sau lần đầu.
PAUSE = 1       # Mỗi giây tối đa một truy vấn.
CACHE = Path('data/raw/phu-tho/geocode-cache.json')
REPORT = ['ma', 'ten', 'dia_chi', 'dia_chi_cu', 'kinh_do', 'vi_do', 'thu_tu', 'de_xuat_kinh_do', 'de_xuat_vi_do', 'de_xuat_ten', 'de_xuat_loai',
    'de_xuat_ma_xa', 'de_xuat_xa', 'khop_xa', 'trang_thai']


class GeocodeError(Exception):
    pass


def key_forms(key):
    return sorted({key, quote(key), quote(key, safe=''), quote_plus(key)}, key=len, reverse=True) if key else []


def mask(text, key):
    for form in key_forms(key): text = text.replace(form, '***')
    return re.sub(r'(?i)([?&]key=)[^&\s"\']+', r'\1***', text)


def read_key(path='.env.local'):
    try: lines = Path(path).read_text('utf8').splitlines()
    except OSError: raise GeocodeError('Không đọc được '+str(path)) from None
    for line in lines:
        name, _, value = line.partition('=')
        if name.strip() == 'VITE_WEMAP_TOKEN' and value.strip(): return value.strip().strip('"\'')
    raise GeocodeError('Chưa có VITE_WEMAP_TOKEN trong '+str(path))


def curl(url):
    """URL có khóa đi qua stdin, để khóa không nằm trong danh sách tiến trình."""
    p = subprocess.run(['curl.exe', '-fsS', '--max-time', '10', '--config', '-'], input=f'url = "{url}"\n'.encode(), capture_output=True)
    if p.returncode: raise OSError(p.stderr.decode('utf8', 'replace').strip() or f'curl lỗi {p.returncode}')
    return p.stdout


def ask(query, key, fetch=curl, wait=time.sleep):
    """Hỏi WeMap một địa chỉ. Mọi thông báo lỗi đều đã che khóa."""
    url = f'{URL}?q={quote(query, safe="")}&format=json&limit=3&key={quote(key, safe="")}'
    for turn in range(RETRIES+1):
        if turn: wait(PAUSE*turn)
        try: return json.loads(fetch(url))
        except Exception as e: message = mask(f'{type(e).__name__}: {e}', key)
    raise GeocodeError(f'Không có kết quả sau {RETRIES+1} lần: {message}') from None


def candidates(answer):
    """Đọc cả hai dạng trả về thường gặp: danh sách lat, lon hoặc GeoJSON."""
    items = answer if isinstance(answer, list) else (answer.get('features') or answer.get('results') or [])
    found = []
    for t in items:
        try:
            p = t.get('properties') or t
            x, y = t['geometry']['coordinates'][:2] if t.get('geometry') else (t['lon'], t['lat'])
            found.append(dict(x=float(x), y=float(y), name=p.get('display_name') or p.get('label') or p.get('name') or '', type=p.get('type') or p.get('layer') or ''))
        except (AttributeError, KeyError, TypeError, ValueError): continue
    return found


def same_commune(address, name):
    """So tên xã trong địa chỉ với xã tìm được. Địa chỉ ghi tên cũ sẽ ra khong, cần xem tay."""
    return f' {lib.plain(name)} ' in f' {lib.plain(address)} '


def propose(rows, ask, cache, zones, names):
    out = []
    for r in rows:
        if r.get('kinh_do') or r.get('vi_do') or not r.get('dia_chi') or r['ma'].startswith(lib.EXAMPLE): continue
        base = {k: r.get(k, '') for k in ('ma', 'ten', 'dia_chi', 'dia_chi_cu', 'kinh_do', 'vi_do')}
        query = r['dia_chi']
        if query not in cache:
            try: cache[query] = ask(query)
            except GeocodeError as e:
                out.append({**base, 'trang_thai': 'khong_tim_duoc', 'de_xuat_ten': str(e)})
                continue
        found = candidates(cache[query])
        if not found: out.append({**base, 'trang_thai': 'khong_tim_duoc'})
        for i, t in enumerate(found, 1):
            code = zones.find(t['x'], t['y'])
            match = 'ngoai_tinh' if not code else 'co' if same_commune(query, names[code]) else 'khong'
            out.append({**base, 'thu_tu': i, 'de_xuat_kinh_do': t['x'], 'de_xuat_vi_do': t['y'], 'de_xuat_ten': t['name'], 'de_xuat_loai': t['type'],
                'de_xuat_ma_xa': code or '', 'de_xuat_xa': names.get(code, ''), 'khop_xa': match, 'trang_thai': 'cho_duyet'})
    return out


def main():
    sys.stdout.reconfigure(encoding='utf8')
    a = argparse.ArgumentParser(description=__doc__)
    a.add_argument('table')
    a.add_argument('--da-xem-dieu-khoan', action='store_true', help='xác nhận nhóm đã xem điều khoản lưu kết quả của WeMap')
    a.add_argument('--toi-da', type=int, default=10, help='số dòng tối đa mỗi lần chạy, mặc định 10')
    args = a.parse_args()
    rows = [r for r in read_table(args.table) if r['dia_chi'] and not r['kinh_do'] and not r['vi_do'] and not r['ma'].startswith(lib.EXAMPLE)]
    print('Số dòng cần tìm tọa độ:', len(rows))
    if not args.da_xem_dieu_khoan: sys.exit('Chưa gọi WeMap. Hãy xem điều khoản lưu kết quả rồi thêm --da-xem-dieu-khoan')
    try: key = read_key()
    except GeocodeError as e: sys.exit(str(e))
    cache = json.loads(CACHE.read_text('utf8')) if CACHE.exists() else {}

    def polite(query):
        time.sleep(PAUSE)
        cache[query] = ask(query, key)
        CACHE.parent.mkdir(parents=True, exist_ok=True)
        CACHE.write_text(json.dumps(cache, ensure_ascii=False), 'utf8')
        return cache[query]

    names = json.loads(Path('data/official.json').read_text('utf8'))
    found = propose(rows[:args.toi_da], polite, cache, lib.load_zones(), names)
    dest = Path(args.table).with_name(Path(args.table).stem+'-de-xuat.csv')
    with open(dest, 'w', encoding='utf-8-sig', newline='') as f:
        w = csv.DictWriter(f, REPORT)
        w.writeheader()
        w.writerows(found)
    print('Đã ghi', len(found), 'đề xuất vào', dest, 'Tất cả đều cần người duyệt.')


if __name__ == '__main__':
    main()

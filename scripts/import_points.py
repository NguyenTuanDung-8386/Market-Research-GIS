"""Nhập công ty và PoI từ bảng CSV. Cách dùng: python scripts/import_points.py data/import/<bang>.csv [--thu]

Dòng đạt được thêm vào data/imported.json. Mọi dòng đều có kết quả trong data/import/report.csv.
"""
import argparse, csv, json, sys
from collections import Counter
from pathlib import Path
import points_lib as lib

REPORT = ['trang_thai', 'ly_do_kiem_tra', 'ma_xa', 'ten_xa']+[c for c in lib.COLUMNS if c != 'nguoi_nhap']


def read_table(path):
    names, rows = lib.read_csv(path)
    missing = [c for c in lib.COLUMNS if c not in names and c not in ('da_duyet', 'ly_do')]
    if missing: raise ValueError('Bảng thiếu cột: '+', '.join(missing))
    extra = [c for c in names if c not in lib.COLUMNS]
    if extra: print('Bỏ qua cột ngoài mẫu:', ', '.join(map(str, extra)))
    return rows


def run(table, out, report, zones, names, categories, existing, today=None, dry=False):
    results = lib.check_table(read_table(table), zones, categories, existing, today)
    with open(report, 'w', encoding='utf-8-sig', newline='') as f:
        w = csv.DictWriter(f, REPORT, extrasaction='ignore')
        w.writeheader()
        for r in results:
            w.writerow({**r['row'], 'trang_thai': r['state'], 'ly_do_kiem_tra': '; '.join(r['reasons']), 'ma_xa': r['code'] or '', 'ten_xa': names.get(r['code'], '')})
    fresh = [r['record'] for r in results if r['record']]
    if fresh and not dry:
        saved = json.loads(Path(out).read_text('utf8')) if Path(out).exists() else []
        Path(out).write_text(json.dumps(lib.merge_points(saved, fresh), ensure_ascii=False, indent=2)+'\n', 'utf8')
    count = Counter(r['state'] for r in results)
    return {s: count[s] for s in ('dat', 'ra_soat', 'loi')}


def main():
    sys.stdout.reconfigure(encoding='utf8')
    a = argparse.ArgumentParser(description=__doc__)
    a.add_argument('table', help='bảng CSV theo data/import/template.csv')
    a.add_argument('--thu', action='store_true', help='chỉ kiểm tra và ghi báo cáo, không ghi data/imported.json')
    args = a.parse_args()
    out, report = Path('data/imported.json'), Path('data/import/report.csv')
    names = json.loads(Path('data/official.json').read_text('utf8'))
    categories = json.loads(Path('data/category-map.json').read_text('utf8'))
    saved = json.loads(out.read_text('utf8'))
    existing = lib.merge_points(lib.read_snapshot_points(), lib.read_osm_points(), saved)
    try: counts = run(args.table, out, report, lib.load_zones(), names, categories, existing, dry=args.thu)
    except (ValueError, UnicodeDecodeError) as e: sys.exit(f'Không nhập được: {e}')
    print('Đạt', counts['dat'], 'cần rà soát', counts['ra_soat'], 'lỗi', counts['loi'], 'xem', report)
    print('Tổng số bản ghi trong', str(out)+':', len(json.loads(out.read_text('utf8'))))


if __name__ == '__main__':
    main()

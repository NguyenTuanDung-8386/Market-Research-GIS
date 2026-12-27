"""Rebuild six layers from the reviewed Phu Tho snapshot, new OSM points and imported points. Requires shapely 2.x.

Usage: python scripts/prepare.py [output folder, default public/data/phu-tho]
"""
import json, re, sys, unicodedata, zipfile

from pathlib import Path
import shapely as sh
from shapely.geometry import shape, mapping
import points_lib as lib

out = Path(sys.argv[1] if len(sys.argv)>1 else 'public/data/phu-tho')
out.mkdir(parents=True,exist_ok=True)
z = zipfile.ZipFile('data/snapshot.zip')
official = json.loads(Path('data/official.json').read_text('utf8'))
src = json.loads(z.read('areas.json'))['wards']['features']
categories = json.loads(Path('data/category-map.json').read_text('utf8'))
added = lib.read_osm_points()
# Stops when an id appears twice across the three sources.
points = lib.merge_points(json.loads(z.read('points.json')),added,json.loads(Path('data/imported.json').read_text('utf8')))
def save(name, items):
    data = dict(type='FeatureCollection',features=items)
    (out/(name+'.geojson')).write_text(json.dumps(data,ensure_ascii=False,separators=(',',':'))+'\n','utf8')
def feature(geom, **props):
    return dict(type='Feature',geometry=geom,properties=props)
def norm(name):
    return re.sub('[^a-zđ]','',unicodedata.normalize('NFD',name.lower()))

osm=json.loads(Path('data/osm-review.json').read_text('utf8'))|{p['id']:p['tags'] for p in added}
people = {}
for line in re.split(r'(?<!\d)\d+\s*\.\s*(?=[XPxp])',z.read('population.txt').decode()):
    if not line.strip(): continue
    m=re.search(r'([\d.]+)\s*người',line)
    if not m: continue
    people[norm(line.split(':')[0])] = (int(m[1].replace('.','')), 'trên' if 'trên' in line.lower().split('dân số')[-1] else '')
assert len(official)==len(src)==len(people)==148
assert sum(v.startswith('Phường ') for v in official.values())==15
# Exact figures for communes that the portal gives only as lower bounds. Each entry records its own source.
corrections=json.loads(Path('data/population-corrections.json').read_text('utf8'))
wards, pop, geo = [], [], {}
for f in src:
    a=f['properties']
    code=a['code']
    name=official[code]
    assert norm(name)==norm(a['fullName']), (name,a['fullName'])
    n,q=people[norm(name)]
    assert (n,q)==(a['pop'],a['qual'])
    extra={}
    if code in corrections:
        fix=corrections.pop(code)
        original=(q+' '+f'{n:,}'.replace(',','.')).strip()
        assert (fix['name'],fix['original'])==(name,original), (code,name,original)
        n,q=fix['population'],''
        extra=dict(source=fix['source'])
    g=shape(f['geometry'])
    assert g.is_valid and code not in geo
    geo[code]=g
    center=list(g.representative_point().coords[0])
    wards.append(feature(f['geometry'],province_id='25',commune_id=code,name=name,area_km2=a['areaKm2'],center=center))
    pop.append(feature(f['geometry'],commune_id=code,population=n,year=2025,is_estimate=bool(q),qualifier=q,**extra))
assert not corrections, corrections.keys()
region=sh.union_all(list(geo.values()))
assert region.is_valid
sh.prepare(region)
poi,biz=[],[]
for p in points:
    code=p['code']
    pt=sh.Point(p['xy'])
    assert region.contains(pt) and geo[code].contains(pt)
    if p['id'][0]=='m':
        (biz if p['group'] in categories['groups']['cong_ty'] else poi).append(feature(mapping(pt),**lib.properties(p,official[code])))
        continue
    group=lib.regroup(p['group'],osm[p['id']],categories)
    common=dict(id=p['id'],name=p['name'],category=group,commune_id=code)
    if group in ('Doanh nghiệp','Nhà máy'):
        tags=osm[p['id']]
        street=tags.get('addr:street','')
        # Do not use company names or legacy full addresses recorded in addr:street.
        if re.search(r'công ty|cty|,',street,re.I): street=''
        address=official[code]+', Phú Thọ'
        if street: address=(tags.get('addr:housenumber','')+' '+street+', '+address).strip()
        common.update(address=address,street_known=bool(street),coordinate_source='OSM '+('node' if p['id'][0]=='n' else 'way'))
        dest=biz
    else: dest=poi
    dest.append(feature(mapping(pt),**common))
save('province',[feature(mapping(region),province_id='25',name='Tỉnh Phú Thọ')])
save('communes',wards)
save('population',pop)
save('companies',biz)
save('pois',poi)
print(len(geo),len(poi),len(biz),sum(f['properties']['population'] for f in pop),flush=True)
roads=[]
# Reclip segments affected by simplification and rounding, just inside the boundary.
inner=region.buffer(-1e-8)
types=['Trục chính','Đường liên khu vực','Đường nhánh và ngõ']
clipped=removed=0
for i,f in enumerate(json.loads(z.read('roads.json'))['features']):
    a=f['properties']
    line=shape(f['geometry'])
    if not line.is_valid or line.length==0:
        removed+=1
        continue
    if not region.covers(line):
        clipped+=1
        parts=[g for g in sh.get_parts(line.intersection(inner)) if g.geom_type=='LineString' and g.length>0]
        if not parts:
            removed+=1
            continue
        line=parts[0] if len(parts)==1 else sh.MultiLineString(parts)
        assert region.covers(line)
        f['geometry']=mapping(line)
    a.update(id=str(i+1),road_type=types[a['level']],name=a['name'] or None)
    roads.append(f)
save('roads',roads)
print('roads',len(roads),'reclipped',clipped,'removed',removed)

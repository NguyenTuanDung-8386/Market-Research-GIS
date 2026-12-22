"""Rebuild six layers from the reviewed Phu Tho snapshot. Requires shapely 2.x."""
import json, re, unicodedata, zipfile

from pathlib import Path
import shapely as sh
from shapely.geometry import shape, mapping

out = Path('public/data/phu-tho')
out.mkdir(parents=True,exist_ok=True)
z = zipfile.ZipFile('data/snapshot.zip')
official = json.loads(Path('data/official.json').read_text('utf8'))
src = json.loads(z.read('areas.json'))['wards']['features']
points = json.loads(z.read('points.json'))
def save(name, items):
    data = dict(type='FeatureCollection',features=items)
    (out/(name+'.geojson')).write_text(json.dumps(data,ensure_ascii=False,separators=(',',':'))+'\n','utf8')
def feature(geom, **props):
    return dict(type='Feature',geometry=geom,properties=props)
def norm(name):
    return re.sub('[^a-zđ]','',unicodedata.normalize('NFD',name.lower()))

osm=json.loads(Path('data/osm-review.json').read_text('utf8'))
people = {}
for line in re.split(r'(?<!\d)\d+\s*\.\s*(?=[XPxp])',z.read('population.txt').decode()):
    if not line.strip(): continue
    m=re.search(r'([\d.]+)\s*người',line)
    if not m: continue
    people[norm(line.split(':')[0])] = (int(m[1].replace('.','')), 'trên' if 'trên' in line.lower().split('dân số')[-1] else '')
assert len(official)==len(src)==len(people)==148
assert sum(v.startswith('Phường ') for v in official.values())==15
wards, pop, geo = [], [], {}
for f in src:
    a=f['properties']
    code=a['code']
    name=official[code]
    assert norm(name)==norm(a['fullName']), (name,a['fullName'])
    n,q=people[norm(name)]
    assert (n,q)==(a['pop'],a['qual'])
    g=shape(f['geometry'])
    assert g.is_valid and code not in geo
    geo[code]=g
    center=list(g.representative_point().coords[0])
    wards.append(feature(f['geometry'],province_id='25',commune_id=code,name=name,area_km2=a['areaKm2'],center=center))
    pop.append(feature(f['geometry'],commune_id=code,population=n,year=2025,is_estimate=bool(q),qualifier=q))
region=sh.union_all(list(geo.values()))
assert region.is_valid
sh.prepare(region)
poi,biz=[],[]
for p in points:
    code=p['code']
    pt=sh.Point(p['xy'])
    assert region.contains(pt) and geo[code].contains(pt)
    common=dict(id=p['id'],name=p['name'],category=p['group'],commune_id=code)
    if p['group'] in ('Doanh nghiệp','Nhà máy'):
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
print(len(geo),len(poi),len(biz),sum(p[0] for p in people.values()),flush=True)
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

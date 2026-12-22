"""Independent spatial checks, approximate lengths on a local equirectangular projection."""
from pathlib import Path
from collections import Counter
import json,csv
import shapely as sh
from shapely.geometry import shape
import numpy as np

def features(key):
    return json.loads(Path('public/data/phu-tho/'+key+'.geojson').read_text('utf8'))['features']

codes=json.loads(Path('data/official.json').read_text('utf8'))
area=features('province')
assert len(area)==1 and area[0]['properties']['province_id']=='25'
province=shape(area[0]['geometry'])
sh.prepare(province)
wards=features('communes')
assert len(codes)==len(wards)==148
assert sum(v.startswith('Phường ') for v in codes.values())==15
geo={}
for f in wards:
    p=f['properties']
    code=p['commune_id']
    assert p['name']==codes[code] and p['province_id']=='25'
    g=shape(f['geometry'])
    assert g.is_valid and g.contains(sh.Point(p['center']))
    geo[code]=g
assert geo.keys()==codes.keys()
def project(g):
    return sh.transform(g,lambda xy:xy*np.array([103950,111195]))
u=sh.union_all(list(geo.values()))
gap=project(u.symmetric_difference(province)).area
overlap=sum(project(g).area for g in geo.values())-project(u).area
assert gap<1 and overlap<10 and province.is_valid
print('Approximate square metres, overlap:',round(overlap,3),'difference from union:',gap,'interior rings:',sh.get_num_interior_rings(u))
pop={}
for f in features('population'):
    p=f['properties']
    c=p['commune_id']
    assert c not in pop and shape(f['geometry']).equals(geo[c])
    assert p['year']==2025 and p['is_estimate']==bool(p['qualifier'])
    pop[c]=p
assert pop.keys()==geo.keys()
print('Population sum:',sum(p['population'] for p in pop.values()),'lower bounds:',sum(p['is_estimate'] for p in pop.values()))
osm=json.loads(Path('data/osm-review.json').read_text('utf8'))
counts=[]
seen=set()
for k in ['pois','companies']:
    count=Counter()
    for f in features(k):
        pt=shape(f['geometry'])
        p=f['properties']
        c=p['commune_id']
        assert pt.is_valid and province.contains(pt) and geo[c].contains(pt)
        assert p['id'] not in seen and p['name'].strip()
        record=osm[p['id']]
        assert p['name'] in record['name']
        if 'xy' in record:
            target=sh.Point(record['xy'])
        else:
            path=record['shape']
            target=sh.Polygon(path) if path[0]==path[-1] else sh.LineString(path)
        assert target.distance(pt)<=1e-6, p['id']
        seen.add(p['id'])
        count[c]+=1
    counts.append(count)
    print(k,sum(count.values()),'in',len(count),'communes')
with open('docs/coverage.csv','w',encoding='utf-8-sig',newline='') as dest:
    w=csv.writer(dest)
    w.writerow(['commune_id','name','population','qualifier','pois','companies'])
    for c,name in codes.items():
        w.writerow([c,name,pop[c]['population'],pop[c]['qualifier'],*[n[c] for n in counts]])
print('Combined coverage',len(counts[0]+counts[1]))
roads=features('roads')
assert len({f['properties']['id'] for f in roads})==len(roads)
lengths=Counter()
numbers=Counter()
for f in roads:
    g=shape(f['geometry'])
    assert g.is_valid and g.length and province.covers(g)
    k=f['properties']['road_type']
    numbers[k]+=1
    lengths[k]+=project(g).length/1000
for k,v in numbers.items(): print(k,v,round(lengths[k],1),'km')

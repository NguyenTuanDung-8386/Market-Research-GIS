"""Independent spatial checks, approximate lengths on a local equirectangular projection.

Usage: python scripts/audit.py [data folder, default public/data/phu-tho]. docs/coverage.csv is written only for the default folder.
"""
from pathlib import Path
from collections import Counter
import json,csv,sys
import shapely as sh
from shapely.geometry import shape
import numpy as np
import points_lib as lib

default=Path('public/data/phu-tho')
folder=Path(sys.argv[1]) if len(sys.argv)>1 else default
def features(key):
    return json.loads((folder/(key+'.geojson')).read_text('utf8'))['features']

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
corrections=json.loads(Path('data/population-corrections.json').read_text('utf8'))
assert {c:(p['population'],p['source']) for c,p in pop.items() if 'source' in p}=={c:(v['population'],v['source']) for c,v in corrections.items()}
# The portal publishes 4,022,638 for the whole province, so exact commune figures must add up to it.
total=sum(p['population'] for p in pop.values())
estimates=[c for c,p in pop.items() if p['is_estimate']]
assert total==4022638 and not estimates, (total,estimates)
print('Population sum:',total,'corrected:',len(corrections),'estimates:',len(estimates))
osm=json.loads(Path('data/osm-review.json').read_text('utf8'))
# New OSM points carry their own source geometry. A record in osm-review.json takes precedence.
for p in lib.read_osm_points():
    osm.setdefault(p['id'],{'name':p['name'],**({'shape':p['shape']} if 'shape' in p else {'xy':p['xy']})})
manual={p['id']:p for p in json.loads(Path('data/imported.json').read_text('utf8'))}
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
        seen.add(p['id'])
        count[c]+=1
        if p['id'][0]=='m':
            record=manual[p['id']]
            lib.check_manual(record,p)
            assert sh.Point(record['xy']).equals(pt), p['id']
            continue
        record=osm[p['id']]
        assert p['name'] in record['name']
        if 'xy' in record:
            target=sh.Point(record['xy'])
        else:
            path=record['shape']
            target=sh.Polygon(path) if path[0]==path[-1] else sh.LineString(path)
        assert target.distance(pt)<=1e-6, p['id']
    counts.append(count)
    print(k,sum(count.values()),'in',len(count),'communes')
assert manual.keys()=={k for k in seen if k[0]=='m'}, 'Imported points are missing from the layers, run prepare.py'
print('Manual points:',len(manual),'OSM points:',len(seen)-len(manual))
if folder.resolve()==default.resolve():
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

"""Refresh selected public map attributes. Do not retain contributor details."""
import json, time, subprocess
from pathlib import Path
from collections import Counter
points=[]
ways={}
refs=set()
for layer in ['companies','pois']:
    features=json.loads(Path('public/data/phu-tho/'+layer+'.geojson').read_text('utf8'))['features']
    points.extend(f['properties']['id'] for f in features)
result={}
for key in ['node','way']:
    ids=[pt[2:] for pt in points if pt[0]==key[0]]
    for start in range(0,len(ids),80):
        url='https://api.openstreetmap.org/api/0.6/'+key+'s.json?'+key+'s='+','.join(ids[start:start+80])
        raw=subprocess.check_output(['curl.exe','-fsSL','--max-time','25','--retry','1','-A','PhuTho-GIS coursework map verification',url])
        for e in json.loads(raw)['elements']:
            t=e.get('tags',{})
            props={k:t[k] for k in ['name','addr:street','addr:housenumber','addr:full','office','amenity','shop','tourism','man_made','industrial'] if k in t}
            if key=='node':props['xy']=[e['lon'],e['lat']]
            else:
                ways['w/'+str(e['id'])]=e['nodes']
                refs.update(e['nodes'])
            result[key[0]+'/'+str(e['id'])]=props
        time.sleep(1)
coords={}
ids=sorted(refs)
print('Checking',len(ids),'vertices',flush=True)
for start in range(0,len(ids),280):
    url='https://api.openstreetmap.org/api/0.6/nodes.json?nodes='+','.join(map(str,ids[start:start+280]))
    raw=subprocess.check_output(['curl.exe','-fsSL','--max-time','25','--retry','1','-A','PhuTho-GIS coursework map verification',url])
    for e in json.loads(raw)['elements']:
        coords[e['id']]=[e['lon'],e['lat']]
    time.sleep(1)
for key,ns in ways.items():
    result[key]['shape']=[coords[i] for i in ns]
print('Retrieved',len(result),'of',len(points))
Path('data/osm-review.json').write_text(json.dumps(result,ensure_ascii=False,indent=2),'utf8')

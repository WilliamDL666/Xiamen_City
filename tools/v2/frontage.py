# Rebuild the reusable facade groups and road-facing entrances. Requires Shapely 2.
from pathlib import Path
import json, math, sys
import shapely as s
from collections import Counter, defaultdict
p=Path('v2/data/c')
geo=[]; meta=[]; road=[]
for f in sorted(p.glob('*.json')):
 d=json.loads(f.read_text(encoding='utf8'))
 for b in d['b']:
  try:g=s.Polygon(b['p'],b.get('hl'))
  except (TypeError,ValueError):continue
  if g.area>1 and g.is_valid:
   geo.append(g);meta.append((f.stem,b))
 for a in d.get('car',[]):
  try:g=s.Polygon(a[0],a[1:])
  except (TypeError,ValueError):continue
  if g.area>1 and g.is_valid:road.append(g)
A=s.STRtree(geo); B=s.STRtree(road)
rows={};groups={};out=defaultdict(dict)
def candidate(i):
 k,b=meta[i]
 if any(b.get(x) for x in ['n','r','rb','pr','hl']) or b['s'] not in (0,1,2,3,4):return
 if not 52<geo[i].area<2500:return
 pts=b['p']
 if len(pts)!=4:return
 g=geo[i]; x,z=g.centroid.coords[0]
 c=[]
 for j,(u,v) in enumerate(pts):
  a,d=pts[(j+1)%4];l=math.hypot(a-u,d-v);h=math.atan2(d-v,a-u)
  c.append((l,h,j,(a+u)/2,(v+d)/2))
 L,ang,_,_,_=max(c)
 if g.area/(L*min(a[0] for a in c))<.87:return
 front=-1
 if not b['f']:
  best=1e5
  for l,h,j,u,v in c:
   if l<L*.59:continue
   t=math.hypot(u-x,v-z)
   if t<1:continue
   ray=s.LineString([(u,v),(u+(u-x)/t*36,v+(v-z)/t*36)])
   for r in B.query(ray,predicate='intersects'):
    p=s.Point(u,v);d=p.distance(road[r].intersection(ray))
    if d>best or d<1:continue
    if any(q!=i and geo[q].intersection(ray).distance(p)<d for q in A.query(ray,predicate='intersects')):continue
    best=d;front=j
 rows[i]=(x,z,ang,L,b['h'],b['s'],front)
for i in range(len(meta)):candidate(i)
for i,(x,z,a,l,h,style,front) in rows.items():
 if i in groups:continue
 cohort=[i]
 for j in A.query(s.box(x-91,z-91,x+91,z+91)):
  if j==i or j not in rows or j in groups:continue
  u,v,th,L,H,st,_=rows[j]
  if style!=st or abs(math.sin(a-th))>.16 or abs(l-L)>l*.26 or abs(H-h)>max(3,h*.26) or abs(geo[i].area-geo[j].area)>geo[i].area*.35:continue
  if any(road[k].intersection(s.LineString([(x,z),(u,v)])).length>1 for k in B.query(s.LineString([(x,z),(u,v)]))):continue
  cohort.append(int(j))
 if len(cohort)>1:
  for j in cohort:groups[j]=meta[i][1]['k']
for i,(*_,front) in rows.items():
 if front<0 and i not in groups:continue
 key,b=meta[i]; xy=','.join(str(int(x)) if int(x)==x else str(x) for x in b['p'][0])
 out[key][xy]=[front,groups.get(i)]
print(len(meta),len(road),len(groups),sum(r[-1]>=0 for r in rows.values()))
Path('v2/data/frontage.json').write_text(json.dumps(out,separators=(',',':')))

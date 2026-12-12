from pathlib import Path
import math,json
from shapely.geometry import Polygon,Point
from shapely.ops import unary_union
from shapely.prepared import prep
from functools import lru_cache
root=Path(__file__).resolve().parents[2]
def load(p):return json.loads((root/p).read_text(encoding='utf-8-sig'))
world=load('v2/data/world.json')
grid=world['grid']
heights=memoryview((root/'v2/data/grid.bin').read_bytes()).cast('h')
def ground(x,z):
 i=(x-grid['x0'])/10;j=(z-grid['z0'])/10
 a=int(i);b=int(j);n=grid['nx'];k=b*n+a
 return sum(heights[k+u+n*v]*(1-abs(i-a-u))*(1-abs(j-b-v)) for u in (0,1) for v in (0,1))*.1
@lru_cache(80)
def chunk(i,j):
 file='v2/data/c/%d_%d.json'%(i,j)
 return load(file) if (root/file).exists() else {}
def local(x,z,r=140):
 return [chunk(i,j) for i in range(math.floor((x-r)/256),math.floor((x+r)/256)+1) for j in range(math.floor((z-r)/256),math.floor((z+r)/256)+1)]
def shapes(ds,keys):
 return unary_union([Polygon(r[0],r[1:]).buffer(0) for d in ds for key in keys for r in d.get(key,[]) if len(r[0])>2])
def buildings(ds):
 return unary_union([Polygon(b['p']).buffer(0) for d in ds for b in d.get('b',[]) if len(b['p'])>=3])

# 输入与 tools/v2/metro.py 一致。车站取 OpenStreetMap 双线停车点的中点，出口按游戏道路净空布置，编号是游戏内导览编号。
elements=load('raw/osm3/osm.json')['elements']+load('raw/osm_north/north.json')['elements']
xy=lambda o: ((o['lon']-118.09)*111320*math.cos(math.radians(24.443)),(24.443-o['lat'])*110574)
spec=[
('邮轮中心 建业路 湖滨中路 体育中心 育秀东路 吕厝 江头 后埔 蔡塘 古地石 岭兜 软件园二期 何厝 观音山 东宅 两岸金融中心 五通','Cruise Center|Jianye Rd|Hubin Middle Rd|Sports Center|Yuxiu East Rd|Lücuo|Jiangtou|Houpu|Caitang|Gudishi|Lingdou|Software Park Phase II|Hecuo|Guanyinshan|Dongzhai|Cross-Strait Financial Center|Wutong'),
('厦门火车站 湖滨东路 体育中心 人才中心 湖里公园 华荣路','Xiamen Railway Station|Hubin East Rd|Sports Center|Talent Center|Huli Park|Huarong Rd')]
def shape(x,z,yaw,u0,u1,v):
 s,c=math.sin(yaw),math.cos(yaw)
 return Polygon([(x+u*s+w*c,z+u*c-w*s) for u,w in [(u0,-v),(u1,-v),(u1,v),(u0,v)]])
water=prep(unary_union([Polygon(r[0],r[1:]).buffer(0) for wl,r in load('v2/data/shore.json')['lakes']]).buffer(1.6))
def exits(x,z,yaw):
 ds=local(x,z)
 car=shapes(ds,['car']);bad=prep(car.union(buildings(ds)).buffer(.65))
 walk=shapes(ds,['foot','side'])
 p=math.sin(yaw);q=math.cos(yaw)
 out=[]
 for i,sg in enumerate([-1,1]):
  best=None
  for a in range(52,122,4):
   for b in range(12,69,3):
    for side in [-sg,sg]:
     u=sg*a;v=side*b
     ex,ez=round(x+u*p+v*q,1),round(z+u*q-v*p,1)
     if ez<-7941:continue
     ang=yaw+math.atan2(side*7-v,sg*31.8-u)
     if bad.intersects(shape(ex,ez,ang,-5.2,10,3.7)) or water.intersects(shape(ex,ez,ang,-9,12,4)):continue
     g=ground(ex,ez)
     if g<1.5 or not -1.38<g-2<2.9:continue
     s,c=math.sin(ang),math.cos(ang)
     dif=max(abs(ground(ex+t*s+k*c,ez+t*c-k*s)-g) for t in (-5,0,8) for k in (-2,0,2))
     if dif>.52:continue
     d=walk.distance(Point(ex-4*s,ez-4*c)) if not walk.is_empty else 100
     cost=d*3+dif*30+abs(b-26)*.5+abs(a-67)*.22+(7 if side==sg else 0)
     if best is None or cost<best[0]:best=cost,dict(ref=str(i+1),x=ex,z=ez),round(d,1)
  if best:out.append(best[1]); print(best[2],end=' ')
 return out
data=[]
for line,(names,english) in enumerate(spec,2):
 track=[xy(p) for w in elements if w['type']=='way' and w['id']==(687961023 if line==2 else 687961018) for p in w['geometry']]
 stations=[]
 for idx,(name,en) in enumerate(zip(names.split(),english.split('|')),1):
  points=set(xy(e) for e in elements if e['type']=='node' and e.get('tags',{}).get('railway')=='stop' and e['tags'].get('name')==name)
  if name=='体育中心':points={p for p in points if (p[1]>-4840)==(line==2)}
  if name=='吕厝':points={p for p in points if p[1]>-5500}
  if name=='湖滨东路':points={p for p in points if p[1]<-3800}
  x,z=[round(sum(k)/len(k),1) for k in zip(*points)]
  k=min(range(len(track)),key=lambda j: math.dist(track[j],(x,z)))
  a,b=track[max(0,k-1)],track[min(k+1,len(track)-1)]
  yaw=round(math.atan2(b[0]-a[0],b[1]-a[1]),5)
  deep=name=='吕厝' or (line==3 and name in ['湖滨东路','体育中心'])
  print(line,name,x,z,yaw,round(ground(x,z),2),end=' ')
  ents=[] if deep else exits(x,z,yaw)
  print(len(ents),flush=True)
  if not deep and not ents: raise ValueError(name)
  stations.append(dict(id=f'm{line}_{idx}',name=name,en=en,x=x,z=z,yaw=yaw,ents=ents,deep=deep))
 data.append(dict(no=line,color='#66a62b' if line==2 else '#149dd0',stations=stations))
(root/'v2/data/metro_island.json').write_bytes(('['+',\n'.join(json.dumps(v,ensure_ascii=False,separators=(',',':')).replace('},{\"id\"','},\n{\"id\"') for v in data)+']\n').encode())

# 同步导航与站口位置。游戏根据站厅门洞和站口坐标确定楼梯朝向。
eFile=root/'v2/entrances.js'
src=eFile.read_text(encoding='utf8')
records=[]
for line in data:
 for st in line['stations']:
  a=st['yaw']
  for e in st["ents"]:
   x,z=e["x"],e["z"];dx,dz=x-st["x"],z-st["z"]
   u=dx*math.sin(a)+dz*math.cos(a);v=dx*math.cos(a)-dz*math.sin(a)
   yaw=a+math.atan2(math.copysign(7,v)-v,math.copysign(31.8,u)-u)
   records.append(dict(id='metro_'+st['id']+'_'+e['ref'],name=f"地铁 {line['no']} 号线 · {st['name'].removesuffix('站')}站 {e['ref']} 号口",kind='door',scene='metro',door=[x,z],stand=[round(x-math.sin(yaw)*2.5,2),round(z-math.cos(yaw)*2.5,2)],yaw=round(yaw,5),width=4.4))
start=src.index("if (!new URLSearchParams(location.search).has('oldmetro')) ENTRANCES.push(")
end=src.index('export const entranceById',start)
eFile.write_bytes((src[:start]+"if (!new URLSearchParams(location.search).has('oldmetro')) ENTRANCES.push(\n  "+",\n  ".join(json.dumps(r,ensure_ascii=False) for r in records)+"\n);\n"+src[end:]).encode())

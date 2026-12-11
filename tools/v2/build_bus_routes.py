"""只读本地OSM公交关系；不联网，不推测缺失线路。
准备好的Overpass查询见raw/bus_1212/query.overpass。
输入 --source raw/bus_1212/osm.json；通过校验才写出游戏数据。
"""
import argparse,json,math,re
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
KX=math.cos(math.radians(24.443))*111320

def xy(p):return [round((p['lon']-118.090)*KX,2),round(-(p['lat']-24.443)*110574,2)]
def distance(a,b):return math.hypot(a[0]-b[0],a[1]-b[1])
def chain(ways):
 out=[]
 for i,(points,role) in enumerate(ways):
  if len(points)<2:continue
  if role=='backward':points=points[::-1]
  elif out and distance(out[-1],points[-1])<distance(out[-1],points[0]):points=points[::-1]
  elif not out and i+1<len(ways):
   nxt=ways[i+1][0]
   if min(distance(points[0],nxt[0]),distance(points[0],nxt[-1]))<min(distance(points[-1],nxt[0]),distance(points[-1],nxt[-1])):points=points[::-1]
  if out and distance(out[-1],points[0])>35:raise ValueError('路线不连续，拒绝跨空地连线')
  for p in points:
   if not out or distance(out[-1],p)>.05:out.append(p)
 return out

def load_source(path):
 if path.is_dir():
  elements={}
  for f in sorted(path.glob('*.osm')):
   for e in load_source(f)['elements']:elements[e['type'],e['id']]=e
  return {'elements':list(elements.values())}
 if path.suffix!='.osm':return json.loads(path.read_text(encoding='utf8'))
 import xml.etree.ElementTree as E
 es=[]
 for e in E.parse(path).getroot():
  if e.tag not in ('node','way','relation'):continue
  o={'type':e.tag,'id':int(e.get('id')),'tags':{t.get('k'):t.get('v') for t in e.findall('tag')}}
  if e.tag=='node':o.update(lat=float(e.get('lat')),lon=float(e.get('lon')))
  if e.tag=='way':o['nodes']=[int(n.get('ref')) for n in e.findall('nd')]
  if e.tag=='relation':o['members']=[{'type':m.get('type'),'ref':int(m.get('ref')),'role':m.get('role','')} for m in e.findall('member')]
  es.append(o)
 return {'elements':es}

def project(points,p,after):
 best=None;s=0
 for a,b in zip(points,points[1:]):
  dx,dz=b[0]-a[0],b[1]-a[1];length=distance(a,b)
  t=max(0,min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dz)/(length*length or 1)));at=s+t*length
  d=math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dz)
  if at>=after and (best is None or d<best[0]):best=(d,at)
  s+=length
 return best

def convert(data,bounds):
 # 旧版OSM公交关系的way成员经常未排序。只在成员道路图内寻路，绝不跨空地补线。
 import heapq,collections
 elements=data['elements'];lookup={(e['type'],e['id']):e for e in elements};routes=[];rejected=[]
 def path_to_farthest(graph,start):
  dist={start:0};prev={};heap=[(0,start)]
  while heap:
   cost,n=heapq.heappop(heap)
   if cost!=dist[n]:continue
   for v,w in graph[n].items():
    val=cost+w
    if val<dist.get(v,float('inf')):dist[v]=val;prev[v]=n;heapq.heappush(heap,(val,v))
  end=max(dist,key=dist.get);path=[end]
  while path[-1]!=start:path.append(prev[path[-1]])
  return path[::-1],set(dist)
 for rel in elements:
  t=rel.get('tags',{});ref=t.get('ref','')
  if rel['type']!='relation' or t.get('route')!='bus' or not ref:continue
  try:
   graph=collections.defaultdict(dict);coords={};stations=[]
   for m in rel.get('members',[]):
    e=lookup.get((m['type'],m['ref']),m);role=m.get('role','')
    if m['type']=='way' and not role.startswith('platform'):
     ids=e.get('nodes',[])
     for nid in ids:
      n=lookup.get(('node',nid),{})
      if 'lon' in n:coords[nid]=xy(n)
     for u,v in zip(ids,ids[1:]):
      if u in coords and v in coords:
       length=distance(coords[u],coords[v]);graph[u][v]=length;graph[v][u]=length
    if m['type']=='node' and (role.startswith(('stop','platform')) or e.get('tags',{}).get('highway')=='bus_stop') and 'lon' in e:
     name=e.get('tags',{}).get('name')
     if name:stations.append((str(m['ref']),name,xy(e),role))
   if not graph:raise ValueError('缺少道路几何')
   components=[];unseen=set(graph)
   while unseen:
    path,component=path_to_farthest(graph,next(iter(unseen)));unseen-=component
    path,_=path_to_farthest(graph,path[-1]);components.append(path)
   # 每个连通分支分别检验，选择站点最多、路径最长的可运行段。
   candidates=[]
   for path in components:
    points=[coords[i] for i in path]
    if len(points)<2:continue
    if stations:
     near0=project(points,stations[0][2],-.1)
     if near0 and near0[1]>sum(distance(a,b) for a,b in zip(points,points[1:]))*.5:points=points[::-1]
    # 地图外的路段不运行，不能越海或穿未加载地带；取连续地图内片段。
    chunks=[];chunk=[]
    for point in points:
     inside=bounds[0]<=point[0]<=bounds[2] and bounds[1]<=point[1]<=bounds[3]
     if inside:chunk.append(point)
     elif chunk:chunks.append(chunk);chunk=[]
    if chunk:chunks.append(chunk)
    for points in chunks:
     if len(points)<2:continue
     stops=[]
     for sid,name,p,role in stations:
      q=project(points,p,-.1)
      if not q or q[0]>60:continue
      if any(name.rstrip('站')==z['name'].rstrip('站') and abs(z['s']-q[1])<150 for z in stops):continue
      stops.append({'id':sid,'name':name,'x':p[0],'z':p[1],'s':round(q[1],2),'role':role})
     stops.sort(key=lambda x:x['s'])
     if len(stops)>=2:candidates.append((len(stops),sum(distance(a,b) for a,b in zip(points,points[1:])),points,stops))
   if not candidates:raise ValueError('没有至少2个具名站点的连续地图内路段')
   _,_,points,stops=max(candidates,key=lambda c:c[:2])
   routes.append({'id':str(rel['id']),'ref':ref,'name':ref+'路' if ref.isdigit() else ref,'from':stops[0]['name'],'to':stops[-1]['name'],'fare':2,'speed':11 if ref.startswith('快') else 9,'partial':True,'source':'https://www.openstreetmap.org/relation/'+str(rel['id']),'points':points,'stops':stops})
  except ValueError as err:rejected.append({'id':rel['id'],'ref':ref,'reason':str(err)})
 return routes,rejected

def main():
 ap=argparse.ArgumentParser();ap.add_argument('--source',default='raw/bus_1212/osm.json');ap.add_argument('--output',default='v2/data/bus_routes.json');ap.add_argument('--inventory',action='store_true');args=ap.parse_args()
 if args.inventory:
  rows=[]
  for p in (ROOT/'raw').glob('osm*/osm.json'):
   es=json.loads(p.read_text(encoding='utf8')).get('elements',[]);rows.append({'file':p.relative_to(ROOT).as_posix(),'routes':sum(e.get('tags',{}).get('route')=='bus' for e in es if e['type']=='relation'),'stops':sum(e.get('tags',{}).get('highway')=='bus_stop' for e in es)})
  print(json.dumps(rows,ensure_ascii=False,indent=2));return
 src=ROOT/args.source
 if not src.exists():raise SystemExit('缺少线路源文件：'+str(src)+'；需要先确认下载OSM公交关系，未生成虚构线路。')
 bounds=json.loads((ROOT/'v2/data/world.json').read_text(encoding='utf8'))['bounds'];routes,rejected=convert(load_source(src),bounds)
 report=ROOT/'raw/bus_1212/import_report.json';report.parent.mkdir(parents=True,exist_ok=True);report.write_text(json.dumps({'valid':len(routes),'rejected':rejected},ensure_ascii=False,indent=2),encoding='utf8')
 # 〇点九半：855仅两站，资料不全前暂停。29增加同一收录路段的反向游戏班次。
 routes=[r for r in routes if r['ref']!='855']
 for r in list(routes):
  r['section']=r['from']+' → '+r['to']+'（OSM当前地图内收录段）'
  if r['ref']=='29':
   length=sum(distance(a,b) for a,b in zip(r['points'],r['points'][1:]));rev={**r,'id':r['id']+'-reverse','points':r['points'][::-1],'stops':[{**s,'s':round(length-s['s'],2)} for s in r['stops'][::-1]],'from':r['to'],'to':r['from'],'reverseOf':r['id'],'section':r['to']+' → '+r['from']+'（同一收录路段反向游戏班次，非独立OSM反向关系）'};routes.append(rev)
 refs=list(dict.fromkeys(r['ref'] for r in routes))
 if len(refs)<7:raise SystemExit(f'仅{len(refs)}条可校验线路，不足本次返修保留的7条；未覆盖游戏数据。')
 chosen=refs[:12];routes=[r for r in routes if r['ref'] in chosen][:40]
 out={'license':'© OpenStreetMap contributors · ODbL 1.0','source':args.source,'note':'OSM关系记录的地图内连续收录段；不代表现实全程或实时运营，班次与票价为游戏模拟','routes':routes}
 (ROOT/args.output).write_text(json.dumps(out,ensure_ascii=False,separators=(',',':')),encoding='utf8');print('有效线路',len(chosen),'运行方向',len(routes))
if __name__=='__main__':main()

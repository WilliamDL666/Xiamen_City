"""保留原始道路数据，对几何上互相穿越的车道标线做局部退让。需 Shapely 2。"""
import json,math
from pathlib import Path
from shapely.geometry import LineString
from shapely.ops import substring
from shapely import STRtree
from collections import defaultdict
base=Path(__file__).resolve().parents[2]/'v2'
lines=[]
for f in sorted((base/'data/c').glob('*.json')):
    d=json.loads(f.read_bytes())
    for t in ('e','d','y'):
        for j,p in enumerate(d.get('mk',{}).get(t,[])):
            if len(p)>1:lines.append((f.stem,t,j,LineString(p)))
T=STRtree([v[-1] for v in lines])
cuts=defaultdict(list)
count=0
for i,j in T.query([v[3] for v in lines],predicate='crosses').T:
    if i>=j: continue
    a,b=lines[i],lines[j]
    q=a[3].intersection(b[3])
    for z in getattr(q,'geoms',[q]):
        if z.geom_type!='Point':continue
        count+=1
        for ix,ab,other in [(i,a,b),(j,b,a)]:
            l=ab[3]
            d=l.project(z)
            # 穿过白实线的主路中心线优先保留；边线退到交点外。并道处去掉过短的碎片。
            if other[1]=='e' and ab[1]!='e' and min(d,l.length-d)>4:continue
            r=4.8 if ab[1]=='e' else 3.2
            cuts[ix].append((d-r,d+r))
patches={}
for i in sorted(cuts):
    k,t,j,l=lines[i]
    pts=[]
    a=0
    for b,end in sorted(cuts[i])+[(l.length,l.length)]:
        if b-a>=3.5:
            pts.append([[round(x,2),round(z,2)] for x,z in substring(l,a,b).coords])
        a=max(a,end)
    patches.setdefault(k,{}).setdefault(t,{})[j]=[list(l.coords[0]),list(l.coords[-1]),pts]
# 演武路合流鼻。原资料两侧描边共用同一顶点，穿过后还各自延伸，crosses() 不认为是相交。
for key in (5,6,13,14):
    p=json.loads((base/'data/c/-2_2.json').read_bytes())['mk']['e'][key]
    assert [-401.1,729.48] in p
    q=substring(LineString(p),6,LineString(p).length) if key==6 else None
    patches.setdefault('-2_2',{}).setdefault('e',{})[key]=[p[0],p[-1],[[[round(x,2),round(z,2)] for x,z in q.coords]] if q else []]
fixed=[]
for k,t,j,l in lines:
    row=patches.get(k,{}).get(t,{}).get(j)
    fixed.extend([LineString(p) for p in row[2]] if row else [l])
num=len(STRtree(fixed).query(fixed,predicate='crosses').T)//2
print('原始',len(lines),'交叉',count,'修补',len(cuts),'修后交叉',num)
assert num==0
(base/'road_paint.js').write_text('// tools/v2/check_road_paint.py 生成。每条记录通过起止点校验，避免地块更新后误删。\nexport const roadPaint = {\n'+',\n'.join(json.dumps(k)+':'+json.dumps(v,separators=(',',':')) for k,v in sorted(patches.items()))+'\n};\n',encoding='utf8',newline='\n')

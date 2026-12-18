"""按岛北实测工业楼基沿长边寻找装卸场地。依赖 Pillow，先运行 gaoqi_blocks.py。"""
import json, math
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw

base=Path(__file__).resolve().parents[2]/'v2/data'
def read(name):
    return json.loads((base/f'gaoqi_{name}.json').read_text(encoding='utf8'))
blocks,land=read('blocks'),read('land')
def project(p):
    return [(round(x+1500),round(z+13600)) for x,z,*_ in p]
grid=Image.new('1',(12700,5800),1)
draw=ImageDraw.Draw(grid)
for p in land['land']:
    draw.polygon(project(p),fill=0)
for key in ('water','green'):
    for p in land[key]:
        draw.polygon(project(p),fill=1)
        draw.line(project(p),fill=1,width=6)
for _,w,_,_,p,_ in read('roads')['roads']:
    path=project(p)
    r=math.ceil(w/2+7)
    draw.line(path,fill=1,width=2*r+1,joint='curve')
    for x,z in (path[0],path[-1]):
        draw.ellipse((x-r,z-r,x+r,z+r),fill=1)
for key,r in [('street',5),('t',4),('cargo',22),('cranes',35)]:
    for x,z in project(blocks[key]):
        draw.ellipse((x-r,z-r,x+r,z+r),fill=1)
facades=[]
for typ,h,xy in blocks['b']:
    p=list(zip(xy[::2],xy[1::2]))
    draw.polygon(project(p),fill=1)
    x,z=p[0]
    if typ!=8 or h<7.1 or not ((2500<x<4800 and -13210<z<-10800) or (-480<x<1420 and -10600<z<-8100)):
        continue
    for (x,z),(u,v) in zip(p,p[1:]+p[:1]):
        length=math.hypot(u-x,v-z)
        if length<22: continue
        a=math.atan2(v-z,x-u)
        m=int(length/6)
        for j in sorted(range(1,m,3),key=lambda j:abs(j+.5-m/2)):
            d=((j+.5)/m-.5)*length
            if abs(d)>length/2-9: continue
            facades.append((-length,(x+u)/2+d*math.cos(a),(z+v)/2-d*math.sin(a),a))
def free(p):
    x,z=min(u for u,v in p),min(v for u,v in p)
    X,Z=max(u for u,v in p)+1,max(v for u,v in p)+1
    crop=grid.crop((x,z,X,Z))
    shape=Image.new('1',crop.size)
    ImageDraw.Draw(shape).polygon([(u-x,v-z)for u,v in p],fill=1)
    return not ImageChops.logical_and(shape,crop).getbbox()
yards=[]
for length,x,z,a in sorted(facades):
    c,s=math.cos(a),math.sin(a)
    def rect(w,d):
        return project([(x+c*u+s*v,z-s*u+c*v)for u,v in [(-w,2),(w,2),(w,d),(-w,d)]])
    if not free(rect(9,23)):continue
    draw.polygon(rect(12,26),fill=1)
    yards.append([round(x,2),round(z,2),round(a,5)])
(base/'gaoqi_yards.json').write_text(json.dumps(yards,separators=(',',':')),encoding='utf8')
print('装卸点',len(yards),'候选',len(facades))
for X,Z in [(3562,-11428),(400,-8680)]:
    print(sorted(yards,key=lambda q:math.hypot(q[0]-X,q[1]-Z))[:5])
